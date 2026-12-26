import { normalizeIngredientName } from '../../adapters/inventoryAdapter';
import type { Allergy, Cuisine, Diet } from '../../store/appStore';
import type { DietFilter, Recipe, RecipeFilters, RecipeMatch } from './types';

/**
 * Pure recipe-matching logic - no React Native imports, so it can be unit
 * tested with `node scripts/verify-app-logic.ts`.
 */

const MEAT = ['chicken', 'mutton', 'lamb', 'beef', 'pork', 'goat', 'keema'];
const SEAFOOD = ['fish', 'prawn', 'shrimp', 'crab', 'sardine', 'salmon', 'tuna'];
const EGG = ['egg'];
const DAIRY = ['milk', 'curd', 'paneer', 'butter', 'ghee', 'cheese', 'cream', 'yogurt'];
const NUTS = ['cashew', 'almond', 'peanut', 'walnut', 'pistachio', 'hazelnut'];
const GLUTEN = ['wheat flour', 'bread', 'maida', 'pasta', 'noodles', 'rava', 'semolina', 'atta'];
const SOY = ['soy', 'tofu'];

const TERM_REGEX_CACHE = new Map<string, RegExp>();

function termRegex(term: string): RegExp {
  let re = TERM_REGEX_CACHE.get(term);
  if (!re) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    re = new RegExp(`\\b${escaped}(?:s|es)?\\b`);
    TERM_REGEX_CACHE.set(term, re);
  }
  return re;
}

function hits(name: string, terms: string[]): boolean {
  const n = normalizeIngredientName(name);
  return terms.some((t) => n === t || termRegex(t).test(n));
}

export type InventoryQuantity = { name: string; quantity: number; unit: string };

type QuantityTotals = {
  massG: number;
  volumeMl: number;
  count: number;
  byUnit: Map<string, number>;
};

const MASS_TO_G: Record<string, number> = {
  g: 1,
  gram: 1,
  grams: 1,
  kg: 1000,
  kilogram: 1000,
  kilograms: 1000,
};

const VOLUME_TO_ML: Record<string, number> = {
  ml: 1,
  millilitre: 1,
  millilitres: 1,
  milliliter: 1,
  milliliters: 1,
  l: 1000,
  litre: 1000,
  litres: 1000,
  liter: 1000,
  liters: 1000,
  tsp: 5,
  teaspoon: 5,
  teaspoons: 5,
  tbsp: 15,
  tablespoon: 15,
  tablespoons: 15,
  cup: 240,
  cups: 240,
  'cup grated': 240,
  'cups cooked': 240,
};

const COUNT_UNITS = new Set(['pcs', 'pc', 'piece', 'pieces', 'unit', 'units', 'egg', 'eggs']);

function normalizeUnit(unit: string): string {
  const clean = unit.trim().toLowerCase().replace(/\s+/g, ' ');
  if (COUNT_UNITS.has(clean)) return 'pcs';
  return clean;
}

function buildQuantityTotals(items: Iterable<InventoryQuantity>): Map<string, QuantityTotals> {
  const totals = new Map<string, QuantityTotals>();
  for (const item of items) {
    const key = normalizeIngredientName(item.name);
    const unit = normalizeUnit(item.unit);
    const quantity = Number.isFinite(item.quantity) ? item.quantity : 0;
    const entry = totals.get(key) ?? { massG: 0, volumeMl: 0, count: 0, byUnit: new Map() };
    entry.byUnit.set(unit, (entry.byUnit.get(unit) ?? 0) + quantity);
    if (MASS_TO_G[unit]) entry.massG += quantity * MASS_TO_G[unit];
    if (VOLUME_TO_ML[unit]) entry.volumeMl += quantity * VOLUME_TO_ML[unit];
    if (unit === 'pcs') entry.count += quantity;
    totals.set(key, entry);
  }
  return totals;
}

