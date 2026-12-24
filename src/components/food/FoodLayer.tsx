import { useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import type { CompartmentConfig, PlacedItem } from '../../domain/types';
import { FoodHitbox, FoodModel } from './FoodModel';
import { FoodLabel } from './FoodLabel';
import { CONTACT_SHADOW_MATERIAL, UNIT_DISC, UNIT_EDGES } from './FoodAssets';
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
export const MAX_RENDERED_PER_COMPARTMENT = 10;

/**
 * Projects placement records into the 3D scene.
 * - Shelf contents live in FridgeContentsRoot (fixed - never move).
 * - Drawer and door contents are children of their pivots, expressed in the
 *   pivot's local space, so they travel with the drawer/door.
 */
export function FoodLayer({ placements, compartments, fridgeScene, onSelect, selectedId = null }: FoodLayerProps) {
  // Closed-pose matrices for the moving parents (captured while everything
  // is at rest). The GLTF root carries a uniform 0.01 scale, so attached
  // groups must compensate the inherited scale to render at true size.
  const pivotData = useMemo(() => {
    const data: Record<string, { pivot: THREE.Object3D; inverse: THREE.Matrix4; scaleCompensation: [number, number, number] }> = {};
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    for (const [parentKey, nodeName] of Object.entries(PARENT_NODES)) {
      const pivot = fridgeScene.getObjectByName(nodeName);
      if (!pivot) continue;
      pivot.updateWorldMatrix(true, false);
      pivot.matrixWorld.decompose(p, q, s);
      data[parentKey] = {
        pivot,
        inverse: pivot.matrixWorld.clone().invert(),
        scaleCompensation: [1 / s.x, 1 / s.y, 1 / s.z],
      };
    }
    return data;
  }, [fridgeScene]);

  const byId = useMemo(() => new Map(compartments.map((c) => [c.id, c])), [compartments]);

  const perCompartment = new Map<string, number>();
  const budgeted = placements.filter((item) => {
    const count = perCompartment.get(item.compartmentId) ?? 0;
    if (count >= MAX_RENDERED_PER_COMPARTMENT) return false;
    perCompartment.set(item.compartmentId, count + 1);
    return true;
  });

  const grouped: Record<string, PlacedItem[]> = { fridge: [] };
  for (const item of budgeted) {
    const parent = byId.get(item.compartmentId)?.parent ?? 'fridge';
    (grouped[parent] ??= []).push(item);
  }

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
  const pos = position ?? item.position;
  const rot = item.rotation.map((d) => (d * Math.PI) / 180) as [number, number, number];
  const [w, h, d] = item.dimensions;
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
        position={[0, -h / 2 + 0.0012, 0]}
        scale={[w * 0.96, d * 0.96, 1]}
        renderOrder={1}
      />
      <FoodModel modelKey={item.modelKey} size={item.dimensions} />
      {MODELS[item.modelKey]?.labelable ? (
        <FoodLabel text={item.label} category={MODELS[item.modelKey].category} size={item.dimensions} />
      ) : null}
      <FoodHitbox dimensions={item.dimensions} />
      {selected ? (
        <lineSegments geometry={UNIT_EDGES} scale={[w * 1.12 + 0.004, h * 1.12 + 0.004, d * 1.12 + 0.004]}>
          <lineBasicMaterial color="#245C45" transparent opacity={0.9} />
        </lineSegments>
      ) : null}
    </group>
  );
}
