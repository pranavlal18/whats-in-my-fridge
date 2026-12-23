import { RECIPES } from '@/data/recipes';
import type { AppCategory } from './types';

/**
 * Best-effort category guess from an ingredient name.
 * Order matters: the first matching rule wins.
 */

const RULES: Array<{ category: AppCategory; pattern: RegExp }> = [
  { category: 'seafood', pattern: /(fish|prawn|shrimp|crab|sardine|salmon|tuna)/ },
  { category: 'meat', pattern: /(chicken|mutton|lamb|beef|pork|goat|keema)/ },
  { category: 'dairy', pattern: /(milk|curd|yogurt|yoghurt|paneer|butter|cheese|cream|ghee)/ },
  { category: 'bakery', pattern: /(bread|bun|cake|biscuit|croissant)/ },
  { category: 'beverages', pattern: /(juice|soda|tea|coffee|water|drink)/ },
  { category: 'leftovers', pattern: /(leftover)/ },
  { category: 'spices', pattern: /(salt|turmeric|chilli powder|chili powder|cumin|mustard|masala|oil|pepper|cardamom|cinnamon|clove|seeds|oregano|paprika|powder)/ },
  { category: 'grains', pattern: /(rice|flour|atta|poha|dosa|dal|lentil|semolina|rava|oats|pasta|noodle|sugar)/ },
  { category: 'fruits', pattern: /(apple|banana|orange|mango|grape|coconut|pineapple|papaya|watermelon|guava|lemon|lime|berr|fruit)/ },
  { category: 'vegetables', pattern: /(tomato|onion|potato|carrot|spinach|bean|capsicum|cucumber|chilli|chili|ginger|garlic|curry|coriander|peas|cabbage|cauliflower|pumpkin|brinjal|okra|radish|mushroom|beetroot|sprout)/ },
  { category: 'other', pattern: /(egg)/ },
];

export function guessCategory(name: string): AppCategory {
  const n = name.toLowerCase();
  for (const rule of RULES) {
    if (rule.pattern.test(n)) return rule.category;
  }
  return 'other';
}

function buildCatalog(): Array<{ name: string; category: AppCategory }> {
  const seen = new Map<string, AppCategory>();
  for (const recipe of RECIPES) {
    for (const ing of recipe.ingredients) {
      const key = ing.name.trim();
      if (!seen.has(key)) seen.set(key, guessCategory(key));
    }
  }
  const extras = [
    'Tomato', 'Onion', 'Potato', 'Carrot', 'Spinach', 'Beans', 'Capsicum', 'Cucumber',
    'Apple', 'Banana', 'Orange', 'Milk', 'Curd', 'Paneer', 'Butter', 'Eggs',
    'Rice', 'Bread', 'Green chillies', 'Coconut', 'Curry leaves', 'Dosa batter',
    'Wheat flour', 'Poha', 'Salt', 'Turmeric powder', 'Red chilli powder', 'Cumin seeds',
    'Mustard seeds', 'Garam masala', 'Cooking oil', 'Ginger', 'Garlic', 'Coriander',
  ];
  for (const name of extras) {
    if (!seen.has(name)) seen.set(name, guessCategory(name));
  }
  return Array.from(seen, ([name, category]) => ({ name, category })).sort((a, b) => a.name.localeCompare(b.name));
}

export const INGREDIENT_CATALOG = buildCatalog();

export function suggestIngredients(query: string, limit = 6): Array<{ name: string; category: AppCategory }> {
  const q = query.trim().toLowerCase();
  if (q.length < 1) return [];
  return INGREDIENT_CATALOG.filter((item) => item.name.toLowerCase().includes(q)).slice(0, limit);
}