function quantitySatisfies(ingredient: Recipe['ingredients'][number], totals: Map<string, QuantityTotals>): boolean {
  const entry = totals.get(normalizeIngredientName(ingredient.name));
  if (!entry) return false;
  const unit = normalizeUnit(ingredient.unit);
  const required = ingredient.quantity;
  if (MASS_TO_G[unit]) return entry.massG + 1e-9 >= required * MASS_TO_G[unit];
  if (VOLUME_TO_ML[unit]) return entry.volumeMl + 1e-9 >= required * VOLUME_TO_ML[unit];
  if (unit === 'pcs') return entry.count + 1e-9 >= required;
  const sameUnit = entry.byUnit.get(unit);
  if (sameUnit !== undefined) return sameUnit + 1e-9 >= required;
  // Incompatible systems (e.g. cups of rice vs a kg bag): presence is the
  // best available signal, so keep the previous behaviour for those units.
  return true;
}

export function matchesPreferredCuisine(recipe: Recipe, preferred: Cuisine[] | undefined): boolean {
  if (!preferred || preferred.length === 0) return false;
  return preferred.some((cuisine) => {
    switch (cuisine) {
      case 'indian':
        return recipe.cuisine.includes('Indian');
      case 'south-indian':
        return recipe.cuisine === 'South Indian';
      case 'north-indian':
        return recipe.cuisine === 'North Indian';
      case 'continental':
        return recipe.cuisine === 'Continental';
      case 'asian':
        return recipe.cuisine === 'Asian';
      default:
        return false;
    }
  });
}

export function recipeHasEgg(recipe: Recipe): boolean {
  return recipe.ingredients.some((i) => hits(i.name, EGG));
}

export function recipeHasMeatOrSeafood(recipe: Recipe): boolean {
  return recipe.ingredients.some((i) => hits(i.name, MEAT) || hits(i.name, SEAFOOD));
}

export function recipeHasDairy(recipe: Recipe): boolean {
  return recipe.ingredients.some((i) => hits(i.name, DAIRY));
}

/** Does this recipe conflict with the user's diet? */
export function conflictsWithDiet(recipe: Recipe, diet: Diet | null): boolean {
  if (!diet) return false;
  const hasMeat = recipeHasMeatOrSeafood(recipe);
  const hasEgg = recipeHasEgg(recipe);
  const hasDairy = recipeHasDairy(recipe);
  switch (diet) {
    case 'vegetarian':
      return hasMeat || hasEgg;
    case 'eggetarian':
      return hasMeat;
    case 'vegan':
      return hasMeat || hasEgg || hasDairy;
    case 'non-vegetarian':
      return false;
  }
}

/** Does this recipe contain any allergen the user flagged? */
export function conflictsWithAllergies(recipe: Recipe, allergies: Allergy[]): boolean {
  if (allergies.length === 0) return false;
  return recipe.ingredients.some((ing) => {
    return allergies.some((allergy) => {
      switch (allergy) {
        case 'dairy':
          return hits(ing.name, DAIRY);
        case 'nuts':
          return hits(ing.name, NUTS);
        case 'gluten':
          return hits(ing.name, GLUTEN);
        case 'seafood':
          return hits(ing.name, SEAFOOD);
        case 'soy':
          return hits(ing.name, SOY);
        case 'other':
          return false;
      }
    });
  });
}

export function recipeTotalMinutes(recipe: Recipe): number {
  return recipe.prepMin + recipe.cookMin;
}

function matchRecipePrepared(
  recipe: Recipe,
  availableSet: Set<string>,
  normalizedSoon: Set<string>,
  totals: Map<string, QuantityTotals> | null,
): RecipeMatch {
  const required = recipe.ingredients.filter((i) => !i.optional);
  const isAvailable = (ingredient: Recipe['ingredients'][number]) => {
    if (!availableSet.has(normalizeIngredientName(ingredient.name))) return false;
    return totals ? quantitySatisfies(ingredient, totals) : true;
  };
  const available = required.filter(isAvailable);
  const missing = required.filter((ingredient) => !isAvailable(ingredient));
  const usesSoon = available.filter((i) => normalizedSoon.has(normalizeIngredientName(i.name))).length;

  return {
    available,
    missing,
    matchPercent: required.length === 0 ? 100 : Math.round((available.length / required.length) * 100),
    missingCount: missing.length,
    usesSoon,
  };
}

