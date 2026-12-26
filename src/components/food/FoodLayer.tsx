import { useFrame, useThree } from '@react-three/fiber/native';
import { useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import type { CompartmentConfig, PlacedItem } from '../../domain/types';
import { FoodHitbox, FoodModel } from './FoodModel';
import { FoodLabel } from './FoodLabel';
import {
  CONTACT_SHADOW_MATERIAL,
  SELECTION_RING_GEOMETRY,
  SELECTION_RING_MATERIAL,
  UNIT_DISC,
} from './FoodAssets';
import { MODELS } from '../../domain/FoodRegistry';

type FoodLayerProps = {
  placements: PlacedItem[];
  compartments: CompartmentConfig[];
  fridgeScene: THREE.Object3D;
  onSelect: (recordId: string) => void;
  /** Record id to highlight. */
  selectedId?: string | null;
};

/** Compartment parent key → GLTF pivot node name. */
const PARENT_NODES: Record<string, string> = {
  leftDoor: 'LeftDoorPivot',
  rightDoor: 'RightDoorPivot',
  vegetableDrawer: 'VegetableDrawerPivot',
  freezerDrawer: 'FreezerDrawerPivot',
};

/**
 * Visual complexity budget: render at most this many items per compartment.
 * The inventory list always shows everything.
 */
export const MAX_RENDERED_PER_COMPARTMENT = 14;

/** Deterministic subtle yaw jitter (radians) so produce looks hand-placed while boxes stay readable. */
function organicYaw(item: PlacedItem): number {
  const def = MODELS[item.modelKey];
  if (!def) return 0;
  let maxDeg = 0;
  if (def.category === 'vegetables' || def.category === 'fruits') maxDeg = 12;
  else if (def.labelable) maxDeg = 3.5;
  else maxDeg = 6;
  const hash = item.recordId.split('').reduce((sum, ch, idx) => sum + ch.charCodeAt(0) * (idx + 3), 0);
  const norm = ((hash % 1000) / 500) - 1; // -1..+1
  return (norm * maxDeg * Math.PI) / 180;
}

/**
 * Projects placement records into the 3D scene.
 * - Shelf contents live in FridgeContentsRoot (fixed - never move).
 * - Drawer and door contents are children of their pivots, expressed in the
 *   pivot's local space, so they travel with the drawer/door.
 */
export function FoodLayer({ placements, compartments, fridgeScene, onSelect, selectedId = null }: FoodLayerProps) {
  // Closed-pose matrices for the moving parents. Capture from each pivot's
  // rest transform (temporarily zeroing rotation.y and restoring base Z) so
  // door-rack and drawer items never detach even if FoodLayer mounts while
  // the doors or drawers are already open.
  const pivotData = useMemo(() => {
    const data: Record<string, { pivot: THREE.Object3D; inverse: THREE.Matrix4; scaleCompensation: [number, number, number] }> = {};
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    for (const [parentKey, nodeName] of Object.entries(PARENT_NODES)) {
      const pivot = fridgeScene.getObjectByName(nodeName);
      if (!pivot) continue;
      if (typeof pivot.userData.restPosZ !== 'number') {
        pivot.userData.restPosZ = pivot.position.z;
      }
      const savedRotY = pivot.rotation.y;
      const savedPosZ = pivot.position.z;
      pivot.rotation.y = 0;
      pivot.position.z = pivot.userData.restPosZ as number;
      pivot.updateWorldMatrix(true, false);
      pivot.matrixWorld.decompose(p, q, s);
      data[parentKey] = {
        pivot,
        inverse: pivot.matrixWorld.clone().invert(),
        scaleCompensation: [1 / s.x, 1 / s.y, 1 / s.z],
      };
      pivot.rotation.y = savedRotY;
      pivot.position.z = savedPosZ;
      pivot.updateWorldMatrix(true, false);
    }
    return data;
  }, [fridgeScene]);

  const byId = useMemo(() => new Map(compartments.map((c) => [c.id, c])), [compartments]);

  const grouped = useMemo(() => {
    const perCompartment = new Map<string, number>();
    const map: Record<string, PlacedItem[]> = { fridge: [] };
    for (const item of placements) {
      const count = perCompartment.get(item.compartmentId) ?? 0;
      if (count >= MAX_RENDERED_PER_COMPARTMENT) continue;
      perCompartment.set(item.compartmentId, count + 1);
      const parent = byId.get(item.compartmentId)?.parent ?? 'fridge';
      (map[parent] ??= []).push(item);
    }
    return map;
  }, [placements, byId]);

  return (
    <>
      <group name="FridgeContentsRoot">
        {grouped.fridge.map((item) => (
          <FoodItem key={item.recordId} item={item} onSelect={onSelect} selected={item.recordId === selectedId} />
        ))}
      </group>
      {Object.keys(pivotData).map((parentKey) => {
        const data = pivotData[parentKey];
        const items = grouped[parentKey] ?? [];
        if (items.length === 0) return null;
        return (
          <PivotChild key={parentKey} pivot={data.pivot}>
            {items.map((item) => {
              const local = new THREE.Vector3(...item.position).applyMatrix4(data.inverse);
              return (
                <FoodItem
                  key={item.recordId}
                  item={item}
                  position={[local.x, local.y, local.z]}
                  groupScale={data.scaleCompensation}
                  onSelect={onSelect}
                  selected={item.recordId === selectedId}
                />
              );
            })}
          </PivotChild>
        );
      })}
    </>
  );
}

/** Renders children into a group that is re-parented under a GLTF pivot. */
function PivotChild({ pivot, children }: { pivot: THREE.Object3D; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    const group = ref.current;
    if (!group) return;
    pivot.add(group);
    return () => {
      pivot.remove(group);
    };
  }, [pivot]);
  return <group ref={ref}>{children}</group>;
}

