import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { MaterialKey } from '../../domain/FoodRegistry';

/**
 * Shared geometry + material + procedural-texture caches.
 * Every texture is built as a tiny DataTexture (no DOM canvas), so it renders
 * identically on native expo-gl and the WebView Three.js fallback.
 */

function createBottleGeometry(): THREE.LatheGeometry {
  // Normalized unit bottle: radius ~0.5 at body, height 1 (-0.5..+0.5).
  const pts = [
    new THREE.Vector2(0.0, -0.5),
    new THREE.Vector2(0.42, -0.5),
    new THREE.Vector2(0.48, -0.45),
    new THREE.Vector2(0.5, -0.34),
    new THREE.Vector2(0.5, 0.14),
    new THREE.Vector2(0.47, 0.24),
    new THREE.Vector2(0.32, 0.34),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.24, 0.5),
    new THREE.Vector2(0.0, 0.5),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

function createTubGeometry(): THREE.LatheGeometry {
  // Slightly flared tub with rounded bottom edge: radius 0.5 at top, height 1.
  const pts = [
    new THREE.Vector2(0.0, -0.5),
    new THREE.Vector2(0.38, -0.5),
    new THREE.Vector2(0.43, -0.44),
    new THREE.Vector2(0.48, 0.35),
    new THREE.Vector2(0.5, 0.48),
    new THREE.Vector2(0.5, 0.5),
    new THREE.Vector2(0.0, 0.5),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

function createEggGeometry(): THREE.LatheGeometry {
  // Classic oval egg silhouette, slightly narrower toward the top (+Y).
  const pts: THREE.Vector2[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = Math.PI * (t - 0.5);
    const y = Math.sin(angle) * 0.5;
    const taper = 1 - 0.24 * Math.sin(angle);
    const r = Math.max(0, Math.cos(angle) * 0.5 * taper);
    pts.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(pts, 16);
}

export const UNIT_GEOMETRY = {
  box: new THREE.BoxGeometry(1, 1, 1),
  roundedBox: new RoundedBoxGeometry(1, 1, 1, 2, 0.14),
  sphere: new THREE.SphereGeometry(0.5, 20, 14),
  cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 20),
  cone: new THREE.ConeGeometry(0.5, 1, 18),
  /** 4-sided cone - a milk-carton gable when rotated 45° about Y. */
  pyramid: new THREE.ConeGeometry(0.5, 1, 4),
  bottleBody: createBottleGeometry(),
  tub: createTubGeometry(),
  egg: createEggGeometry(),
} as const;

/** Shared wireframe edges (kept for backwards compatibility). */
export const UNIT_EDGES = new THREE.EdgesGeometry(UNIT_GEOMETRY.box);

/** Shared unit plane for label decals. */
export const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);

/** Shared disc used for soft radial contact shadows under food items. */
export const UNIT_DISC = new THREE.CircleGeometry(0.5, 24);

/** Shared flat ring for the subtle base selection halo. */
export const SELECTION_RING_GEOMETRY = new THREE.RingGeometry(0.42, 0.54, 32);

function createRadialShadowTexture(size: number, maxAlpha: number, rgb: [number, number, number]): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const center = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - center) / center;
      const dy = (y - center) / center;
      const dist = Math.min(1, Math.hypot(dx, dy));
      // Smooth gaussian-like falloff so edges completely vanish
      const falloff = Math.pow(1 - dist, 2.2);
      const i = (y * size + x) * 4;
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
      data[i + 3] = Math.round(falloff * maxAlpha * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/** Deterministic PRNG for repeatable procedural surface bump textures. */
function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function createNoiseBumpTexture(size: number, mode: 'dimple' | 'fiber' | 'grain'): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 128;
      if (mode === 'dimple') {
        // Fine citrus-peel dimple pattern
        const s1 = Math.sin((x / size) * Math.PI * 16) * Math.sin((y / size) * Math.PI * 16);
        const n = hash2(x, y, 3);
        v = Math.round(135 + s1 * 40 + (n - 0.5) * 45);
      } else if (mode === 'fiber') {
        // Horizontal fibrous striations for coconut husk / ginger / stems
        const streak = hash2(Math.floor(x / 4), y, 11);
        const fine = hash2(x, y, 19);
        v = Math.round(100 + streak * 110 + (fine - 0.5) * 40);
      } else {
        // Organic crust/produce speckle
        const n1 = hash2(Math.floor(x / 2), Math.floor(y / 2), 23);
        const n2 = hash2(x, y, 31);
        v = Math.round(110 + n1 * 90 + (n2 - 0.5) * 45);
      }
      const clamped = Math.max(0, Math.min(255, v));
      const i = (y * size + x) * 4;
      data[i] = clamped;
      data[i + 1] = clamped;
      data[i + 2] = clamped;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

let cachedContactMaterial: THREE.MeshBasicMaterial | null = null;
export function getContactShadowMaterial(): THREE.MeshBasicMaterial {
  if (!cachedContactMaterial) {
    cachedContactMaterial = new THREE.MeshBasicMaterial({
      map: createRadialShadowTexture(48, 0.32, [26, 38, 28]),
      transparent: true,
      depthWrite: false,
    });
  }
  return cachedContactMaterial;
}

/** Backwards-compatible singleton export used by existing imports. */
export const CONTACT_SHADOW_MATERIAL = getContactShadowMaterial();

let cachedFloorShadowMaterial: THREE.MeshBasicMaterial | null = null;
export function getFloorShadowMaterial(): THREE.MeshBasicMaterial {
  if (!cachedFloorShadowMaterial) {
    cachedFloorShadowMaterial = new THREE.MeshBasicMaterial({
      map: createRadialShadowTexture(64, 0.24, [42, 40, 36]),
      transparent: true,
      depthWrite: false,
    });
  }
  return cachedFloorShadowMaterial;
}

export const SELECTION_RING_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#245C45',
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
  side: THREE.DoubleSide,
});

