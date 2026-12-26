import { COMPARTMENTS } from './Compartments';
import { resolveVisual, scaledDimensions } from './FoodVisualResolver';
import type {
  CompartmentConfig,
  CompartmentOccupancy,
  IngredientRecord,
  PlacedItem,
  PlacementResult,
  UnplacedItem,
  Vec3,
} from './types';

/**
 * Deterministic shelf/slot placement. No physics: records are processed in a
 * stable order, candidate slots are scanned in a fixed order, and AABB
 * collision checks keep items inside their compartment without overlaps.
 * Same inventory state in → same placements out.
 */

type OccupiedBox = { min: Vec3; max: Vec3; recordId: string };

const CLEARANCE = 0.004;
const STEP = 0.012;
/** Tiny lift so an item stacked on another does not count as overlapping it. */
const STACK_EPS = 0.0005;

export function computePlacements(records: IngredientRecord[], compartments: CompartmentConfig[] = COMPARTMENTS): PlacementResult {
  const spaces = new Map(compartments.map((c) => [c.id, { boxes: [] as OccupiedBox[], volume: 0 }]));
  const placed: PlacedItem[] = [];
  const unplaced: UnplacedItem[] = [];

  // Cluster like groceries, placing taller items first so shelves put them
  // neatly toward the back instead of blocking shorter items in front.
  const sorted = [...records].sort((a, b) => {
    const hA = scaledDimensions(resolveVisual(a))[1];
    const hB = scaledDimensions(resolveVisual(b))[1];
    if (Math.abs(hB - hA) > 0.008) return hB - hA;
    return a.category === b.category ? a.id.localeCompare(b.id) : a.category.localeCompare(b.category);
  });

  for (const record of sorted) {
    const visual = resolveVisual(record);
    const dims = scaledDimensions(visual);
    const itemVolume = visual.volume * visual.displayScale ** 3;
    const candidates = compatibleCompartments(compartments, record);

    if (candidates.length === 0) {
      const requested = compartments.find((c) => c.id === record.storageLocation);
      unplaced.push({
        recordId: record.id,
        status: 'overflow',
        reason: requested
          ? `Requested location "${requested.name}" does not support ${record.category} - pick another location`
          : 'No compartment supports this category',
      });
      continue;
    }

    // The user's explicit storage location is respected - no silent relocation.
    const comp = candidates[0];
    if (dims[1] > comp.size[1] - CLEARANCE) {
      unplaced.push({
        recordId: record.id,
        status: 'overflow',
        reason: `Too tall for "${comp.name}" (${(dims[1] * 200).toFixed(0)} cm needed) - pick another location`,
      });
      continue;
    }
    const space = spaces.get(comp.id)!;
    const seed = record.id.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    const spot = findSpot(comp, space.boxes, dims, seed);
    if (!spot) {
      unplaced.push({
        recordId: record.id,
        status: 'overflow',
        reason: `"${comp.name}" is full - pick another location`,
      });
      continue;
    }

    const half: Vec3 = [dims[0] / 2, dims[1] / 2, dims[2] / 2];
    space.boxes.push({
      min: [spot[0] - half[0], spot[1] - half[1], spot[2] - half[2]],
      max: [spot[0] + half[0], spot[1] + half[1], spot[2] + half[2]],
      recordId: record.id,
    });
    space.volume += itemVolume;
    placed.push({
      recordId: record.id,
      compartmentId: comp.id,
      position: spot,
      rotation: visual.rotation,
      dimensions: dims,
      volume: itemVolume,
      modelKey: visual.modelKey,
      label: record.name,
    });
  }

  // Center each compartment's placed group horizontally for a tidy, curated
  // presentation (preserving relative spacing and staying inside bounds).
  for (const comp of compartments) {
    const group = placed.filter((p) => p.compartmentId === comp.id);
    if (group.length === 0) continue;
    let minX = Infinity;
    let maxX = -Infinity;
    for (const p of group) {
      minX = Math.min(minX, p.position[0] - p.dimensions[0] / 2);
      maxX = Math.max(maxX, p.position[0] + p.dimensions[0] / 2);
    }
    const desiredShift = comp.position[0] - (minX + maxX) / 2;
    const leftRoom = minX - (comp.position[0] - comp.size[0] / 2);
    const rightRoom = comp.position[0] + comp.size[0] / 2 - maxX;
    const shift = Math.max(-leftRoom, Math.min(rightRoom, desiredShift));
    if (Math.abs(shift) > 0.002) {
      for (const p of group) {
        p.position = [round(p.position[0] + shift), p.position[1], p.position[2]];
      }
    }
  }

  const occupancy: CompartmentOccupancy[] = compartments.map((c) => {
    const space = spaces.get(c.id)!;
    return {
      compartmentId: c.id,
      placedCount: space.boxes.length,
      usedVolume: space.volume,
      capacityVolume: c.capacityVolume,
      percentage: c.capacityVolume > 0 ? (space.volume / c.capacityVolume) * 100 : 0,
    };
  });

  return { placed, unplaced, occupancy };
}

