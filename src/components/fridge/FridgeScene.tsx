import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, StyleSheet, Text, View } from 'react-native';
import * as THREE from 'three';
import { FridgeAsset, FridgePose, loadFridgeAsset } from './FridgeModel';
import { FridgeLighting } from './FridgeLighting';
import { COMPARTMENTS } from '../../domain/Compartments';
import type { CompartmentConfig, PlacedItem } from '../../domain/types';
import { FoodLayer } from '../food/FoodLayer';

const OPEN_ANGLE = THREE.MathUtils.degToRad(105);
const FREEZER_TRAVEL = 24.75;
const VEGETABLE_TRAVEL = 18.75;

const PIVOT_CONFIG = {
  leftDoor: { name: 'LeftDoorPivot', kind: 'rotate', target: -OPEN_ANGLE },
  rightDoor: { name: 'RightDoorPivot', kind: 'rotate', target: OPEN_ANGLE },
  freezer: { name: 'FreezerDrawerPivot', kind: 'slide', target: FREEZER_TRAVEL },
  vegetable: { name: 'VegetableDrawerPivot', kind: 'slide', target: VEGETABLE_TRAVEL },
} as const;

type PivotKey = keyof typeof PIVOT_CONFIG;

/** Imperative camera API shared between the Canvas and the touch overlay. */
export type CameraRigApi = {
  rotate: (dx: number, dy: number) => void;
  pinch: (factor: number) => void;
  reset: () => void;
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
};

export function FridgeScene({ pose, resetSignal, placements, compartments = COMPARTMENTS, onSelectIngredient }: FridgeSceneProps) {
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
        camera={{ fov: 30, near: 1, far: 4000, position: [140, 90, 240] }}
        gl={{ antialias: false }}
      >
        <LowPowerDefaults />
        <color attach="background" args={['#e9e7e2']} />
        <FridgeLighting />
        <primitive object={asset.scene} />
        <PivotAnimator asset={asset} pose={pose} />
        {placements && placements.length > 0 ? (
          <FoodLayer
            placements={placements}
            compartments={compartments}
            fridgeScene={asset.scene}
            onSelect={(recordId) => onSelectIngredient?.(recordId)}
          />
        ) : null}
        <CameraDriver apiRef={cameraApi} center={asset.center} radius={asset.radius} />
      </Canvas>
      <GestureOverlay apiRef={cameraApi} resetSignal={resetSignal} />
    </View>
  );
}

/** Low-end Android defaults: render at device pixel ratio 1. */
function LowPowerDefaults() {
  const setDpr = useThree((s) => s.setDpr);
  useEffect(() => {
    setDpr(1);
  }, [setDpr]);
  return null;
}

/** Damps each pivot toward its target pose; only requests frames while moving. */
function PivotAnimator({ asset, pose }: { asset: FridgeAsset; pose: FridgePose }) {
  const invalidate = useThree((s) => s.invalidate);
  const progress = useRef<Record<PivotKey, number>>({ leftDoor: 0, rightDoor: 0, freezer: 0, vegetable: 0 });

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
      map[key] = pivots[key]!.position.z;
    });
    return map;
  }, [pivots]);

  const drivePivots = () => {
    let moving = false;
    (Object.keys(PIVOT_CONFIG) as PivotKey[]).forEach((key) => {
      const pivot = pivots[key];
      if (!pivot) return;
      const config = PIVOT_CONFIG[key];
      const target = pose[key] ? config.target : 0;
      const step = Math.min(frameDelta.current, 0.05);
      let next = THREE.MathUtils.damp(progress.current[key], target, 7, step);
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

  const frameDelta = useRef(1 / 60);
  useFrame((_, delta) => {
    frameDelta.current = delta;
    drivePivots();
  });

  // Drive once immediately when the pose changes (demand mode may be idle).
  useEffect(() => {
    drivePivots();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pose]);

  return null;
}

/** Owns the camera transform inside the Canvas and exposes it through apiRef. */
function CameraDriver({ apiRef, center, radius }: { apiRef: React.RefObject<CameraRigApi | null>; center: [number, number, number]; radius: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const state = useRef({ azimuth: -35, elevation: 20, zoom: 1 });

  useEffect(() => {
    const apply = () => {
      const fov = THREE.MathUtils.degToRad(camera.fov || 30);
      const fit = (radius / Math.tan(fov / 2)) * 1.18;
      const dist = fit * state.current.zoom;
      const phi = THREE.MathUtils.degToRad(90 - state.current.elevation);
      const theta = THREE.MathUtils.degToRad(state.current.azimuth);
      camera.position.set(
        center[0] + dist * Math.sin(phi) * Math.sin(theta),
        center[1] + dist * Math.cos(phi),
        center[2] + dist * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(center[0], center[1], center[2]);
      invalidate();
    };
    apiRef.current = {
      rotate: (dx, dy) => {
        state.current.azimuth = THREE.MathUtils.clamp(state.current.azimuth + dx * 0.3, -75, 75);
        state.current.elevation = THREE.MathUtils.clamp(state.current.elevation - dy * 0.2, 2, 60);
        apply();
      },
      pinch: (factor) => {
        state.current.zoom = THREE.MathUtils.clamp(state.current.zoom * factor, 0.6, 1.8);
        apply();
      },
      reset: () => {
        state.current = { azimuth: -35, elevation: 20, zoom: 1 };
        apply();
      },
    };
    apply();
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, center, radius, invalidate]);

  return null;
}

/** Transparent touch layer above the Canvas: one finger orbits, two pinch. */
function GestureOverlay({ apiRef, resetSignal }: { apiRef: React.RefObject<CameraRigApi | null>; resetSignal: number }) {
  const prev = useRef({ dx: 0, dy: 0, pinch: null as number | null });

  useEffect(() => {
    apiRef.current?.reset();
  }, [resetSignal, apiRef]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          prev.current = { dx: 0, dy: 0, pinch: null };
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
      }),
    [apiRef],
  );

  return <View style={StyleSheet.absoluteFill} {...pan.panHandlers} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  error: { color: '#8a2f2f', fontWeight: '600' },
  hint: { color: '#555', fontSize: 12, textAlign: 'center', paddingHorizontal: 24 },
});
