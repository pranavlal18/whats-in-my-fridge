/**
 * WebView 3D scene entry (bundled to assets/webview/fridge.html by
 * scripts/build-webview-scene.mjs).
 *
 * Fallback renderer for devices where native expo-gl crashes during
 * context creation (confirmed on OnePlus Nord 5). It mirrors the native
 * scene: same GLTF fridge, same pivots, same placement data, same
 * procedural food models — rendered by Chromium WebGL instead.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MODELS } from '../src/domain/FoodRegistry';
import { labelStyleFor } from '../src/domain/BitmapFont';
import {
  CONTACT_SHADOW_MATERIAL,
  UNIT_DISC,
  UNIT_EDGES,
  UNIT_GEOMETRY,
  getMaterial,
  partScale,
} from '../src/components/food/FoodAssets';

type Vec3 = [number, number, number];
type PlacedItem = {
  recordId: string;
  compartmentId: string;
  position: Vec3;
  rotation: Vec3;
  dimensions: Vec3;
  modelKey: string;
  label: string;
};
type Compartment = { id: string; parent: string };
type Pose = { leftDoor: number; rightDoor: number; freezer: boolean; vegetable: boolean };
type StateMessage = {
  type: 'state';
  gltf: Record<string, unknown> & { buffers?: Array<{ uri?: string; byteLength?: number }> };
  placements: PlacedItem[];
  compartments: Compartment[];
  pose: Pose;
  selectedId: string | null;
};

const FREEZER_TRAVEL = 24.75;
const VEGETABLE_TRAVEL = 18.75;
const DEG = Math.PI / 180;
const LABEL_PLANE = new THREE.PlaneGeometry(1, 1);

const container = document.getElementById('app') as HTMLElement;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9e7e2');
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
camera.position.set(1, 0.8, 2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.enablePan = false;
controls.minPolarAngle = THREE.MathUtils.degToRad(15);
controls.maxPolarAngle = THREE.MathUtils.degToRad(88);

scene.add(new THREE.HemisphereLight(0xffffff, 0xb7c2b2, 0.35));
scene.add(new THREE.AmbientLight(0xfff4e8, 0.5));
const keyLight = new THREE.DirectionalLight(0xfff0dc, 1);
keyLight.position.set(-180, 260, 190);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xeef4ff, 0.3);
fillLight.position.set(210, 130, 150);
scene.add(fillLight);
const innerLight = new THREE.PointLight(0xfff2df, 0.18, 1.1, 2);
innerLight.position.set(0, 0.8, 0.02);
scene.add(innerLight);

function post(message: Record<string, unknown>) {
  (window as unknown as { ReactNativeWebView?: { postMessage: (value: string) => void } }).ReactNativeWebView?.postMessage(
    JSON.stringify(message),
  );
}
window.addEventListener('error', (event) => post({ type: 'error', message: String(event.message ?? 'WebGL error') }));

// ---------------------------------------------------------------------------
// Fridge materials (mirrors the native material mapping)
// ---------------------------------------------------------------------------
function createMaterials() {
  return {
    exterior: new THREE.MeshStandardMaterial({ color: '#f5f1e8', roughness: 0.45, metalness: 0.04 }),
    interior: new THREE.MeshStandardMaterial({ color: '#cfcec9', roughness: 0.72, metalness: 0 }),
    silver: new THREE.MeshStandardMaterial({ color: '#c9ccd1', roughness: 0.35, metalness: 0.6 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#d8e6ea', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.45,
      depthWrite: false, side: THREE.DoubleSide, ior: 1.45, clearcoat: 1, clearcoatRoughness: 0.08,
    }),
    rack: new THREE.MeshStandardMaterial({ color: '#e8ecec', roughness: 0.4, metalness: 0, transparent: true, opacity: 0.4 }),
    gasket: new THREE.MeshStandardMaterial({ color: '#303032', roughness: 0.9, metalness: 0 }),
    drawer: new THREE.MeshStandardMaterial({ color: '#c9ced1', roughness: 0.35, metalness: 0, transparent: true, opacity: 0.45 }),
    light: new THREE.MeshStandardMaterial({ color: '#fff8ee', emissive: '#fff6e8', emissiveIntensity: 1.2, roughness: 0.4 }),
  };
}
type FridgeMaterials = ReturnType<typeof createMaterials>;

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

const NON_FRIDGE_NODES = [
  'Floor Shadow Catcher', 'Camera', 'Camera Front', 'Camera Interior',
  'Key Light', 'Fill Light', 'InteriorLight Source', 'SplineSkySun', 'SplineSkyAmbient',
];

// ---------------------------------------------------------------------------
// GLTF assembly (JSON doc + embedded base64 buffer -> GLB), as native loader
// ---------------------------------------------------------------------------
function decodeBase64(input: string): Uint8Array {
  const binary = atob(input.replace(/\s/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toGlb(doc: StateMessage['gltf'], binary: Uint8Array): ArrayBuffer {
  const jsonDoc: Record<string, unknown> = { ...doc, buffers: [{ byteLength: binary.byteLength }] };
  const jsonBytes = new TextEncoder().encode(JSON.stringify(jsonDoc));
  const jsonLength = Math.ceil(jsonBytes.length / 4) * 4;
  const binLength = Math.ceil(binary.length / 4) * 4;
  const buffer = new ArrayBuffer(12 + 8 + jsonLength + 8 + binLength);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let offset = 0;
  const write = (value: number) => { view.setUint32(offset, value, true); offset += 4; };
  write(0x46546c67); // glTF
  write(2);
  write(buffer.byteLength);
  write(jsonLength);
  write(0x4e4f534a); // JSON
  bytes.set(jsonBytes, offset);
  bytes.fill(0x20, offset + jsonBytes.length, offset + jsonLength);
  offset += jsonLength;
  write(binLength);
  write(0x004e4942); // BIN
  bytes.set(binary, offset);
  return buffer;
}

// ---------------------------------------------------------------------------
// Scene state
// ---------------------------------------------------------------------------
const PIVOT_NAMES: Record<string, string> = {
  leftDoor: 'LeftDoorPivot',
  rightDoor: 'RightDoorPivot',
  freezer: 'FreezerDrawerPivot',
  vegetable: 'VegetableDrawerPivot',
};
const PARENT_NODES: Record<string, string> = {
  leftDoor: 'LeftDoorPivot',
  rightDoor: 'RightDoorPivot',
  vegetableDrawer: 'VegetableDrawerPivot',
  freezerDrawer: 'FreezerDrawerPivot',
};

let fridgeScene: THREE.Group | null = null;
let pivots: Partial<Record<keyof typeof PIVOT_NAMES, THREE.Object3D>> = {};
let pivotBaseZ: Partial<Record<keyof typeof PIVOT_NAMES, number>> = {};
let contentsRoot = new THREE.Group();
let foodGroups: THREE.Group[] = [];
let highlights = new Map<string, THREE.LineSegments>();
let labelDisposables: Array<{ dispose: () => void }> = [];
let poseTarget: Pose = { leftDoor: 60, rightDoor: 60, freezer: false, vegetable: false };
let poseProgress: Record<string, number> = { leftDoor: 0, rightDoor: 0, freezer: 0, vegetable: 0 };
let selectedId: string | null = null;
let placementsSignature = '';

function fitCamera(center: THREE.Vector3, radius: number) {
  const aspect = (container.clientWidth || 1) / (container.clientHeight || 1);
  camera.aspect = aspect;
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const dist = Math.max(radius / Math.tan(vFov / 2), (radius * 0.8) / Math.tan(hFov / 2)) * 1.06;
  const azimuth = THREE.MathUtils.degToRad(-28);
  const elevation = THREE.MathUtils.degToRad(10);
  const phi = Math.PI / 2 - elevation;
  camera.position.set(
    center.x + dist * Math.sin(phi) * Math.sin(azimuth),
    center.y + dist * Math.cos(phi),
    center.z + dist * Math.sin(phi) * Math.cos(azimuth),
  );
  controls.target.copy(center);
  controls.minDistance = dist * 0.45;
  controls.maxDistance = dist * 2.2;
  camera.updateProjectionMatrix();
  controls.update();
}

async function loadFridge(gltfDoc: StateMessage['gltf']) {
  const bufferUri = gltfDoc.buffers?.[0]?.uri ?? '';
  if (!bufferUri.startsWith('data:')) throw new Error('fridge.gltf has no embedded buffer');
  const binary = decodeBase64(bufferUri.slice(bufferUri.indexOf(',') + 1));
  const gltf = await new GLTFLoader().parseAsync(toGlb(gltfDoc, binary), '');
  const loaded = gltf.scene.clone(true);

  const helpers: THREE.Object3D[] = [];
  loaded.traverse((o) => {
    if (NON_FRIDGE_NODES.includes(o.name) || (o as THREE.Light).isLight || (o as THREE.Camera).isCamera) helpers.push(o);
  });
  for (const helper of helpers) helper.parent?.remove(helper);

  const materials = createMaterials();
  loaded.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.material = materialFor(mesh.name, materials);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    }
  });

  loaded.updateMatrixWorld(true);
  const box = new THREE.Box3();
  loaded.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld));
    }
  });
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  fridgeScene = loaded;
  scene.add(loaded);
  contentsRoot = new THREE.Group();
  contentsRoot.name = 'FridgeContentsRoot';
  scene.add(contentsRoot);

  pivots = {};
  pivotBaseZ = {};
  (Object.keys(PIVOT_NAMES) as Array<keyof typeof PIVOT_NAMES>).forEach((keyName) => {
    const pivot = loaded.getObjectByName(PIVOT_NAMES[keyName]);
    if (pivot) {
      pivots[keyName] = pivot;
      pivotBaseZ[keyName] = pivot.position.z;
    }
  });

  fitCamera(center, Math.max(size.x, size.y, size.z) / 2);
}

function makeLabelTexture(text: string, category: string): THREE.CanvasTexture {
  const style = labelStyleFor(category as never);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = style.accent;
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillStyle = style.ink;
  ctx.font = '600 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase().slice(0, 14), 128, 38);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function clearFoods() {
  for (const group of foodGroups) {
    group.parent?.remove(group);
  }
  foodGroups = [];
  highlights = new Map();
  for (const disposable of labelDisposables) disposable.dispose();
  labelDisposables = [];
}

function buildFoods(placements: PlacedItem[], compartments: Compartment[]) {
  if (!fridgeScene) return;
  clearFoods();
  scene.updateMatrixWorld(true);
  const byId = new Map(compartments.map((c) => [c.id, c]));
  const perCompartment = new Map<string, number>();
  const MAX_RENDERED = 10;

  for (const item of placements) {
    const count = perCompartment.get(item.compartmentId) ?? 0;
    if (count >= MAX_RENDERED) continue;
    perCompartment.set(item.compartmentId, count + 1);

    const def = MODELS[item.modelKey];
    if (!def) continue;
    const [w, h, d] = item.dimensions;
    const group = new THREE.Group();
    group.position.set(...item.position);
    group.rotation.set(item.rotation[0] * DEG, item.rotation[1] * DEG, item.rotation[2] * DEG);
    group.userData.recordId = item.recordId;

    const shadow = new THREE.Mesh(UNIT_DISC, CONTACT_SHADOW_MATERIAL);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -h / 2 + 0.0012;
    shadow.scale.set(w * 0.96, d * 0.96, 1);
    shadow.renderOrder = 1;
    group.add(shadow);

    const modelGroup = new THREE.Group();
    modelGroup.scale.set(w / def.dims[0], h / def.dims[1], d / def.dims[2]);
    for (const part of def.parts) {
      const mesh = new THREE.Mesh(UNIT_GEOMETRY[part.shape], getMaterial(part.material));
      mesh.position.set(...(part.position ?? [0, 0, 0]));
      if (part.rotation) mesh.rotation.set(part.rotation[0] * DEG, part.rotation[1] * DEG, part.rotation[2] * DEG);
      mesh.scale.set(...partScale(part.shape, part.args));
      modelGroup.add(mesh);
    }
    group.add(modelGroup);

    if (def.labelable) {
      const texture = makeLabelTexture(item.label, def.category);
      labelDisposables.push(texture);
      const labelMaterial = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
      labelDisposables.push(labelMaterial);
      const label = new THREE.Mesh(LABEL_PLANE, labelMaterial);
      const aspect = texture.image.width / texture.image.height;
      const labelW = Math.min(w * 0.8, h * 0.45 * aspect);
      label.scale.set(labelW, labelW / aspect, 1);
      label.position.set(0, -h * 0.08, d / 2 + 0.0008);
      group.add(label);
    }

    const hitbox = new THREE.Mesh(
      UNIT_GEOMETRY.box,
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitbox.scale.set(Math.max(w * 1.35, 0.03), Math.max(h * 1.35, 0.03), Math.max(d * 1.35, 0.03));
    hitbox.userData.recordId = item.recordId;
    group.add(hitbox);

    const highlight = new THREE.LineSegments(
      UNIT_EDGES,
      new THREE.LineBasicMaterial({ color: '#245C45', transparent: true, opacity: 0.9 }),
    );
    highlight.scale.set(w * 1.12 + 0.004, h * 1.12 + 0.004, d * 1.12 + 0.004);
    highlight.visible = item.recordId === selectedId;
    group.add(highlight);
    highlights.set(item.recordId, highlight);

    const parentKey = byId.get(item.compartmentId)?.parent ?? 'fridge';
    const pivotName = PARENT_NODES[parentKey];
    const pivot = pivotName ? fridgeScene.getObjectByName(pivotName) : undefined;
    if (pivot) {
      contentsRoot.add(group);
      contentsRoot.updateMatrixWorld(true);
      pivot.attach(group);
    } else {
      contentsRoot.add(group);
    }
    foodGroups.push(group);
  }
}

function applySelection() {
  highlights.forEach((line, id) => {
    line.visible = id === selectedId;
  });
}

function drivePivots(delta: number) {
  const step = Math.min(delta, 0.05);
  const targets: Record<string, number> = {
    leftDoor: -THREE.MathUtils.degToRad(THREE.MathUtils.clamp(poseTarget.leftDoor, 0, 105)),
    rightDoor: THREE.MathUtils.degToRad(THREE.MathUtils.clamp(poseTarget.rightDoor, 0, 105)),
    freezer: poseTarget.freezer ? FREEZER_TRAVEL : 0,
    vegetable: poseTarget.vegetable ? VEGETABLE_TRAVEL : 0,
  };
  (Object.keys(PIVOT_NAMES) as Array<keyof typeof PIVOT_NAMES>).forEach((keyName) => {
    const pivot = pivots[keyName];
    if (!pivot) return;
    const target = targets[keyName];
    let next = THREE.MathUtils.damp(poseProgress[keyName], target, 7, step);
    if (Math.abs(next - target) < 0.002) next = target;
    poseProgress[keyName] = next;
    if (keyName === 'leftDoor' || keyName === 'rightDoor') {
      pivot.rotation.y = next;
    } else {
      pivot.position.z = (pivotBaseZ[keyName] ?? 0) + next;
    }
  });
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  drivePivots(delta);
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  const width = container.clientWidth || 1;
  const height = container.clientHeight || 1;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
});

// Tap-to-select (small movement between pointerdown/up counts as a tap).
let downX = 0;
let downY = 0;
renderer.domElement.addEventListener('pointerdown', (event) => {
  downX = event.clientX;
  downY = event.clientY;
});
renderer.domElement.addEventListener('pointerup', (event) => {
  if (Math.hypot(event.clientX - downX, event.clientY - downY) > 8) return;
  const rect = renderer.domElement.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
  const hits = raycaster.intersectObjects(foodGroups, true);
  for (const hit of hits) {
    let node: THREE.Object3D | null = hit.object;
    while (node) {
      const recordId = node.userData.recordId as string | undefined;
      if (recordId) {
        post({ type: 'select', id: recordId });
        return;
      }
      node = node.parent;
    }
  }
});

let started = false;
async function handleState(message: StateMessage) {
  poseTarget = message.pose;
  selectedId = message.selectedId;
  if (!started) {
    started = true;
    await loadFridge(message.gltf);
  }
  const signature = JSON.stringify(message.placements);
  if (signature !== placementsSignature) {
    placementsSignature = signature;
    buildFoods(message.placements, message.compartments);
  }
  applySelection();
  post({ type: 'ready' });
}

function onMessageEvent(event: MessageEvent) {
  try {
    const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
    if (data?.type === 'state') {
      void handleState(data as StateMessage).catch((error) =>
        post({ type: 'error', message: error instanceof Error ? error.message : String(error) }),
      );
    }
  } catch {
    // Ignore non-JSON messages.
  }
}
window.addEventListener('message', onMessageEvent);
document.addEventListener('message', onMessageEvent as EventListener);
post({ type: 'webview-ready' });