function FoodItem({
  item,
  position,
  groupScale,
  onSelect,
  selected,
}: {
  item: PlacedItem;
  position?: [number, number, number];
  groupScale?: [number, number, number];
  onSelect: (recordId: string) => void;
  selected?: boolean;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const visualRef = useRef<THREE.Group>(null);
  const liftProgress = useRef(0);

  const pos = position ?? item.position;
  const yaw = useMemo(() => organicYaw(item), [item]);
  const rot = [
    (item.rotation[0] * Math.PI) / 180,
    (item.rotation[1] * Math.PI) / 180 + yaw,
    (item.rotation[2] * Math.PI) / 180,
  ] as [number, number, number];
  const [w, h, d] = item.dimensions;
  const ringRadius = Math.max(w, d) * 1.18;

  // Gentle vertical lift + subtle scale pulse when selected (demand-safe).
  useFrame((_, delta) => {
    const group = visualRef.current;
    if (!group) return;
    const target = selected ? 1 : 0;
    const step = Math.min(delta, 0.05);
    const next = THREE.MathUtils.damp(liftProgress.current, target, 12, step);
    const settled = Math.abs(next - target) < 0.004;
    liftProgress.current = settled ? target : next;
    const t = liftProgress.current;
    // Slight overshoot at mid-transition gives a crisp tactile feel
    const pop = 1 + 0.045 * t + Math.sin(t * Math.PI) * 0.025;
    group.position.y = t * 0.006;
    group.scale.set(pop, pop, pop);
    if (!settled) invalidate();
  });

  useEffect(() => {
    invalidate();
  }, [selected, invalidate]);

  return (
    <group
      position={pos}
      rotation={rot}
      scale={groupScale ?? [1, 1, 1]}
      userData={{ recordId: item.recordId }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item.recordId);
      }}
    >
      <mesh
        geometry={UNIT_DISC}
        material={CONTACT_SHADOW_MATERIAL}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -h / 2 + 0.001, 0]}
        scale={[w * 1.18, d * 1.18, 1]}
        renderOrder={1}
      />
      {selected ? (
        <mesh
          geometry={SELECTION_RING_GEOMETRY}
          material={SELECTION_RING_MATERIAL}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -h / 2 + 0.0018, 0]}
          scale={[ringRadius, ringRadius, 1]}
          renderOrder={2}
        />
      ) : null}
      <group ref={visualRef}>
        <FoodModel modelKey={item.modelKey} size={item.dimensions} />
        {MODELS[item.modelKey]?.labelable ? (
          <FoodLabel text={item.label} category={MODELS[item.modelKey].category} size={item.dimensions} />
        ) : null}
      </group>
      <FoodHitbox dimensions={item.dimensions} />
    </group>
  );
}
