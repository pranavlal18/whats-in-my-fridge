import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronLeft, Clock, Flame, Gauge, Heart, Lightbulb, Plus, ShoppingBasket, Sparkles, Users, UtensilsCrossed } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FoodArt } from '@/components/cards/FoodArt';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Stepper } from '@/components/ui/Stepper';
import { CATEGORY_META, normalizeIngredientName } from '@/adapters/inventoryAdapter';
import { CATEGORY_ICONS } from '@/features/inventory/categoryIcons';
import { formatQuantity, scaleQuantity } from '@/features/recipes/format';
import { matchRecipe, recipeTotalMinutes } from '@/features/recipes/matching';
import { getRecipe } from '@/data/recipes';
import { aggregateMissingItems, groupForName } from '@/features/shopping/shoppingUtils';
import { useAppStore } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

export default function RecipeDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const recipe = getRecipe(id);
  const inventory = useAppStore((s) => s.inventory);
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const addShoppingItems = useAppStore((s) => s.addShoppingItems);
  const addNotification = useAppStore((s) => s.addNotification);
  const householdSize = useAppStore((s) => s.preferences.householdSize);

  const [servings, setServings] = useState(() => Math.min(8, Math.max(1, householdSize || recipe?.servings || 2)));
  const [tab, setTab] = useState<'ingredients' | 'steps' | 'tips'>('ingredients');

  const inventoryNames = useMemo(() => inventory.map((i) => i.name), [inventory]);
  const match = useMemo(
    () => (recipe ? matchRecipe(recipe, inventoryNames, new Set<string>(), inventory) : null),
    [inventory, inventoryNames, recipe],
  );

  if (!recipe || !match) {
    return (
      <Screen edges={['top']}>
        <EmptyState
          icon={<UtensilsCrossed size={24} color={colors.textSecondary} />}
          title="Recipe not found"
          message="It may have been removed."
          action={<Button label="Back to recipes" onPress={() => router.replace('/recipes')} />}
        />
      </Screen>
    );
  }

  const tint = CATEGORY_META[recipe.tint].tint;
  const isFavorite = favorites.includes(recipe.id);
  const inventoryNameSet = new Set(inventoryNames.map(normalizeIngredientName));
  const optionalAvailable = recipe.ingredients.filter(
    (ing) => ing.optional && inventoryNameSet.has(normalizeIngredientName(ing.name)),
  );
  const optionalMissing = recipe.ingredients.filter(
    (ing) => ing.optional && !inventoryNameSet.has(normalizeIngredientName(ing.name)),
  );
  const missingEntries = match.missing.map((ing) => ({
    name: ing.name,
    quantity: scaleQuantity(ing.quantity, recipe.servings, servings),
    unit: ing.unit,
    recipeId: recipe.id,
  }));

  const addMissingToShopping = () => {
    if (missingEntries.length === 0) return;
    const aggregated = aggregateMissingItems(missingEntries);
    addShoppingItems(
      aggregated.map((entry) => ({
        name: entry.name,
        quantity: entry.quantity,
        unit: entry.unit,
        group: groupForName(entry.name),
        source: 'recipe' as const,
        recipeIds: entry.recipeIds,
      })),
    );
    addNotification({
      title: 'Added to shopping list',
      body: `${aggregated.length} missing ingredient${aggregated.length === 1 ? '' : 's'} for ${recipe.title}.`,
      kind: 'shopping',
      route: '/shopping',
    });
    Alert.alert('Added to shopping list', `${aggregated.length} item${aggregated.length === 1 ? '' : 's'} added.`, [
      { text: 'Stay here', style: 'cancel' },
      { text: 'Open list', onPress: () => router.push('/shopping') },
    ]);
  };

  const stat = (icon: React.ReactNode, label: string, value: string) => (
    <View style={styles.stat}>
      {icon}
      <AppText variant="caption" color={colors.textSecondary}>
        {label}
      </AppText>
      <AppText variant="smallMedium">{value}</AppText>
    </View>
  );

  return (
    <Screen edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.heroWrap}>
          <FoodArt tint={tint} icon={CATEGORY_ICONS[recipe.tint]} image={recipe.image} title={recipe.title} seed={recipe.id} height={280} rounded={0} />
          <View style={[styles.heroOverlay, { paddingTop: insets.top > 0 ? spacing.sm : spacing.md }]}>
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={[styles.overlayButton, { backgroundColor: 'rgba(255,255,255,0.85)' }]}
            >
              <ChevronLeft size={20} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={() => toggleFavorite(recipe.id)}
              accessibilityRole="button"
              accessibilityLabel={isFavorite ? 'Remove from favourites' : 'Save to favourites'}
              style={[styles.overlayButton, { backgroundColor: 'rgba(255,255,255,0.85)' }]}
            >
              <Heart size={18} color={isFavorite ? colors.redDeep : colors.text} fill={isFavorite ? colors.redDeep : 'transparent'} />
            </Pressable>
          </View>
        </View>

        <View style={styles.content}>
          <View style={{ gap: spacing.sm }}>
            <View style={styles.titleRow}>
              <AppText variant="h1" style={{ flex: 1 }}>
                {recipe.title}
              </AppText>
              <Badge label={recipe.cuisine} tone="info" />
            </View>
            <AppText variant="body" color={colors.textSecondary} style={{ lineHeight: 22 }}>
              {recipe.description}
            </AppText>
            <View style={styles.ratingRow}>
              <AppText variant="captionMedium" color={colors.orangeDeep}>
                {'★'.repeat(Math.round(recipe.rating))}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {recipe.rating.toFixed(1)} · {recipe.ratingCount} reviews · demo data
              </AppText>
            </View>
          </View>

          <View style={[styles.statsRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {stat(<Clock size={15} color={colors.forest} />, 'Prep', `${recipe.prepMin}m`)}
            {stat(<Flame size={15} color={colors.forest} />, 'Cook', `${recipe.cookMin}m`)}
            {stat(<Users size={15} color={colors.forest} />, 'Serves', `${servings}`)}
            {stat(<Gauge size={15} color={colors.forest} />, 'Level', recipe.difficulty)}
          </View>

          <SegmentedControl<'ingredients' | 'steps' | 'tips'>
            value={tab}
            onChange={setTab}
            options={[
              { label: 'Ingredients', value: 'ingredients' },
              { label: 'Steps', value: 'steps' },
              { label: 'Tips', value: 'tips' },
            ]}
          />

          {tab === 'ingredients' ? (
          <Card style={{ gap: spacing.md }}>
            <View style={styles.ingredientHeader}>
              <AppText variant="h3">Ingredients</AppText>
              <Stepper
                compact
                value={servings}
                unit="serving"
                onIncrement={() => setServings((s) => Math.min(8, s + 1))}
                onDecrement={() => setServings((s) => Math.max(1, s - 1))}
              />
            </View>

            <View style={{ gap: spacing.sm }}>
              <View style={styles.groupLabel}>
                <Check size={14} color={colors.forest} />
                <AppText variant="captionMedium" color={colors.forest}>
                  Available in your fridge ({match.available.length})
                </AppText>
              </View>
              {match.available.length === 0 ? (
                <AppText variant="caption" color={colors.textSecondary}>
                  Nothing matched yet - add ingredients to your fridge to see them here.
                </AppText>
              ) : (
                match.available.map((ing) => (
                  <View key={ing.name} style={styles.ingRow}>
                    <View style={[styles.ingDot, { backgroundColor: colors.sageSoft }]}>
                      <Check size={11} color={colors.forest} />
                    </View>
                    <AppText variant="small" style={{ flex: 1 }}>
                      {ing.name}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {formatQuantity(scaleQuantity(ing.quantity, recipe.servings, servings))} {ing.unit}
                    </AppText>
                  </View>
                ))
              )}
            </View>

            <Divider />

            <View style={{ gap: spacing.sm }}>
              <View style={styles.groupLabel}>
                <Plus size={14} color={colors.orangeDeep} />
                <AppText variant="captionMedium" color={colors.orangeDeep}>
                  Need to buy ({match.missing.length})
                </AppText>
              </View>
              {match.missing.length === 0 ? (
                <AppText variant="caption" color={colors.forest}>
                  You have everything for this recipe.
                </AppText>
              ) : (
                match.missing.map((ing) => (
                  <View key={ing.name} style={styles.ingRow}>
                    <View style={[styles.ingDot, { backgroundColor: colors.orangeSoft }]}>
                      <Plus size={11} color={colors.orangeDeep} />
                    </View>
                    <AppText variant="small" style={{ flex: 1 }}>
                      {ing.name}
                      {ing.optional ? ' (optional)' : ''}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {formatQuantity(scaleQuantity(ing.quantity, recipe.servings, servings))} {ing.unit}
                    </AppText>
                  </View>
                ))
              )}
            </View>

            {optionalAvailable.length > 0 || optionalMissing.length > 0 ? (
              <>
                <Divider />
                <View style={{ gap: spacing.sm }}>
                  <View style={styles.groupLabel}>
                    <Sparkles size={14} color={colors.textSecondary} />
                    <AppText variant="captionMedium" color={colors.textSecondary}>
                      Optional ({optionalAvailable.length + optionalMissing.length})
                    </AppText>
                  </View>
                  {[...optionalAvailable, ...optionalMissing].map((ing) => {
                    const available = inventoryNameSet.has(normalizeIngredientName(ing.name));
                    return (
                      <View key={ing.name} style={styles.ingRow}>
                        <View style={[styles.ingDot, { backgroundColor: available ? colors.sageSoft : colors.surfaceMuted }]}>
                          {available ? <Check size={11} color={colors.forest} /> : <Plus size={11} color={colors.textSecondary} />}
                        </View>
                        <AppText variant="small" color={available ? colors.text : colors.textSecondary} style={{ flex: 1 }}>
                          {ing.name} (optional)
                        </AppText>
                        <AppText variant="caption" color={colors.textSecondary}>
                          {formatQuantity(scaleQuantity(ing.quantity, recipe.servings, servings))} {ing.unit}
                        </AppText>
                      </View>
                    );
                  })}
                </View>
              </>
            ) : null}
          </Card>
          ) : null}

          {tab === 'steps' ? (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="h3">Method</AppText>
            {recipe.steps.map((step, i) => (
              <View key={step.title} style={styles.stepRow}>
                <View style={[styles.stepNumber, { backgroundColor: colors.forestTint }]}>
                  <AppText style={{ fontFamily: fonts.label, fontSize: 12, color: colors.forest }}>{i + 1}</AppText>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="smallMedium">{step.title}</AppText>
                  <AppText variant="small" color={colors.textSecondary} style={{ lineHeight: 19 }}>
                    {step.instruction}
                  </AppText>
                </View>
              </View>
            ))}
          </View>
          ) : null}

          {tab === 'tips' ? (
          <View style={{ gap: spacing.md }}>
            <AppText variant="h3">Cooking tips</AppText>
            {recipe.steps.filter((s) => s.tip).length === 0 ? (
              <AppText variant="small" color={colors.textSecondary}>
                No tips for this recipe yet.
              </AppText>
            ) : (
              recipe.steps
                .filter((s) => s.tip)
                .map((step) => (
                  <Card key={step.title} style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' }} elevation="none">
                    <Lightbulb size={17} color={colors.orangeDeep} style={{ marginTop: 2 }} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="captionMedium" color={colors.textSecondary}>
                        {step.title}
                      </AppText>
                      <AppText variant="small" style={{ lineHeight: 20 }}>
                        {step.tip}
                      </AppText>
                    </View>
                  </Card>
                ))
            )}
          </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md), borderTopColor: colors.border, backgroundColor: colors.background }]}>
        <Button
          label="Start cooking"
          icon={<UtensilsCrossed size={17} color={colors.white} />}
          onPress={() => router.push(`/recipe/cooking?id=${recipe.id}`)}
          style={{ flex: 1.4 }}
        />
        <Button
          label="Buy missing"
          variant="secondary"
          icon={<ShoppingBasket size={17} color={colors.text} />}
          onPress={addMissingToShopping}
          disabled={match.missing.length === 0}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    borderBottomLeftRadius: radii.xl + 8,
    borderBottomRightRadius: radii.xl + 8,
    overflow: 'hidden',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  overlayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    marginTop: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingRight: spacing.xs,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  ingredientHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  ingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ingDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
