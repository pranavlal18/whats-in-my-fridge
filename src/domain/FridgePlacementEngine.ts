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

  // Cluster like groceries: same category together, stable within it.
  const sorted = [...records].sort((a, b) =>
    a.category === b.category ? a.id.localeCompare(b.id) : a.category.localeCompare(b.category),
  );

  for (const record of sorted) {
    const visual = resolveVisual(record);
    const dims = scaledDimensions(visual);
    const itemVolume = visual.volume * visual.displayScale ** 3;
    const candidates = compatibleCompartments(compartments, record);

    let spot: { compartmentId: string; position: Vec3 } | null = null;
    let tooTall = false;
    for (const comp of candidates) {
      if (dims[1] > comp.size[1] - CLEARANCE) {
        tooTall = true;
        continue;
      }
      const space = spaces.get(comp.id)!;
      const found = findSpot(comp, space.boxes, dims);
      if (found) {
        spot = { compartmentId: comp.id, position: found };
        break;
      }
    }

    if (!spot) {
      unplaced.push({
        recordId: record.id,
        status: 'overflow',
        reason: candidates.length === 0
          ? 'No compartment supports this category'
          : tooTall && candidates.every((c) => dims[1] > c.size[1] - CLEARANCE)
            ? 'Item is too tall for every compatible compartment'
            : 'Compatible compartments are full',
      });
      continue;
    }

    const half: Vec3 = [dims[0] / 2, dims[1] / 2, dims[2] / 2];
    const space = spaces.get(spot.compartmentId)!;
    space.boxes.push({
      min: [spot.position[0] - half[0], spot.position[1] - half[1], spot.position[2] - half[2]],
      max: [spot.position[0] + half[0], spot.position[1] + half[1], spot.position[2] + half[2]],
      recordId: record.id,
    });
    space.volume += itemVolume;
    placed.push({
      recordId: record.id,
      compartmentId: spot.compartmentId,
      position: spot.position,
      rotation: visual.rotation,
      dimensions: dims,
      volume: itemVolume,
      modelKey: visual.modelKey,
    });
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

/** Preferred compartment first, then every other compatible one. */
function compatibleCompartments(compartments: CompartmentConfig[], record: IngredientRecord): CompartmentConfig[] {
  const compatible = compartments.filter((c) => c.supportedCategories === 'all' || c.supportedCategories.includes(record.category));
  return [...compatible].sort((a, b) => {
    const pa = a.id === record.storageLocation ? 0 : 1;
    const pb = b.id === record.storageLocation ? 0 : 1;
    return pa - pb;
  });
}

/** First free AABB position, scanning bottom→top, left→right, back→front. */
function findSpot(comp: CompartmentConfig, boxes: OccupiedBox[], dims: Vec3): Vec3 | null {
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

  for (const y of levels) {
    for (let z = minZ; z <= maxZ + 1e-9; z += STEP) {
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
