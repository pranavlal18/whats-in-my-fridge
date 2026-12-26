import { addDaysIso, createAppIngredient } from '../adapters/inventoryAdapter';
import type { AppCategory, AppIngredient, StorageZone } from '../features/inventory/types';

/**
 * Realistic Indian household starter inventory.
 * Expiry offsets are relative to "today" so the Use Soon experience is
 * always populated on first launch. Quantity and dates are illustrative
 * demo data, not food-safety guidance.
 */

type SeedSpec = {
  name: string;
  category: AppCategory;
  quantity: number;
  unit: string;
  zone: StorageZone;
  expiresInDays?: number;
  purchasedDaysAgo?: number;
  notes?: string;
};

const SPECS: SeedSpec[] = [
  // Vegetables
  { name: 'Tomato', category: 'vegetables', quantity: 500, unit: 'g', zone: 'fridge', expiresInDays: 3, purchasedDaysAgo: 2 },
  { name: 'Onion', category: 'vegetables', quantity: 1, unit: 'kg', zone: 'pantry', purchasedDaysAgo: 6 },
  { name: 'Potato', category: 'vegetables', quantity: 1, unit: 'kg', zone: 'pantry', purchasedDaysAgo: 8 },
  { name: 'Carrot', category: 'vegetables', quantity: 250, unit: 'g', zone: 'fridge', expiresInDays: 6, purchasedDaysAgo: 2 },
  { name: 'Spinach', category: 'vegetables', quantity: 1, unit: 'packets', zone: 'fridge', expiresInDays: 1, purchasedDaysAgo: 2 },
  { name: 'Beans', category: 'vegetables', quantity: 250, unit: 'g', zone: 'fridge', expiresInDays: 4, purchasedDaysAgo: 2 },
  { name: 'Capsicum', category: 'vegetables', quantity: 3, unit: 'pieces', zone: 'fridge', expiresInDays: 5, purchasedDaysAgo: 1 },
  { name: 'Cucumber', category: 'vegetables', quantity: 2, unit: 'pieces', zone: 'fridge', expiresInDays: 4, purchasedDaysAgo: 1 },
  // Fruits
  { name: 'Apple', category: 'fruits', quantity: 4, unit: 'pieces', zone: 'fridge', expiresInDays: 10, purchasedDaysAgo: 2 },
  { name: 'Banana', category: 'fruits', quantity: 6, unit: 'pieces', zone: 'pantry', expiresInDays: 2, purchasedDaysAgo: 3 },
  { name: 'Orange', category: 'fruits', quantity: 3, unit: 'pieces', zone: 'fridge', expiresInDays: 7, purchasedDaysAgo: 1 },
  // Dairy
  { name: 'Milk', category: 'dairy', quantity: 1, unit: 'litre', zone: 'fridge', expiresInDays: 2, purchasedDaysAgo: 1 },
  { name: 'Curd', category: 'dairy', quantity: 500, unit: 'g', zone: 'fridge', expiresInDays: 4, purchasedDaysAgo: 1 },
  { name: 'Paneer', category: 'dairy', quantity: 200, unit: 'g', zone: 'fridge', expiresInDays: 3, purchasedDaysAgo: 1 },
  { name: 'Butter', category: 'dairy', quantity: 100, unit: 'g', zone: 'fridge', expiresInDays: 20, purchasedDaysAgo: 5 },
  // Beverages & condiments (door racks)
  { name: 'Orange juice', category: 'beverages', quantity: 1, unit: 'litre', zone: 'fridge', expiresInDays: 5, purchasedDaysAgo: 1 },
  { name: 'Tomato ketchup', category: 'beverages', quantity: 1, unit: 'bottles', zone: 'fridge', expiresInDays: 60, purchasedDaysAgo: 10 },
  // Freezer
  { name: 'Frozen peas', category: 'other', quantity: 500, unit: 'g', zone: 'freezer', expiresInDays: 90, purchasedDaysAgo: 7 },
  { name: 'Ice cream', category: 'other', quantity: 1, unit: 'tub', zone: 'freezer', expiresInDays: 60, purchasedDaysAgo: 4 },
  { name: 'Frozen paratha', category: 'bakery', quantity: 1, unit: 'packets', zone: 'freezer', expiresInDays: 45, purchasedDaysAgo: 5 },
  // Other / staples
  { name: 'Eggs', category: 'other', quantity: 6, unit: 'pieces', zone: 'fridge', expiresInDays: 12, purchasedDaysAgo: 2 },
  { name: 'Rice', category: 'grains', quantity: 5, unit: 'kg', zone: 'pantry', purchasedDaysAgo: 20 },
  { name: 'Bread', category: 'bakery', quantity: 1, unit: 'packets', zone: 'pantry', expiresInDays: 2, purchasedDaysAgo: 2 },
  { name: 'Green chillies', category: 'vegetables', quantity: 50, unit: 'g', zone: 'fridge', expiresInDays: 5, purchasedDaysAgo: 1 },
  { name: 'Coconut', category: 'fruits', quantity: 1, unit: 'pieces', zone: 'fridge', expiresInDays: 6, purchasedDaysAgo: 1 },
  { name: 'Curry leaves', category: 'vegetables', quantity: 1, unit: 'packets', zone: 'fridge', expiresInDays: 2, purchasedDaysAgo: 2 },
  { name: 'Dosa batter', category: 'other', quantity: 500, unit: 'g', zone: 'fridge', expiresInDays: 2, purchasedDaysAgo: 1 },
  { name: 'Coriander', category: 'vegetables', quantity: 1, unit: 'packets', zone: 'fridge', expiresInDays: 2, purchasedDaysAgo: 2 },
  { name: 'Ginger', category: 'vegetables', quantity: 100, unit: 'g', zone: 'fridge', expiresInDays: 14, purchasedDaysAgo: 4 },
  { name: 'Garlic', category: 'vegetables', quantity: 1, unit: 'packets', zone: 'pantry', purchasedDaysAgo: 10 },
  { name: 'Wheat flour', category: 'grains', quantity: 2, unit: 'kg', zone: 'pantry', purchasedDaysAgo: 15 },
  { name: 'Poha', category: 'grains', quantity: 500, unit: 'g', zone: 'pantry', purchasedDaysAgo: 30 },
  // Spices & oils
  { name: 'Salt', category: 'spices', quantity: 1, unit: 'kg', zone: 'pantry', purchasedDaysAgo: 60 },
  { name: 'Turmeric powder', category: 'spices', quantity: 100, unit: 'g', zone: 'pantry', purchasedDaysAgo: 45 },
  { name: 'Red chilli powder', category: 'spices', quantity: 100, unit: 'g', zone: 'pantry', purchasedDaysAgo: 45 },
  { name: 'Cumin seeds', category: 'spices', quantity: 100, unit: 'g', zone: 'pantry', purchasedDaysAgo: 40 },
  { name: 'Mustard seeds', category: 'spices', quantity: 100, unit: 'g', zone: 'pantry', purchasedDaysAgo: 40 },
  { name: 'Garam masala', category: 'spices', quantity: 50, unit: 'g', zone: 'pantry', purchasedDaysAgo: 30 },
  { name: 'Cooking oil', category: 'spices', quantity: 1, unit: 'litre', zone: 'pantry', purchasedDaysAgo: 12 },
];

export function seedInventory(): AppIngredient[] {
  return SPECS.map((spec) =>
    createAppIngredient({
      name: spec.name,
      appCategory: spec.category,
      quantity: spec.quantity,
      unit: spec.unit,
      zone: spec.zone,
      purchaseDate: spec.purchasedDaysAgo !== undefined ? addDaysIso(-spec.purchasedDaysAgo) : undefined,
      expiryDate: spec.expiresInDays !== undefined ? addDaysIso(spec.expiresInDays) : undefined,
      notes: spec.notes,
    }),
  );
}
