import { useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import type { CompartmentConfig, PlacedItem } from '../../domain/types';
import { FoodHitbox, FoodModel } from './FoodModel';

type FoodLayerProps = {
  placements: PlacedItem[];
  compartments: CompartmentConfig[];
  fridgeScene: THREE.Object3D;
  onSelect: (recordId: string) => void;
};

/**
 * Projects placement records into the 3D scene. Items in the main cavity are
 * positioned in world space; items in door racks are attached to their door
 * pivot so they swing with the door.
 */
export function FoodLayer({ placements, compartments, fridgeScene, onSelect }: FoodLayerProps) {
  // Closed-pose inverse matrices for the door pivots (captured while the doors
  // are at rest, i.e. before any animation runs).
  const pivotData = useMemo(() => {
    const data: Record<string, { pivot: THREE.Object3D; inverse: THREE.Matrix4 }> = {};
    for (const [parentKey, nodeName] of [
      ['leftDoor', 'LeftDoorPivot'],
      ['rightDoor', 'RightDoorPivot'],
    ] as const) {
      const pivot = fridgeScene.getObjectByName(nodeName);
      if (pivot) {
        pivot.updateWorldMatrix(true, false);
        data[parentKey] = { pivot, inverse: pivot.matrixWorld.clone().invert() };
      }
    }
    return data;
  }, [fridgeScene]);

  const byId = useMemo(() => new Map(compartments.map((c) => [c.id, c])), [compartments]);

  // Visual complexity budget: render at most N items per compartment - the
  // inventory list always shows everything.
  const MAX_RENDERED_PER_COMPARTMENT = 10;
  const perCompartment = new Map<string, number>();
  const budgeted = placements.filter((item) => {
    const count = perCompartment.get(item.compartmentId) ?? 0;
    if (count >= MAX_RENDERED_PER_COMPARTMENT) return false;
    perCompartment.set(item.compartmentId, count + 1);
    return true;
  });

  const worldItems: PlacedItem[] = [];
  const doorItems: Record<string, PlacedItem[]> = { leftDoor: [], rightDoor: [] };
  for (const item of budgeted) {
    const parent = byId.get(item.compartmentId)?.parent ?? 'fridge';
    if (parent === 'fridge') worldItems.push(item);
    else doorItems[parent].push(item);
  }

  return (
    <>
      {worldItems.map((item) => (
        <FoodItem key={item.recordId} item={item} onSelect={onSelect} />
      ))}
      {(['leftDoor', 'rightDoor'] as const).map((doorKey) => {
        const data = pivotData[doorKey];
        if (!data) return null;
        const v = new THREE.Vector3();
        return (
          <PivotChild key={doorKey} pivot={data.pivot}>
            {doorItems[doorKey].map((item) => {
              v.set(...item.position).applyMatrix4(data.inverse);
              return <FoodItem key={item.recordId} item={item} position={[v.x, v.y, v.z]} onSelect={onSelect} />;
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

function FoodItem({ item, position, onSelect }: { item: PlacedItem; position?: [number, number, number]; onSelect: (recordId: string) => void }) {
  const pos = position ?? item.position;
  const rot = item.rotation.map((d) => (d * Math.PI) / 180) as [number, number, number];
  return (
    <group
      position={pos}
      rotation={rot}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item.recordId);
      }}
    >
      <FoodModel modelKey={item.modelKey} size={item.dimensions} />
      <FoodHitbox dimensions={item.dimensions} />
    </group>
  );
}
