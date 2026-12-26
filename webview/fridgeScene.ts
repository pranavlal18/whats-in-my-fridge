/**
 * WebView 3D scene entry (bundled to assets/webview/fridge.html by
 * scripts/build-webview-scene.mjs).
 *
 * Fallback renderer for devices where native expo-gl crashes during
 * context creation. Mirrors the native scene: same GLTF fridge, pivots,
 * procedural food models, lighting/IBL, floor shadow, selection halo,
 * freezer-front fade, and choreographed camera/door/drawer transitions.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MODELS } from '../src/domain/FoodRegistry';
import { labelStyleFor } from '../src/domain/BitmapFont';
import {
  CONTACT_SHADOW_MATERIAL,
  SELECTION_RING_GEOMETRY,
  SELECTION_RING_MATERIAL,
  UNIT_DISC,
  UNIT_GEOMETRY,
  getFloorShadowMaterial,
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
type InspectionMode = 'freezer' | 'vegetable' | 'shelves' | 'doors' | null;
type InspectionView = { target: Vec3; distance: number; azimuth: number; elevation: number };
type StateMessage = {
  type: 'state';
  gltf?: Record<string, unknown> & { buffers?: Array<{ uri?: string; byteLength?: number }> };
  placements?: PlacedItem[];
  compartments?: Compartment[];
  pose: Pose;
  selectedId: string | null;
  inspection?: InspectionMode;
};

const FREEZER_TRAVEL = 24.75;
const VEGETABLE_TRAVEL = 12.5;
const MAX_RENDERED = 14;
const DEG = Math.PI / 180;
const LABEL_PLANE = new THREE.PlaneGeometry(1, 1);

const INSPECTION_VIEWS: Record<Exclude<InspectionMode, null>, InspectionView> = {
  freezer: { target: [0, 0.14, 0.2], distance: 1.05, azimuth: -24, elevation: 38 },
  vegetable: { target: [0, 0.39, 0.035], distance: 0.82, azimuth: -24, elevation: 34 },
  shelves: { target: [0, 0.62, 0.02], distance: 1.18, azimuth: -28, elevation: 28 },
  doors: { target: [0, 0.55, 0.18], distance: 1.08, azimuth: -20, elevation: 18 },
};
const FREEZER_FRONT_NODES = ['FreezerDrawerFront', 'FreezerDrawerHandle', 'FreezerDrawerMesh Front Inner'];

const container = document.getElementById('app') as HTMLElement;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9e7e2');
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
camera.position.set(1, 0.8, 2);

// Lightweight procedural environment map (zero external HDR)
try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.36;
  room.dispose();
  pmrem.dispose();
} catch {
  // Keep direct lighting only if WebGL rejects PMREM render targets.
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.enablePan = false;
controls.minPolarAngle = THREE.MathUtils.degToRad(15);
controls.maxPolarAngle = THREE.MathUtils.degToRad(88);

scene.add(new THREE.HemisphereLight(0xffffff, 0xc2c8ba, 0.42));
scene.add(new THREE.AmbientLight(0xfff6ec, 0.44));
const keyLight = new THREE.DirectionalLight(0xfff2e0, 1.05);
keyLight.position.set(-180, 260, 200);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xe8f1ff, 0.34);
fillLight.position.set(210, 140, 150);
scene.add(fillLight);
const innerLight = new THREE.PointLight(0xfff5e6, 0.36, 1.35, 2);
innerLight.position.set(0, 0.82, 0.04);
scene.add(innerLight);
const lowerBounce = new THREE.PointLight(0xf5f8ff, 0.14, 0.85, 2);
lowerBounce.position.set(0, 0.42, 0.14);
scene.add(lowerBounce);

function post(message: Record<string, unknown>) {
  (window as unknown as { ReactNativeWebView?: { postMessage: (value: string) => void } }).ReactNativeWebView?.postMessage(
    JSON.stringify(message),
  );
}
window.addEventListener('error', (event) => post({ type: 'error', message: String(event.message ?? 'WebGL error') }));

// ---------------------------------------------------------------------------
// Fridge materials (mirrors native FridgeModel.tsx)
// ---------------------------------------------------------------------------
function createMaterials() {
  return {
    exterior: new THREE.MeshPhysicalMaterial({ color: '#f5f1e8', roughness: 0.36, metalness: 0.04, clearcoat: 0.28, clearcoatRoughness: 0.25 }),
    interior: new THREE.MeshStandardMaterial({ color: '#d8d8d4', roughness: 0.65, metalness: 0 }),
    silver: new THREE.MeshStandardMaterial({ color: '#cfd3d8', roughness: 0.26, metalness: 0.78 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#cfe4ea', roughness: 0.09, metalness: 0, transparent: true, opacity: 0.38,
      depthWrite: false, side: THREE.DoubleSide, ior: 1.48, clearcoat: 1, clearcoatRoughness: 0.06,
    }),
    rack: new THREE.MeshPhysicalMaterial({
      color: '#e8eff0', roughness: 0.22, metalness: 0, transparent: true, opacity: 0.42,
      depthWrite: false, side: THREE.DoubleSide, clearcoat: 0.6,
    }),
    gasket: new THREE.MeshStandardMaterial({ color: '#2d2d30', roughness: 0.88, metalness: 0 }),
    drawer: new THREE.MeshPhysicalMaterial({
      color: '#d2dade', roughness: 0.24, metalness: 0, transparent: true, opacity: 0.34,
      depthWrite: false, side: THREE.DoubleSide, clearcoat: 0.55, clearcoatRoughness: 0.14,
    }),
    light: new THREE.MeshStandardMaterial({ color: '#fffaf2', emissive: '#fff4de', emissiveIntensity: 1.8, roughness: 0.3 }),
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
// GLTF assembly (JSON doc + embedded base64 buffer -> GLB)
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
let freezerFrontTargets: Array<{ mesh: THREE.Mesh; mat: THREE.Material }> = [];
let freezerFrontOpacity = 1;
let contentsRoot = new THREE.Group();
let foodGroups: THREE.Group[] = [];
let foodVisuals = new Map<string, { group: THREE.Group; ring: THREE.Mesh; lift: number }>();
let labelDisposables: Array<{ dispose: () => void }> = [];

// Start doors slightly ajar so opening plays a smooth welcome swing to 105°
let poseTarget: Pose = { leftDoor: 105, rightDoor: 105, freezer: false, vegetable: false };
let poseProgress: Record<string, number> = {
  leftDoor: -THREE.MathUtils.degToRad(15),
  rightDoor: THREE.MathUtils.degToRad(15),
  freezer: 0,
  vegetable: 0,
};
let animElapsed = 0;
let selectedId: string | null = null;
let activeInspection: InspectionMode = null;
let savedView: InspectionView | null = null;
let currentView: InspectionView = { target: [0, 0.45, 0], distance: 1.5, azimuth: -28, elevation: 10 };
let viewGoal: InspectionView | null = null;
let placementsSignature = '';

function sphericalCameraPos(view: InspectionView): THREE.Vector3 {
  const target = new THREE.Vector3(...view.target);
  const phi = THREE.MathUtils.degToRad(90 - view.elevation);
  const theta = THREE.MathUtils.degToRad(view.azimuth);
  return new THREE.Vector3(
    target.x + view.distance * Math.sin(phi) * Math.sin(theta),
    target.y + view.distance * Math.cos(phi),
    target.z + view.distance * Math.sin(phi) * Math.cos(theta),
  );
}

function captureCurrentView(): InspectionView {
  const target = controls.target.clone();
  const offset = camera.position.clone().sub(target);
  const distance = Math.max(0.2, offset.length());
  const phi = Math.acos(THREE.MathUtils.clamp(offset.y / distance, -1, 1));
  const elevation = 90 - THREE.MathUtils.radToDeg(phi);
  const azimuth = THREE.MathUtils.radToDeg(Math.atan2(offset.x, offset.z));
  return { target: [target.x, target.y, target.z], distance, azimuth, elevation };
}

function applyInspection(mode: InspectionMode) {
  if (mode === activeInspection) return;
  if (mode) {
    if (!savedView) savedView = captureCurrentView();
    currentView = captureCurrentView();
    viewGoal = { ...INSPECTION_VIEWS[mode] };
  } else if (savedView) {
    currentView = captureCurrentView();
    viewGoal = savedView;
    savedView = null;
  }
  activeInspection = mode;
}

function fitCamera(center: THREE.Vector3, radius: number) {
  const aspect = (container.clientWidth || 1) / (container.clientHeight || 1);
  camera.aspect = aspect;
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const dist = Math.max(radius / Math.tan(vFov / 2), (radius * 0.8) / Math.tan(hFov / 2)) * 1.06;
  const initialView: InspectionView = {
    target: [center.x, center.y, center.z],
    distance: dist,
    azimuth: -28,
    elevation: 10,
  };
  currentView = initialView;
  camera.position.copy(sphericalCameraPos(initialView));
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

  // Clone freezer front materials so opacity fade never affects other parts.
  freezerFrontTargets = [];
  for (const name of FREEZER_FRONT_NODES) {
    const obj = loaded.getObjectByName(name) as THREE.Mesh | undefined;
    if (obj?.isMesh && obj.material && !Array.isArray(obj.material)) {
      const cloned = obj.material.clone();
      cloned.transparent = true;
      obj.material = cloned;
      freezerFrontTargets.push({ mesh: obj, mat: cloned });
    }
  }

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

  // Soft grounded floor shadow beneath the fridge plinth
  const floorShadow = new THREE.Mesh(UNIT_DISC, getFloorShadowMaterial());
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.set(0, 0.002, 0.04);
  floorShadow.scale.set(0.88, 0.72, 1);
  floorShadow.renderOrder = -1;
  scene.add(floorShadow);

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

function organicYaw(item: PlacedItem): number {
  const def = MODELS[item.modelKey];
  if (!def) return 0;
  let maxDeg = 6;
  if (def.category === 'vegetables' || def.category === 'fruits') maxDeg = 12;
  else if (def.labelable) maxDeg = 3.5;
  const hash = item.recordId.split('').reduce((sum, ch, idx) => sum + ch.charCodeAt(0) * (idx + 3), 0);
  const norm = ((hash % 1000) / 500) - 1;
  return norm * maxDeg * DEG;
}

function makeLabelTexture(text: string, category: string): THREE.CanvasTexture {
  const style = labelStyleFor(category as never, text);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

  // Rounded sticker card
  const r = 10;
  ctx.clearRect(0, 0, 256, 80);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(256 - r, 0);
  ctx.quadraticCurveTo(256, 0, 256, r);
  ctx.lineTo(256, 80 - r);
  ctx.quadraticCurveTo(256, 80, 256 - r, 80);
  ctx.lineTo(r, 80);
  ctx.quadraticCurveTo(0, 80, 0, 80 - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, 256, 80);
  ctx.fillStyle = style.accent;
  ctx.fillRect(0, 0, 256, 16);
  ctx.fillRect(0, 72, 256, 8);
  ctx.fillStyle = style.ink;
  ctx.font = '700 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase().slice(0, 14), 128, 45);
  ctx.restore();

  ctx.strokeStyle = style.accent;
  ctx.lineWidth = 3;
  ctx.stroke();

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
  foodVisuals = new Map();
  for (const disposable of labelDisposables) disposable.dispose();
  labelDisposables = [];
}

function buildFoods(placements: PlacedItem[], compartments: Compartment[]) {
  if (!fridgeScene) return;
  clearFoods();

  // Temporarily restore every pivot to its closed rest pose before attaching
  // food items, because placement coordinates are defined in closed-pose space.
  const savedPivots: Array<{ pivot: THREE.Object3D; rotY: number; posZ: number }> = [];
  (Object.keys(PIVOT_NAMES) as Array<keyof typeof PIVOT_NAMES>).forEach((keyName) => {
    const pivot = pivots[keyName];
    if (!pivot) return;
    savedPivots.push({ pivot, rotY: pivot.rotation.y, posZ: pivot.position.z });
    pivot.rotation.y = 0;
    pivot.position.z = pivotBaseZ[keyName] ?? pivot.position.z;
  });
  scene.updateMatrixWorld(true);

  const byId = new Map(compartments.map((c) => [c.id, c]));
  const perCompartment = new Map<string, number>();

  for (const item of placements) {
    const count = perCompartment.get(item.compartmentId) ?? 0;
    if (count >= MAX_RENDERED) continue;
    perCompartment.set(item.compartmentId, count + 1);

    const def = MODELS[item.modelKey];
    if (!def) continue;
    const [w, h, d] = item.dimensions;
    const group = new THREE.Group();
    group.position.set(...item.position);
    group.rotation.set(item.rotation[0] * DEG, item.rotation[1] * DEG + organicYaw(item), item.rotation[2] * DEG);
    group.userData.recordId = item.recordId;

    const shadow = new THREE.Mesh(UNIT_DISC, CONTACT_SHADOW_MATERIAL);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -h / 2 + 0.001;
    shadow.scale.set(w * 1.18, d * 1.18, 1);
    shadow.renderOrder = 1;
    group.add(shadow);

    const ringRadius = Math.max(w, d) * 1.18;
    const ring = new THREE.Mesh(SELECTION_RING_GEOMETRY, SELECTION_RING_MATERIAL);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -h / 2 + 0.0018;
    ring.scale.set(ringRadius, ringRadius, 1);
    ring.renderOrder = 2;
    ring.visible = item.recordId === selectedId;
    group.add(ring);

    const visualGroup = new THREE.Group();
    const modelGroup = new THREE.Group();
    modelGroup.scale.set(w / def.dims[0], h / def.dims[1], d / def.dims[2]);
    for (const part of def.parts) {
      const mesh = new THREE.Mesh(UNIT_GEOMETRY[part.shape], getMaterial(part.material));
      mesh.position.set(...(part.position ?? [0, 0, 0]));
      if (part.rotation) mesh.rotation.set(part.rotation[0] * DEG, part.rotation[1] * DEG, part.rotation[2] * DEG);
      mesh.scale.set(...partScale(part.shape, part.args));
      modelGroup.add(mesh);
    }
    visualGroup.add(modelGroup);

    if (def.labelable) {
      const texture = makeLabelTexture(item.label, def.category);
      labelDisposables.push(texture);
      const labelMaterial = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
      labelDisposables.push(labelMaterial);
      const label = new THREE.Mesh(LABEL_PLANE, labelMaterial);
      const aspect = texture.image.width / texture.image.height;
      const labelW = Math.min(w * 0.82, h * 0.45 * aspect);
      label.scale.set(labelW, labelW / aspect, 1);
      label.position.set(0, -h * 0.08, d / 2 + 0.0014);
      label.renderOrder = 3;
      visualGroup.add(label);
    }
    group.add(visualGroup);

    const hitbox = new THREE.Mesh(
      UNIT_GEOMETRY.box,
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitbox.scale.set(Math.max(w * 1.35, 0.03), Math.max(h * 1.35, 0.03), Math.max(d * 1.35, 0.03));
    hitbox.userData.recordId = item.recordId;
    group.add(hitbox);

    foodVisuals.set(item.recordId, { group: visualGroup, ring, lift: item.recordId === selectedId ? 1 : 0 });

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

  for (const saved of savedPivots) {
    saved.pivot.rotation.y = saved.rotY;
    saved.pivot.position.z = saved.posZ;
  }
  scene.updateMatrixWorld(true);
}

function applySelection() {
  foodVisuals.forEach((entry, id) => {
    entry.ring.visible = id === selectedId;
  });
}

function drivePivots(delta: number) {
  const step = Math.min(delta, 0.05);
  animElapsed += step;
  const targets: Record<string, number> = {
    leftDoor: -THREE.MathUtils.degToRad(THREE.MathUtils.clamp(poseTarget.leftDoor, 0, 105)),
    rightDoor: THREE.MathUtils.degToRad(THREE.MathUtils.clamp(poseTarget.rightDoor, 0, 105)),
    freezer: poseTarget.freezer ? FREEZER_TRAVEL : 0,
    vegetable: poseTarget.vegetable ? VEGETABLE_TRAVEL : 0,
  };
  (Object.keys(PIVOT_NAMES) as Array<keyof typeof PIVOT_NAMES>).forEach((keyName) => {
    const pivot = pivots[keyName];
    if (!pivot) return;
    if (keyName === 'rightDoor' && animElapsed < 0.07) return;
    const target = targets[keyName];
    const lambda = keyName === 'leftDoor' || keyName === 'rightDoor' ? 4.8 : 6.5;
    let next = THREE.MathUtils.damp(poseProgress[keyName], target, lambda, step);
    if (Math.abs(next - target) < 0.002) next = target;
    poseProgress[keyName] = next;
    if (keyName === 'leftDoor' || keyName === 'rightDoor') {
      pivot.rotation.y = next;
    } else {
      pivot.position.z = (pivotBaseZ[keyName] ?? 0) + next;
    }
  });

  // Smooth freezer front panel fade
  const targetOpacity = activeInspection === 'freezer' ? 0 : 1;
  freezerFrontOpacity = THREE.MathUtils.damp(freezerFrontOpacity, targetOpacity, 10, step);
  if (Math.abs(freezerFrontOpacity - targetOpacity) < 0.01) freezerFrontOpacity = targetOpacity;
  for (const { mesh, mat } of freezerFrontTargets) {
    mat.opacity = freezerFrontOpacity;
    mat.depthWrite = freezerFrontOpacity > 0.85;
    mesh.visible = freezerFrontOpacity > 0.02;
  }

  // Smooth item selection hover lift + gentle pulse
  foodVisuals.forEach((entry, id) => {
    const goal = id === selectedId ? 1 : 0;
    entry.lift = THREE.MathUtils.damp(entry.lift, goal, 12, step);
    if (Math.abs(entry.lift - goal) < 0.004) entry.lift = goal;
    const t = entry.lift;
    const pop = 1 + 0.045 * t + Math.sin(t * Math.PI) * 0.025;
    entry.group.position.y = t * 0.006;
    entry.group.scale.set(pop, pop, pop);
  });
}

const clock = new THREE.Clock();
controls.addEventListener('start', () => {
  // User drag immediately takes over from any inspection camera transition.
  viewGoal = null;
});

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const step = Math.min(delta, 0.05);
  drivePivots(delta);
  if (viewGoal) {
    const k = 6;
    currentView.azimuth = THREE.MathUtils.damp(currentView.azimuth, viewGoal.azimuth, k, step);
    currentView.elevation = THREE.MathUtils.damp(currentView.elevation, viewGoal.elevation, k, step);
    currentView.distance = THREE.MathUtils.damp(currentView.distance, viewGoal.distance, k, step);
    const tVec = new THREE.Vector3(...currentView.target).lerp(new THREE.Vector3(...viewGoal.target), 1 - Math.exp(-k * step));
    currentView.target = [tVec.x, tVec.y, tVec.z];
    camera.position.copy(sphericalCameraPos(currentView));
    controls.target.copy(tVec);
    const done =
      Math.abs(currentView.azimuth - viewGoal.azimuth) < 0.08 &&
      Math.abs(currentView.elevation - viewGoal.elevation) < 0.08 &&
      Math.abs(currentView.distance - viewGoal.distance) < 0.003 &&
      tVec.distanceTo(new THREE.Vector3(...viewGoal.target)) < 0.002;
    if (done) {
      currentView = { ...viewGoal };
      camera.position.copy(sphericalCameraPos(currentView));
      controls.target.set(...currentView.target);
      viewGoal = null;
    }
  }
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

let lastCompartments: Compartment[] = [];
let started = false;
async function handleState(message: StateMessage) {
  poseTarget = message.pose;
  selectedId = message.selectedId;
  if (message.compartments) lastCompartments = message.compartments;
  if (!started) {
    if (!message.gltf) return;
    started = true;
    await loadFridge(message.gltf);
  }
  applyInspection(message.inspection ?? null);
  if (message.placements) {
    const signature = JSON.stringify(message.placements);
    if (signature !== placementsSignature) {
      placementsSignature = signature;
      buildFoods(message.placements, lastCompartments);
    }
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
