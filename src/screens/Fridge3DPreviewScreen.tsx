import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FridgeControls } from '../components/fridge/FridgeControls';
import { InventoryListView } from '../components/inventory/InventoryListView';
import { IngredientDetailsSheet } from '../components/inventory/IngredientDetailsSheet';
import { computePlacements } from '../domain/FridgePlacementEngine';
import { COMPARTMENTS } from '../domain/Compartments';
import { MODELS } from '../domain/FoodRegistry';
import { DEMO_INVENTORY, type ScenarioKey } from '../domain/DemoInventory';
import type { FridgePose } from '../components/fridge/FridgeModel';
import type { IngredientRecord } from '../domain/types';

/**
 * Loads the 3D stack only when mounted (Metro inline requires), so the
 * inventory list keeps working even if the GL layer fails on a device.
 */
function LazyFridgeScene({
  pose,
  resetSignal,
  placements,
  onSelectIngredient,
}: {
  pose: FridgePose;
  resetSignal: number;
  placements: import('../domain/types').PlacedItem[];
  onSelectIngredient: (recordId: string) => void;
}) {
  const { FridgeScene } = require('../components/fridge/FridgeScene') as typeof import('../components/fridge/FridgeScene');
  return <FridgeScene pose={pose} resetSignal={resetSignal} placements={placements} onSelectIngredient={onSelectIngredient} />;
}

const SCENARIOS: { key: ScenarioKey; label: string }[] = [
  { key: 'A', label: 'A · Normal' },
  { key: 'B', label: 'B · Unknown' },
  { key: 'C', label: 'C · Overfilled' },
  { key: 'D', label: 'D · Repeated' },
];

export function Fridge3DPreviewScreen() {
  const [scenario, setScenario] = useState<ScenarioKey>('A');
  const [records, setRecords] = useState<IngredientRecord[]>(() => DEMO_INVENTORY.A());
  const [tab, setTab] = useState<'3D' | 'List'>('3D');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pose, setPose] = useState<FridgePose>({ leftDoor: false, rightDoor: false, freezer: false, vegetable: false });
  const [resetSignal, setResetSignal] = useState(0);
  const [showDebug, setShowDebug] = useState(false);

  const result = useMemo(() => computePlacements(records), [records]);
  const selected = records.find((r) => r.id === selectedId) ?? null;
  const selectedPlaced = selectedId ? result.placed.find((p) => p.recordId === selectedId) : undefined;
  const selectedUnplaced = selectedId ? result.unplaced.find((u) => u.recordId === selectedId) : undefined;

  const loadScenario = (key: ScenarioKey) => {
    setScenario(key);
    setRecords(DEMO_INVENTORY[key]());
    setSelectedId(null);
  };

  const removeRecord = (id: string) => {
    setRecords((rs) => rs.filter((r) => r.id !== id));
    setSelectedId(null);
  };

  const moveRecord = (id: string) => {
    setRecords((rs) =>
      rs.map((r) => {
        if (r.id !== id) return r;
        const compatible = COMPARTMENTS.filter((c) => c.supportedCategories === 'all' || c.supportedCategories.includes(r.category));
        if (compatible.length === 0) return r;
        const index = compatible.findIndex((c) => c.id === r.storageLocation);
        return { ...r, storageLocation: compatible[(index + 1) % compatible.length].id };
      }),
    );
  };

  const changeVisual = (id: string) => {
    setRecords((rs) =>
      rs.map((r) => {
        if (r.id !== id) return r;
        const options = Object.values(MODELS).filter((m) => m.category === r.category).map((m) => m.key);
        if (options.length === 0) return r;
        const index = options.indexOf(r.visual.modelKey ?? '');
        return { ...r, visual: { ...r.visual, modelKey: options[(index + 1) % options.length] } };
      }),
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <Text style={styles.title}>What's in My Fridge</Text>
          <Text style={styles.subtitle}>Milestone 3 · universal food representation</Text>
        </View>

        <View style={styles.tabRow}>
          {(['3D', 'List'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]} accessibilityRole="button">
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t === '3D' ? '3D Fridge' : 'Inventory List'}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.scenarioRow}>
          {SCENARIOS.map((s) => (
            <Pressable key={s.key} onPress={() => loadScenario(s.key)} style={[styles.chip, scenario === s.key && styles.chipActive]} accessibilityRole="button">
              <Text style={[styles.chipText, scenario === s.key && styles.chipTextActive]}>{s.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.content}>
          {tab === '3D' ? (
            <View style={styles.fill}>
              <LazyFridgeScene pose={pose} resetSignal={resetSignal} placements={result.placed} onSelectIngredient={setSelectedId} />
              <Pressable style={styles.debugToggle} onPress={() => setShowDebug((s) => !s)} accessibilityRole="button">
                <Text style={styles.debugToggleText}>{showDebug ? '▾ Hide animation debug' : '▸ Animation debug'}</Text>
              </Pressable>
              {showDebug ? (
                <View style={styles.debugPanel}>
                  <FridgeControls pose={pose} onChange={setPose} onResetView={() => setResetSignal((s) => s + 1)} />
                </View>
              ) : null}
            </View>
          ) : (
            <InventoryListView records={records} result={result} onSelect={setSelectedId} />
          )}
        </View>

        <IngredientDetailsSheet
          record={selected}
          placed={selectedPlaced}
          unplaced={selectedUnplaced}
          onClose={() => setSelectedId(null)}
          onRemove={removeRecord}
          onMove={moveRecord}
          onChangeVisual={changeVisual}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#eceae6' },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  title: { fontSize: 18, fontWeight: '700', color: '#2c2a27' },
  subtitle: { fontSize: 12, color: '#6b675f' },
  tabRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingTop: 6 },
  tab: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#f4f2ee', borderWidth: StyleSheet.hairlineWidth, borderColor: '#c8c4bc' },
  tabActive: { backgroundColor: '#2c2a27' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#4a463f' },
  tabTextActive: { color: '#f7f5f1' },
  scenarioRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingVertical: 8, flexWrap: 'wrap' },
  chip: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 14, backgroundColor: '#f4f2ee', borderWidth: StyleSheet.hairlineWidth, borderColor: '#c8c4bc' },
  chipActive: { backgroundColor: '#7a9a7e', borderColor: '#7a9a7e' },
  chipText: { fontSize: 11, fontWeight: '600', color: '#4a463f' },
  chipTextActive: { color: '#ffffff' },
  content: { flex: 1 },
  fill: { flex: 1 },
  debugToggle: { alignSelf: 'flex-start', marginLeft: 16, marginVertical: 6, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#f4f2ee', borderWidth: StyleSheet.hairlineWidth, borderColor: '#c8c4bc' },
  debugToggleText: { fontSize: 11, fontWeight: '600', color: '#4a463f' },
  debugPanel: { maxHeight: '45%' },
});
