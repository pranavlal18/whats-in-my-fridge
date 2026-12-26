import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import fridgeGltf from '../../../assets/3d/fridge/fridge.gltf.json';

/** Which moving parts of the fridge are open, and how far. */
export type FridgePose = {
  /** Door opening angle in degrees: 0 = closed, 105 = fully open. */
  leftDoor: number;
  rightDoor: number;
  freezer: boolean;
  vegetable: boolean;
};

/** The sanitized fridge scene plus its measured bounds. */
export type FridgeAsset = {
  scene: THREE.Group;
  /** Center of the fridge bounding box (world units). */
  center: [number, number, number];
  /** Half of the largest bounding-box dimension. */
  radius: number;
  dispose: () => void;
};

// Studio helpers that Spline exports alongside the fridge; they are not part
// of the appliance and must not render in the app (we light the scene ourselves).
const NON_FRIDGE_NODES = [
  'Floor Shadow Catcher',
  'Camera',
  'Camera Front',
  'Camera Interior',
  'Key Light',
  'Fill Light',
  'InteriorLight Source',
  'SplineSkySun',
  'SplineSkyAmbient',
];

type FridgeMaterials = ReturnType<typeof createMaterials>;

function createMaterials() {
  return {
    exterior: new THREE.MeshPhysicalMaterial({ color: '#f5f1e8', roughness: 0.36, metalness: 0.04, clearcoat: 0.28, clearcoatRoughness: 0.25 }),
    interior: new THREE.MeshStandardMaterial({ color: '#d8d8d4', roughness: 0.65, metalness: 0 }),
    silver: new THREE.MeshStandardMaterial({ color: '#cfd3d8', roughness: 0.26, metalness: 0.78 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#cfe4ea',
      roughness: 0.09,
      metalness: 0,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
      ior: 1.48,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    rack: new THREE.MeshPhysicalMaterial({
      color: '#e8eff0',
      roughness: 0.22,
      metalness: 0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 0.6,
    }),
    gasket: new THREE.MeshStandardMaterial({ color: '#2d2d30', roughness: 0.88, metalness: 0 }),
    drawer: new THREE.MeshPhysicalMaterial({
      color: '#d2dade',
      roughness: 0.24,
      metalness: 0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
    }),
    light: new THREE.MeshStandardMaterial({ color: '#fffaf2', emissive: '#fff4de', emissiveIntensity: 1.8, roughness: 0.3 }),
  };
}

/** Map a verified GLTF mesh name to one of the reusable materials. */
function materialFor(name: string, m: FridgeMaterials): THREE.Material {
  if (/Gasket/.test(name)) return m.gasket;
  if (/(HingePin|Handle|Runner)/.test(name)) return m.silver;
  if (/^InteriorLight$/.test(name)) return m.light;
  if (/Bracket/.test(name)) return m.interior;
  if (/(Shelf|Shelf Edge)/.test(name)) return m.glass;
  if (/Rack/.test(name)) return m.rack;
  if (/^FreezerDrawerFront$/.test(name)) return m.exterior;
  if (/^(FreezerDrawer|VegetableDrawer)/.test(name)) return m.drawer;
  if (/^(Liner |FreezerGuide|Cabinet Divider|Cabinet Plinth)/.test(name)) return m.interior;
  if (/^(Cabinet |.*DoorMesh$)/.test(name)) return m.exterior;
  return m.interior;
}

let cached: Promise<FridgeAsset> | null = null;

/** Load the bundled fridge.gltf once; later calls reuse the same scene. */
export function loadFridgeAsset(): Promise<FridgeAsset> {
  if (!cached) {
    cached = loadFridgeAssetOnce().catch((error) => {
      cached = null;
      throw error;
    });
  }
  return cached;
}

type GltfDocument = { buffers?: { uri?: string; byteLength?: number }[] } & Record<string, unknown>;

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BASE64_LOOKUP = (() => {
  const table = new Uint8Array(128);
  for (let i = 0; i < BASE64_CHARS.length; i++) table[BASE64_CHARS.charCodeAt(i)] = i;
  return table;
})();

/** Minimal base64 decoder (Hermes has no Buffer). */
function decodeBase64(input: string): Uint8Array {
  const clean = input.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n =
      (BASE64_LOOKUP[clean.charCodeAt(i)] << 18) |
      (BASE64_LOOKUP[clean.charCodeAt(i + 1)] << 12) |
      (BASE64_LOOKUP[clean.charCodeAt(i + 2)] << 6) |
      BASE64_LOOKUP[clean.charCodeAt(i + 3)];
    out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

/** UTF-8 encode without TextEncoder (not guaranteed on Hermes). */
function utf8Encode(text: string): Uint8Array {
  const out = new Uint8Array(text.length * 3);
  let o = 0;
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i += 1;
      }
    }
    if (code < 0x80) out[o++] = code;
    else if (code < 0x800) {
      out[o++] = 0xc0 | (code >> 6);
      out[o++] = 0x80 | (code & 63);
    } else if (code < 0x10000) {
      out[o++] = 0xe0 | (code >> 12);
      out[o++] = 0x80 | ((code >> 6) & 63);
      out[o++] = 0x80 | (code & 63);
    } else {
      out[o++] = 0xf0 | (code >> 18);
      out[o++] = 0x80 | ((code >> 12) & 63);
      out[o++] = 0x80 | ((code >> 6) & 63);
      out[o++] = 0x80 | (code & 63);
    }
  }
  return out.subarray(0, o);
}

