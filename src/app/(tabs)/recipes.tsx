import { useRouter } from 'expo-router';
import { SlidersHorizontal, Sparkles } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Sheet } from '@/components/ui/Sheet';
import { RECIPES } from '@/data/recipes';
import { RecipeCard } from '@/features/recipes/components/RecipeCard';
import {
  RECIPE_GROUP_LABELS,
  filterRecipes,
  groupRecipes,
  recommendRecipes,
} from '@/features/recipes/matching';
import type { CuisineTag, Difficulty, DietFilter, MealType, RecipeFilters, TimeFilter } from '@/features/recipes/types';
import { soonIngredients, useAppStore } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

const DEFAULT_FILTERS: RecipeFilters = {
  search: '',
  cuisine: 'All',
  diet: 'All',
  time: 'Any',
  difficulty: 'All',
  mealType: 'All',
  onlyCookable: false,
};

const CUISINES: Array<CuisineTag | 'All'> = ['All', 'Indian', 'South Indian', 'North Indian', 'Continental', 'Asian'];
const DIETS: DietFilter[] = ['All', 'Vegetarian', 'Vegan', 'Eggetarian', 'Non-veg'];
const TIMES: TimeFilter[] = ['Any', 'Under 15', 'Under 30', 'Under 45'];
const DIFFICULTIES: Array<Difficulty | 'All'> = ['All', 'Easy', 'Medium', 'Hard'];
const MEALS: Array<MealType | 'All'> = ['All', 'breakfast', 'lunch', 'dinner', 'snacks'];

