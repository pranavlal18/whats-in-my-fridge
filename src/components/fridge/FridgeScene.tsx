import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, PixelRatio, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as THREE from 'three';
import { FridgeAsset, FridgePose, loadFridgeAsset } from './FridgeModel';
import { FridgeLighting } from './FridgeLighting';
import { COMPARTMENTS } from '../../domain/Compartments';
import type { CompartmentConfig, PlacedItem } from '../../domain/types';
import { FoodLayer } from '../food/FoodLayer';
import { getFloorShadowMaterial, UNIT_DISC } from '../food/FoodAssets';

const OPEN_ANGLE = THREE.MathUtils.degToRad(105);
const FREEZER_TRAVEL = 24.75;
const VEGETABLE_TRAVEL = 12.5;

const PIVOT_CONFIG = {
  leftDoor: { name: 'LeftDoorPivot', kind: 'rotate' },
  rightDoor: { name: 'RightDoorPivot', kind: 'rotate' },
  freezer: { name: 'FreezerDrawerPivot', kind: 'slide' },
  vegetable: { name: 'VegetableDrawerPivot', kind: 'slide' },
} as const;

type PivotKey = keyof typeof PIVOT_CONFIG;

export type InspectionMode = 'freezer' | 'vegetable' | 'shelves' | 'doors' | null;

type InspectionView = { target: [number, number, number]; distance: number; azimuth: number; elevation: number };

/** Camera targets for compartment inspection (world units, drawer assumed open). */
export const INSPECTION_VIEWS: Record<Exclude<InspectionMode, null>, InspectionView> = {
  freezer: { target: [0, 0.14, 0.2], distance: 1.05, azimuth: -24, elevation: 38 },
  vegetable: { target: [0, 0.39, 0.035], distance: 0.82, azimuth: -24, elevation: 34 },
  shelves: { target: [0, 0.62, 0.02], distance: 1.18, azimuth: -28, elevation: 28 },
  doors: { target: [0, 0.55, 0.18], distance: 1.08, azimuth: -20, elevation: 18 },
};

const DEFAULT_AZIMUTH = -28;
const DEFAULT_ELEVATION = 10;
const MIN_ELEVATION = 2;
const MAX_ELEVATION = 75;
const MIN_AZIMUTH = -75;
const MAX_AZIMUTH = 75;

/** Imperative camera API shared between the Canvas and the touch overlay. */
export type CameraRigApi = {
  rotate: (dx: number, dy: number) => void;
  pinch: (factor: number) => void;
  reset: () => void;
  inspect: (view: InspectionView | null) => void;
  /** Raycast at viewport coordinates; returns the tapped ingredient record id. */
  pick: (x: number, y: number, width: number, height: number) => string | null;
};

type FridgeSceneProps = {
  pose: FridgePose;
  /** Increment to reset the camera. */
  resetSignal: number;
  /** Items placed by the placement engine. */
  placements?: PlacedItem[];
  compartments?: CompartmentConfig[];
  /** Called with the record id when a food item is tapped. */
  onSelectIngredient?: (recordId: string) => void;
  /** Active compartment inspection (drives the camera). */
  inspection?: InspectionMode;
  /** Highlighted ingredient record. */
  selectedId?: string | null;
};

export function FridgeScene({
  pose,
  resetSignal,
  placements,
  compartments = COMPARTMENTS,
  onSelectIngredient,
  inspection = null,
  selectedId = null,
}: FridgeSceneProps) {
  const [asset, setAsset] = useState<FridgeAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cameraApi = useRef<CameraRigApi | null>(null);

  useEffect(() => {
    let alive = true;
    loadFridgeAsset()
      .then((loaded) => {
        if (alive) setAsset(loaded);
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      alive = false;
    };
  }, []);

  // Drive the camera between the default view and inspection views.
  useEffect(() => {
    cameraApi.current?.inspect(inspection ? INSPECTION_VIEWS[inspection] : null);
  }, [inspection, asset]);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Could not load the refrigerator model.</Text>
        <Text style={styles.hint}>{error}</Text>
      </View>
    );
  }
  if (!asset) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={styles.hint}>Loading refrigerator…</Text>
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <Canvas
        shadows={false}
        frameloop="demand"
        camera={{ fov: 30, near: 0.05, far: 50, position: [1, 0.8, 2] }}
        gl={{ antialias: false }}
      >
        <LowPowerDefaults />
        <color attach="background" args={['#e9e7e2']} />
        <FridgeLighting />
        <primitive object={asset.scene} />
        <mesh
          geometry={UNIT_DISC}
          material={getFloorShadowMaterial()}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.002, 0.04]}
          scale={[0.88, 0.72, 1]}
          renderOrder={-1}
        />
        <PivotAnimator asset={asset} pose={pose} />
        <InspectionVisibility asset={asset} inspection={inspection} />
        {placements && placements.length > 0 ? (
          <FoodLayer
            placements={placements}
            compartments={compartments}
            fridgeScene={asset.scene}
            onSelect={(recordId) => onSelectIngredient?.(recordId)}
            selectedId={selectedId}
          />
        ) : null}
        <CameraDriver apiRef={cameraApi} center={asset.center} radius={asset.radius} />
      </Canvas>
      <GestureOverlay apiRef={cameraApi} resetSignal={resetSignal} onTap={(recordId) => onSelectIngredient?.(recordId)} />
    </View>
  );
}

