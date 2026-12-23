// Headless verification of the exported fridge GLTF.
// Loads the real asset with three's GLTFLoader, checks the node hierarchy,
// measures the bounds, and tests door swing / drawer travel for mesh collisions.
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Node has no ProgressEvent; three's FileLoader uses it for the embedded buffer.
if (typeof globalThis.ProgressEvent === 'undefined') {
  globalThis.ProgressEvent = class ProgressEvent {
    constructor(type, init = {}) {
      this.type = type;
      Object.assign(this, init);
    }
  };
}

const text = fs.readFileSync(new URL('../assets/3d/fridge/fridge.gltf', import.meta.url), 'utf8');
const gltf = await new Promise((resolve, reject) => new GLTFLoader().parse(text, '', resolve, reject));
const root = gltf.scene;

const lines = [];
const required = ['FridgeRoot', 'MainCabinet', 'InteriorLiner', 'LeftDoorPivot', 'RightDoorPivot', 'VegetableDrawerPivot', 'FreezerDrawerPivot', 'UpperShelf', 'MiddleShelf', 'LowerShelf'];
lines.push('-- required nodes --');
for (const name of required) lines.push(`${name}: ${root.getObjectByName(name) ? 'FOUND' : 'MISSING'}`);
lines.push('-- pivot parents --');
for (const name of ['MainCabinet', 'InteriorLiner', 'LeftDoorPivot', 'RightDoorPivot', 'VegetableDrawerPivot', 'FreezerDrawerPivot', 'UpperShelf']) {
  lines.push(`${name} -> parent ${root.getObjectByName(name)?.parent?.name ?? '(none)'}`);
}

function meshBoxes(object) {
  object.updateWorldMatrix(true, true);
  const boxes = [];
  object.traverse((o) => {
    if (o.isMesh && o.geometry) {
      o.geometry.computeBoundingBox();
      boxes.push({ name: o.name, box: o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld) });
    }
  });
  return boxes;
}
function overlaps(a, b) {
  const out = new Map();
  for (const ma of a) for (const mb of b) {
    if (ma.box.intersectsBox(mb.box)) {
      const size = new THREE.Vector3();
      ma.box.clone().intersect(mb.box).getSize(size);
      out.set(`${ma.name} <> ${mb.name}`, +(size.x * size.y * size.z).toFixed(2));
    }
  }
  return out;
}

// overall bounds + triangle count
const fridge = root.getObjectByName('FridgeRoot');
const box = new THREE.Box3();
let tris = 0;
meshBoxes(fridge).forEach((m) => box.union(m.box));
fridge.traverse((o) => {
  if (o.isMesh && o.geometry?.index) tris += o.geometry.index.count / 3;
});
const size = new THREE.Vector3();
box.getSize(size);
lines.push('-- model --');
lines.push(`meshes: ${meshBoxes(fridge).length}, triangles: ${Math.round(tris)}`);
lines.push(`bounds: ${size.x.toFixed(1)} x ${size.y.toFixed(1)} x ${size.z.toFixed(1)} (w x h x d, world units)`);
lines.push(`min: ${box.min.toArray().map((v) => v.toFixed(1))} max: ${box.max.toArray().map((v) => v.toFixed(1))}`);

const cabinet = root.getObjectByName('MainCabinet');
const cabinetBoxes = meshBoxes(cabinet);

// door swing
for (const [name, sign] of [['LeftDoorPivot', -1], ['RightDoorPivot', 1]]) {
  const pivot = root.getObjectByName(name);
  const base = overlaps(meshBoxes(pivot), cabinetBoxes);
  lines.push(`-- ${name} --`);
  lines.push(`closed: ${base.size} overlapping pairs (door wraps frame by design)`);
  for (const angle of [50, 105]) {
    pivot.rotation.y = sign * THREE.MathUtils.degToRad(angle);
    const now = overlaps(meshBoxes(pivot), cabinetBoxes);
    const worse = [...now.entries()].filter(([k, v]) => !base.has(k) || v > (base.get(k) ?? 0) + 0.5);
    lines.push(`${sign * angle}deg: ${now.size} pairs (${worse.length} new/worse${worse.length ? ': ' + worse.map(([k, v]) => `${k} vol=${v}`).join('; ') : ''})`);
  }
  pivot.rotation.y = 0;
}

// drawer travel
for (const [name, travel] of [['FreezerDrawerPivot', 24.75], ['VegetableDrawerPivot', 18.75]]) {
  const pivot = root.getObjectByName(name);
  const baseZ = pivot.position.z;
  const base = overlaps(meshBoxes(pivot), cabinetBoxes);
  lines.push(`-- ${name} --`);
  lines.push(`closed: ${base.size} overlapping pairs`);
  for (const t of [travel / 2, travel]) {
    pivot.position.z = baseZ + t;
    const now = overlaps(meshBoxes(pivot), cabinetBoxes);
    const worse = [...now.entries()].filter(([k, v]) => !base.has(k) || v > (base.get(k) ?? 0) + 0.5);
    lines.push(`pulled ${t}: ${now.size} pairs (${worse.length} new/worse${worse.length ? ': ' + worse.map(([k, v]) => `${k} vol=${v}`).join('; ') : ''})`);
  }
  pivot.position.z = baseZ;
}

console.log(lines.join('\n'));
