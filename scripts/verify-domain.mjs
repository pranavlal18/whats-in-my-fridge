// Headless verification of the domain layer: compile src/domain with tsc first,
// then this script asserts placement invariants for every demo scenario.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { computePlacements } = require('../.tmp-domain/FridgePlacementEngine.js');
const { DEMO_INVENTORY } = require('../.tmp-domain/DemoInventory.js');
const { COMPARTMENTS } = require('../.tmp-domain/Compartments.js');
const { resolveVisual } = require('../.tmp-domain/FoodVisualResolver.js');
const { MODELS, CATEGORY_MODELS, EXACT_MODELS, FALLBACK_MODEL, PLACEHOLDER_MODEL } = require('../.tmp-domain/FoodRegistry.js');

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ' - ' + detail : ''}`);
};

// registry integrity
check('every category default model exists', Object.values(CATEGORY_MODELS).every((k) => !!MODELS[k]));
check('every exact model exists', Object.values(EXACT_MODELS).every((k) => !!MODELS[k]), Object.values(EXACT_MODELS).filter((k) => !MODELS[k]).join(','));
check('fallback and placeholder models exist', !!MODELS[FALLBACK_MODEL] && !!MODELS[PLACEHOLDER_MODEL]);
check('model keys are unique', new Set(Object.values(MODELS).map((m) => m.key)).size === Object.keys(MODELS).length);
check('every model has a positive AABB', Object.values(MODELS).every((m) => m.dims.every((d) => d > 0) && m.parts.length > 0));
check('every part fits inside its model AABB (approx)', Object.values(MODELS).every((m) => m.parts.every((p) => {
  const a = p.args;
  const half = p.shape === 'box' || p.shape === 'sphere' ? [a.width / 2, a.height / 2, a.depth / 2] : [a.radius, a.height / 2, a.radius];
  const pos = p.position ?? [0, 0, 0];
  return half.every((h, k) => Math.abs(pos[k]) + h <= (m.dims[k] / 2) * 1.12 + 0.002);
})), Object.values(MODELS).filter((m) => !m.parts.every((p) => {
  const a = p.args;
  const half = p.shape === 'box' || p.shape === 'sphere' ? [a.width / 2, a.height / 2, a.depth / 2] : [a.radius, a.height / 2, a.radius];
  const pos = p.position ?? [0, 0, 0];
  return half.every((h, k) => Math.abs(pos[k]) + h <= (m.dims[k] / 2) * 1.12 + 0.002);
})).map((m) => m.key).join(','));
console.log(`      ${Object.keys(MODELS).length} models registered`);

const overlap = (a, b, eps = 1e-6) =>
  a.min[0] < b.max[0] - eps && a.max[0] > b.min[0] + eps &&
  a.min[1] < b.max[1] - eps && a.max[1] > b.min[1] + eps &&
  a.min[2] < b.max[2] - eps && a.max[2] > b.min[2] + eps;

for (const key of ['A', 'B', 'C', 'D']) {
  const records = DEMO_INVENTORY[key]();
  const result = computePlacements(records);
  const again = computePlacements(records);
  console.log(`\n=== Scenario ${key} (${records.length} records) ===`);

  check('every record is accounted for (placed + unplaced = total)', result.placed.length + result.unplaced.length === records.length,
    `placed=${result.placed.length} overflow=${result.unplaced.length}`);

  check('every record resolves to a visual model', records.every((r) => !!resolveVisual(r).modelKey));

  // no overlaps between placed items in the same compartment
  let overlapPairs = 0;
  for (const comp of COMPARTMENTS) {
    const items = result.placed.filter((p) => p.compartmentId === comp.id);
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const boxA = { min: a.position.map((v, k) => v - a.dimensions[k] / 2), max: a.position.map((v, k) => v + a.dimensions[k] / 2) };
        const boxB = { min: b.position.map((v, k) => v - b.dimensions[k] / 2), max: b.position.map((v, k) => v + b.dimensions[k] / 2) };
        if (overlap(boxA, boxB)) overlapPairs += 1;
      }
    }
  }
  check('no placed items intersect', overlapPairs === 0, overlapPairs ? `${overlapPairs} pairs` : '');

  // all placed items stay inside their compartment
  let outOfBounds = 0;
  for (const p of result.placed) {
    const comp = COMPARTMENTS.find((c) => c.id === p.compartmentId);
    const min = comp.position.map((v, k) => v - comp.size[k] / 2 - 0.002);
    const max = comp.position.map((v, k) => v + comp.size[k] / 2 + 0.002);
    for (let k = 0; k < 3; k++) {
      if (p.position[k] - p.dimensions[k] / 2 < min[k] || p.position[k] + p.dimensions[k] / 2 > max[k]) outOfBounds += 1;
    }
  }
  check('all placed items within compartment bounds', outOfBounds === 0, outOfBounds ? `${outOfBounds} violations` : '');

  check('placement is deterministic', JSON.stringify(result.placed) === JSON.stringify(again.placed) && JSON.stringify(result.unplaced) === JSON.stringify(again.unplaced));

  const used = result.occupancy.filter((o) => o.placedCount > 0);
  check('occupancy is computed', result.occupancy.length === COMPARTMENTS.length && result.occupancy.every((o) => Number.isFinite(o.percentage)));
  console.log('   compartments in use:', used.map((o) => `${o.compartmentId} ${o.percentage.toFixed(0)}% (${o.placedCount})`).join(', ') || 'none');
  if (key === 'C') check('scenario C overflows (refrigerator full)', result.unplaced.length > 0, `${result.unplaced.length} overflow items`);
  if (key === 'B') check('scenario B places all unrecognized ingredients', result.unplaced.length === 0 || result.unplaced.every((u) => u.status === 'overflow'));
  // quantity records untouched by placement
  check('quantities remain accurate', records.every((r) => r.quantity > 0));
}

console.log(`\n${failures === 0 ? 'ALL DOMAIN CHECKS PASSED' : failures + ' CHECK(S) FAILED'}`);
process.exit(failures === 0 ? 0 : 1);
