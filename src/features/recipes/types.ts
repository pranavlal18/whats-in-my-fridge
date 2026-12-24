import type { ImageSourcePropType } from 'react-native';
import type { AppCategory } from '../inventory/types';
import type { Diet, Allergy, Cuisine } from '@/store/appStore';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type CuisineTag = 'Indian' | 'South Indian' | 'North Indian' | 'Continental' | 'Asian';

export type RecipeIngredient = {
  name: string;
  quantity: number;
  unit: string;
  optional?: boolean;
};

export type RecipeStep = {
  title: string;
  instruction: string;
  tip?: string;
};

export type Recipe = {
  id: string;
  title: string;
  description: string;
  cuisine: CuisineTag;
  mealTypes: MealType[];
  difficulty: Difficulty;
  prepMin: number;
  cookMin: number;
  servings: number;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  tags: string[];
  /** Tint family used by the designed food-art fallback. */
  tint: AppCategory;
  /**
   * Optional locally bundled food photo. When present it replaces the
   * designed FoodPlate fallback in cards, details, and planner thumbnails.
   * Omit for the vector fallback; never use random remote URLs.
   */
  image?: ImageSourcePropType;
  /** Clearly-demo rating data. */
  rating: number;
  ratingCount: number;
};

export type RecipeFilters = {
  search: string;
  cuisine: CuisineTag | 'All';
  diet: DietFilter;
  time: TimeFilter;
  difficulty: Difficulty | 'All';
  mealType: MealType | 'All';
  onlyCookable: boolean;
};

export type DietFilter = 'All' | 'Vegetarian' | 'Vegan' | 'Eggetarian' | 'Non-veg';
export type TimeFilter = 'Any' | 'Under 15' | 'Under 30' | 'Under 45';

export type RecipeMatch = {
  available: RecipeIngredient[];
  missing: RecipeIngredient[];
  /** 0-100, share of required ingredients already in the fridge. */
  matchPercent: number;
  missingCount: number;
  /** How many matched ingredients are close to expiry. */
  usesSoon: number;
};

export type UserDiet = Diet | null;
export type UserAllergy = Allergy;
export type UserCuisine = Cuisine;
