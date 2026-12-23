import type { IngredientRecord } from '../../domain/types';

/**
 * App-facing inventory types.
 *
 * `AppIngredient` extends the Milestone 3 domain record instead of replacing
 * it: everything the 3D refrigerator needs is still present, and the extra
 * fields only describe the mobile experience (human category, storage zone,
 * notes, timestamps). The protected domain code is never modified.
 */

export type AppCategory =
  | 'vegetables'
  | 'fruits'
  | 'dairy'
  | 'meat'
  | 'seafood'
  | 'grains'
  | 'spices'
  | 'bakery'
  | 'beverages'
  | 'leftovers'
  | 'other';

export type StorageZone = 'fridge' | 'freezer' | 'pantry';

export type AppIngredient = IngredientRecord & {
  /** Human-facing category used across the app UI. */
  appCategory: AppCategory;
  /** Where the user says it lives. */
  zone: StorageZone;
  notes?: string;
  /** Full ISO timestamp. */
  addedAt: string;
  /** Full ISO timestamp. */
  updatedAt: string;
};

export type NewIngredientInput = {
  name: string;
  appCategory: AppCategory;
  quantity: number;
  unit: string;
  zone: StorageZone;
  purchaseDate?: string;
  expiryDate?: string;
  notes?: string;
};

export type ExpiryStatus = 'none' | 'expired' | 'urgent' | 'soon' | 'fresh';

export const APP_CATEGORIES: AppCategory[] = [
  'vegetables',
  'fruits',
  'dairy',
  'meat',
  'seafood',
  'grains',
  'spices',
  'bakery',
  'beverages',
  'leftovers',
  'other',
];

export const UNITS = ['kg', 'g', 'litre', 'ml', 'pieces', 'packets', 'containers'] as const;
export type Unit = (typeof UNITS)[number];
