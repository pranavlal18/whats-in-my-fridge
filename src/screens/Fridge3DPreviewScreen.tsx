import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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

type InspectionMode = 'freezer' | 'vegetable' | null;

/**
 * Loads the 3D stack only when mounted (Metro inline requires), so the
 * inventory list keeps working even if the GL layer fails on a device.
 */
function LazyFridgeScene({
  pose,
  resetSignal,
  placements,
  onSelectIngredient,
  inspection,
  selectedId,
}: {
  pose: FridgePose;
  resetSignal: number;
  placements: import('../domain/types').PlacedItem[];
  onSelectIngredient: (recordId: string) => void;
  inspection: InspectionMode;
  selectedId: string | null;
}) {
  const { FridgeScene } = require('../components/fridge/FridgeScene') as typeof import('../components/fridge/FridgeScene');
  return (
    <FridgeScene
      pose={pose}
      resetSignal={resetSignal}
      placements={placements}
      onSelectIngredient={onSelectIngredient}
      inspection={inspection}
      selectedId={selectedId}
    />
  );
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
  const [pose, setPose] = useState<FridgePose>({ leftDoor: 60, rightDoor: 60, freezer: false, vegetable: false });
  const [resetSignal, setResetSignal] = useState(0);
  const [showDebug, setShowDebug] = useState(false);
  const [tooltip, setTooltip] = useState<string | null>(null);
  const tooltipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [inspection, setInspection] = useState<InspectionMode>(null);
  const poseBeforeInspection = useRef<FridgePose | null>(null);

  const result = useMemo(() => computePlacements(records), [records]);
  const selected = records.find((r) => r.id === selectedId) ?? null;
  const selectedPlaced = selectedId ? result.placed.find((p) => p.recordId === selectedId) : undefined;
  const selectedUnplaced = selectedId ? result.unplaced.find((u) => u.recordId === selectedId) : undefined;

  const inspectedCompartmentId = inspection === 'freezer' ? 'freezer' : inspection === 'vegetable' ? 'vegetable-drawer' : null;
  const inspectedItems = inspectedCompartmentId
    ? result.placed
        .filter((p) => p.compartmentId === inspectedCompartmentId)
        .map((p) => ({ placement: p, record: records.find((r) => r.id === p.recordId) }))
        .filter((entry): entry is { placement: typeof entry.placement; record: IngredientRecord } => !!entry.record)
    : [];

  const selectIngredient = (id: string) => {
    const record = records.find((r) => r.id === id);
    setSelectedId(id);
    if (record) {
      setTooltip(`${record.name} · ${record.quantity} ${record.unit}`);
      if (tooltipTimer.current) clearTimeout(tooltipTimer.current);
      tooltipTimer.current = setTimeout(() => setTooltip(null), 3500);
    }
  };

  const loadScenario = (key: ScenarioKey) => {
    setScenario(key);
    setRecords(DEMO_INVENTORY[key]());
    setSelectedId(null);
    setInspection(null);
    poseBeforeInspection.current = null;
    setPose({ leftDoor: 60, rightDoor: 60, freezer: false, vegetable: false });
  };

  const enterInspection = (mode: Exclude<InspectionMode, null>) => {
    poseBeforeInspection.current = pose;
    setPose((p) => (mode === 'freezer' ? { ...p, freezer: true } : { ...p, vegetable: true }));
    setInspection(mode);
  };

  const exitInspection = () => {
    if (poseBeforeInspection.current) setPose(poseBeforeInspection.current);
    poseBeforeInspection.current = null;
    setInspection(null);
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
              <LazyFridgeScene
                pose={pose}
                resetSignal={resetSignal}
                placements={result.placed}
                onSelectIngredient={selectIngredient}
                inspection={inspection}
                selectedId={selectedId}
              />
              {tooltip ? (
                <View style={styles.tooltip} pointerEvents="none">
                  <Text style={styles.tooltipText}>{tooltip}</Text>
                </View>
              ) : null}

              <View style={styles.inspectRow}>
                {inspection ? (
                  <Pressable style={[styles.inspectButton, styles.inspectBack]} onPress={exitInspection} accessibilityRole="button">
                    <Text style={styles.inspectBackText}>← Back to Fridge</Text>
                  </Pressable>
                ) : (
                  <>
                    <Pressable style={styles.inspectButton} onPress={() => enterInspection('freezer')} accessibilityRole="button">
                      <Text style={styles.inspectText}>Inspect Freezer</Text>
                    </Pressable>
                    <Pressable style={styles.inspectButton} onPress={() => enterInspection('vegetable')} accessibilityRole="button">
                      <Text style={styles.inspectText}>Inspect Vegetable Drawer</Text>
                    </Pressable>
                  </>
                )}
              </View>

              {inspection ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.labelStrip} contentContainerStyle={styles.labelStripContent}>
                  {inspectedItems.length === 0 ? (
                    <Text style={styles.labelEmpty}>Nothing placed in this compartment.</Text>
                  ) : (
                    inspectedItems.map(({ placement, record }) => (
                      <Pressable
                        key={placement.recordId}
                        onPress={() => selectIngredient(record.id)}
                        style={[styles.labelChip, selectedId === record.id && styles.labelChipActive]}
                        accessibilityRole="button"
                        accessibilityLabel={record.name}
                      >
                        <Text style={[styles.labelChipText, selectedId === record.id && styles.labelChipTextActive]}>
                          {record.name} · {record.quantity} {record.unit}
                        </Text>
                      </Pressable>
                    ))
                  )}
                </ScrollView>
              ) : null}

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
            <InventoryListView records={records} result={result} onSelect={selectIngredient} />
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
  inspectRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 6 },
  inspectButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f4f2ee',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#c8c4bc',
    alignItems: 'center',
  },
  inspectText: { fontSize: 12, fontWeight: '600', color: '#333' },
  inspectBack: { backgroundColor: '#2c2a27', borderColor: '#2c2a27' },
  inspectBackText: { fontSize: 12, fontWeight: '600', color: '#f7f5f1' },
  labelStrip: { flexGrow: 0, maxHeight: 44 },
  labelStripContent: { paddingHorizontal: 16, gap: 6, alignItems: 'center' },
  labelChip: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12, backgroundColor: '#fbfaf7', borderWidth: StyleSheet.hairlineWidth, borderColor: '#c8c4bc' },
  labelChipActive: { backgroundColor: '#3f6b8a', borderColor: '#3f6b8a' },
  labelChipText: { fontSize: 11, fontWeight: '600', color: '#3a3833' },
  labelChipTextActive: { color: '#fff' },
  labelEmpty: { fontSize: 11, color: '#6b675f', paddingVertical: 8 },
  debugToggle: { alignSelf: 'flex-start', marginLeft: 16, marginVertical: 6, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#f4f2ee', borderWidth: StyleSheet.hairlineWidth, borderColor: '#c8c4bc' },
  debugToggleText: { fontSize: 11, fontWeight: '600', color: '#4a463f' },
  debugPanel: { maxHeight: '45%' },
  tooltip: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(44,42,39,0.88)',
  },
  tooltipText: { color: '#f7f5f1', fontSize: 12, fontWeight: '600' },
});
