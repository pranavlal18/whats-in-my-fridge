import { CATEGORY_MODELS, FALLBACK_MODEL } from './FoodRegistry';
import type { IngredientRecord, VisualCategory, Vec3 } from './types';

let seq = 0;
function ingredient(
  name: string,
  category: VisualCategory,
  quantity: number,
  unit: string,
  storageLocation: string,
  extra: Partial<IngredientRecord> = {},
): IngredientRecord {
  seq += 1;
  return {
    id: `ing-${String(seq).padStart(3, '0')}`,
    name,
    category,
    quantity,
    unit,
    storageLocation,
    visual: { categoryModel: CATEGORY_MODELS[category], fallbackType: FALLBACK_MODEL },
    ...extra,
  };
}

const cm3 = (w: number, h: number, d: number): Vec3 => [w * 0.005, h * 0.005, d * 0.005];

function scenarioA(): IngredientRecord[] {
  seq = 0;
  return [
    ingredient('Whole Milk', 'dairy', 1, 'L', 'shelf-upper', { expiryDate: '2026-12-29', packageDimensions: cm3(8, 24, 8) }),
    ingredient('Eggs', 'eggs', 12, 'pcs', 'shelf-middle', { expiryDate: '2027-01-08' }),
    ingredient('Tomatoes', 'vegetables', 0.5, 'kg', 'vegetable-drawer', { expiryDate: '2026-12-28' }),
    ingredient('Carrots', 'vegetables', 0.3, 'kg', 'vegetable-drawer'),
    ingredient('Apples', 'fruits', 4, 'pcs', 'vegetable-drawer'),
    ingredient('Paneer', 'dairy', 200, 'g', 'shelf-lower', { expiryDate: '2026-12-27' }),
    ingredient('Spinach', 'vegetables', 1, 'bunch', 'vegetable-drawer', { expiryDate: '2026-12-26' }),
  ];
}

function scenarioB(): IngredientRecord[] {
  seq = 100;
  return [
    ingredient('Fresh Fish', 'seafood', 1, 'kg', 'freezer'),
    ingredient('Sardines', 'seafood', 1, 'can', 'shelf-middle'),
    ingredient('Crab', 'seafood', 1, 'pcs', 'freezer'),
    ingredient("Grandma's Secret Jar", 'general', 1, 'jar', 'shelf-middle', {
      visual: { modelKey: 'jar', categoryModel: CATEGORY_MODELS.general, fallbackType: FALLBACK_MODEL },
    }),
  ];
}

