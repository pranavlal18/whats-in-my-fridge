/**
 * Design tokens - colour palette for What's in My Fridge?
 * Warm, premium, food-first. Forest green primary, sage secondary,
 * warm off-white canvas, orange accent.
 */

export const colors = {
  forest: '#245C45',
  forestDeep: '#1B4634',
  forestTint: '#EAF1EC',
  sage: '#A9C7AD',
  sageSoft: '#E4EDE5',
  background: '#F8F8F2',
  surface: '#FFFFFF',
  surfaceMuted: '#F2F2EA',
  surfaceSunken: '#ECECE2',
  orange: '#F2A65A',
  orangeSoft: '#FCEEDD',
  orangeDeep: '#C97B2E',
  red: '#E87979',
  redSoft: '#FBE7E7',
  redDeep: '#B54A4A',
  text: '#252A27',
  textSecondary: '#858B86',
  textTertiary: '#A6ABA6',
  border: '#E8E8DD',
  borderStrong: '#D6D6C9',
  white: '#FFFFFF',
  black: '#0F120F',
  overlay: 'rgba(18, 24, 20, 0.45)',
  overlaySoft: 'rgba(18, 24, 20, 0.16)',
} as const;

export type Palette = { [K in keyof typeof colors]: string };

/** Dark appearance - same semantic keys, deep green-tinted neutrals. */
export const darkColors: Palette = {
  forest: '#8FBC9C',
  forestDeep: '#A9C7AD',
  forestTint: '#22301F',
  sage: '#6F947A',
  sageSoft: '#26332A',
  background: '#111511',
  surface: '#1A201B',
  surfaceMuted: '#20261F',
  surfaceSunken: '#161B16',
  orange: '#F2A65A',
  orangeSoft: '#3A2E1E',
  orangeDeep: '#F7C08A',
  red: '#E87979',
  redSoft: '#352022',
  redDeep: '#F2A0A0',
  text: '#F1F3EC',
  textSecondary: '#A3AAA1',
  textTertiary: '#7C847B',
  border: '#2A322A',
  borderStrong: '#3A443A',
  white: '#FFFFFF',
  black: '#0F120F',
  overlay: 'rgba(0, 0, 0, 0.55)',
  overlaySoft: 'rgba(0, 0, 0, 0.28)',
};

/** Muted, editorial tints used by the designed food-art fallbacks. */
export type FoodTint = {
  base: string;
  soft: string;
  deep: string;
};

export const foodTints = {
  vegetables: { base: '#7FA37E', soft: '#EAF1E7', deep: '#3F6340' },
  fruits: { base: '#E8A05B', soft: '#FCF0E1', deep: '#A45F22' },
  dairy: { base: '#A9C7AD', soft: '#EFF5EF', deep: '#4E7255' },
  meat: { base: '#C97B6B', soft: '#F7E7E3', deep: '#8A4034' },
  seafood: { base: '#6F9CA8', soft: '#E8F1F3', deep: '#3A6570' },
  grains: { base: '#C9AE7A', soft: '#F5EFE2', deep: '#8A6C36' },
  spices: { base: '#D08A4E', soft: '#F9EBDB', deep: '#93531D' },
  bakery: { base: '#D8B08A', soft: '#F8EEE2', deep: '#96633A' },
  beverages: { base: '#83A8A0', soft: '#EAF2F0', deep: '#456E65' },
  leftovers: { base: '#A79BB8', soft: '#F1EDF5', deep: '#635578' },
  other: { base: '#9BA39A', soft: '#EFF1ED', deep: '#5C645B' },
} as const;
