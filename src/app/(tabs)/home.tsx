import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ChefHat,
  Clock,
  Plus,
  Refrigerator,
  ScanLine,
  Settings,
  ShoppingBasket,
  Sparkles,
  User,
} from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { CATEGORY_META, daysUntil, expiryStatus, humanizeDays } from '@/adapters/inventoryAdapter';
import { CATEGORY_ICONS } from '@/features/inventory/categoryIcons';
import { RecipeCard } from '@/features/recipes/components/RecipeCard';
import { recommendRecipes, recipeTotalMinutes } from '@/features/recipes/matching';
import { getRecipe, RECIPES } from '@/data/recipes';
import { DAY_FULL, currentWeekKey } from '@/features/planner/week';
import { soonIngredients, useAppStore } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const inventory = useAppStore((s) => s.inventory);
  const preferences = useAppStore((s) => s.preferences);
  const planner = useAppStore((s) => s.planner);
  const shopping = useAppStore((s) => s.shopping);
  const notifications = useAppStore((s) => s.notifications);

  const soon = useMemo(() => soonIngredients(inventory), [inventory]);
  const soonNames = useMemo(() => new Set(soon.map((s) => s.name)), [soon]);
  const inventoryNames = useMemo(() => inventory.map((i) => i.name), [inventory]);

  const recommendations = useMemo(
    () => recommendRecipes(RECIPES, inventoryNames, { diet: preferences.diet, allergies: preferences.allergies, soonNames, limit: 8 }),
    [inventoryNames, preferences.diet, preferences.allergies, soonNames],
  );

  const quickRecipes = useMemo(
    () => recommendations.filter((r) => recipeTotalMinutes(r.recipe) <= 20).slice(0, 4),
    [recommendations],
  );

  const weekMeals = useMemo(() => {
    const week = currentWeekKey();
    return Object.entries(planner)
      .filter(([key]) => key.startsWith(`${week}|`))
      .map(([key, meal]) => {
        const [_, day, slot] = key.split('|');
        return { day: Number(day), slot, meal, recipe: getRecipe(meal.recipeId) };
      })
      .filter((entry) => entry.recipe)
      .sort((a, b) => a.day - b.day);
  }, [planner]);

  const unread = notifications.filter((n) => !n.read).length;
  const remainingShopping = shopping.filter((i) => !i.checked).length;
  const attention = soon.length;

  const today = new Date();
  const todayIndex = today.getDay() === 0 ? 6 : today.getDay() - 1;

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.avatar, { backgroundColor: colors.forestTint, borderColor: colors.sage }]}>
            <User size={20} color={colors.forest} />
          </View>
          <View>
            <AppText variant="caption" color={colors.textSecondary}>
              {greeting()}
            </AppText>
            <AppText style={{ fontFamily: fonts.heading, fontSize: 18 }}>My Kitchen</AppText>
          </View>
        </View>
        <View style={styles.headerActions}>
          <View>
            <IconButton
              accessibilityLabel="Notifications"
              icon={<Bell size={20} color={colors.text} />}
              onPress={() => router.push('/notifications')}
            />
            {unread > 0 ? (
              <View style={[styles.unreadDot, { backgroundColor: colors.orange, borderColor: colors.background }]} />
            ) : null}
          </View>
          <IconButton
            accessibilityLabel="Settings"
            icon={<Settings size={20} color={colors.text} />}
            onPress={() => router.push('/settings')}
          />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* My Fridge summary */}
        <LinearGradient
          colors={[colors.forest, '#356E52']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fridgeCard}
        >
          <View style={styles.fridgeCardTop}>
            <View>
              <AppText variant="overline" color="rgba(255,255,255,0.7)">
                My Fridge
              </AppText>
              <View style={styles.fridgeCountRow}>
                <AppText style={{ fontFamily: fonts.display, fontSize: 34, color: colors.white }}>{inventory.length}</AppText>
                <AppText variant="small" color="rgba(255,255,255,0.8)" style={{ marginBottom: 6 }}>
                  ingredients
                </AppText>
              </View>
            </View>
            <View style={styles.attentionPill}>
              <AppText style={{ fontSize: 11, color: colors.white, fontFamily: fonts.label }}>
                {attention} need{attention === 1 ? 's' : ''} attention
              </AppText>
            </View>
          </View>

          <View style={styles.fridgeActions}>
            {[
              { icon: Plus, label: 'Quick Add', onPress: () => router.push('/ingredient/add') },
              { icon: ScanLine, label: 'Scan', onPress: () => router.push('/ingredient/scan') },
              { icon: Refrigerator, label: '3D Fridge', onPress: () => router.push('/fridge-3d') },
            ].map(({ icon: Icon, label, onPress }) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                onPress={onPress}
                style={({ pressed }) => [styles.fridgeAction, { opacity: pressed ? 0.7 : 1 }]}
              >
                <View style={styles.fridgeActionIcon}>
                  <Icon size={17} color={colors.white} />
                </View>
                <AppText style={{ fontSize: 11.5, color: colors.white, fontFamily: fonts.label }}>{label}</AppText>
              </Pressable>
            ))}
          </View>
          <View style={[styles.heroOrb, { backgroundColor: 'rgba(255,255,255,0.08)' }]} />
        </LinearGradient>

        {/* Cook today */}
        <View>
          <SectionHeader title="You can cook today" actionLabel="See all" onAction={() => router.push('/recipes')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hCarousel}>
            {recommendations.slice(0, 6).map(({ recipe, match }) => (
              <RecipeCard key={recipe.id} recipe={recipe} match={match} width={210} onPress={() => router.push(`/recipe/${recipe.id}`)} />
            ))}
          </ScrollView>
        </View>

        {/* Quick meal suggestions */}
        {quickRecipes.length > 0 ? (
          <View>
            <SectionHeader title="Quick bites" subtitle="Ready in 20 minutes or less" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
              {quickRecipes.map(({ recipe }) => (
                <Pressable
                  key={recipe.id}
                  onPress={() => router.push(`/recipe/${recipe.id}`)}
                  style={({ pressed }) => [
                    styles.quickChip,
                    { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <ChefHat size={14} color={colors.forest} />
                  <AppText variant="smallMedium">{recipe.title}</AppText>
                  <View style={styles.quickMeta}>
                    <Clock size={11} color={colors.textSecondary} />
                    <AppText variant="caption" color={colors.textSecondary}>
                      {recipeTotalMinutes(recipe)}m
                    </AppText>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Use soon */}
        <View>
          <SectionHeader
            title="Use soon"
            subtitle="Before these dates pass"
            actionLabel={soon.length > 0 ? 'View all' : undefined}
            onAction={soon.length > 0 ? () => router.push('/use-soon') : undefined}
          />
          {soon.length === 0 ? (
            <Card>
              <AppText variant="small" color={colors.textSecondary}>
                Nothing is close to its date right now. Your kitchen is in good shape.
              </AppText>
            </Card>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
              {soon.slice(0, 8).map((item) => {
                const meta = CATEGORY_META[item.appCategory];
                const Icon = CATEGORY_ICONS[item.appCategory];
                const days = daysUntil(item.expiryDate);
                const status = expiryStatus(days);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => router.push('/use-soon')}
                    style={({ pressed }) => [
                      styles.soonCard,
                      { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
                    ]}
                  >
                    <View style={[styles.soonIcon, { backgroundColor: meta.tint.soft }]}>
                      <Icon size={17} color={meta.tint.deep} />
                    </View>
                    <AppText variant="smallMedium" numberOfLines={1} style={{ maxWidth: 110 }}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption" color={status === 'urgent' || status === 'expired' ? colors.redDeep : colors.orangeDeep}>
                      {humanizeDays(days)}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* This week */}
        <View>
          <SectionHeader title="This week" actionLabel="Open planner" onAction={() => router.push('/plan')} />
          <Card onPress={() => router.push('/plan')}>
            {weekMeals.length === 0 ? (
              <View style={styles.planEmpty}>
                <CalendarDays size={18} color={colors.textSecondary} />
                <AppText variant="small" color={colors.textSecondary}>
                  No meals planned yet - tap to plan your week.
                </AppText>
              </View>
            ) : (
              <View style={{ gap: spacing.md }}>
                {weekMeals.slice(0, 3).map(({ day, slot, recipe }, index) => (
                  <View key={`${day}-${slot}-${index}`} style={styles.mealRow}>
                    <View style={[styles.mealDay, { backgroundColor: day === todayIndex ? colors.forest : colors.surfaceMuted }]}>
                      <AppText style={{ fontSize: 10, fontFamily: fonts.label, color: day === todayIndex ? colors.white : colors.textSecondary }}>
                        {DAY_FULL[day].slice(0, 3).toUpperCase()}
                      </AppText>
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText variant="smallMedium" numberOfLines={1}>
                        {recipe!.title}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary} style={{ textTransform: 'capitalize' }}>
                        {slot}
                      </AppText>
                    </View>
                    <ArrowRight size={14} color={colors.textTertiary} />
                  </View>
                ))}
              </View>
            )}
          </Card>
        </View>

        {/* Shopping summary */}
        <View>
          <SectionHeader title="Shopping" actionLabel="Open list" onAction={() => router.push('/shopping')} />
          <Card onPress={() => router.push('/shopping')} style={styles.shoppingCard}>
            <View style={[styles.shoppingIcon, { backgroundColor: colors.orangeSoft }]}>
              <ShoppingBasket size={20} color={colors.orangeDeep} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="smallMedium">
                {remainingShopping === 0 ? 'Shopping list is clear' : `${remainingShopping} item${remainingShopping === 1 ? '' : 's'} to buy`}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {shopping.length - remainingShopping} already in the basket
              </AppText>
              <ProgressBar
                value={shopping.length === 0 ? 0 : (shopping.length - remainingShopping) / shopping.length}
                height={4}
                color={colors.orange}
              />
            </View>
            <Badge label={`${shopping.length}`} tone="warning" />
          </Card>
        </View>

        <View style={{ height: spacing.sm }} />
      </ScrollView>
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  unreadDot: {
    position: 'absolute',
    top: 6,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.xxl,
  },
  fridgeCard: {
    borderRadius: radii.xl,
    padding: spacing.xl,
    overflow: 'hidden',
    gap: spacing.xl,
  },
  fridgeCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  fridgeCountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  attentionPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  fridgeActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  fridgeAction: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: radii.md,
    paddingVertical: spacing.sm + 2,
  },
  fridgeActionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroOrb: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    right: -50,
    bottom: -70,
  },
  hCarousel: {
    gap: spacing.md,
    paddingRight: spacing.lg,
  },
  hChips: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  quickMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  soonCard: {
    width: 130,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: 6,
  },
  soonIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  planEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  mealDay: {
    width: 42,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shoppingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  shoppingIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