function scenarioC(): IngredientRecord[] {
  seq = 200;
  return [
    ingredient('Milk', 'dairy', 2, 'L', 'shelf-upper', { packageDimensions: cm3(10, 24, 10) }),
    ingredient('Orange Juice', 'liquids', 1, 'L', 'shelf-upper', { packageDimensions: cm3(9, 22, 9) }),
    ingredient('Fish Fillets', 'seafood', 2, 'kg', 'freezer'),
    ingredient('Chicken', 'meat', 1, 'kg', 'freezer'),
    ingredient('Tomatoes', 'vegetables', 2, 'kg', 'vegetable-drawer'),
    ingredient('Potatoes', 'vegetables', 2, 'kg', 'vegetable-drawer'),
    ingredient('Apples', 'fruits', 1, 'kg', 'vegetable-drawer'),
    ingredient('Yogurt', 'dairy', 4, 'pcs', 'shelf-middle'),
    ingredient('Cheese', 'dairy', 400, 'g', 'shelf-middle'),
    ingredient('Butter', 'dairy', 250, 'g', 'door-rack-right-1'),
    ingredient('Eggs', 'eggs', 24, 'pcs', 'shelf-lower'),
    ingredient('Leftover Curry', 'leftovers', 1, 'container', 'shelf-lower', { packageDimensions: cm3(14, 7, 10) }),
    ingredient('Leftover Rice', 'leftovers', 1, 'container', 'shelf-lower', { packageDimensions: cm3(12, 6, 9) }),
    ingredient('Rice', 'packaged', 5, 'kg', 'shelf-lower', { packageDimensions: cm3(16, 20, 11) }),
    ingredient('Flour', 'packaged', 2, 'kg', 'shelf-lower', { packageDimensions: cm3(12, 18, 9) }),
    ingredient('Soy Sauce', 'liquids', 1, 'bottle', 'door-rack-left-1'),
    ingredient('Hot Sauce', 'liquids', 1, 'bottle', 'door-rack-left-1'),
    ingredient('Ketchup', 'liquids', 1, 'bottle', 'door-rack-right-2'),
    ingredient('Frozen Peas', 'frozen', 1, 'bag', 'freezer'),
    ingredient('Ice Cream', 'frozen', 1, 'tub', 'freezer', { packageDimensions: cm3(14, 10, 10) }),
    ingredient('Paneer', 'dairy', 500, 'g', 'shelf-middle', { packageDimensions: cm3(12, 8, 10) }),
    ingredient('Spinach', 'vegetables', 2, 'bunch', 'vegetable-drawer'),
    // Large storage containers and bulk goods - these compete for real space
    ingredient('Watermelon', 'fruits', 1, 'pcs', 'shelf-upper', { packageDimensions: cm3(30, 26, 26) }),
    ingredient('Milk Crate', 'dairy', 6, 'L', 'shelf-upper', { packageDimensions: cm3(30, 26, 20) }),
    ingredient('Party Cake Box', 'packaged', 1, 'box', 'shelf-lower', { packageDimensions: cm3(30, 16, 24) }),
    ingredient('Soda Crate', 'liquids', 12, 'cans', 'shelf-lower', { packageDimensions: cm3(28, 18, 22) }),
    ingredient('Pickle Jar 2L', 'liquids', 2, 'L', 'shelf-upper', { packageDimensions: cm3(12, 26, 12) }),
    ingredient('Large Yogurt Tub', 'dairy', 1, 'kg', 'shelf-middle', { packageDimensions: cm3(18, 14, 18) }),
    ingredient('Juice Multi-pack', 'liquids', 6, 'pcs', 'shelf-upper', { packageDimensions: cm3(18, 20, 12) }),
    ingredient('Pot of Soup', 'leftovers', 2, 'L', 'shelf-lower', { packageDimensions: cm3(24, 18, 22) }),
    ingredient('Cabbage', 'vegetables', 1, 'pcs', 'vegetable-drawer', { packageDimensions: cm3(18, 14, 18) }),
    ingredient('Pumpkin', 'vegetables', 1, 'pcs', 'vegetable-drawer', { packageDimensions: cm3(26, 20, 24) }),
    ingredient('Melon', 'fruits', 1, 'pcs', 'vegetable-drawer', { packageDimensions: cm3(18, 16, 18) }),
    ingredient('Frozen Pizza Box', 'frozen', 1, 'box', 'freezer', { packageDimensions: cm3(20, 4, 20) }),
    ingredient('Ice Cream Tub', 'frozen', 1, 'tub', 'freezer', { packageDimensions: cm3(16, 10, 16) }),
    ingredient('Cheese Wheel', 'dairy', 1, 'pcs', 'shelf-middle', { packageDimensions: cm3(16, 8, 16) }),
    // A family's worth of bulky goods - enough to truly overfill the fridge
    ...([
      ['Bulk Potatoes Sack', 'vegetables', cm3(26, 30, 22), 'bulk_sack'],
      ['Bulk Onions Sack', 'vegetables', cm3(26, 28, 22), 'bulk_sack'],
      ['Bulk Rice Bag', 'packaged', cm3(28, 34, 20), 'sealed_container'],
      ['Bulk Flour Bag', 'packaged', cm3(26, 32, 20), 'sealed_container'],
      ['Beer Crate', 'liquids', cm3(30, 24, 22), 'sealed_container'],
      ['Frozen Turkey', 'frozen', cm3(30, 22, 26)],
      ['Frozen Fish Box', 'frozen', cm3(28, 14, 24), 'seafood_container'],
      ['Frozen Dumplings Bag', 'frozen', cm3(24, 12, 20)],
      ['Frozen Berries Bag', 'frozen', cm3(20, 12, 18)],
      ['Frozen Meat Pack', 'meat', cm3(26, 12, 22), 'meat_package'],
      ['Big Juice Bottle', 'liquids', cm3(14, 30, 14), 'bottle'],
      ['Big Ketchup Bottle', 'liquids', cm3(12, 24, 12), 'bottle'],
      ['Party Platter', 'leftovers', cm3(28, 10, 24), 'food_container'],
      ['Soup Stockpot', 'leftovers', cm3(26, 20, 24), 'food_container'],
      ['Butter Tub XL', 'dairy', cm3(20, 12, 20), 'yogurt_container'],
      ['Condensed Milk Cans', 'dairy', cm3(18, 14, 14)],
    ] as Array<[string, VisualCategory, Vec3, string?]>).map(([name, category, dims, modelKey]) =>
      ingredient(name, category, 1, 'pack', 'freezer', {
        packageDimensions: dims,
        ...(modelKey
          ? { visual: { modelKey, categoryModel: CATEGORY_MODELS[category], fallbackType: FALLBACK_MODEL } }
          : {}),
      }),
    ),
  ];
}

function scenarioD(): IngredientRecord[] {
  seq = 300;
  return [
    ingredient('Tomatoes', 'vegetables', 20, 'pcs', 'vegetable-drawer'),
    ingredient('Tomatoes', 'vegetables', 3, 'pcs', 'shelf-middle', { packageDimensions: cm3(10, 6, 8) }),
    ingredient('Milk', 'dairy', 1, 'L', 'shelf-upper'),
    ingredient('Milk', 'dairy', 2, 'L', 'shelf-upper', { packageDimensions: cm3(10, 26, 10) }),
    ingredient('Yogurt', 'dairy', 1, 'cup', 'shelf-middle'),
    ingredient('Yogurt', 'dairy', 4, 'cups', 'shelf-middle'),
    ingredient('Eggs', 'eggs', 30, 'pcs', 'shelf-lower'),
  ];
}

export const DEMO_INVENTORY = {
  A: scenarioA,
  B: scenarioB,
  C: scenarioC,
  D: scenarioD,
} as const;

export type ScenarioKey = keyof typeof DEMO_INVENTORY;
