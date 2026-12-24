import type { CompartmentConfig, Vec3 } from './types';

/**
 * Compartment configuration, derived from the actual exported fridge GLTF
 * (world units, doors closed). The visual bounding box is NOT treated as
 * usable volume: every compartment is an explicitly measured interior zone.
 *
 * Measured anchors (from fridge.gltf):
 * - Interior liner cavity: x ±0.208, y 0.047..0.883, z -0.170..0.140
 * - Glass shelves (top faces): UpperShelf y 0.703, MiddleShelf y 0.583,
 *   LowerShelf y 0.463; shelf footprint x ±0.202, z -0.164..0.056
 * - Vegetable drawer interior: y 0.343..0.440, z -0.164..-0.008
 * - Freezer cavity: y 0.050..0.320 (divider bottom at 0.320)
 * - Door rack floors (left): y 0.3805 / 0.4795 / 0.5805,
 *   x -0.203..-0.027, z 0.098..0.143 (right mirrored)
 *
 * 1 scene unit = 2 m, so these volumes are roughly twice the liters you get
 * from metres-cubed maths - see litersFromVolume.
 */

/** Packing factor: usable share of the geometric box for real items. */
export const PACKING_FACTOR = 0.6;

const volume = (size: Vec3) => size[0] * size[1] * size[2] * PACKING_FACTOR;

/** Convert a scene-units³ volume to liters (1 unit = 2 m → 1 unit³ = 8000 L). */
export const litersFromVolume = (v: number) => v * 8000;

function compartment(c: Omit<CompartmentConfig, 'capacityVolume'>): CompartmentConfig {
  return { ...c, capacityVolume: volume(c.size) };
}

export const COMPARTMENTS: CompartmentConfig[] = [
  compartment({
    id: 'shelf-upper',
    name: 'Upper Shelf',
    parent: 'fridge',
    position: [0, 0.791, -0.044],
    size: [0.4, 0.17, 0.248],
    supportedCategories: 'all',
  }),
  compartment({
    id: 'shelf-middle',
    name: 'Middle Shelf',
    parent: 'fridge',
    position: [0, 0.6415, -0.044],
    size: [0.4, 0.111, 0.248],
    supportedCategories: 'all',
    maxItemHeight: 0.105,
  }),
  compartment({
    id: 'shelf-lower',
    name: 'Lower Shelf',
    parent: 'fridge',
    position: [0, 0.5215, -0.044],
    size: [0.4, 0.111, 0.248],
    supportedCategories: 'all',
    maxItemHeight: 0.105,
  }),
  compartment({
    id: 'vegetable-drawer',
    name: 'Vegetable Drawer',
    parent: 'vegetableDrawer',
    position: [0, 0.392, -0.09],
    size: [0.38, 0.088, 0.13],
    supportedCategories: ['vegetables', 'fruits'],
    maxItemHeight: 0.08,
  }),
  compartment({
    id: 'door-rack-left-1',
    name: 'Left Door Rack 1',
    parent: 'leftDoor',
    position: [-0.115, 0.43, 0.1205],
    size: [0.17, 0.09, 0.045],
    supportedCategories: ['liquids', 'packaged', 'dairy', 'eggs'],
    maxItemHeight: 0.085,
  }),
  compartment({
    id: 'door-rack-left-2',
    name: 'Left Door Rack 2',
    parent: 'leftDoor',
    position: [-0.115, 0.529, 0.1205],
    size: [0.17, 0.09, 0.045],
    supportedCategories: ['liquids', 'packaged', 'dairy', 'eggs'],
    maxItemHeight: 0.085,
  }),
  compartment({
    id: 'door-rack-left-3',
    name: 'Left Door Rack 3',
    parent: 'leftDoor',
    position: [-0.115, 0.630, 0.1205],
    size: [0.17, 0.09, 0.045],
    supportedCategories: ['liquids', 'packaged', 'dairy', 'eggs'],
    maxItemHeight: 0.085,
  }),
  compartment({
    id: 'door-rack-right-1',
    name: 'Right Door Rack 1',
    parent: 'rightDoor',
    position: [0.115, 0.43, 0.1205],
    size: [0.17, 0.09, 0.045],
    supportedCategories: ['liquids', 'packaged', 'dairy', 'eggs'],
    maxItemHeight: 0.085,
  }),
  compartment({
    id: 'door-rack-right-2',
    name: 'Right Door Rack 2',
    parent: 'rightDoor',
    position: [0.115, 0.529, 0.1205],
    size: [0.17, 0.09, 0.045],
    supportedCategories: ['liquids', 'packaged', 'dairy', 'eggs'],
    maxItemHeight: 0.085,
  }),
  compartment({
    id: 'door-rack-right-3',
    name: 'Right Door Rack 3',
    parent: 'rightDoor',
    position: [0.115, 0.630, 0.1205],
    size: [0.17, 0.09, 0.045],
    supportedCategories: ['liquids', 'packaged', 'dairy', 'eggs'],
    maxItemHeight: 0.085,
  }),
  compartment({
    id: 'freezer',
    name: 'Freezer',
    parent: 'freezerDrawer',
    position: [0, 0.16, -0.013],
    size: [0.38, 0.21, 0.27],
    supportedCategories: ['frozen', 'seafood', 'meat', 'dairy', 'packaged'],
  }),
];

export const compartmentById = (id: string) => COMPARTMENTS.find((c) => c.id === id);

/** Est. visual capacity of the whole fridge (sum of compartments). */
export const TOTAL_CAPACITY = COMPARTMENTS.reduce((sum, c) => sum + c.capacityVolume, 0);
