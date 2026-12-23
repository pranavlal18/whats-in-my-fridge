import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Stepper } from '@/components/ui/Stepper';
import { CATEGORY_META, daysUntil, expiryStatus, humanizeDays } from '@/adapters/inventoryAdapter';
import { CATEGORY_ICONS } from '@/features/inventory/categoryIcons';
import type { AppIngredient } from '@/features/inventory/types';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type IngredientRowProps = {
  item: AppIngredient;
  onPress?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
};

/** One inventory row: category mark, name, quantity and expiry state. */
export function IngredientRow({ item, onPress, onIncrement, onDecrement }: IngredientRowProps) {
  const { colors } = useTheme();
  const meta = CATEGORY_META[item.appCategory];
  const Icon = CATEGORY_ICONS[item.appCategory];
  const days = daysUntil(item.expiryDate);
  const status = expiryStatus(days);

  const expiryColor =
    status === 'expired' || status === 'urgent' ? colors.redDeep : status === 'soon' ? colors.orangeDeep : colors.textSecondary;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed && onPress ? 0.9 : 1,
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: meta.tint.soft }]}>
        <Icon size={19} color={meta.tint.deep} strokeWidth={1.9} />
      </View>

      <View style={styles.main}>
        <AppText numberOfLines={1} style={{ fontFamily: fonts.headingMedium, fontSize: 14.5 }}>
          {item.name}
        </AppText>
        <View style={styles.metaRow}>
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            {item.quantity} {item.unit}
          </AppText>
          <View style={[styles.dot, { backgroundColor: colors.textTertiary }]} />
          <AppText variant="caption" color={expiryColor} numberOfLines={1}>
            {item.expiryDate ? humanizeDays(days) : 'No date set'}
          </AppText>
        </View>
      </View>

      {onIncrement && onDecrement ? (
        <Stepper compact value={item.quantity} unit={item.unit} onIncrement={onIncrement} onDecrement={onDecrement} />
      ) : (
        <AppText variant="smallMedium" color={colors.textSecondary}>
          {item.quantity} {item.unit}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 2.5,
    height: 2.5,
    borderRadius: 2,
  },
});
