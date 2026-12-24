import { useRouter } from 'expo-router';
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Cookie,
  Plus,
  ShoppingBasket,
  Soup,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Sheet } from '@/components/ui/Sheet';
import { getRecipe, RECIPES } from '@/data/recipes';
import { filterRecipes, matchRecipe, matchesPreferredCuisine, recipeTotalMinutes } from '@/features/recipes/matching';
import type { RecipeFilters } from '@/features/recipes/types';
import { scaleQuantity } from '@/features/recipes/format';
import { aggregateMissingItems, groupForName } from '@/features/shopping/shoppingUtils';
import { DAY_SHORT, currentWeekKey, dayDate, shiftWeek, weekRangeLabel, weekTitle } from '@/features/planner/week';
import { useAppStore, type MealSlot } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

const SLOTS: Array<{ key: MealSlot; label: string; icon: typeof Coffee }> = [
  { key: 'breakfast', label: 'Breakfast', icon: Coffee },
  { key: 'lunch', label: 'Lunch', icon: UtensilsCrossed },
  { key: 'dinner', label: 'Dinner', icon: Soup },
  { key: 'snacks', label: 'Snacks', icon: Cookie },
];

export default function PlanScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const planner = useAppStore((s) => s.planner);
  const setMeal = useAppStore((s) => s.setMeal);
  const removeMeal = useAppStore((s) => s.removeMeal);
  const clearWeek = useAppStore((s) => s.clearWeek);
  const addShoppingItems = useAppStore((s) => s.addShoppingItems);
  const addNotification = useAppStore((s) => s.addNotification);
  const inventory = useAppStore((s) => s.inventory);
  const preferences = useAppStore((s) => s.preferences);

  const [weekKey, setWeekKey] = useState(currentWeekKey());
  const [selectedDay, setSelectedDay] = useState(() => {
    const day = new Date().getDay();
    return day === 0 ? 6 : day - 1;
  });
  const [picker, setPicker] = useState<{ day: number; slot: MealSlot } | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');

  const inventoryNames = useMemo(() => inventory.map((i) => i.name), [inventory]);

  const weekEntries = useMemo(
    () =>
      Object.entries(planner)
        .filter(([key]) => key.startsWith(`${weekKey}|`))
        .map(([key, meal]) => {
          const [_, day, slot] = key.split('|');
          return { day: Number(day), slot: slot as MealSlot, meal, recipe: getRecipe(meal.recipeId) };
        })
        .filter((e) => e.recipe),
    [planner, weekKey],
  );

  const plannedCount = weekEntries.length;

  const pickerRecipes = useMemo(() => {
    const filters: RecipeFilters = {
      search: pickerQuery,
      cuisine: 'All',
      diet: 'All',
      time: 'Any',
      difficulty: 'All',
      mealType: 'All',
      onlyCookable: false,
    };
    const eligible = filterRecipes(RECIPES, filters, {
      diet: preferences.diet,
      allergies: preferences.allergies,
      inventoryNames,
      inventoryQuantities: inventory,
    });
    return [...eligible]
      .sort((a, b) => Number(matchesPreferredCuisine(b, preferences.cuisines)) - Number(matchesPreferredCuisine(a, preferences.cuisines)))
      .slice(0, 12);
  }, [inventory, inventoryNames, pickerQuery, preferences.allergies, preferences.cuisines, preferences.diet]);

  const assign = (recipeId: string) => {
    if (!picker) return;
    setMeal(weekKey, picker.day, picker.slot, { recipeId, servings: preferences.householdSize });
    setPicker(null);
    setPickerQuery('');
  };

  const generateShoppingList = () => {
    const missingEntries: Array<{ name: string; quantity: number; unit: string; recipeId: string }> = [];
    for (const entry of weekEntries) {
      const recipe = entry.recipe!;
      const match = matchRecipe(recipe, inventoryNames, new Set<string>(), inventory);
      const servings = entry.meal.servings ?? recipe.servings;
      for (const ing of match.missing) {
        missingEntries.push({
          name: ing.name,
          quantity: scaleQuantity(ing.quantity, recipe.servings, servings),
          unit: ing.unit,
          recipeId: recipe.id,
        });
      }
    }
    const aggregated = aggregateMissingItems(missingEntries);
    if (aggregated.length === 0) {
      Alert.alert('Nothing to buy', 'Either the week is empty or you already have every ingredient for the planned meals.');
      return;
    }
    addShoppingItems(
      aggregated.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        group: groupForName(item.name),
        source: 'planner' as const,
        recipeIds: item.recipeIds,
      })),
    );
    addNotification({
      title: 'Shopping list updated',
      body: `${aggregated.length} ingredient${aggregated.length === 1 ? '' : 's'} from this week's meal plan.`,
      kind: 'shopping',
      route: '/shopping',
    });
    Alert.alert('Shopping list updated', `${aggregated.length} item${aggregated.length === 1 ? '' : 's'} added, duplicates merged.`, [
      { text: 'Stay here', style: 'cancel' },
      { text: 'Open list', onPress: () => router.push('/shopping') },
    ]);
  };

  const confirmClearWeek = () => {
    Alert.alert('Clear this week?', 'All meals planned for this week will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => clearWeek(weekKey) },
    ]);
  };

  const date = dayDate(weekKey, selectedDay);

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <AppText variant="h1">Meal Plan</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {plannedCount} meal{plannedCount === 1 ? '' : 's'} planned this week
          </AppText>
        </View>
      </View>

      <View style={styles.weekNav}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous week" onPress={() => setWeekKey((w) => shiftWeek(w, -1))} style={styles.arrow}>
          <ChevronLeft size={20} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => setWeekKey(currentWeekKey())} style={{ alignItems: 'center' }} accessibilityRole="button">
          <AppText variant="h3">{weekTitle(weekKey)}</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {weekRangeLabel(weekKey)}
          </AppText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Next week" onPress={() => setWeekKey((w) => shiftWeek(w, 1))} style={styles.arrow}>
          <ChevronRight size={20} color={colors.text} />
        </Pressable>
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayRow}>
          {DAY_SHORT.map((day, i) => {
            const active = i === selectedDay;
            const count = weekEntries.filter((e) => e.day === i).length;
            return (
              <Pressable
                key={day}
                onPress={() => setSelectedDay(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.dayChip, { backgroundColor: active ? colors.forest : colors.surface, borderColor: active ? colors.forest : colors.border }]}
              >
                <AppText style={{ fontSize: 10.5, fontFamily: fonts.label, color: active ? 'rgba(255,255,255,0.7)' : colors.textSecondary }}>
                  {day}
                </AppText>
                <AppText style={{ fontFamily: fonts.heading, fontSize: 15, color: active ? colors.white : colors.text }}>
                  {dayDate(weekKey, i).getDate()}
                </AppText>
                <View style={{ flexDirection: 'row', gap: 2 }}>
                  {Array.from({ length: Math.min(count, 4) }).map((_, d) => (
                    <View key={d} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: active ? colors.sage : colors.sage }} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.dayHeader}>
          <View>
            <AppText variant="h2">
              {DAY_SHORT[selectedDay]}, {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {plannedCount > 0 ? 'Tap a slot to change it' : 'Fill the day with something good'}
            </AppText>
          </View>
          {plannedCount > 0 ? (
            <Pressable onPress={confirmClearWeek} accessibilityRole="button" accessibilityLabel="Clear week" hitSlop={8}>
              <Trash2 size={17} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>

        {SLOTS.map(({ key, label, icon: Icon }) => {
          const entry = weekEntries.find((e) => e.day === selectedDay && e.slot === key);
          const recipe = entry?.recipe;
          return (
            <Card
              key={key}
              style={[styles.slotCard, recipe ? { borderColor: colors.sage, backgroundColor: colors.surface } : { borderStyle: 'dashed' }]}
              onPress={() => {
                if (recipe) {
                  router.push(`/recipe/${recipe.id}`);
                } else {
                  setPicker({ day: selectedDay, slot: key });
                }
              }}
            >
              <View style={[styles.slotIcon, { backgroundColor: recipe ? colors.forestTint : colors.surfaceMuted }]}>
                {recipe?.image ? (
                  <Image source={recipe.image} style={styles.slotImage} resizeMode="cover" accessibilityLabel={recipe.title} />
                ) : (
                  <Icon size={17} color={recipe ? colors.forest : colors.textSecondary} />
                )}
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="caption" color={colors.textSecondary}>
                  {label}
                </AppText>
                {recipe ? (
                  <>
                    <AppText variant="smallMedium" numberOfLines={1}>
                      {recipe.title}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {recipeTotalMinutes(recipe)} min · {recipe.difficulty}
                    </AppText>
                  </>
                ) : (
                  <AppText variant="small" color={colors.textTertiary}>
                    Nothing planned
                  </AppText>
                )}
              </View>
              {recipe ? (
                <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                  <Pressable
                    onPress={() => setPicker({ day: selectedDay, slot: key })}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Change ${label}`}
                  >
                    <CalendarPlus size={17} color={colors.textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => removeMeal(weekKey, selectedDay, key)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${label}`}
                  >
                    <Trash2 size={17} color={colors.redDeep} />
                  </Pressable>
                </View>
              ) : (
                <CalendarPlus size={17} color={colors.textTertiary} />
              )}
            </Card>
          );
        })}

        {plannedCount === 0 ? (
          <EmptyState
            icon={<CalendarDays size={24} color={colors.textSecondary} />}
            title="This week is wide open"
            message="Assign recipes to breakfast, lunch, dinner and snacks - your shopping list can then be generated automatically."
          />
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a meal"
          onPress={() => {
            const firstEmpty = SLOTS.find((s) => !weekEntries.find((e) => e.day === selectedDay && e.slot === s.key));
            setPicker({ day: selectedDay, slot: firstEmpty?.key ?? 'snacks' });
          }}
          style={({ pressed }) => [
            styles.addMeal,
            { borderColor: colors.borderStrong, backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Plus size={16} color={colors.forest} />
          <AppText variant="smallMedium" color={colors.forest}>
            Add Meal
          </AppText>
        </Pressable>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
        <Button
          label="Generate Shopping List"
          size="lg"
          icon={<ShoppingBasket size={17} color={colors.white} />}
          onPress={generateShoppingList}
        />
      </View>

      <Sheet visible={picker !== null} onClose={() => setPicker(null)} title={picker ? `Add to ${picker.slot}` : 'Pick a recipe'}>
        <SearchBar value={pickerQuery} onChangeText={setPickerQuery} placeholder="Search recipes" />
        <ScrollView style={{ marginTop: spacing.md, maxHeight: 420 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
          {pickerRecipes.map((recipe) => {
            const match = matchRecipe(recipe, inventoryNames, new Set<string>(), inventory);
            return (
              <Pressable
                key={recipe.id}
                onPress={() => assign(recipe.id)}
                style={({ pressed }) => [
                  styles.pickerRow,
                  { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                {recipe.image ? (
                  <Image source={recipe.image} style={styles.pickerImage} resizeMode="cover" accessibilityLabel={recipe.title} />
                ) : null}
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="smallMedium">{recipe.title}</AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {recipeTotalMinutes(recipe)} min · {recipe.difficulty}
                  </AppText>
                </View>
                <Badge
                  label={match.missingCount === 0 ? 'Ready' : `${match.matchPercent}%`}
                  tone={match.missingCount === 0 ? 'success' : 'warning'}
                />
              </Pressable>
            );
          })}
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  shoppingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  addMeal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  weekNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayRow: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  dayChip: {
    width: 52,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: 3,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  slotIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  slotImage: {
    width: '100%',
    height: '100%',
  },
  pickerImage: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
  },
});