/** Match a recipe against the inventory. When quantities are supplied, convertible units must also meet the required amount. */
export function matchRecipe(
  recipe: Recipe,
  inventoryNames: Iterable<string>,
  soonNames: Set<string> = new Set(),
  inventoryQuantities?: Iterable<InventoryQuantity>,
): RecipeMatch {
  const availableSet = new Set(Array.from(inventoryNames, normalizeIngredientName));
  const normalizedSoon = new Set(Array.from(soonNames, normalizeIngredientName));
  const totals = inventoryQuantities ? buildQuantityTotals(inventoryQuantities) : null;
  return matchRecipePrepared(recipe, availableSet, normalizedSoon, totals);
}

function dietFilterApplies(recipe: Recipe, filter: DietFilter): boolean {
  switch (filter) {
    case 'All':
      return true;
    case 'Vegetarian':
      return !conflictsWithDiet(recipe, 'vegetarian');
    case 'Vegan':
      return !conflictsWithDiet(recipe, 'vegan');
    case 'Eggetarian':
      return !conflictsWithDiet(recipe, 'eggetarian');
    case 'Non-veg':
      return recipeHasMeatOrSeafood(recipe) || recipeHasEgg(recipe);
  }
}

function timeFilterApplies(recipe: Recipe, filter: RecipeFilters['time']): boolean {
  const total = recipeTotalMinutes(recipe);
  switch (filter) {
    case 'Any':
      return true;
    case 'Under 15':
      return total <= 15;
    case 'Under 30':
      return total <= 30;
    case 'Under 45':
      return total <= 45;
  }
}

/**
 * The full discovery filter: user diet and allergies are always respected,
 * then the explicit UI filters narrow further.
 */
