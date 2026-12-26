import { CATEGORY_MODELS, FALLBACK_MODEL } from '../domain/FoodRegistry';
import type { IngredientRecord, VisualCategory } from '../domain/types';
import { foodTints, type FoodTint } from '../theme/colors';
import type { AppCategory, AppIngredient, ExpiryStatus, NewIngredientInput, StorageZone } from '../features/inventory/types';

/**
 * Adapter between the app-facing inventory and the protected Milestone 3
 * domain. The domain stays read-only: we translate in both directions here.
 */

export type CategoryMeta = {
  label: string;
  visual: VisualCategory;
  tint: FoodTint;
  defaultZone: StorageZone;
};

export const CATEGORY_META: Record<AppCategory, CategoryMeta> = {
  vegetables: { label: 'Vegetables', visual: 'vegetables', tint: foodTints.vegetables, defaultZone: 'fridge' },
  fruits: { label: 'Fruits', visual: 'fruits', tint: foodTints.fruits, defaultZone: 'fridge' },
  dairy: { label: 'Dairy', visual: 'dairy', tint: foodTints.dairy, defaultZone: 'fridge' },
  meat: { label: 'Meat', visual: 'meat', tint: foodTints.meat, defaultZone: 'freezer' },
  seafood: { label: 'Seafood', visual: 'seafood', tint: foodTints.seafood, defaultZone: 'freezer' },
  grains: { label: 'Grains', visual: 'packaged', tint: foodTints.grains, defaultZone: 'pantry' },
  spices: { label: 'Spices', visual: 'packaged', tint: foodTints.spices, defaultZone: 'pantry' },
  bakery: { label: 'Bakery', visual: 'packaged', tint: foodTints.bakery, defaultZone: 'pantry' },
  beverages: { label: 'Beverages', visual: 'liquids', tint: foodTints.beverages, defaultZone: 'fridge' },
  leftovers: { label: 'Leftovers', visual: 'leftovers', tint: foodTints.leftovers, defaultZone: 'fridge' },
  other: { label: 'Other', visual: 'general', tint: foodTints.other, defaultZone: 'pantry' },
};

export const ZONE_LABELS: Record<StorageZone, string> = {
  fridge: 'Fridge',
  freezer: 'Freezer',
  pantry: 'Pantry',
};

/** Ingredient names that deserve a more specific visual than their category. */
const VISUAL_OVERRIDES: Array<{ match: RegExp; visual: VisualCategory }> = [
  { match: /\b(frozen|ice cream|kulfi|paratha|nugget)\b/i, visual: 'frozen' },
  { match: /\begg/i, visual: 'eggs' },
  { match: /\b(milk|curd|yogurt|butter|paneer|cheese|cream|ghee)\b/i, visual: 'dairy' },
  { match: /\b(oil|sauce|ketchup|juice|water|soda|coffee|tea|drink)\b/i, visual: 'liquids' },
];

export function visualCategoryFor(appCategory: AppCategory, name = ''): VisualCategory {
  for (const override of VISUAL_OVERRIDES) {
    if (override.match.test(name)) return override.visual;
  }
  return CATEGORY_META[appCategory].visual;
}

/** Preferred compartment for a zone/category pair (a wish - the engine decides placement). */
export function compartmentFor(zone: StorageZone, appCategory: AppCategory, name = ''): string {
  if (zone === 'freezer') return 'freezer';
  const lower = name.toLowerCase();
  if (zone === 'pantry') {
    switch (appCategory) {
      case 'spices':
        return 'door-rack-left-2';
      case 'grains':
        return 'shelf-lower';
      case 'beverages':
        return 'door-rack-right-1';
      default:
        return 'shelf-middle';
    }
  }
  if (appCategory === 'beverages' || /\b(sauce|ketchup|juice|water|soda|drink|oil)\b/.test(lower)) {
    return /\b(sauce|ketchup)\b/.test(lower) ? 'door-rack-right-2' : 'door-rack-right-1';
  }
  if (appCategory === 'dairy') {
    if (/\b(butter|cheese|paneer)\b/.test(lower)) return 'door-rack-left-1';
    if (/\byogurt|yoghurt\b/.test(lower)) return 'door-rack-left-2';
    return 'shelf-upper';
  }
  switch (appCategory) {
    case 'vegetables':
    case 'fruits':
      return 'vegetable-drawer';
    case 'leftovers':
    case 'bakery':
      return 'shelf-middle';
    default:
      return 'shelf-middle';
  }
}

let idCounter = 0;

