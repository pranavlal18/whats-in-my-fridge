/**
 * Pure-logic verification for the app experience.
 * Run with: npm run verify:app  (tsx scripts/verify-app-logic.ts)
 *
 * These are deliberate assertions over the logic that drives matching,
 * expiry urgency, shopping merges and planner weeks - no UI required.
 */

import { normalizeIngredientName, expiryStatus, daysUntil, humanizeDays, isValidDateString, isUsableDateString, datesOutOfOrder } from '../src/adapters/inventoryAdapter';
import {
  aggregateMissingItems,
  demoPriceFor,
} from '../src/features/shopping/shoppingUtils';
import {
  conflictsWithAllergies,
  conflictsWithDiet,
  matchRecipe,
  matchesPreferredCuisine,
  recipeTotalMinutes,
} from '../src/features/recipes/matching';
import { getRecipe, RECIPES } from '../src/data/recipes';
import { currentWeekKey, shiftWeek, weekKeyOf, mondayOf, dayDate } from '../src/features/planner/week';
import { timeAgo } from '../src/features/notifications/timeAgo';

let passed = 0;
let failed = 0;

function check(label: string, condition: boolean): void {
  if (condition) {
    passed += 1;
    console.log(`  ok  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}`);
  }
}

console.log('\nIngredient name normalization');
check('Tomatoes -> tomato', normalizeIngredientName('Tomatoes') === 'tomato');
check('Green chillies -> green chilli', normalizeIngredientName('Green chillies') === 'green chilli');
check('Eggs -> egg', normalizeIngredientName('Eggs') === 'egg');
check('Yogurt -> curd', normalizeIngredientName('Yogurt') === 'curd');
check('case and spacing collapse', normalizeIngredientName('  RED   Chilli Powder ') === normalizeIngredientName('red chilli powder'));

console.log('\nExpiry status');
check('-2 days is expired', expiryStatus(-2) === 'expired');
check('0 days is urgent', expiryStatus(0) === 'urgent');
check('2 days is soon', expiryStatus(2) === 'soon');
check('5 days is fresh', expiryStatus(5) === 'fresh');
check('no date is none', expiryStatus(null) === 'none');
check('invalid date parses to null', daysUntil('not-a-date') === null);
check('humanize today', humanizeDays(0) === 'Use today');
check('real leap date is valid', isValidDateString('2024-02-29'));
check('impossible calendar date is rejected', !isValidDateString('2026-02-31'));
check('empty date is usable', isUsableDateString(''));
check('expiry before purchase is out of order', datesOutOfOrder('2026-12-10', '2026-12-09'));
check('same-day expiry is in order', !datesOutOfOrder('2026-12-10', '2026-12-10'));

console.log('\nRecipe matching');
const fullKitchen = ['Paneer', 'Onion', 'Tomato', 'Green chilli', 'Turmeric powder', 'Cumin seeds', 'Cooking oil', 'Salt'];
const bhurji = getRecipe('paneer-bhurji')!;
const fullMatch = matchRecipe(bhurji, fullKitchen);
check('Paneer Bhurji fully matched', fullMatch.missingCount === 0 && fullMatch.matchPercent === 100);
const partial = matchRecipe(bhurji, ['Paneer', 'Onion']);
check('partial match counts missing', partial.missingCount === 6);
check('optional ingredients never counted missing', !partial.missing.some((i) => i.name === 'Coriander'));
const insufficientPaneer = matchRecipe(bhurji, ['Paneer'], new Set<string>(), [{ name: 'Paneer', quantity: 50, unit: 'g' }]);
check('insufficient quantity counts as missing', !insufficientPaneer.available.some((i) => i.name === 'Paneer'));
const sufficientPaneer = matchRecipe(bhurji, ['Paneer'], new Set<string>(), [{ name: 'Paneer', quantity: 250, unit: 'g' }]);
check('sufficient quantity counts as available', sufficientPaneer.available.some((i) => i.name === 'Paneer'));
const bananaSmoothie = getRecipe('banana-smoothie')!;
const lowMilk = matchRecipe(bananaSmoothie, ['Banana', 'Milk'], new Set<string>(), [
  { name: 'Banana', quantity: 1, unit: 'pieces' },
  { name: 'Milk', quantity: 200, unit: 'ml' },
]);
check('volume conversion marks low milk missing', lowMilk.missing.some((i) => i.name === 'Milk'));
const enoughMilk = matchRecipe(bananaSmoothie, ['Banana', 'Milk'], new Set<string>(), [
  { name: 'Banana', quantity: 1, unit: 'pieces' },
  { name: 'Milk', quantity: 1, unit: 'litre' },
]);
check('volume conversion accepts a litre of milk', !enoughMilk.missing.some((i) => i.name === 'Milk'));

