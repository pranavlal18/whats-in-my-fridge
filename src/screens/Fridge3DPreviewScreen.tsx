import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

type InspectionMode = 'freezer' | 'vegetable' | 'shelves' | 'doors' | null;

const GL_ATTEMPT_KEY = 'wimf-3d-gl-attempt-pending';

type Fridge3DPreviewScreenProps = {
  /** When provided, the screen displays these records instead of demo data. */
  recordsOverride?: IngredientRecord[];
  /** Number of pantry records intentionally omitted from the physical fridge scene. */
  pantryCount?: number;
  /** Hides demo scenarios and the animation-debug panel. */
  consumerMode?: boolean;
  onRemoveRecord?: (id: string) => void;
  onMoveRecord?: (id: string) => void;
  onChangeVisualRecord?: (id: string) => void;
};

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

/** WebView renderer for devices where native expo-gl crashes (e.g. OnePlus Nord 5). */
function LazyWebViewScene(props: {
  placements: import('../domain/types').PlacedItem[];
  pose: FridgePose;
  selectedId: string | null;
  inspection: InspectionMode;
  onSelectIngredient: (recordId: string) => void;
  onError: (message: string) => void;
}) {
  const { FridgeWebViewScene } = require('../features/fridge3d-webview/FridgeWebViewScene') as typeof import('../features/fridge3d-webview/FridgeWebViewScene');
  return <FridgeWebViewScene {...props} />;
}

/**
 * Catches render-time failures from the GL stack so a device-specific 3D
 * problem shows the inventory fallback instead of exiting the app.
 */
class SceneErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[Fridge3D] scene failed to start:', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Minimal expo-gl probe: creates a GL context and clears it once.
 * If this step fails on a device, the problem is the native GL layer
 * itself rather than the three.js scene content.
 */
function GlProbe({ onReady, onError }: { onReady: () => void; onError: (error: unknown) => void }) {
  const done = useRef(false);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const { GLView } = require('expo-gl') as typeof import('expo-gl');
  return (
    <View
      style={styles.fill}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) {
          setSize((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
        }
      }}
    >
      {size ? (
        <GLView
          style={{ width: size.width, height: size.height }}
          msaaSamples={0}
          onContextCreate={(gl) => {
            if (done.current) return;
            done.current = true;
            try {
              gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
              gl.clearColor(0.914, 0.906, 0.886, 1);
              gl.clear(gl.COLOR_BUFFER_BIT);
              gl.endFrameEXP();
              onReady();
            } catch (error) {
              onError(error);
            }
          }}
        />
      ) : null}
    </View>
  );
}

const SCENARIOS: { key: ScenarioKey; label: string }[] = [
  { key: 'A', label: 'A · Normal' },
  { key: 'B', label: 'B · Unknown' },
  { key: 'C', label: 'C · Overfilled' },
  { key: 'D', label: 'D · Repeated' },
];