export function makeIngredientId(): string {
  idCounter += 1;
  return `ing-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

/** Build a complete domain-compatible record from a simple form input. */
export function createAppIngredient(input: NewIngredientInput): AppIngredient {
  const visualCategory = visualCategoryFor(input.appCategory, input.name);
  const now = new Date().toISOString();
  return {
    id: makeIngredientId(),
    name: input.name.trim(),
    category: visualCategory,
    quantity: input.quantity,
    unit: input.unit,
    storageLocation: compartmentFor(input.zone, input.appCategory, input.name),
    purchaseDate: input.purchaseDate,
    expiryDate: input.expiryDate,
    visual: {
      categoryModel: CATEGORY_MODELS[visualCategory],
      fallbackType: FALLBACK_MODEL,
    },
    appCategory: input.appCategory,
    zone: input.zone,
    notes: input.notes?.trim() || undefined,
    addedAt: now,
    updatedAt: now,
  };
}

/** Strip app-only fields to hand a pure domain record to the 3D stack. */
export function toDomainRecord(record: AppIngredient): IngredientRecord {
  const { appCategory: _appCategory, zone: _zone, notes: _notes, addedAt: _addedAt, updatedAt: _updatedAt, ...domain } = record;
  return domain;
}

export function toAppIngredient(record: IngredientRecord, extra: Partial<Pick<AppIngredient, 'appCategory' | 'zone' | 'notes'>> = {}): AppIngredient {
  const appCategory = extra.appCategory ?? appCategoryFromVisual(record.category);
  return {
    ...record,
    appCategory,
    zone: extra.zone ?? CATEGORY_META[appCategory].defaultZone,
    notes: extra.notes,
    addedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function appCategoryFromVisual(visual: VisualCategory): AppCategory {
  switch (visual) {
    case 'vegetables':
      return 'vegetables';
    case 'fruits':
      return 'fruits';
    case 'dairy':
      return 'dairy';
    case 'eggs':
      return 'dairy';
    case 'meat':
      return 'meat';
    case 'seafood':
      return 'seafood';
    case 'liquids':
      return 'beverages';
    case 'leftovers':
      return 'leftovers';
    case 'packaged':
      return 'grains';
    case 'frozen':
      return 'other';
    default:
      return 'other';
  }
}

// ---------------------------------------------------------------------------
// Dates & expiry
// ---------------------------------------------------------------------------

/** Local calendar date as YYYY-MM-DD. */
export function todayIso(): string {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDaysIso(days: number, from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Whole calendar days until the given date (negative when past). */
export function daysUntil(dateIso?: string): number | null {
  if (!dateIso) return null;
  const target = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** Strict YYYY-MM-DD validation (rejects impossible dates like 2026-02-31). */
export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** Empty dates are allowed; non-empty dates must be real calendar dates. */
export function isUsableDateString(value?: string): boolean {
  return !value || isValidDateString(value);
}

/** True when both dates are valid and expiry is before purchase. */
export function datesOutOfOrder(purchaseDate?: string, expiryDate?: string): boolean {
  if (!purchaseDate || !expiryDate) return false;
  if (!isValidDateString(purchaseDate) || !isValidDateString(expiryDate)) return false;
  return expiryDate < purchaseDate;
}

export function expiryStatus(days: number | null): ExpiryStatus {
  if (days === null) return 'none';
  if (days < 0) return 'expired';
  if (days <= 1) return 'urgent';
  if (days <= 3) return 'soon';
  return 'fresh';
}

export function humanizeDays(days: number | null): string {
  if (days === null) return 'No date set';
  if (days < -1) return `${Math.abs(days)} days past date`;
  if (days === -1) return '1 day past date';
  if (days === 0) return 'Use today';
  if (days === 1) return 'Use tomorrow';
  return `${days} days left`;
}

// ---------------------------------------------------------------------------
// Name matching
// ---------------------------------------------------------------------------

/** Canonical form used to match inventory against recipe ingredients. */
export function normalizeIngredientName(name: string): string {
  let n = name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const aliases: Record<string, string> = {
    tomatoes: 'tomato',
    potatoes: 'potato',
    onions: 'onion',
    'green chillies': 'green chilli',
    'green chili': 'green chilli',
    chillies: 'chilli',
    'curry leaves': 'curry leaf',
    'coriander leaves': 'coriander',
    'coriander leaf': 'coriander',
    'cilantro': 'coriander',
    'yogurt': 'curd',
    'yoghurt': 'curd',
    'dahi': 'curd',
    'atta': 'wheat flour',
    'whole wheat flour': 'wheat flour',
    'cooking oil': 'oil',
    'sunflower oil': 'oil',
    'mustard oil': 'oil',
    'ghee': 'ghee',
    'eggs': 'egg',
    'capsicums': 'capsicum',
    'bell pepper': 'capsicum',
    'brinjal': 'eggplant',
    'aubergine': 'eggplant',
    'coconut milk': 'coconut',
    'dosa batter': 'dosa batter',
    'rice flour': 'rice',
    'basmati rice': 'rice',
    'poha': 'flattened rice',
    'beaten rice': 'flattened rice',
  };
  if (aliases[n]) return aliases[n];
  if (n.endsWith('s') && !n.endsWith('ss')) n = n.slice(0, -1);
  return aliases[n] ?? n;
}
