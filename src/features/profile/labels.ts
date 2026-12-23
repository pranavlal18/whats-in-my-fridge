import type { Allergy, Cuisine, Diet } from '@/store/appStore';

export const DIET_OPTIONS: Array<{ value: Diet; label: string; hint: string }> = [
  { value: 'vegetarian', label: 'Vegetarian', hint: 'No meat, fish or eggs' },
  { value: 'non-vegetarian', label: 'Non-vegetarian', hint: 'Everything on the table' },
  { value: 'eggetarian', label: 'Eggetarian', hint: 'Vegetarian plus eggs' },
  { value: 'vegan', label: 'Vegan', hint: 'No animal products at all' },
];

export const ALLERGY_OPTIONS: Array<{ value: Allergy; label: string }> = [
  { value: 'dairy', label: 'Dairy' },
  { value: 'nuts', label: 'Nuts' },
  { value: 'gluten', label: 'Gluten' },
  { value: 'seafood', label: 'Seafood' },
  { value: 'soy', label: 'Soy' },
  { value: 'other', label: 'Other' },
];

export const CUISINE_OPTIONS: Array<{ value: Cuisine; label: string }> = [
  { value: 'indian', label: 'Indian' },
  { value: 'south-indian', label: 'South Indian' },
  { value: 'north-indian', label: 'North Indian' },
  { value: 'continental', label: 'Continental' },
  { value: 'asian', label: 'Asian' },
  { value: 'other', label: 'Other' },
];

export const DIET_LABEL: Record<Diet, string> = {
  vegetarian: 'Vegetarian',
  'non-vegetarian': 'Non-vegetarian',
  eggetarian: 'Eggetarian',
  vegan: 'Vegan',
};

export const ALLERGY_LABEL: Record<Allergy, string> = {
  dairy: 'Dairy',
  nuts: 'Nuts',
  gluten: 'Gluten',
  seafood: 'Seafood',
  soy: 'Soy',
  other: 'Other',
};

export const CUISINE_LABEL: Record<Cuisine, string> = {
  indian: 'Indian',
  'south-indian': 'South Indian',
  'north-indian': 'North Indian',
  continental: 'Continental',
  asian: 'Asian',
  other: 'Other',
};
