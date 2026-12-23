import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { CATEGORY_META, daysUntil, expiryStatus, humanizeDays } from '@/adapters/inventoryAdapter';
import { CATEGORY_ICONS } from '@/features/inventory/categoryIcons';
import type { AppIngredient } from '@/features/inventory/types';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type IngredientGridCardProps = {
  item: AppIngredient;
  onPress: () => void;
};

/** Compact grid tile for the two-column inventory view. */
export function IngredientGridCard({ item, onPress }: IngredientGridCardProps) {
  const { colors } = useTheme();
  const meta = CATEGORY_META[item.appCategory];
  const Icon = CATEGORY_ICONS[item.appCategory];
  const days = daysUntil(item.expiryDate);
  const status = expiryStatus(days);
  const expiryColor =
    status === 'expired' || status === 'urgent' ? colors.redDeep : status === 'soon' ? colors.orangeDeep : colors.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.quantity} ${item.unit}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: meta.tint.soft }]}>
        <Icon size={22} color={meta.tint.deep} strokeWidth={1.8} />
      </View>
      <AppText numberOfLines={2} style={{ fontFamily: fonts.headingMedium, fontSize: 13.5, lineHeight: 18 }}>
        {item.name}
      </AppText>
      <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
        {item.quantity} {item.unit}
      </AppText>
      <AppText variant="caption" color={expiryColor} numberOfLines={1}>
        {item.expiryDate ? humanizeDays(days) : 'No date set'}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: 3,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
});
