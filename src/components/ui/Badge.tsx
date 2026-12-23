import { StyleSheet, View, type ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

type BadgeProps = {
  label: string;
  tone?: Tone;
  style?: ViewStyle;
};

/** Small status pill. */
export function Badge({ label, tone = 'neutral', style }: BadgeProps) {
  const { colors } = useTheme();

  const tones: Record<Tone, { bg: string; fg: string }> = {
    neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
    success: { bg: colors.sageSoft, fg: colors.forest },
    warning: { bg: colors.orangeSoft, fg: colors.orangeDeep },
    danger: { bg: colors.redSoft, fg: colors.redDeep },
    info: { bg: colors.forestTint, fg: colors.forest },
    accent: { bg: colors.orange, fg: colors.black },
  };
  const t = tones[tone];

  return (
    <View style={[styles.base, { backgroundColor: t.bg }, style]}>
      <AppText style={{ fontFamily: fonts.label, fontSize: 10.5, color: t.fg, letterSpacing: 0.2 }}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
});
