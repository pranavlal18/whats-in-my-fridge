import type { IngredientRecord, ResolvedVisual, Vec3 } from './types';
import { CATEGORY_MODELS, EXACT_MODELS, FALLBACK_MODEL, MODELS, PLACEHOLDER_MODEL } from './FoodRegistry';

/**
 * Universal visual resolver. Every record gets a representation, in priority
 * order: exact model (or user override) → category model → generic container
 * → placeholder. Ingredient names are never rejected.
 */
export function resolveVisual(record: IngredientRecord): ResolvedVisual {
  const pinned = record.visual.modelKey && MODELS[record.visual.modelKey] ? record.visual.modelKey : undefined;
  const exact = EXACT_MODELS[record.name.trim().toLowerCase()];
  const categoryModel = CATEGORY_MODELS[record.category];
  const recordCategoryModel = record.visual.categoryModel && MODELS[record.visual.categoryModel] ? record.visual.categoryModel : undefined;

  let modelKey: string;
  let level: ResolvedVisual['resolutionLevel'];
  if (pinned || (exact && MODELS[exact])) {
    modelKey = pinned ?? exact!;
    level = 1;
  } else if (recordCategoryModel || (categoryModel && MODELS[categoryModel])) {
    modelKey = recordCategoryModel ?? categoryModel;
    level = 2;
  } else if (record.visual.fallbackType && MODELS[record.visual.fallbackType]) {
    modelKey = record.visual.fallbackType;
    level = 3;
  } else {
    modelKey = MODELS[FALLBACK_MODEL] ? FALLBACK_MODEL : PLACEHOLDER_MODEL;
    level = 3;
  }
  const def = MODELS[modelKey] ?? MODELS[PLACEHOLDER_MODEL];

  // The visual is always the model's standard size (times the subtle
  // quantity tier) - package dimensions never stretch or shrink it.
  // packageDimensions only inform the capacity/volume estimate.
  const displayScale = quantityDisplayScale(record.quantity, record.unit);
  const dimensions: Vec3 = [def.dims[0] * displayScale, def.dims[1] * displayScale, def.dims[2] * displayScale];
  const packageVolume = record.packageDimensions
    ? record.packageDimensions[0] * record.packageDimensions[1] * record.packageDimensions[2] * 0.55
    : undefined;
  // Keep volume unscaled here; the placement engine applies displayScale^3
  // exactly once so dimensions, volume, and occupancy stay consistent.
  const volume = record.estimatedVolume ?? packageVolume ?? def.dims[0] * def.dims[1] * def.dims[2] * def.fillFactor;

  return {
    modelKey: def.key,
    category: def.category,
    dimensions,
    volume,
    displayScale,
    rotation: def.rotation ?? [0, 0, 0],
    materialSet: def.key,
    resolutionLevel: level,
  };
}

/**
 * Quantity grouping: one visual per record; bulk quantities grow the model
 * only very slightly instead of spawning one mesh per unit.
 */
export function quantityDisplayScale(quantity: number, unit: string): number {
  const count = unit === 'pcs' || unit === 'eggs' ? quantity : 1;
  if (count <= 3) return 1;
  if (count <= 12) return 1.06;
  return 1.1;
}

/** Effective AABB dimensions. resolveVisual already applies displayScale once. */
export function scaledDimensions(visual: ResolvedVisual): Vec3 {
  return [...visual.dimensions];
}

/** Human-readable summary used in the details sheet. */
export function describeResolution(level: ResolvedVisual['resolutionLevel']): string {
  switch (level) {
    case 1: return 'Exact model';
    case 2: return 'Category model';
    case 3: return 'Generic container';
    default: return 'Placeholder';
  }
}
