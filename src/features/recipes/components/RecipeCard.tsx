import { Clock } from 'lucide-react-native';
import { Pressable, StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';
import { FoodArt } from '@/components/cards/FoodArt';
import { AppText } from '@/components/ui/AppText';
import { CATEGORY_META } from '@/adapters/inventoryAdapter';
import { CATEGORY_ICONS } from '@/features/inventory/categoryIcons';
import { recipeTotalMinutes } from '@/features/recipes/matching';
import type { Recipe, RecipeMatch } from '@/features/recipes/types';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type RecipeCardProps = {
  recipe: Recipe;
  match?: RecipeMatch;
  onPress: () => void;
  width?: DimensionValue;
  compact?: boolean;
  style?: ViewStyle;
};

export function RecipeCard({ recipe, match, onPress, width, compact = false, style }: RecipeCardProps) {
  const { colors } = useTheme();
  const tint = CATEGORY_META[recipe.tint].tint;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${recipe.title}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          width,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.92 : 1,
        },
        style,
      ]}
    >
      <FoodArt
        tint={tint}
        icon={CATEGORY_ICONS[recipe.tint]}
        image={recipe.image}
        title={recipe.title}
        seed={recipe.id}
        height={compact ? 92 : 118}
        rounded={radii.md}
      >
        {match ? (
          <View style={[styles.matchPill, { backgroundColor: 'rgba(255,255,255,0.78)' }]}>
            <AppText style={{ fontFamily: fonts.label, fontSize: 10.5, color: match.missingCount === 0 ? '#245C45' : '#8A5a20' }}>
              {match.missingCount === 0 ? 'Ready to cook' : `${match.matchPercent}% match`}
            </AppText>
          </View>
        ) : null}
      </FoodArt>

      <View style={styles.body}>
        <AppText numberOfLines={2} style={{ fontFamily: fonts.headingMedium, fontSize: 14.5, lineHeight: 19 }}>
          {recipe.title}
        </AppText>
        <View style={styles.metaRow}>
          <Clock size={12} color={colors.textSecondary} />
          <AppText variant="caption" color={colors.textSecondary}>
            {recipeTotalMinutes(recipe)} min
          </AppText>
          <View style={[styles.dot, { backgroundColor: colors.textTertiary }]} />
          <AppText variant="caption" color={colors.textSecondary}>
            {recipe.difficulty}
          </AppText>
        </View>
        {match && match.missingCount > 0 ? (
          <AppText variant="caption" color={colors.orangeDeep} numberOfLines={1}>
            {match.missingCount} ingredient{match.missingCount === 1 ? '' : 's'} missing
          </AppText>
        ) : match ? (
          <AppText variant="caption" color={colors.forest} numberOfLines={1}>
            All ingredients in your kitchen
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  body: {
    gap: 3,
    paddingHorizontal: 2,
    paddingBottom: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 2.5,
    height: 2.5,
    borderRadius: 2,
    marginHorizontal: 2,
  },
  matchPill: {
    position: 'absolute',
    right: spacing.sm,
    top: spacing.sm,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
});