export function filterRecipes(
  recipes: Recipe[],
  filters: RecipeFilters,
  opts: { diet: Diet | null; allergies: Allergy[]; inventoryNames: Iterable<string>; inventoryQuantities?: Iterable<InventoryQuantity> },
): Recipe[] {
  const availableSet = filters.onlyCookable ? new Set(Array.from(opts.inventoryNames, normalizeIngredientName)) : new Set<string>();
  const totals = filters.onlyCookable && opts.inventoryQuantities ? buildQuantityTotals(opts.inventoryQuantities) : null;
  const emptySoon = new Set<string>();
  const query = filters.search.trim().toLowerCase();

  return recipes.filter((recipe) => {
    if (conflictsWithDiet(recipe, opts.diet)) return false;
    if (conflictsWithAllergies(recipe, opts.allergies)) return false;
    if (!dietFilterApplies(recipe, filters.diet)) return false;
    if (filters.cuisine !== 'All' && recipe.cuisine !== filters.cuisine) return false;
    if (filters.difficulty !== 'All' && recipe.difficulty !== filters.difficulty) return false;
    if (filters.mealType !== 'All' && !recipe.mealTypes.includes(filters.mealType)) return false;
    if (!timeFilterApplies(recipe, filters.time)) return false;
    if (filters.onlyCookable && matchRecipePrepared(recipe, availableSet, emptySoon, totals).missingCount > 0) return false;
    if (query.length > 0) {
      const haystack = [recipe.title, recipe.description, ...recipe.tags, ...recipe.ingredients.map((i) => i.name)]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/** Ranked "you can cook today" picks - fully cookable first, then closest matches. */
export function recommendRecipes(
  recipes: Recipe[],
  inventoryNames: Iterable<string>,
  opts: {
    diet: Diet | null;
    allergies: Allergy[];
    soonNames?: Set<string>;
    limit?: number;
    preferredCuisines?: Cuisine[];
    inventoryQuantities?: Iterable<InventoryQuantity>;
  },
): Array<{ recipe: Recipe; match: RecipeMatch }> {
  const availableSet = new Set(Array.from(inventoryNames, normalizeIngredientName));
  const normalizedSoon = new Set(Array.from(opts.soonNames ?? [], normalizeIngredientName));
  const totals = opts.inventoryQuantities ? buildQuantityTotals(opts.inventoryQuantities) : null;
  return recipes
    .filter((r) => !conflictsWithDiet(r, opts.diet) && !conflictsWithAllergies(r, opts.allergies))
    .map((recipe) => ({ recipe, match: matchRecipePrepared(recipe, availableSet, normalizedSoon, totals) }))
    .sort(
      (a, b) =>
        a.match.missingCount - b.match.missingCount ||
        b.match.usesSoon - a.match.usesSoon ||
        b.match.matchPercent - a.match.matchPercent ||
        Number(matchesPreferredCuisine(b.recipe, opts.preferredCuisines)) - Number(matchesPreferredCuisine(a.recipe, opts.preferredCuisines)) ||
        b.recipe.rating - a.recipe.rating,
    )
    .slice(0, opts.limit ?? 10);
}

export type RecipeGroupKey =
  | 'allAvailable'
  | 'almostThere'
  | 'useSoon'
  | 'quick'
  | 'breakfast'
  | 'lunch'
  | 'dinner'
  | 'snacks'
  | 'indian'
  | 'healthy';

export const RECIPE_GROUP_LABELS: Record<RecipeGroupKey, { title: string; subtitle: string }> = {
  allAvailable: { title: 'All ingredients available', subtitle: 'Cook right now with what you have' },
  almostThere: { title: 'Almost there', subtitle: 'One or two ingredients away' },
  useSoon: { title: 'Use soon ingredients', subtitle: 'Recipes that make the most of expiring food' },
  quick: { title: 'Quick meals', subtitle: 'Ready in 20 minutes or less' },
  breakfast: { title: 'Breakfast', subtitle: 'Start the day warm' },
  lunch: { title: 'Lunch', subtitle: 'Midday favourites' },
  dinner: { title: 'Dinner', subtitle: 'Slow down with something good' },
  snacks: { title: 'Snacks', subtitle: 'Small plates and chai-time bites' },
  indian: { title: 'Indian recipes', subtitle: 'From the subcontinent' },
  healthy: { title: 'Healthy meals', subtitle: 'Lighter, wholesome picks' },
};

export function groupRecipes(
  recipes: Recipe[],
  inventoryNames: Iterable<string>,
  opts: { diet: Diet | null; allergies: Allergy[]; soonNames?: Set<string>; inventoryQuantities?: Iterable<InventoryQuantity> },
): Array<{ key: RecipeGroupKey; recipes: Array<{ recipe: Recipe; match: RecipeMatch }> }> {
  const availableSet = new Set(Array.from(inventoryNames, normalizeIngredientName));
  const normalizedSoon = new Set(Array.from(opts.soonNames ?? [], normalizeIngredientName));
  const totals = opts.inventoryQuantities ? buildQuantityTotals(opts.inventoryQuantities) : null;
  const eligible = recipes.filter((r) => !conflictsWithDiet(r, opts.diet) && !conflictsWithAllergies(r, opts.allergies));
  const withMatch = eligible.map((recipe) => ({ recipe, match: matchRecipePrepared(recipe, availableSet, normalizedSoon, totals) }));

  const groups: Array<{ key: RecipeGroupKey; items: Array<{ recipe: Recipe; match: RecipeMatch }> }> = [
    { key: 'allAvailable', items: withMatch.filter((x) => x.match.missingCount === 0) },
    { key: 'almostThere', items: withMatch.filter((x) => x.match.missingCount > 0 && x.match.missingCount <= 2) },
    { key: 'useSoon', items: withMatch.filter((x) => x.match.usesSoon > 0) },
    { key: 'quick', items: withMatch.filter((x) => recipeTotalMinutes(x.recipe) <= 20) },
    { key: 'breakfast', items: withMatch.filter((x) => x.recipe.mealTypes.includes('breakfast')) },
    { key: 'lunch', items: withMatch.filter((x) => x.recipe.mealTypes.includes('lunch')) },
    { key: 'dinner', items: withMatch.filter((x) => x.recipe.mealTypes.includes('dinner')) },
    { key: 'snacks', items: withMatch.filter((x) => x.recipe.mealTypes.includes('snacks')) },
    { key: 'indian', items: withMatch.filter((x) => x.recipe.cuisine.includes('Indian')) },
    { key: 'healthy', items: withMatch.filter((x) => x.recipe.tags.some((t) => /healthy|low carb|gluten free|light/i.test(t))) },
  ];

  return groups.filter((g) => g.items.length > 0).map((g) => ({ key: g.key, recipes: g.items }));
}
