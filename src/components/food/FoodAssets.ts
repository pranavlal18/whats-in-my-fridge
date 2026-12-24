import * as THREE from 'three';
import type { MaterialKey } from '../../domain/FoodRegistry';

/**
 * Shared geometry + material caches. One unit primitive per shape, scaled per
 * part - so dozens of food models cost a handful of geometries and materials.
 */

export const UNIT_GEOMETRY = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(0.5, 12, 8),
  cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
  cone: new THREE.ConeGeometry(0.5, 1, 14),
  /** 4-sided cone - a milk-carton gable when rotated 45° about Y. */
  pyramid: new THREE.ConeGeometry(0.5, 1, 4),
} as const;

/** Shared wireframe edges for the selection highlight. */
export const UNIT_EDGES = new THREE.EdgesGeometry(UNIT_GEOMETRY.box);

/** Shared unit plane for label decals. */
export const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);

/** Shared disc used as a cheap fake contact shadow under placed food. */
export const UNIT_DISC = new THREE.CircleGeometry(0.5, 20);
export const CONTACT_SHADOW_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#22301f',
  transparent: true,
  opacity: 0.13,
  depthWrite: false,
});

export type FoodShape = keyof typeof UNIT_GEOMETRY;

type MaterialDef = THREE.MeshStandardMaterialParameters;

const MATERIAL_DEFS: Record<MaterialKey, MaterialDef> = {
  produceRed: { color: '#d1462f', roughness: 0.55 },
  produceRedDark: { color: '#b03a26', roughness: 0.5 },
  produceOrange: { color: '#e07b39', roughness: 0.6 },
  produceGreen: { color: '#5c8a4a', roughness: 0.55 },
  leafGreen: { color: '#3f6b3a', roughness: 0.65 },
  leafDark: { color: '#2f5230', roughness: 0.65 },
  stemBrown: { color: '#6b4f2a', roughness: 0.85 },
  fishPink: { color: '#e8a08a', roughness: 0.5 },
  fishPale: { color: '#f2c4b2', roughness: 0.45 },
  meatRed: { color: '#b8453c', roughness: 0.55 },
  chickenPale: { color: '#e8c8a8', roughness: 0.55 },
  dairyWhite: { color: '#f4f2ee', roughness: 0.4 },
  butterYellow: { color: '#f0d878', roughness: 0.45 },
  cheeseOrange: { color: '#e8c070', roughness: 0.5 },
  plasticClear: { color: '#ffffff', roughness: 0.08, transparent: true, opacity: 0.22, depthWrite: false },
  plasticWhite: { color: '#eceae6', roughness: 0.35 },
  plasticGrey: { color: '#b8b6b2', roughness: 0.5 },
  glassBlue: { color: '#cfe0e6', roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false },
  eggCream: { color: '#f0e8d8', roughness: 0.5 },
  eggShell: { color: '#f6f1e6', roughness: 0.35 },
  bottleBlue: { color: '#7fa8c9', roughness: 0.3 },
  jarAmber: { color: '#c98f3f', roughness: 0.25 },
  capBlue: { color: '#4a7ba6', roughness: 0.4 },
  labelCream: { color: '#f0ead8', roughness: 0.7 },
  metalSteel: { color: '#c9ccd1', roughness: 0.25, metalness: 0.7 },
  breadCrust: { color: '#c68b59', roughness: 0.78 },
  creamWhite: { color: '#fff3d6', roughness: 0.35 },
  pouchGreen: { color: '#2a7b5c', roughness: 0.45 },
  sageGreen: { color: '#a9c7ad', roughness: 0.3 },
  bowlCream: { color: '#f4f1e8', roughness: 0.2 },
};

const materialCache = new Map<MaterialKey, THREE.MeshStandardMaterial>();

export function getMaterial(key: MaterialKey): THREE.MeshStandardMaterial {
  let material = materialCache.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial(MATERIAL_DEFS[key]);
    material.name = key;
    materialCache.set(key, material);
  }
  return material;
}

/** Per-part mesh scale for a unit primitive. */
export function partScale(
  shape: FoodShape,
  args: Record<string, number>,
): [number, number, number] {
  switch (shape) {
    case 'box':
    case 'sphere':
    case 'pyramid':
      return [args.width ?? 1, args.height ?? 1, args.depth ?? 1];
    case 'cylinder':
    case 'cone':
      return [(args.radius ?? 0.5) * 2, args.height ?? 1, (args.radius ?? 0.5) * 2];
  }
}
