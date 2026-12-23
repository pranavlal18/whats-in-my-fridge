import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'default' | 'accent' | 'danger';
  small?: boolean;
  style?: ViewStyle;
};

/** Selectable filter chip used across inventory, recipes and preferences. */
export function Chip({ label, selected = false, onPress, tone = 'default', small = false, style }: ChipProps) {
  const { colors } = useTheme();

  const selectedBg = tone === 'accent' ? colors.orange : tone === 'danger' ? colors.redSoft : colors.forest;
  const selectedFg = tone === 'danger' ? colors.redDeep : tone === 'accent' ? colors.black : colors.white;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: selected ? selectedBg : colors.surface,
          borderColor: selected ? selectedBg : colors.border,
          paddingVertical: small ? 5 : 8,
          paddingHorizontal: small ? spacing.md : spacing.lg,
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      <AppText
        style={{
          fontFamily: fonts.label,
          fontSize: small ? 11.5 : 13,
          color: selected ? selectedFg : colors.textSecondary,
        }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