/**
 * Assemble a binary GLB (JSON chunk + BIN chunk) from the JSON document and its
 * embedded buffer, so GLTFLoader never fetches a data: URI - React Native's
 * fetch cannot resolve those, which leaves the load pending forever.
 */
function toGlb(doc: GltfDocument, binary: Uint8Array): ArrayBuffer {
  const json: GltfDocument = { ...doc };
  if (json.buffers && json.buffers.length > 0) json.buffers = [{ byteLength: binary.byteLength }];
  const jsonBytes = utf8Encode(JSON.stringify(json));
  const jsonLength = Math.ceil(jsonBytes.length / 4) * 4;
  const binLength = Math.ceil(binary.length / 4) * 4;
  const total = 12 + 8 + jsonLength + 8 + binLength;
  const buffer = new ArrayBuffer(total);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let offset = 0;
  const write = (value: number) => {
    view.setUint32(offset, value, true);
    offset += 4;
  };
  write(0x46546c67); // 'glTF'
  write(2);
  write(total);
  write(jsonLength);
  write(0x4e4f534a); // 'JSON'
  bytes.set(jsonBytes, offset);
  bytes.fill(0x20, offset + jsonBytes.length, offset + jsonLength);
  offset += jsonLength;
  write(binLength);
  write(0x004e4942); // 'BIN'
  bytes.set(binary, offset);
  return buffer;
}

async function loadFridgeAssetOnce(): Promise<FridgeAsset> {
  // The .gltf is bundled as a JSON module (fridge.gltf.json is generated from
  // fridge.gltf by scripts/prepare-asset.mjs) - no native file-system access.
  const doc = fridgeGltf as unknown as GltfDocument;
  const bufferUri = doc.buffers?.[0]?.uri;
  if (!bufferUri || !bufferUri.startsWith('data:')) throw new Error('fridge.gltf has no embedded buffer');
  const binary = decodeBase64(bufferUri.slice(bufferUri.indexOf(',') + 1));
  const gltf = await new GLTFLoader().parseAsync(toGlb(doc, binary), '');
  // Clone so per-instance edits never touch the loader's cached originals.
  const scene = gltf.scene.clone(true);

  // Remove studio helpers (floor, cameras, exported lights).
  const helpers: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (NON_FRIDGE_NODES.includes(o.name) || (o as THREE.Light).isLight || (o as THREE.Camera).isCamera) helpers.push(o);
  });
  for (const helper of helpers) helper.parent?.remove(helper);

  // Reconstruct materials on the verified meshes only.
  const materials = createMaterials();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.material = materialFor(mesh.name, materials);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    }
  });

  // Measure the real bounds (the exported origin is not assumed to be at floor level).
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld));
    }
  });
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  return {
    scene,
    center: [center.x, center.y, center.z],
    radius: Math.max(size.x, size.y, size.z) / 2,
    dispose: () => {
      Object.values(materials).forEach((m) => m.dispose());
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.geometry?.dispose();
      });
    },
  };
}