/**
 * The requested compartment only (the user's explicit storage decision is
 * never overridden). A record without a known requested compartment may use
 * any compatible one.
 */
function compatibleCompartments(compartments: CompartmentConfig[], record: IngredientRecord): CompartmentConfig[] {
  const isCompatible = (c: CompartmentConfig) => c.supportedCategories === 'all' || c.supportedCategories.includes(record.category);
  const requested = compartments.find((c) => c.id === record.storageLocation);
  if (requested) return isCompatible(requested) ? [requested] : [];
  return compartments.filter(isCompatible);
}

/** First free AABB position: bottom→top, front→back (items stay visible), left→right. */
function findSpot(comp: CompartmentConfig, boxes: OccupiedBox[], dims: Vec3, seed = 0): Vec3 | null {
  const [w, h, d] = dims;
  const minX = comp.position[0] - comp.size[0] / 2 + w / 2;
  const maxX = comp.position[0] + comp.size[0] / 2 - w / 2;
  const minZ = comp.position[2] - comp.size[2] / 2 + d / 2;
  const maxZ = comp.position[2] + comp.size[2] / 2 - d / 2;
  const floorY = comp.position[1] - comp.size[1] / 2 + h / 2;
  const maxY = comp.position[1] + comp.size[1] / 2 - h / 2;

  const levels = [floorY];
  for (const b of boxes) {
    const top = b.max[1] + STACK_EPS + h / 2;
    if (top <= maxY + 1e-9) levels.push(top);
  }
  levels.sort((a, b) => a - b);

  const stepsZ = Math.max(0, Math.floor((maxZ - minZ) / STEP + 1e-9));
  const backToFront = comp.id.startsWith('shelf-');
  const phase = backToFront ? 0 : Math.abs(seed) % 3; // shelves pack tall items neatly toward the back
  for (const y of levels) {
    for (let zi = 0; zi <= stepsZ; zi++) {
      const offset = ((zi + phase) % (stepsZ + 1)) * STEP;
      const z = backToFront ? minZ + offset : maxZ - offset;
      for (let x = minX; x <= maxX + 1e-9; x += STEP) {
        if (!collides(boxes, x, y, z, dims)) return [round(x), round(y), round(z)];
      }
    }
  }
  return null;
}

function collides(boxes: OccupiedBox[], cx: number, cy: number, cz: number, dims: Vec3): boolean {
  const [w, h, d] = dims;
  const minX = cx - w / 2 - CLEARANCE;
  const maxX = cx + w / 2 + CLEARANCE;
  const minY = cy - h / 2 - CLEARANCE;
  const maxY = cy + h / 2 + CLEARANCE;
  const minZ = cz - d / 2 - CLEARANCE;
  const maxZ = cz + d / 2 + CLEARANCE;
  for (const b of boxes) {
    if (minX < b.max[0] && maxX > b.min[0] && minY < b.max[1] && maxY > b.min[1] && minZ < b.max[2] && maxZ > b.min[2]) {
      return true;
    }
  }
  return false;
}

const round = (v: number) => Math.round(v * 10000) / 10000;

/** Merge engine output back into records for persistence/display. */
export function applyPlacements(records: IngredientRecord[], result: PlacementResult): IngredientRecord[] {
  const placedById = new Map(result.placed.map((p) => [p.recordId, p]));
  const unplacedById = new Map(result.unplaced.map((u) => [u.recordId, u]));
  return records.map((record) => {
    const p = placedById.get(record.id);
    if (p) {
      return { ...record, placement: { compartmentId: p.compartmentId, position: p.position, rotation: p.rotation, status: 'placed' as const } };
    }
    const u = unplacedById.get(record.id);
    return { ...record, placement: { status: u ? u.status : 'unplaced' as const, reason: u?.reason } };
  });
}
