import { useRouter } from 'expo-router';
import { LayoutGrid, List, Plus, Refrigerator, ScanLine, AlertTriangle } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { CATEGORY_META, daysUntil, expiryStatus } from '@/adapters/inventoryAdapter';
import { IngredientGridCard } from '@/features/inventory/components/IngredientGridCard';
import { IngredientRow } from '@/features/inventory/components/IngredientRow';
import { IngredientSheet } from '@/features/inventory/components/IngredientSheet';
import { APP_CATEGORIES, type AppCategory, type StorageZone } from '@/features/inventory/types';
import { sortByUrgency, useAppStore } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type ZoneFilter = 'all' | StorageZone;

export default function FridgeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const inventory = useAppStore((s) => s.inventory);
  const adjustQuantity = useAppStore((s) => s.adjustQuantity);

  const [query, setQuery] = useState('');
  const [zone, setZone] = useState<ZoneFilter>('all');
  const [category, setCategory] = useState<AppCategory | 'all'>('all');
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortByUrgency(
      inventory.filter((item) => {
        if (zone !== 'all' && item.zone !== zone) return false;
        if (category !== 'all' && item.appCategory !== category) return false;
        if (q.length > 0 && !item.name.toLowerCase().includes(q)) return false;
        return true;
      }),
    );
  }, [inventory, zone, category, query]);

  const useSoonCount = inventory.filter((i) => {
    const status = expiryStatus(daysUntil(i.expiryDate));
    return status === 'urgent' || status === 'soon' || status === 'expired';
  }).length;

  const presentCategories = useMemo(() => new Set(inventory.map((i) => i.appCategory)), [inventory]);

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <AppText variant="h1">My Fridge</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {inventory.length} ingredients · {useSoonCount} use soon
          </AppText>
        </View>
        <View style={styles.headerActions}>
          <IconButton
            accessibilityLabel="Open 3D fridge"
            icon={<Refrigerator size={19} color={colors.text} />}
            onPress={() => router.push('/fridge-3d')}
          />
          <IconButton
            accessibilityLabel="Scan ingredient"
            icon={<ScanLine size={19} color={colors.text} />}
            onPress={() => router.push('/ingredient/scan')}
          />
          <IconButton
            accessibilityLabel="Add ingredient"
            variant="forest"
            icon={<Plus size={20} color={colors.white} />}
            onPress={() => router.push('/ingredient/add')}
          />
        </View>
      </View>

      <View style={styles.controls}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search ingredients" />
        <SegmentedControl<ZoneFilter>
          value={zone}
          onChange={setZone}
          options={[
            { label: 'All', value: 'all' },
            { label: 'Fridge', value: 'fridge' },
            { label: 'Freezer', value: 'freezer' },
            { label: 'Pantry', value: 'pantry' },
          ]}
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {useSoonCount > 0 ? (
          <Pressable onPress={() => router.push('/use-soon')} accessibilityRole="button">
            <Card style={[styles.soonBanner, { backgroundColor: colors.orangeSoft, borderColor: colors.orange }]} elevation="none">
              <AlertTriangle size={18} color={colors.orangeDeep} />
              <View style={{ flex: 1 }}>
                <AppText variant="smallMedium" color={colors.orangeDeep}>
                  {useSoonCount} ingredient{useSoonCount === 1 ? '' : 's'} need attention
                </AppText>
                <AppText variant="caption" color={colors.orangeDeep} style={{ opacity: 0.8 }}>
                  Use them before their dates pass
                </AppText>
              </View>
              <AppText variant="captionMedium" color={colors.orangeDeep}>
                Review
              </AppText>
            </Card>
          </Pressable>
        ) : null}

        <View style={styles.filterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryChips}>
            <Chip small label="All" selected={category === 'all'} onPress={() => setCategory('all')} />
            {APP_CATEGORIES.filter((c) => presentCategories.has(c)).map((c) => (
              <Chip key={c} small label={CATEGORY_META[c].label} selected={category === c} onPress={() => setCategory(category === c ? 'all' : c)} />
            ))}
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={view === 'list' ? 'Switch to grid view' : 'Switch to list view'}
            onPress={() => setView(view === 'list' ? 'grid' : 'list')}
            style={[styles.viewToggle, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            {view === 'list' ? <LayoutGrid size={17} color={colors.text} /> : <List size={17} color={colors.text} />}
          </Pressable>
        </View>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Refrigerator size={24} color={colors.textSecondary} />}
            title={inventory.length === 0 ? 'Your fridge is empty' : 'Nothing matches'}
            message={inventory.length === 0 ? 'Add your first ingredient to get started.' : 'Try a different search, storage or category filter.'}
          />
        ) : view === 'list' ? (
          <View style={{ gap: spacing.sm }}>
            {filtered.map((item) => (
              <IngredientRow
                key={item.id}
                item={item}
                onPress={() => setSelectedId(item.id)}
                onIncrement={() => adjustQuantity(item.id, item.unit === 'kg' || item.unit === 'litre' ? 0.25 : item.unit === 'g' || item.unit === 'ml' ? 50 : 1)}
                onDecrement={() => adjustQuantity(item.id, item.unit === 'kg' || item.unit === 'litre' ? -0.25 : item.unit === 'g' || item.unit === 'ml' ? -50 : -1)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.grid}>
            {filtered.map((item) => (
              <IngredientGridCard key={item.id} item={item} onPress={() => setSelectedId(item.id)} />
            ))}
          </View>
        )}

        <View style={[styles.note, { borderColor: colors.border }]}>
          <AppText variant="caption" color={colors.textTertiary}>
            Every item stays in this inventory, even if the 3D refrigerator cannot physically fit it. The 3D view is a visualisation, not the source of truth.
          </AppText>
        </View>
      </ScrollView>

      <IngredientSheet itemId={selectedId} onClose={() => setSelectedId(null)} />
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
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  controls: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  soonBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  categoryChips: {
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
  viewToggle: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
  },
  note: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
    marginTop: spacing.sm,
  },
});