console.log('\nDiet and allergy rules');
const eggCurry = getRecipe('egg-curry')!;
const friedRice = getRecipe('vegetable-fried-rice')!;
check('Egg Curry conflicts with vegetarian', conflictsWithDiet(eggCurry, 'vegetarian'));
check('Egg Curry allowed for eggetarian', !conflictsWithDiet(eggCurry, 'eggetarian'));
check('Eggplant does not falsely conflict with vegetarian', !conflictsWithDiet({ ...bhurji, ingredients: [{ name: 'Eggplant', quantity: 1, unit: 'pieces' }] }, 'vegetarian'));
check('raw capitalized soonNames still boost usesSoon', matchRecipe(bhurji, ['Paneer', 'Tomato'], new Set(['Paneer', 'Tomatoes'])).usesSoon === 2);
check('NaN quantity does not satisfy recipe requirement', !matchRecipe(bhurji, ['Paneer'], new Set<string>(), [{ name: 'Paneer', quantity: Number.NaN, unit: 'g' }]).available.some((i) => i.name === 'Paneer'));
check('Paneer Bhurji conflicts with vegan', conflictsWithDiet(bhurji, 'vegan'));
check('Paneer Bhurji triggers dairy allergy', conflictsWithAllergies(bhurji, ['dairy']));
check('Egg Curry does not trigger dairy allergy', !conflictsWithAllergies(eggCurry, ['dairy']));
check('Fried Rice triggers soy allergy', conflictsWithAllergies(friedRice, ['soy']));
check('non-vegetarian diet has no conflicts', RECIPES.every((r) => !conflictsWithDiet(r, 'non-vegetarian')));
const masalaDosa = getRecipe('masala-dosa')!;
check('South Indian preference matches Masala Dosa', matchesPreferredCuisine(masalaDosa, ['south-indian']));
check('North Indian preference does not match Masala Dosa', !matchesPreferredCuisine(masalaDosa, ['north-indian']));
check('Indian preference matches Paneer Bhurji', matchesPreferredCuisine(bhurji, ['indian']));

console.log('\nShopping aggregation');
const merged = aggregateMissingItems([
  { name: 'Onion', quantity: 1, unit: 'pcs', recipeId: 'a' },
  { name: 'onion', quantity: 2, unit: 'pcs', recipeId: 'b' },
  { name: 'Onion', quantity: 1, unit: 'pcs', recipeId: 'a' },
  { name: 'Onion', quantity: 100, unit: 'g', recipeId: 'c' },
]);
const onionPcs = merged.find((m) => m.name.toLowerCase() === 'onion' && m.unit === 'pcs');
check('same name+unit merged into one entry', merged.filter((m) => m.unit === 'pcs').length === 1);
check('quantities summed', onionPcs?.quantity === 4);
check('recipe ids deduplicated', onionPcs?.recipeIds.length === 2);
check('different unit kept separate', merged.some((m) => m.unit === 'g'));
check('demo price is positive', demoPriceFor(1, 'kg') > 0);

console.log('\nWeek helpers');
const monday = mondayOf(new Date('2026-12-23T12:00:00')); // Wednesday
check('Wednesday maps back to Monday', monday.getDate() === 21 && monday.getMonth() === 11);
const week = weekKeyOf(new Date('2026-12-23T12:00:00'));
check('week key is the Monday date', week === '2026-12-21');
check('shift forward one week', shiftWeek(week, 1) === '2026-12-28');
check('shift back one week', shiftWeek(week, -1) === '2026-12-14');
check('current week key is a Monday', mondayOf(new Date()).getDay() === 1);
check('dayDate offsets within week', dayDate(week, 6).getDate() === 27);

console.log('\nNotification time');
const now = new Date('2026-12-23T12:00:00');
check('just now', timeAgo(new Date(now.getTime() - 20_000).toISOString(), now) === 'Just now');
check('minutes', timeAgo(new Date(now.getTime() - 5 * 60_000).toISOString(), now) === '5m ago');
check('hours', timeAgo(new Date(now.getTime() - 3 * 3_600_000).toISOString(), now) === '3h ago');
check('yesterday', timeAgo(new Date(now.getTime() - 26 * 3_600_000).toISOString(), now) === 'Yesterday');

console.log('\nRecipe catalogue integrity');
check('all recipe ids unique', new Set(RECIPES.map((r) => r.id)).size === RECIPES.length);
check('every recipe has steps', RECIPES.every((r) => r.steps.length > 0));
check('every recipe has ingredients', RECIPES.every((r) => r.ingredients.length > 0));
check('totals are positive', RECIPES.every((r) => recipeTotalMinutes(r) > 0));
check('required sample recipes exist', ['paneer-bhurji', 'egg-curry', 'masala-dosa', 'tomato-rice', 'coconut-chutney'].every((id) => getRecipe(id) !== undefined));
check('current week key round-trips', weekKeyOf(new Date(`${currentWeekKey()}T10:00:00`)) === currentWeekKey());

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