const bumpCache: Partial<Record<'dimple' | 'fiber' | 'grain', THREE.DataTexture>> = {};
function getBump(mode: 'dimple' | 'fiber' | 'grain'): THREE.DataTexture {
  if (!bumpCache[mode]) bumpCache[mode] = createNoiseBumpTexture(64, mode);
  return bumpCache[mode]!;
}

export type FoodShape = keyof typeof UNIT_GEOMETRY;

type MaterialDef = THREE.MeshPhysicalMaterialParameters & { bumpMode?: 'dimple' | 'fiber' | 'grain' };

const MATERIAL_DEFS: Record<MaterialKey, MaterialDef> = {
  produceRed: { color: '#cf3f29', roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.22 },
  produceRedDark: { color: '#a8311f', roughness: 0.42, clearcoat: 0.38, clearcoatRoughness: 0.26 },
  produceOrange: { color: '#e5792e', roughness: 0.56, bumpMode: 'grain', bumpScale: 0.0025 },
  citrusOrange: { color: '#ec8b26', roughness: 0.46, clearcoat: 0.25, clearcoatRoughness: 0.4, bumpMode: 'dimple', bumpScale: 0.004 },
  produceGreen: { color: '#4d873b', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.32 },
  capsicumGreen: { color: '#397d2f', roughness: 0.26, clearcoat: 0.72, clearcoatRoughness: 0.16 },
  chilliGreen: { color: '#3b8d2d', roughness: 0.24, clearcoat: 0.75, clearcoatRoughness: 0.18 },
  beanGreen: { color: '#4d8e3e', roughness: 0.46, clearcoat: 0.15, clearcoatRoughness: 0.45 },
  leafGreen: { color: '#3f7337', roughness: 0.62 },
  leafDark: { color: '#274d28', roughness: 0.64 },
  herbFresh: { color: '#4e9642', roughness: 0.56 },
  stemBrown: { color: '#6b4f2a', roughness: 0.88, bumpMode: 'fiber', bumpScale: 0.003 },
  coconutBrown: { color: '#6b4a2e', roughness: 0.9, bumpMode: 'fiber', bumpScale: 0.008 },
  coconutDark: { color: '#312015', roughness: 0.92 },
  gingerTan: { color: '#c8a675', roughness: 0.82, bumpMode: 'fiber', bumpScale: 0.004 },
  gingerDark: { color: '#a58456', roughness: 0.85, bumpMode: 'fiber', bumpScale: 0.004 },
  fishPink: { color: '#e89d86', roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 },
  fishPale: { color: '#f4c7b5', roughness: 0.42 },
  meatRed: { color: '#b43f36', roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.38 },
  chickenPale: { color: '#ecc8a6', roughness: 0.48 },
  dairyWhite: { color: '#f6f4ef', roughness: 0.32, clearcoat: 0.18, clearcoatRoughness: 0.35 },
  batterCream: { color: '#f0ead8', roughness: 0.45 },
  milkGlass: { color: '#eef4f7', roughness: 0.12, transparent: true, opacity: 0.38, depthWrite: false, clearcoat: 0.9, clearcoatRoughness: 0.08 },
  butterYellow: { color: '#f2da72', roughness: 0.4 },
  cheeseOrange: { color: '#f1ebe0', roughness: 0.5, bumpMode: 'grain', bumpScale: 0.0015 },
  plasticClear: { color: '#ffffff', roughness: 0.08, transparent: true, opacity: 0.26, depthWrite: false, clearcoat: 0.85, clearcoatRoughness: 0.1 },
  plasticWhite: { color: '#f0eee9', roughness: 0.32, clearcoat: 0.2, clearcoatRoughness: 0.32 },
  plasticGrey: { color: '#a8abae', roughness: 0.42 },
  glassBlue: { color: '#d4e8ee', roughness: 0.08, transparent: true, opacity: 0.32, depthWrite: false, clearcoat: 1.0, clearcoatRoughness: 0.06 },
  eggCream: { color: '#ddd2bf', roughness: 0.86, bumpMode: 'grain', bumpScale: 0.003 },
  eggShell: { color: '#f7f1e6', roughness: 0.36, clearcoat: 0.15, clearcoatRoughness: 0.4 },
  bottleBlue: { color: '#7fa8c9', roughness: 0.26, clearcoat: 0.5 },
  jarAmber: { color: '#c4832b', roughness: 0.22, clearcoat: 0.65, clearcoatRoughness: 0.14 },
  juiceOrange: { color: '#f08b1a', roughness: 0.28, clearcoat: 0.4 },
  ketchupRed: { color: '#b5241b', roughness: 0.22, clearcoat: 0.72, clearcoatRoughness: 0.16 },
  oilGold: { color: '#d7a228', roughness: 0.18, clearcoat: 0.65, clearcoatRoughness: 0.15 },
  capBlue: { color: '#3b6fa0', roughness: 0.34, clearcoat: 0.25 },
  capOrange: { color: '#e06c14', roughness: 0.34, clearcoat: 0.25 },
  capRed: { color: '#8f1b15', roughness: 0.34, clearcoat: 0.25 },
  capGreen: { color: '#2b6f4e', roughness: 0.34, clearcoat: 0.25 },
  labelCream: { color: '#f4eee0', roughness: 0.68 },
  metalSteel: { color: '#cfd3d8', roughness: 0.22, metalness: 0.82 },
  breadCrust: { color: '#c6854d', roughness: 0.82, bumpMode: 'grain', bumpScale: 0.005 },
  creamWhite: { color: '#fff3da', roughness: 0.32, clearcoat: 0.22 },
  berryAccent: { color: '#b24b6a', roughness: 0.34, clearcoat: 0.28 },
  pouchGreen: { color: '#237857', roughness: 0.38, clearcoat: 0.32, clearcoatRoughness: 0.28 },
  parathaCream: { color: '#efe4c8', roughness: 0.56, bumpMode: 'grain', bumpScale: 0.002 },
  parathaBlue: { color: '#4f8db8', roughness: 0.36, clearcoat: 0.3 },
  sageGreen: { color: '#6b9a74', roughness: 0.32, clearcoat: 0.25 },
  bowlCream: { color: '#f4f1e8', roughness: 0.18, clearcoat: 0.55 },
};

const materialCache = new Map<MaterialKey, THREE.MeshPhysicalMaterial>();

export function getMaterial(key: MaterialKey): THREE.MeshPhysicalMaterial {
  let material = materialCache.get(key);
  if (!material) {
    const { bumpMode, ...params } = MATERIAL_DEFS[key];
    material = new THREE.MeshPhysicalMaterial({
      ...params,
      ...(bumpMode ? { bumpMap: getBump(bumpMode) } : {}),
    });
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
    case 'roundedBox':
    case 'sphere':
    case 'pyramid':
    case 'egg':
      return [args.width ?? 1, args.height ?? 1, args.depth ?? 1];
    case 'cylinder':
    case 'cone':
    case 'bottleBody':
    case 'tub':
      return [(args.radius ?? 0.5) * 2, args.height ?? 1, (args.radius ?? 0.5) * 2];
  }
}
