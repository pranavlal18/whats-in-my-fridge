import type { TextStyle } from 'react-native';
import { colors } from './colors';

/**
 * Typography scale. Manrope carries headings and numbers (friendly, geometric),
 * Inter carries body copy (highly readable at small sizes).
 * Font family names mirror the @expo-google-fonts exports.
 */

export const fonts = {
  display: 'Manrope_800ExtraBold',
  heading: 'Manrope_700Bold',
  headingMedium: 'Manrope_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  label: 'Inter_600SemiBold',
} as const;

export const typeScale = {
  display: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  h1: { fontFamily: fonts.heading, fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  h2: { fontFamily: fonts.heading, fontSize: 21, lineHeight: 27, letterSpacing: -0.3 },
  h3: { fontFamily: fonts.headingMedium, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 22 },
  bodySemiBold: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
  smallMedium: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19 },
  caption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17 },
  captionMedium: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 17 },
  overline: {
    fontFamily: fonts.label,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.8,
    textTransform: 'uppercase' as TextStyle['textTransform'],
  },
} as const;

export type TypeVariant = keyof typeof typeScale;

/** Default text colours per role - components can override. */
export const textColor = {
  primary: colors.text,
  secondary: colors.textSecondary,
  tertiary: colors.textTertiary,
  inverse: colors.white,
  accent: colors.forest,
} as const;