/**
 * Adaptive resolution: phones keep the low-power DPR 1 target; larger
 * screens (tablets/foldables) render sharper up to DPR 2.
 */
function LowPowerDefaults() {
  const setDpr = useThree((s) => s.setDpr);
  const { width } = useWindowDimensions();
  useEffect(() => {
    setDpr(width >= 700 ? Math.min(PixelRatio.get(), 2) : 1);
  }, [setDpr, width]);
  return null;
}

/**
 * Smoothly fades the freezer front panel out during freezer inspection (and
 * back in on exit) instead of abruptly popping it invisible on frame 0.
 * Materials are cloned once so other exterior/silver meshes stay unaffected.
 */
function InspectionVisibility({ asset, inspection }: { asset: FridgeAsset; inspection: InspectionMode }) {
  const invalidate = useThree((s) => s.invalidate);
  const opacityRef = useRef(1);

  const targets = useMemo(() => {
    const names = ['FreezerDrawerFront', 'FreezerDrawerHandle', 'FreezerDrawerMesh Front Inner'];
    const result: Array<{ mesh: THREE.Mesh; mat: THREE.Material }> = [];
    for (const name of names) {
      const obj = asset.scene.getObjectByName(name) as THREE.Mesh | undefined;
      if (!obj || !obj.isMesh) continue;
      if (!obj.userData._clonedForFade && obj.material && !Array.isArray(obj.material)) {
        const cloned = obj.material.clone();
        cloned.transparent = true;
        obj.material = cloned;
        obj.userData._clonedForFade = true;
      }
      if (obj.material && !Array.isArray(obj.material)) {
        result.push({ mesh: obj, mat: obj.material });
      }
    }
    return result;
  }, [asset]);

  useFrame((_, delta) => {
    const target = inspection === 'freezer' ? 0 : 1;
    const step = Math.min(delta, 0.05);
    let next = THREE.MathUtils.damp(opacityRef.current, target, 10, step);
    const settled = Math.abs(next - target) < 0.01;
    if (settled) next = target;
    opacityRef.current = next;
    for (const { mesh, mat } of targets) {
      mat.opacity = next;
      mat.depthWrite = next > 0.85;
      mesh.visible = next > 0.02;
    }
    if (!settled) invalidate();
  });

  useEffect(() => {
    invalidate();
  }, [inspection, invalidate]);

  return null;
}

/**
 * Damps each pivot toward its target pose with appliance-tuned curves:
 * - Doors start slightly ajar (15°) and sweep open smoothly with a tiny
 *   stagger between left and right so opening feels physical.
 * - Drawers slide with a weighted rail glide.
 * Requests frames only while moving (demand-safe).
 */