export function Fridge3DPreviewScreen({
  recordsOverride,
  pantryCount = 0,
  consumerMode = false,
  onRemoveRecord,
  onMoveRecord,
  onChangeVisualRecord,
}: Fridge3DPreviewScreenProps = {}) {
  const [scenario, setScenario] = useState<ScenarioKey>('A');
  const [demoRecords, setDemoRecords] = useState<IngredientRecord[]>(() => DEMO_INVENTORY.A());
  const records = recordsOverride ?? demoRecords;
  const [tab, setTab] = useState<'3D' | 'List'>('3D');
  const [sceneStage, setSceneStage] = useState<'idle' | 'probe' | 'scene' | 'webview' | 'failed'>('idle');
  const [probeReady, setProbeReady] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pose, setPose] = useState<FridgePose>({ leftDoor: 105, rightDoor: 105, freezer: false, vegetable: false });
  const [resetSignal, setResetSignal] = useState(0);
  const [showDebug, setShowDebug] = useState(false);
  const [tooltip, setTooltip] = useState<string | null>(null);
  const tooltipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [inspection, setInspection] = useState<InspectionMode>(null);
  const poseBeforeInspection = useRef<FridgePose | null>(null);

  // Crash-loop guard: if a previous launch died while the GL probe was
  // pending, native expo-gl is unsafe on this device — fall back to the
  // WebView renderer instead of crashing again.
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(GL_ATTEMPT_KEY)
      .then((value) => {
        if (alive && value === '1') {
          setSceneStage('webview');
          void AsyncStorage.removeItem(GL_ATTEMPT_KEY).catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Clean up tooltip timeout on unmount to avoid late setState calls.
  useEffect(() => {
    return () => {
      if (tooltipTimer.current) clearTimeout(tooltipTimer.current);
    };
  }, []);

  const result = useMemo(() => computePlacements(records), [records]);
  const recordsById = useMemo(() => new Map(records.map((r) => [r.id, r])), [records]);
  const selected = selectedId ? (recordsById.get(selectedId) ?? null) : null;
  const selectedPlaced = selectedId ? result.placed.find((p) => p.recordId === selectedId) : undefined;
  const selectedUnplaced = selectedId ? result.unplaced.find((u) => u.recordId === selectedId) : undefined;

  const inspectedCompartmentIds = useMemo(
    () =>
      inspection === 'freezer'
        ? ['freezer']
        : inspection === 'vegetable'
          ? ['vegetable-drawer']
          : inspection === 'shelves'
            ? ['shelf-upper', 'shelf-middle', 'shelf-lower']
            : inspection === 'doors'
              ? COMPARTMENTS.filter((c) => c.parent === 'leftDoor' || c.parent === 'rightDoor').map((c) => c.id)
              : [],
    [inspection],
  );
  const inspectedItems = useMemo(
    () =>
      inspectedCompartmentIds.length > 0
        ? result.placed
            .filter((p) => inspectedCompartmentIds.includes(p.compartmentId))
            .map((p) => ({ placement: p, record: recordsById.get(p.recordId) }))
            .filter((entry): entry is { placement: typeof entry.placement; record: IngredientRecord } => !!entry.record)
        : [],
    [inspectedCompartmentIds, result.placed, recordsById],
  );

  // FoodLayer renders at most 14 items per compartment; surface anything it
  // summarizes (plus engine overflow and pantry exclusions) instead of
  // silently hiding it. Keep this cap in sync with FoodLayer.
  const MAX_RENDERED_PER_COMPARTMENT = 14;
  const renderHiddenCount = useMemo(() => {
    const placedPerCompartment = new Map<string, number>();
    for (const item of result.placed) {
      placedPerCompartment.set(item.compartmentId, (placedPerCompartment.get(item.compartmentId) ?? 0) + 1);
    }
    return Array.from(placedPerCompartment.values()).reduce(
      (sum, count) => sum + Math.max(0, count - MAX_RENDERED_PER_COMPARTMENT),
      0,
    );
  }, [result.placed]);
  const sceneNoticeParts: string[] = [];
  if (renderHiddenCount > 0) sceneNoticeParts.push(`${renderHiddenCount} placed item${renderHiddenCount === 1 ? '' : 's'} summarized in the list`);
  if (result.unplaced.length > 0) sceneNoticeParts.push(`${result.unplaced.length} could not fit`);
  if (pantryCount > 0) sceneNoticeParts.push(`${pantryCount} pantry item${pantryCount === 1 ? '' : 's'} not shown in fridge`);
  const sceneNotice = sceneNoticeParts.join(' · ');
  const showSceneControls = sceneStage === 'scene' || sceneStage === 'webview';
  const sceneFallback = (
    <View style={styles.sceneFallback}>
      <Text style={styles.sceneFallbackTitle}>The 3D view couldn&apos;t start on this device.</Text>
      <Text style={styles.sceneFallbackText}>Your inventory is safe — open the list to browse everything.</Text>
      <Pressable style={styles.sceneFallbackButton} onPress={() => setTab('List')} accessibilityRole="button">
        <Text style={styles.sceneFallbackButtonText}>Open inventory list</Text>
      </Pressable>
    </View>
  );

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
    setDemoRecords(DEMO_INVENTORY[key]());
    setSelectedId(null);
    setInspection(null);
    poseBeforeInspection.current = null;
    setPose({ leftDoor: 105, rightDoor: 105, freezer: false, vegetable: false });
  };

  const enterInspection = (mode: Exclude<InspectionMode, null>) => {
    if (!poseBeforeInspection.current) poseBeforeInspection.current = pose;
    setPose((p) => {
      if (mode === 'freezer') return { ...p, freezer: true, vegetable: false };
      if (mode === 'vegetable') return { ...p, leftDoor: 105, rightDoor: 105, freezer: false, vegetable: true };
      if (mode === 'doors') return { ...p, leftDoor: 105, rightDoor: 105, freezer: false, vegetable: false };
      return { ...p, leftDoor: 105, rightDoor: 105, freezer: false, vegetable: false };
    });
    setInspection(mode);
  };

  const doorsOpen = pose.leftDoor > 20 || pose.rightDoor > 20;
  const toggleDoors = () => {
    setPose((p) => ({
      ...p,
      leftDoor: doorsOpen ? 0 : 105,
      rightDoor: doorsOpen ? 0 : 105,
      ...(doorsOpen ? { vegetable: false } : {}),
    }));
  };

  const exitInspection = () => {
    if (poseBeforeInspection.current) setPose(poseBeforeInspection.current);
    poseBeforeInspection.current = null;
    setInspection(null);
  };

  const removeRecord = (id: string) => {
    if (consumerMode && onRemoveRecord) {
      onRemoveRecord(id);
    } else {
      setDemoRecords((rs) => rs.filter((r) => r.id !== id));
    }
    setSelectedId(null);
  };

  const moveRecord = (id: string) => {
    if (consumerMode && onMoveRecord) {
      onMoveRecord(id);
      return;
    }
    setDemoRecords((rs) =>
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
    if (consumerMode && onChangeVisualRecord) {
      onChangeVisualRecord(id);
      return;
    }
    setDemoRecords((rs) =>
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
      <SafeAreaView style={[styles.root, consumerMode && styles.rootConsumer]} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <Text style={[styles.title, consumerMode && styles.titleConsumer]}>What's in My Fridge</Text>
          <Text style={styles.subtitle}>
            {consumerMode ? `Your fridge · ${records.length} item${records.length === 1 ? '' : 's'}` : 'Milestone 3 · universal food representation'}
          </Text>
        </View>

        <View style={styles.tabRow}>
          {(['3D', 'List'] as const).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tab, tab === t && (consumerMode ? styles.tabActiveConsumer : styles.tabActive)]}
              accessibilityRole="button"
            >
              <Text style={[styles.tabText, tab === t && (consumerMode ? styles.tabTextActiveConsumer : styles.tabTextActive)]}>{t === '3D' ? '3D Fridge' : 'Inventory List'}</Text>
            </Pressable>
          ))}
        </View>

        {!consumerMode ? (
          <View style={styles.scenarioRow}>
            {SCENARIOS.map((s) => (
              <Pressable key={s.key} onPress={() => loadScenario(s.key)} style={[styles.chip, scenario === s.key && styles.chipActive]} accessibilityRole="button">
                <Text style={[styles.chipText, scenario === s.key && styles.chipTextActive]}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.content}>
          {tab === '3D' ? (
            <View style={styles.fill}>
              {sceneStage === 'idle' ? (
                <View style={styles.sceneFallback}>
                  <Text style={styles.sceneFallbackTitle}>3D refrigerator</Text>
                  <Text style={styles.sceneFallbackText}>Tap below to start the graphics layer, then the full 3D scene.</Text>
                  <Pressable
                    style={styles.sceneFallbackButton}
                    onPress={() => {
                      setProbeReady(false);
                      void AsyncStorage.setItem(GL_ATTEMPT_KEY, '1').catch(() => {});
                      setSceneStage('probe');
                    }}
                    accessibilityRole="button"
                  >
                    <Text style={styles.sceneFallbackButtonText}>Launch 3D view</Text>
                  </Pressable>
                </View>
              ) : sceneStage === 'failed' ? (
                sceneFallback
              ) : sceneStage === 'probe' ? (
                <View style={styles.fill}>
                  <SceneErrorBoundary fallback={sceneFallback}>
                    <GlProbe
                      onReady={() => {
                        setProbeReady(true);
                        void AsyncStorage.removeItem(GL_ATTEMPT_KEY).catch(() => {});
                      }}
                      onError={() => setSceneStage('webview')}
                    />
                  </SceneErrorBoundary>
                  <View style={styles.probeBar}>
                    <Text style={styles.probeText}>{probeReady ? 'Graphics layer OK' : 'Testing graphics…'}</Text>
                    {probeReady ? (
                      <Pressable style={styles.probeButton} onPress={() => setSceneStage('scene')} accessibilityRole="button">
                        <Text style={styles.probeButtonText}>Continue to 3D</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ) : sceneStage === 'webview' ? (
                <SceneErrorBoundary fallback={sceneFallback}>
                  <LazyWebViewScene
                    placements={result.placed}
                    pose={pose}
                    selectedId={selectedId}
                    inspection={inspection}
                    onSelectIngredient={selectIngredient}
                    onError={() => setSceneStage('failed')}
                  />
                </SceneErrorBoundary>
              ) : (
                <SceneErrorBoundary
                  fallback={
                    <SceneErrorBoundary fallback={sceneFallback}>
                      <LazyWebViewScene
                        placements={result.placed}
                        pose={pose}
                        selectedId={selectedId}
                        inspection={inspection}
                        onSelectIngredient={selectIngredient}
                        onError={() => setSceneStage('failed')}
                      />
                    </SceneErrorBoundary>
                  }
                >
                  <LazyFridgeScene
                    pose={pose}
                    resetSignal={resetSignal}
                    placements={result.placed}
                    onSelectIngredient={selectIngredient}
                    inspection={inspection}
                    selectedId={selectedId}
                  />
                </SceneErrorBoundary>
              )}
              {showSceneControls && tooltip ? (
                <View style={styles.tooltip} pointerEvents="none">
                  <Text style={styles.tooltipText}>{tooltip}</Text>
                </View>
              ) : null}

              {showSceneControls ? (
              <View style={styles.inspectRow}>
                {inspection ? (
                  <Pressable style={[styles.inspectButton, styles.inspectBack]} onPress={exitInspection} accessibilityRole="button">
                    <Text style={styles.inspectBackText}>← Back to Fridge</Text>
                  </Pressable>
                ) : (
                  <>
                    <Pressable style={styles.inspectButton} onPress={() => enterInspection('shelves')} accessibilityRole="button">
                      <Text style={styles.inspectText}>Shelves</Text>
                    </Pressable>
                    <Pressable style={styles.inspectButton} onPress={() => enterInspection('doors')} accessibilityRole="button">
                      <Text style={styles.inspectText}>Doors</Text>
                    </Pressable>
                    <Pressable style={styles.inspectButton} onPress={() => enterInspection('freezer')} accessibilityRole="button">
                      <Text style={styles.inspectText}>Freezer</Text>
                    </Pressable>
                    <Pressable style={styles.inspectButton} onPress={() => enterInspection('vegetable')} accessibilityRole="button">
                      <Text style={styles.inspectText}>Veg Drawer</Text>
                    </Pressable>
                    <Pressable style={[styles.inspectButton, styles.doorToggleButton]} onPress={toggleDoors} accessibilityRole="button">
                      <Text style={styles.doorToggleText}>{doorsOpen ? 'Close Doors' : 'Open Doors'}</Text>
                    </Pressable>
                  </>
                )}
              </View>
              ) : null}

              {showSceneControls && sceneNotice ? (
                <View style={styles.sceneNotice} pointerEvents="none">
                  <Text style={styles.sceneNoticeText}>{sceneNotice}</Text>
                </View>
              ) : null}

              {showSceneControls && inspection ? (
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

              {showSceneControls && !consumerMode ? (
                <>
                  <Pressable style={styles.debugToggle} onPress={() => setShowDebug((s) => !s)} accessibilityRole="button">
                    <Text style={styles.debugToggleText}>{showDebug ? '▾ Hide animation debug' : '▸ Animation debug'}</Text>
                  </Pressable>
                  {showDebug ? (
                    <View style={styles.debugPanel}>
                      <FridgeControls pose={pose} onChange={setPose} onResetView={() => setResetSignal((s) => s + 1)} />
                    </View>
                  ) : null}
                </>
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
  rootConsumer: { backgroundColor: '#F8F8F2' },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  title: { fontSize: 18, fontWeight: '700', color: '#2c2a27' },
  titleConsumer: { color: '#252A27' },
  subtitle: { fontSize: 12, color: '#6b675f' },
  tabRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingTop: 6 },
  tab: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#f4f2ee', borderWidth: StyleSheet.hairlineWidth, borderColor: '#c8c4bc' },
  tabActive: { backgroundColor: '#2c2a27' },
  tabActiveConsumer: { backgroundColor: '#245C45', borderColor: '#245C45' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#4a463f' },
  tabTextActive: { color: '#f7f5f1' },
  tabTextActiveConsumer: { color: '#ffffff' },
  scenarioRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingVertical: 8, flexWrap: 'wrap' },
  chip: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 14, backgroundColor: '#f4f2ee', borderWidth: StyleSheet.hairlineWidth, borderColor: '#c8c4bc' },
  chipActive: { backgroundColor: '#7a9a7e', borderColor: '#7a9a7e' },
  chipText: { fontSize: 11, fontWeight: '600', color: '#4a463f' },
  chipTextActive: { color: '#ffffff' },
  content: { flex: 1 },
  fill: { flex: 1 },
  sceneFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
  },
  sceneFallbackTitle: { fontSize: 16, fontWeight: '700', color: '#252A27', textAlign: 'center' },
  sceneFallbackText: { fontSize: 13, color: '#6b675f', textAlign: 'center' },
  sceneFallbackButton: {
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#245C45',
  },
  sceneFallbackButtonText: { fontSize: 13, fontWeight: '600', color: '#ffffff' },
  probeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F8F8F2',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E8E8DD',
  },
  probeText: { fontSize: 12, fontWeight: '600', color: '#525a54' },
  probeButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#245C45',
  },
  probeButtonText: { fontSize: 12, fontWeight: '600', color: '#ffffff' },
  inspectRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingVertical: 6 },
  inspectButton: {
    flexGrow: 1,
    flexBasis: '45%',
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f4f2ee',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#c8c4bc',
    alignItems: 'center',
  },
  inspectText: { fontSize: 12, fontWeight: '600', color: '#333' },
  inspectBack: { flexBasis: '100%', backgroundColor: '#245C45', borderColor: '#245C45' },
  inspectBackText: { fontSize: 12, fontWeight: '600', color: '#ffffff' },
  doorToggleButton: { flexBasis: '100%', backgroundColor: '#eef3ef', borderColor: '#b7cabd' },
  doorToggleText: { fontSize: 12, fontWeight: '600', color: '#245C45' },
  sceneNotice: {
    alignSelf: 'flex-start',
    marginLeft: 16,
    marginBottom: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(36,92,69,0.10)',
  },
  sceneNoticeText: { fontSize: 11, fontWeight: '600', color: '#245C45' },
  labelStrip: { flexGrow: 0, maxHeight: 44 },
  labelStripContent: { paddingHorizontal: 16, gap: 6, alignItems: 'center' },
  labelChip: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12, backgroundColor: '#fbfaf7', borderWidth: StyleSheet.hairlineWidth, borderColor: '#c8c4bc' },
  labelChipActive: { backgroundColor: '#245C45', borderColor: '#245C45' },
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
