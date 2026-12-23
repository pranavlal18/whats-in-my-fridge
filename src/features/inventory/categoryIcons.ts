import { Apple, Beef, Carrot, Croissant, CupSoda, Fish, Milk, Package, Soup, Wheat, CookingPot } from 'lucide-react-native';
import type { ComponentType } from 'react';
import type { AppCategory } from './types';

type IconComponent = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export const CATEGORY_ICONS: Record<AppCategory, IconComponent> = {
  vegetables: Carrot,
  fruits: Apple,
  dairy: Milk,
  meat: Beef,
  seafood: Fish,
  grains: Wheat,
  spices: CookingPot,
  bakery: Croissant,
  beverages: CupSoda,
  leftovers: Soup,
  other: Package,
};

export const STORAGE_ICONS: Record<string, IconComponent> = {
  fridge: Package,
  freezer: Package,
  pantry: Package,
};
