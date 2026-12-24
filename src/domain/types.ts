/**
 * Core inventory types. Everything here is plain serializable data - no
 * Three.js objects ever enter the inventory store.
 *
 * Units: scene units, matching the exported fridge GLTF (1 unit = 2 m, so
 * 1 cm = 0.005 units). Volumes are scene units³; liters = units³ × 8000.
 */

export type Vec3 = [number, number, number];

export type VisualCategory =
  | 'vegetables'
  | 'fruits'
  | 'seafood'
  | 'meat'
  | 'dairy'
  | 'eggs'
  | 'liquids'
  | 'packaged'
  | 'leftovers'
  | 'frozen'
  | 'general';

export type PlacementStatus = 'placed' | 'overflow' | 'unplaced';

/** One inventory record - the single source of truth for an ingredient. */
export type IngredientRecord = {
  id: string;
  name: string;
  category: VisualCategory;
  quantity: number;
  unit: string;
  /** Preferred compartment id (a wish - the engine may place it elsewhere). */
  storageLocation: string;
  purchaseDate?: string;
  expiryDate?: string;
  /** Optional real package size, overriding the model's default dimensions. */
  packageDimensions?: Vec3;
  estimatedVolume?: number;
  visual: {
    /** Pinned exact model (user override). Wins over automatic resolution. */
    modelKey?: string;
    /** Category model resolved at creation time. */
    categoryModel: string;
    /** Fallback chain label, e.g. 'food_container'. */
    fallbackType: string;
  };
  /** Last computed placement (written by applyPlacements - not authoritative). */
  placement?: {
    compartmentId?: string;
    position?: Vec3;
    rotation?: Vec3;
    status: PlacementStatus;
    reason?: string;
  };
};

/** What the visual resolver decides for a record. */
export type ResolvedVisual = {
  modelKey: string;
  category: VisualCategory;
  dimensions: Vec3;
  volume: number;
  displayScale: number;
  rotation: Vec3;
  materialSet: string;
  /** 1 exact, 2 category, 3 generic container, 4 placeholder */
  resolutionLevel: 1 | 2 | 3 | 4;
};

/** A storage zone inside the refrigerator. */
export type CompartmentConfig = {
  id: string;
  name: string;
  /** Which space the compartment's coordinates belong to. */
  parent: 'fridge' | 'leftDoor' | 'rightDoor' | 'vegetableDrawer' | 'freezerDrawer';
  /** Center of the usable box, in the parent's space (closed pose). */
  position: Vec3;
  /** Usable interior size. */
  size: Vec3;
  /** Estimated visual capacity (size product × packing factor). */
  capacityVolume: number;
  supportedCategories: VisualCategory[] | 'all';
  maxItemHeight?: number;
};

export type PlacedItem = {
  recordId: string;
  compartmentId: string;
  position: Vec3;
  rotation: Vec3;
  dimensions: Vec3;
  volume: number;
  /** Resolved visual model key (from the food registry). */
  modelKey: string;
  /** Inventory display name (for on-package labels). */
  label: string;
};

export type UnplacedItem = {
  recordId: string;
  status: 'overflow' | 'unplaced';
  reason: string;
};

export type CompartmentOccupancy = {
  compartmentId: string;
  placedCount: number;
  usedVolume: number;
  capacityVolume: number;
  /** 0-100+ (can exceed 100 by volume even when geometry still fits). */
  percentage: number;
};

export type PlacementResult = {
  placed: PlacedItem[];
  unplaced: UnplacedItem[];
  occupancy: CompartmentOccupancy[];
};