function PivotAnimator({ asset, pose }: { asset: FridgeAsset; pose: FridgePose }) {
  const invalidate = useThree((s) => s.invalidate);
  const progress = useRef<Record<PivotKey, number>>({
    leftDoor: -THREE.MathUtils.degToRad(15),
    rightDoor: THREE.MathUtils.degToRad(15),
    freezer: 0,
    vegetable: 0,
  });
  const elapsed = useRef(0);
  const frameDelta = useRef(1 / 60);

  const pivots = useMemo(() => {
    const map: Partial<Record<PivotKey, THREE.Object3D>> = {};
    (Object.keys(PIVOT_CONFIG) as PivotKey[]).forEach((key) => {
      const pivot = asset.scene.getObjectByName(PIVOT_CONFIG[key].name);
      if (pivot) map[key] = pivot;
    });
    return map;
  }, [asset]);

  const baseZ = useMemo(() => {
    const map: Partial<Record<PivotKey, number>> = {};
    (Object.keys(pivots) as PivotKey[]).forEach((key) => {
      if (typeof pivots[key]!.userData.restPosZ !== 'number') {
        pivots[key]!.userData.restPosZ = pivots[key]!.position.z;
      }
      map[key] = pivots[key]!.userData.restPosZ as number;
    });
    return map;
  }, [pivots]);

  const drivePivots = () => {
    let moving = false;
    (Object.keys(PIVOT_CONFIG) as PivotKey[]).forEach((key) => {
      const pivot = pivots[key];
      if (!pivot) return;
      const config = PIVOT_CONFIG[key];
      // Slight 70ms stagger on the right door for a natural welcome swing
      if (key === 'rightDoor' && elapsed.current < 0.07) {
        moving = true;
        return;
      }
      let target = 0;
      if (key === 'leftDoor') target = -THREE.MathUtils.degToRad(Math.min(Math.max(pose.leftDoor, 0), 105));
      else if (key === 'rightDoor') target = THREE.MathUtils.degToRad(Math.min(Math.max(pose.rightDoor, 0), 105));
      else if (key === 'freezer') target = pose.freezer ? FREEZER_TRAVEL : 0;
      else target = pose.vegetable ? VEGETABLE_TRAVEL : 0;

      const step = Math.min(frameDelta.current, 0.05);
      const lambda = config.kind === 'rotate' ? 4.8 : 6.5;
      let next = THREE.MathUtils.damp(progress.current[key], target, lambda, step);
      if (Math.abs(next - target) < 0.002) next = target;
      progress.current[key] = next;
      if (config.kind === 'rotate') {
        pivot.rotation.y = next;
      } else {
        pivot.position.z = (baseZ[key] ?? 0) + next;
      }
      if (next !== target) moving = true;
    });
    if (moving) invalidate();
  };

  useFrame((_, delta) => {
    frameDelta.current = delta;
    elapsed.current += Math.min(delta, 0.05);
    drivePivots();
  });

  // Kick animation immediately when the pose changes (demand mode may be idle).
  useEffect(() => {
    drivePivots();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pose]);

  return null;
}

type CamState = { azimuth: number; elevation: number; distance: number; target: THREE.Vector3 };

