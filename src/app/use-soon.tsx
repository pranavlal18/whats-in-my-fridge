import { useRouter } from 'expo-router';
import { AlertTriangle, Check, Clock, Leaf, Pencil } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Stepper } from '@/components/ui/Stepper';
import { CATEGORY_META, daysUntil, expiryStatus, humanizeDays } from '@/adapters/inventoryAdapter';
import { CATEGORY_ICONS } from '@/features/inventory/categoryIcons';
import { IngredientSheet } from '@/features/inventory/components/IngredientSheet';
import type { AppIngredient } from '@/features/inventory/types';
import { RecipeCard } from '@/features/recipes/components/RecipeCard';
import { recommendRecipes } from '@/features/recipes/matching';
import { RECIPES } from '@/data/recipes';
import { soonIngredients, useAppStore } from '@/store/appStore';
import { rgba } from '@/theme/rgba';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type TabKey = 'first' | 'soon' | 'recent';

function urgencyRank(item: AppIngredient): number {
  const status = expiryStatus(daysUntil(item.expiryDate));
  return status === 'expired' ? 0 : status === 'urgent' ? 1 : 2;
}

export default function UseSoonScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const inventory = useAppStore((s) => s.inventory);
  const adjustQuantity = useAppStore((s) => s.adjustQuantity);
  const removeIngredient = useAppStore((s) => s.removeIngredient);
  const preferences = useAppStore((s) => s.preferences);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>('first');

  const soon = useMemo(() => soonIngredients(inventory).sort((a, b) => urgencyRank(a) - urgencyRank(b) || (daysUntil(a.expiryDate) ?? 99) - (daysUntil(b.expiryDate) ?? 99)), [inventory]);
  const soonNames = useMemo(() => new Set(soon.map((s) => s.name)), [soon]);
  const inventoryNames = useMemo(() => inventory.map((i) => i.name), [inventory]);
  const recentlyAdded = useMemo(() => [...inventory].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 8), [inventory]);

  const rescueRecipes = useMemo(
    () =>
      recommendRecipes(RECIPES, inventoryNames, {
        diet: preferences.diet,
        allergies: preferences.allergies,
        soonNames,
        limit: 12,
        preferredCuisines: preferences.cuisines,
        inventoryQuantities: inventory,
      })
        .filter((entry) => entry.match.usesSoon > 0)
        .slice(0, 6),
    [inventory, inventoryNames, preferences.diet, preferences.allergies, preferences.cuisines, soonNames],
  );

  const useFirst = soon.filter((i) => urgencyRank(i) <= 1);
  const useSoon = soon.filter((i) => urgencyRank(i) === 2);

  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: 'first', label: 'Use First', count: useFirst.length },
    { key: 'soon', label: 'Use Soon', count: useSoon.length },
    { key: 'recent', label: 'Recently Added', count: recentlyAdded.length },
  ];

  const markConsumed = (item: AppIngredient) => {
    Alert.alert('Mark as consumed?', `${item.name} (${item.quantity} ${item.unit}) will be removed from your inventory.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Used it', onPress: () => removeIngredient(item.id) },
    ]);
  };

  const stepFor = (item: AppIngredient) =>
    item.unit === 'kg' || item.unit === 'litre' ? 0.25 : item.unit === 'g' || item.unit === 'ml' ? 50 : 1;

  const renderItem = (item: AppIngredient) => {
    const meta = CATEGORY_META[item.appCategory];
    const Icon = CATEGORY_ICONS[item.appCategory];
    const days = daysUntil(item.expiryDate);
    const status = expiryStatus(days);
    const badgeTone = status === 'expired' || status === 'urgent' ? 'danger' : 'warning';
    return (
      <Card key={item.id} style={styles.itemCard} padded>
        <View style={styles.itemTop}>
          <View style={[styles.itemIcon, { backgroundColor: meta.tint.soft }]}>
            <Icon size={20} color={meta.tint.deep} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText style={{ fontFamily: fonts.headingMedium, fontSize: 15 }}>{item.name}</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {item.quantity} {item.unit} · {item.expiryDate ? `your date: ${item.expiryDate}` : 'no date set'}
            </AppText>
            <AppText variant="caption" color={status === 'urgent' || status === 'expired' ? colors.redDeep : colors.orangeDeep}>
              {item.expiryDate ? humanizeDays(days) : 'Add a date to track it'}
            </AppText>
          </View>
          <Badge label={item.expiryDate ? humanizeDays(days) : 'undated'} tone={badgeTone} />
        </View>
        <View style={[styles.itemActions, { borderTopColor: colors.border }]}>
          <Pressable onPress={() => markConsumed(item)} style={styles.smallAction} accessibilityRole="button">
            <Check size={14} color={colors.forest} />
            <AppText variant="captionMedium" color={colors.forest}>
              Used it
            </AppText>
          </Pressable>
          <Stepper
            compact
            value={item.quantity}
            unit={item.unit}
            onIncrement={() => adjustQuantity(item.id, stepFor(item))}
            onDecrement={() => adjustQuantity(item.id, -stepFor(item))}
          />
          <Pressable onPress={() => setSelectedId(item.id)} style={styles.smallAction} accessibilityRole="button">
            <Pencil size={14} color={colors.textSecondary} />
            <AppText variant="captionMedium" color={colors.textSecondary}>
              Edit
            </AppText>
          </Pressable>
        </View>
      </Card>
    );
  };

  const renderRecent = (item: AppIngredient) => {
    const meta = CATEGORY_META[item.appCategory];
    const Icon = CATEGORY_ICONS[item.appCategory];
    return (
      <Pressable
        key={item.id}
        onPress={() => setSelectedId(item.id)}
        style={({ pressed }) => [styles.recentRow, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
      >
        <View style={[styles.recentIcon, { backgroundColor: meta.tint.soft }]}>
          <Icon size={16} color={meta.tint.deep} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="smallMedium">{item.name}</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {item.quantity} {item.unit} · {item.zone}
          </AppText>
        </View>
        <Clock size={14} color={colors.textTertiary} />
      </Pressable>
    );
  };

  return (
    <Screen>
      <ScreenHeader title="Use It Before You Lose It" subtitle="Your dates, your kitchen" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={[styles.hero, { backgroundColor: colors.forestTint, borderColor: rgba(colors.sage, 0.5) }]} elevation="none">
          <View style={styles.heroRow}>
            <View style={[styles.heroIcon, { backgroundColor: colors.sageSoft }]}>
              <Leaf size={20} color={colors.forest} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h3">{soon.length === 0 ? 'Nothing needs rescuing' : `${soon.length} item${soon.length === 1 ? '' : 's'} to use`}</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Grouped by the dates you entered, not by official shelf-life data.
              </AppText>
            </View>
          </View>
        </Card>

        <View style={styles.tabRow}>
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setTab(t.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.tab, { backgroundColor: active ? colors.forest : colors.surface, borderColor: active ? colors.forest : colors.border }]}
              >
                <AppText style={{ fontSize: 12, fontFamily: fonts.label, color: active ? colors.white : colors.textSecondary }}>
                  {t.label} ({t.count})
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {tab === 'recent' ? (
          <View style={{ gap: spacing.sm }}>{recentlyAdded.map(renderRecent)}</View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {(tab === 'first' ? useFirst : useSoon).map(renderItem)}
            {(tab === 'first' ? useFirst : useSoon).length === 0 ? (
              <EmptyState
                icon={<Check size={24} color={colors.textSecondary} />}
                title={tab === 'first' ? 'Nothing urgent' : 'Nothing in the next few days'}
                message="Items with dates you enter will show up here before they go bad."
              />
            ) : null}
          </View>
        )}

        {rescueRecipes.length > 0 ? (
          <View>
            <SectionHeader title="Rescue recipes" subtitle="Cook these before it goes to waste" actionLabel="See more" onAction={() => router.push('/recipes')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.lg }}>
              {rescueRecipes.map(({ recipe, match }) => (
                <RecipeCard key={recipe.id} recipe={recipe} match={match} width={200} compact onPress={() => router.push(`/recipe/${recipe.id}`)} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.disclaimer}>
          <AlertTriangle size={15} color={colors.textTertiary} />
          <AppText variant="caption" color={colors.textTertiary} style={{ flex: 1, lineHeight: 16 }}>
            These reminders are based purely on the dates you entered. They are not a food-safety judgment - always check the food itself.
          </AppText>
        </View>
      </ScrollView>
      <IngredientSheet itemId={selectedId} onClose={() => setSelectedId(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  hero: {
    paddingVertical: spacing.md,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  itemCard: {
    gap: spacing.md,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  itemIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  smallAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
  },
  recentIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimer: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
});
