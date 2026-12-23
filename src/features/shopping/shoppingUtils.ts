import type { AppCategory } from '../inventory/types';
import type { ShoppingGroup } from '@/store/appStore';

export const SHOPPING_GROUPS: Array<{ key: ShoppingGroup; label: string }> = [
  { key: 'produce', label: 'Vegetables and fruits' },
  { key: 'dairy', label: 'Dairy' },
  { key: 'meat', label: 'Meat and seafood' },
  { key: 'grains', label: 'Grains and staples' },
  { key: 'other', label: 'Other' },
];

export function groupForCategory(category: AppCategory): ShoppingGroup {
  switch (category) {
    case 'vegetables':
    case 'fruits':
      return 'produce';
    case 'dairy':
      return 'dairy';
    case 'meat':
    case 'seafood':
      return 'meat';
    case 'grains':
    case 'spices':
    case 'bakery':
      return 'grains';
    default:
      return 'other';
  }
}

/** Best-effort group from a free-text item name (used when adding manually). */
export function groupForName(name: string): ShoppingGroup {
  const n = name.toLowerCase();
  if (/(tomato|onion|potato|carrot|spinach|bean|capsicum|cucumber|apple|banana|orange|coconut|chilli|coriander|curry|ginger|garlic|lemon)/.test(n)) return 'produce';
  if (/(milk|curd|paneer|butter|cheese|ghee|cream|egg)/.test(n)) return 'dairy';
  if (/(chicken|mutton|fish|prawn|egg meat)/.test(n)) return 'meat';
  if (/(rice|flour|poha|dosa|bread|masala|salt|oil|seed|dal)/.test(n)) return 'grains';
  return 'other';
}

export type AggregatedItem = { name: string; quantity: number; unit: string; recipeIds: string[] };

/**
 * Merge missing-ingredient entries from several recipes into one list:
 * same name + same unit is summed once, never duplicated.
 */
export function aggregateMissingItems(entries: Array<{ name: string; quantity: number; unit: string; recipeId: string }>): AggregatedItem[] {
  const map = new Map<string, AggregatedItem>();
  for (const entry of entries) {
    const key = `${entry.name.trim().toLowerCase()}|${entry.unit}`;
    const existing = map.get(key);
    if (existing) {
      existing.quantity = Math.round((existing.quantity + entry.quantity) * 100) / 100;
      if (!existing.recipeIds.includes(entry.recipeId)) existing.recipeIds.push(entry.recipeId);
    } else {
      map.set(key, {
        name: entry.name.trim(),
        quantity: entry.quantity,
        unit: entry.unit,
        recipeIds: [entry.recipeId],
      });
    }
  }
  return Array.from(map.values());
}

/** Demo price per unit used only for the clearly-labelled estimate. */
const DEMO_PRICE: Record<string, number> = {
  kg: 60,
  g: 0.12,
  litre: 65,
  ml: 0.08,
  pieces: 12,
  packets: 35,
  containers: 45,
  cup: 15,
  tbsp: 5,
  tsp: 3,
  'to taste': 2,
  sprig: 3,
  handful: 5,
  cloves: 2,
  inch: 4,
  slices: 8,
  'cups cooked': 18,
  'cup grated': 25,
  pcs: 12,
};

export function demoPriceFor(quantity: number, unit: string): number {
  const price = DEMO_PRICE[unit] ?? 20;
  return Math.max(1, Math.round(quantity * price));
}