export default function RecipesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const inventory = useAppStore((s) => s.inventory);
  const preferences = useAppStore((s) => s.preferences);

  const [filters, setFilters] = useState<RecipeFilters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const inventoryNames = useMemo(() => inventory.map((i) => i.name), [inventory]);
  const soonNames = useMemo(() => new Set(soonIngredients(inventory).map((i) => i.name)), [inventory]);

  const filtered = useMemo(
    () =>
      filterRecipes(RECIPES, filters, {
        diet: preferences.diet,
        allergies: preferences.allergies,
        inventoryNames,
        inventoryQuantities: inventory,
      }),
    [filters, inventory, preferences.diet, preferences.allergies, inventoryNames],
  );

  const groups = useMemo(
    () =>
      groupRecipes(RECIPES, inventoryNames, {
        diet: preferences.diet,
        allergies: preferences.allergies,
        soonNames,
        inventoryQuantities: inventory,
      }),
    [inventory, inventoryNames, preferences.diet, preferences.allergies, soonNames],
  );

  const featured = useMemo(
    () =>
      recommendRecipes(RECIPES, inventoryNames, {
        diet: preferences.diet,
        allergies: preferences.allergies,
        soonNames,
        limit: 5,
        preferredCuisines: preferences.cuisines,
        inventoryQuantities: inventory,
      }),
    [inventory, inventoryNames, preferences.diet, preferences.allergies, preferences.cuisines, soonNames],
  );

  const anyFilterActive =
    filters.search.trim().length > 0 ||
    filters.cuisine !== 'All' ||
    filters.diet !== 'All' ||
    filters.time !== 'Any' ||
    filters.difficulty !== 'All' ||
    filters.mealType !== 'All' ||
    filters.onlyCookable;

  const activeFilterCount = [
    filters.cuisine !== 'All',
    filters.time !== 'Any',
    filters.difficulty !== 'All',
    filters.mealType !== 'All',
    filters.onlyCookable,
  ].filter(Boolean).length;

  const update = (patch: Partial<RecipeFilters>) => setFilters((f) => ({ ...f, ...patch }));

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <AppText variant="h1">Discover</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {RECIPES.length} recipes · matched to your kitchen
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open filters"
          onPress={() => setShowFilters(true)}
          style={[styles.filterButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <SlidersHorizontal size={18} color={colors.text} />
          {activeFilterCount > 0 ? (
            <View style={[styles.filterDot, { backgroundColor: colors.orange }]}>
              <AppText style={{ fontSize: 9, color: colors.black, fontWeight: '700' }}>{activeFilterCount}</AppText>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.controls}>
        <SearchBar value={filters.search} onChangeText={(search) => update({ search })} placeholder="Search recipes or ingredients" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {DIETS.map((diet) => (
            <Chip key={diet} small label={diet} selected={filters.diet === diet} onPress={() => update({ diet })} />
          ))}
        </ScrollView>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {anyFilterActive ? (
          <View style={{ gap: spacing.md }}>
            <SectionHeader title={`Results (${filtered.length})`} actionLabel="Clear" onAction={() => setFilters(DEFAULT_FILTERS)} />
            {filtered.length === 0 ? (
              <EmptyState
                icon={<Sparkles size={24} color={colors.textSecondary} />}
                title="No recipes match"
                message="Try relaxing the diet, time or difficulty filters."
              />
            ) : (
              <View style={styles.resultGrid}>
                {filtered.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} width="48%" onPress={() => router.push(`/recipe/${recipe.id}`)} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <>
            <View>
              <SectionHeader title="Cook with what you have" subtitle="Ranked by what is already in your kitchen" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
                {featured.map(({ recipe, match }) => (
                  <RecipeCard key={recipe.id} recipe={recipe} match={match} width={220} onPress={() => router.push(`/recipe/${recipe.id}`)} />
                ))}
              </ScrollView>
            </View>

            {showAll
              ? groups.map((group) => (
                  <View key={group.key}>
                    <SectionHeader title={RECIPE_GROUP_LABELS[group.key].title} subtitle={RECIPE_GROUP_LABELS[group.key].subtitle} />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
                      {group.recipes.map(({ recipe, match }) => (
                        <RecipeCard key={recipe.id} recipe={recipe} match={match} width={200} compact onPress={() => router.push(`/recipe/${recipe.id}`)} />
                      ))}
                    </ScrollView>
                  </View>
                ))
              : groups.slice(0, 4).map((group) => (
                  <View key={group.key}>
                    <SectionHeader title={RECIPE_GROUP_LABELS[group.key].title} subtitle={RECIPE_GROUP_LABELS[group.key].subtitle} />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
                      {group.recipes.map(({ recipe, match }) => (
                        <RecipeCard key={recipe.id} recipe={recipe} match={match} width={200} compact onPress={() => router.push(`/recipe/${recipe.id}`)} />
                      ))}
                    </ScrollView>
                  </View>
                ))}

            {groups.length > 4 ? (
              <Pressable onPress={() => setShowAll((v) => !v)} style={styles.showAll} accessibilityRole="button">
                <AppText variant="smallMedium" color={colors.forest}>
                  {showAll ? 'Show fewer collections' : `Show all ${groups.length} collections`}
                </AppText>
              </Pressable>
            ) : null}
          </>
        )}
      </ScrollView>

      <Sheet visible={showFilters} onClose={() => setShowFilters(false)} title="Filters">
        <ScrollView contentContainerStyle={{ gap: spacing.xl, paddingBottom: spacing.xl }} showsVerticalScrollIndicator={false}>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="smallMedium">Cuisine</AppText>
            <View style={styles.wrap}>
              {CUISINES.map((c) => (
                <Chip key={c} small label={c} selected={filters.cuisine === c} onPress={() => update({ cuisine: c })} />
              ))}
            </View>
          </View>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="smallMedium">Cooking time</AppText>
            <View style={styles.wrap}>
              {TIMES.map((t) => (
                <Chip key={t} small label={t === 'Any' ? 'Any time' : t} selected={filters.time === t} onPress={() => update({ time: t })} />
              ))}
            </View>
          </View>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="smallMedium">Difficulty</AppText>
            <View style={styles.wrap}>
              {DIFFICULTIES.map((d) => (
                <Chip key={d} small label={d === 'All' ? 'Any' : d} selected={filters.difficulty === d} onPress={() => update({ difficulty: d })} />
              ))}
            </View>
          </View>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="smallMedium">Meal</AppText>
            <View style={styles.wrap}>
              {MEALS.map((m) => (
                <Chip
                  key={m}
                  small
                  label={m === 'All' ? 'Any meal' : m.charAt(0).toUpperCase() + m.slice(1)}
                  selected={filters.mealType === m}
                  onPress={() => update({ mealType: m })}
                />
              ))}
            </View>
          </View>
          <Checkbox
            checked={filters.onlyCookable}
            onToggle={() => update({ onlyCookable: !filters.onlyCookable })}
            label="Only recipes I can cook right now"
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Chip small label="Reset" onPress={() => setFilters(DEFAULT_FILTERS)} />
            <Badge label={`${activeFilterCount} active`} tone={activeFilterCount > 0 ? 'warning' : 'neutral'} />
          </View>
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
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  controls: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  chipRow: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.xxl,
  },
  hRow: {
    gap: spacing.md,
    paddingRight: spacing.lg,
  },
  resultGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
  },
  showAll: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