/** Owns the camera transform inside the Canvas and exposes it through apiRef. */
function CameraDriver({ apiRef, center, radius }: { apiRef: React.RefObject<CameraRigApi | null>; center: [number, number, number]; radius: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const target0 = useMemo(() => new THREE.Vector3(...center), [center]);

  const fitDistance = () => {
    // Two-axis fit from the real bounding sphere: vertical FOV for the
    // height, horizontal (aspect-dependent) FOV for the open-door span.
    const vFov = THREE.MathUtils.degToRad(camera.fov || 30);
    const aspect = camera.aspect || 0.6;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const distV = radius / Math.tan(vFov / 2);
    const distH = (radius * 0.8) / Math.tan(hFov / 2);
    return Math.max(distV, distH) * 1.06;
  };

  const current = useRef<CamState>({
    azimuth: DEFAULT_AZIMUTH,
    elevation: DEFAULT_ELEVATION,
    distance: fitDistance(),
    target: target0.clone(),
  });
  const saved = useRef<CamState | null>(null);
  const transition = useRef<CamState | null>(null);

  const apply = () => {
    const c = current.current;
    const phi = THREE.MathUtils.degToRad(90 - c.elevation);
    const theta = THREE.MathUtils.degToRad(c.azimuth);
    camera.position.set(
      c.target.x + c.distance * Math.sin(phi) * Math.sin(theta),
      c.target.y + c.distance * Math.cos(phi),
      c.target.z + c.distance * Math.sin(phi) * Math.cos(theta),
    );
    camera.lookAt(c.target);
    invalidate();
  };

  const startTransition = (to: Partial<CamState>) => {
    const c = current.current;
    transition.current = {
      azimuth: to.azimuth ?? c.azimuth,
      elevation: to.elevation ?? c.elevation,
      distance: to.distance ?? c.distance,
      target: (to.target ?? c.target).clone(),
    };
    invalidate();
  };

  useFrame((_, delta) => {
    const t = transition.current;
    if (!t) return;
    const d = Math.min(delta, 0.05);
    const k = 6;
    const c = current.current;
    c.azimuth = THREE.MathUtils.damp(c.azimuth, t.azimuth, k, d);
    c.elevation = THREE.MathUtils.damp(c.elevation, t.elevation, k, d);
    c.distance = THREE.MathUtils.damp(c.distance, t.distance, k, d);
    c.target.lerp(t.target, 1 - Math.exp(-k * d));
    const done =
      Math.abs(c.azimuth - t.azimuth) < 0.05 &&
      Math.abs(c.elevation - t.elevation) < 0.05 &&
      Math.abs(c.distance - t.distance) < 0.002 &&
      c.target.distanceTo(t.target) < 0.001;
    if (done) {
      c.azimuth = t.azimuth;
      c.elevation = t.elevation;
      c.distance = t.distance;
      c.target.copy(t.target);
      transition.current = null;
    }
    apply();
  });

  useEffect(() => {
    apiRef.current = {
      rotate: (dx, dy) => {
        transition.current = null; // a gesture takes over from any transition
        const c = current.current;
        c.azimuth = THREE.MathUtils.clamp(c.azimuth + dx * 0.3, MIN_AZIMUTH, MAX_AZIMUTH);
        c.elevation = THREE.MathUtils.clamp(c.elevation - dy * 0.2, MIN_ELEVATION, MAX_ELEVATION);
        apply();
      },
      pinch: (factor) => {
        transition.current = null;
        const fit = fitDistance();
        current.current.distance = THREE.MathUtils.clamp(current.current.distance * factor, fit * 0.45, fit * 2.2);
        apply();
      },
      reset: () => {
        saved.current = null;
        startTransition({ azimuth: DEFAULT_AZIMUTH, elevation: DEFAULT_ELEVATION, distance: fitDistance(), target: target0 });
      },
      inspect: (view) => {
        if (view) {
          if (!saved.current) saved.current = { ...current.current, target: current.current.target.clone() };
          startTransition({ azimuth: view.azimuth, elevation: view.elevation, distance: view.distance, target: new THREE.Vector3(...view.target) });
        } else if (saved.current) {
          const s = saved.current;
          saved.current = null;
          startTransition({ azimuth: s.azimuth, elevation: s.elevation, distance: s.distance, target: s.target.clone() });
        }
      },
      pick: (x, y, width, height) => {
        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2((x / width) * 2 - 1, -(y / height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(scene.children, true);
        for (const hit of hits) {
          let node: THREE.Object3D | null = hit.object;
          while (node) {
            const recordId = node.userData?.recordId as string | undefined;
            if (recordId) return recordId;
            node = node.parent;
          }
        }
        return null;
      },
    };
    apply();
    return () => {
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiRef, camera, center, radius, invalidate, scene]);

  return null;
}

/** Transparent touch layer above the Canvas: one finger orbits, two pinch, a tap selects. */
function GestureOverlay({ apiRef, resetSignal, onTap }: { apiRef: React.RefObject<CameraRigApi | null>; resetSignal: number; onTap?: (recordId: string) => void }) {
  const prev = useRef({ dx: 0, dy: 0, pinch: null as number | null });
  const layout = useRef({ width: 0, height: 0 });
  const startPos = useRef({ x: 0, y: 0 });
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;

  useEffect(() => {
    apiRef.current?.reset();
  }, [resetSignal, apiRef]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          prev.current = { dx: 0, dy: 0, pinch: null };
          startPos.current = { x: evt.nativeEvent.locationX, y: evt.nativeEvent.locationY };
        },
        onPanResponderMove: (evt, gesture) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            const [a, b] = touches;
            const pinch = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
            if (prev.current.pinch !== null && pinch > 0) apiRef.current?.pinch(prev.current.pinch / pinch);
            prev.current.pinch = pinch;
            prev.current.dx = gesture.dx;
            prev.current.dy = gesture.dy;
          } else {
            const dx = gesture.dx - prev.current.dx;
            const dy = gesture.dy - prev.current.dy;
            prev.current = { dx: gesture.dx, dy: gesture.dy, pinch: null };
            apiRef.current?.rotate(dx, dy);
          }
        },
        onPanResponderRelease: (_evt, gesture) => {
          // A short, still press is a tap: raycast into the scene and select.
          if (Math.abs(gesture.dx) < 8 && Math.abs(gesture.dy) < 8 && layout.current.width > 0) {
            const recordId = apiRef.current?.pick(startPos.current.x, startPos.current.y, layout.current.width, layout.current.height);
            if (recordId) onTapRef.current?.(recordId);
          }
        },
      }),
    [apiRef],
  );

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        layout.current = e.nativeEvent.layout;
      }}
      {...pan.panHandlers}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  error: { color: '#8a2f2f', fontWeight: '600' },
  hint: { color: '#555', fontSize: 12, textAlign: 'center', paddingHorizontal: 24 },
});
