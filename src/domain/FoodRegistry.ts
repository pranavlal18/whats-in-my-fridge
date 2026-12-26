import type { Vec3, VisualCategory } from './types';

/**
 * The generic 3D food library. Entries are pure data (no Three.js) so the
 * registry can be unit-tested headlessly; the renderer interprets `parts`
 * with shared, cached geometry and materials.
 *
 * Dimensions are in scene units (the fridge GLTF's units: 1 unit = 2 m).
 * `cm(n)` converts a real-world centimeter value - all model sizes below are
 * authored in real centimeters, matching how big the food actually is next
 * to a 1.8 m refrigerator.
 */

export const cm = (value: number) => value * 0.005;

export type MaterialKey =
  | 'produceRed'
  | 'produceRedDark'
  | 'produceOrange'
  | 'produceGreen'
  | 'leafGreen'
  | 'leafDark'
  | 'stemBrown'
  | 'fishPink'
  | 'fishPale'
  | 'meatRed'
  | 'chickenPale'
  | 'dairyWhite'
  | 'butterYellow'
  | 'cheeseOrange'
  | 'plasticClear'
  | 'plasticWhite'
  | 'plasticGrey'
  | 'glassBlue'
  | 'eggCream'
  | 'eggShell'
  | 'bottleBlue'
  | 'jarAmber'
  | 'capBlue'
  | 'labelCream'
  | 'metalSteel'
  | 'breadCrust'
  | 'creamWhite'
  | 'pouchGreen'
  | 'sageGreen'
  | 'bowlCream'
  | 'juiceOrange'
  | 'ketchupRed'
  | 'coconutBrown'
  | 'coconutDark'
  | 'chilliGreen'
  | 'beanGreen'
  | 'gingerTan'
  | 'gingerDark'
  | 'parathaCream'
  | 'parathaBlue'
  | 'capOrange'
  | 'capRed'
  | 'capGreen'
  | 'herbFresh'
  | 'capsicumGreen'
  | 'milkGlass'
  | 'batterCream'
  | 'berryAccent'
  | 'citrusOrange'
  | 'oilGold';

export type FoodPart = {
  shape: 'box' | 'roundedBox' | 'sphere' | 'cylinder' | 'cone' | 'pyramid' | 'bottleBody' | 'tub' | 'egg';
  /** Primitive parameters: box/roundedBox/sphere/pyramid/egg {width,height,depth}; cylinder/cone/bottleBody/tub {radius,height}. */
  args: Record<string, number>;
  position?: Vec3;
  rotation?: Vec3;
  material: MaterialKey;
};

export type FoodModelDef = {
  key: string;
  label: string;
  category: VisualCategory;
  /** Overall bounding size (the placement AABB) - real-world proportions. */
  dims: Vec3;
  /** Share of the AABB the model really occupies (volume estimate). */
  fillFactor: number;
  parts: FoodPart[];
  rotation?: Vec3;
  /** Generic packages get the inventory name printed on them. */
  labelable?: boolean;
};

const MODEL_LIST: FoodModelDef[] = [
  // ------------------------------------------------------------------ Produce
  {
    key: 'tomato', label: 'Tomato', category: 'vegetables', dims: [cm(7), cm(7.5), cm(7)], fillFactor: 0.55,
    parts: [
      // three offset lobes read as an irregular heirloom tomato
      { shape: 'sphere', args: { width: cm(6.6), height: cm(5.6), depth: cm(6.6) }, position: [0, cm(-0.3), 0], material: 'produceRed' },
      { shape: 'sphere', args: { width: cm(4.8), height: cm(4.4), depth: cm(4.8) }, position: [cm(-1.2), cm(0.6), cm(0.7)], material: 'produceRedDark' },
      { shape: 'sphere', args: { width: cm(4.4), height: cm(4), depth: cm(4.4) }, position: [cm(1.2), cm(0.4), cm(-0.7)], material: 'produceRed' },
      // star calyx + stem
      { shape: 'cone', args: { radius: cm(1.9), height: cm(0.7) }, position: [0, cm(2.9), 0], material: 'leafGreen' },
      { shape: 'cylinder', args: { radius: cm(0.35), height: cm(1.3) }, position: [0, cm(3.6), 0], material: 'stemBrown' },
    ],
  },
  {
    key: 'apple', label: 'Apple', category: 'fruits', dims: [cm(7.5), cm(8), cm(7.5)], fillFactor: 0.6,
    parts: [
      { shape: 'sphere', args: { width: cm(7.5), height: cm(6.6), depth: cm(7.5) }, material: 'produceRed' },
      { shape: 'sphere', args: { width: cm(3.4), height: cm(1.6), depth: cm(3.4) }, position: [0, cm(3.1), 0], material: 'produceRedDark' },
      { shape: 'cylinder', args: { radius: cm(0.3), height: cm(2.2) }, position: [0, cm(3.7), 0], material: 'stemBrown' },
      { shape: 'sphere', args: { width: cm(2.6), height: cm(0.4), depth: cm(1.5) }, position: [cm(1.1), cm(4.2), 0], rotation: [0, 0, -25], material: 'leafGreen' },
    ],
  },
  {
    key: 'carrot', label: 'Carrot', category: 'vegetables', dims: [cm(18), cm(4), cm(4)], fillFactor: 0.35,
    parts: [
      { shape: 'cone', args: { radius: cm(1.7), height: cm(12) }, position: [cm(-1), 0, 0], rotation: [0, 0, -90], material: 'produceOrange' },
      { shape: 'cone', args: { radius: cm(0.9), height: cm(3.6) }, position: [cm(5.8), 0, 0], rotation: [0, 0, -90], material: 'produceOrange' },
      { shape: 'cone', args: { radius: cm(0.5), height: cm(3.5) }, position: [cm(-7.4), 0, 0], rotation: [0, 0, 96], material: 'leafGreen' },
      { shape: 'cone', args: { radius: cm(0.5), height: cm(4) }, position: [cm(-7.5), cm(0.3), cm(0.3)], rotation: [8, 0, 88], material: 'leafDark' },
      { shape: 'cone', args: { radius: cm(0.45), height: cm(3.2) }, position: [cm(-7.3), cm(-0.3), cm(-0.3)], rotation: [-8, 0, 102], material: 'leafGreen' },
    ],
  },
  {
    key: 'cucumber', label: 'Cucumber', category: 'vegetables', dims: [cm(11), cm(4), cm(4)], fillFactor: 0.5,
    parts: [
      { shape: 'cylinder', args: { radius: cm(1.9), height: cm(9) }, rotation: [0, 0, 90], material: 'produceGreen' },
      { shape: 'sphere', args: { width: cm(3.8), height: cm(3.8), depth: cm(3.8) }, position: [cm(-4.5), 0, 0], material: 'leafDark' },
      { shape: 'sphere', args: { width: cm(3.4), height: cm(3.4), depth: cm(3.4) }, position: [cm(4.5), 0, 0], material: 'leafDark' },
    ],
  },
  {
    key: 'leafy_cluster', label: 'Leafy greens', category: 'vegetables', dims: [cm(12), cm(8), cm(12)], fillFactor: 0.45,
    parts: [
      { shape: 'sphere', args: { width: cm(7), height: cm(1), depth: cm(4) }, position: [cm(-1.5), cm(-1), 0], rotation: [0, 20, 12], material: 'leafGreen' },
      { shape: 'sphere', args: { width: cm(7.5), height: cm(1), depth: cm(4.2) }, position: [cm(1.2), cm(0), cm(1)], rotation: [0, -30, -14], material: 'leafDark' },
      { shape: 'sphere', args: { width: cm(6.5), height: cm(1), depth: cm(3.8) }, position: [cm(-0.6), cm(1.2), cm(-1.6)], rotation: [0, 65, 22], material: 'leafGreen' },
      { shape: 'sphere', args: { width: cm(6), height: cm(1), depth: cm(3.4) }, position: [cm(2), cm(-1.6), cm(-1)], rotation: [0, -70, -20], material: 'leafGreen' },
      { shape: 'sphere', args: { width: cm(5.4), height: cm(0.9), depth: cm(3.2) }, position: [cm(0.4), cm(2.2), cm(0.6)], rotation: [0, 5, -38], material: 'leafDark' },
    ],
  },
  {
    key: 'produce_generic', label: 'Mixed produce', category: 'vegetables', dims: [cm(9), cm(6), cm(8)], fillFactor: 0.5,
    parts: [
      { shape: 'sphere', args: { width: cm(6), height: cm(5), depth: cm(6) }, position: [cm(-1.2), 0, 0], material: 'produceGreen' },
      { shape: 'sphere', args: { width: cm(5), height: cm(4.2), depth: cm(5) }, position: [cm(1.8), 0, cm(0.9)], material: 'produceOrange' },
      { shape: 'sphere', args: { width: cm(4), height: cm(3.4), depth: cm(4) }, position: [cm(0.6), 0, cm(-2)], material: 'produceRed' },
    ],
  },
  {
    key: 'fruit_generic', label: 'Mixed fruit', category: 'fruits', dims: [cm(9), cm(6), cm(8)], fillFactor: 0.5,
    parts: [
      { shape: 'sphere', args: { width: cm(6.4), height: cm(5.6), depth: cm(6.4) }, position: [cm(-1.2), 0, 0], material: 'produceRed' },
      { shape: 'sphere', args: { width: cm(5), height: cm(4.4), depth: cm(5) }, position: [cm(2), 0, cm(1)], material: 'produceOrange' },
      { shape: 'sphere', args: { width: cm(4.2), height: cm(3.6), depth: cm(4.2) }, position: [cm(0.8), 0, cm(-2.2)], material: 'produceGreen' },
    ],
  },
  {
    key: 'produce_basket', label: 'Produce basket', category: 'vegetables', dims: [cm(14), cm(7), cm(11)], fillFactor: 0.45,
    parts: [
      { shape: 'cylinder', args: { radius: cm(6), height: cm(3.4) }, position: [0, cm(-1.6), 0], material: 'stemBrown' },
      { shape: 'sphere', args: { width: cm(6), height: cm(5), depth: cm(6) }, position: [cm(-1.6), cm(1.2), 0], material: 'produceRed' },
      { shape: 'sphere', args: { width: cm(5), height: cm(4.2), depth: cm(5) }, position: [cm(1.8), cm(1), cm(0.8)], material: 'produceGreen' },
      { shape: 'sphere', args: { width: cm(4.4), height: cm(3.8), depth: cm(4.4) }, position: [cm(0.4), cm(1), cm(-2)], material: 'produceOrange' },
    ],
  },
  // ------------------------------------------------------------------ Seafood
  {
    key: 'fish_fillet', label: 'Fish fillet', category: 'seafood', dims: [cm(12), cm(3), cm(7)], fillFactor: 0.5,
    parts: [
      { shape: 'sphere', args: { width: cm(11), height: cm(2.6), depth: cm(6.4) }, material: 'fishPink' },
      { shape: 'sphere', args: { width: cm(7), height: cm(1.4), depth: cm(3) }, position: [cm(-1), cm(0.9), cm(-1)], rotation: [0, 15, 0], material: 'fishPale' },
      { shape: 'cone', args: { radius: cm(1.4), height: cm(2.2) }, position: [cm(5.6), 0, 0], rotation: [0, 0, -90], material: 'fishPink' },
    ],
  },
  {
    key: 'whole_fish', label: 'Whole fish', category: 'seafood', dims: [cm(20), cm(6), cm(5)], fillFactor: 0.4,
    parts: [
      { shape: 'sphere', args: { width: cm(16), height: cm(5), depth: cm(4.4) }, material: 'fishPink' },
      { shape: 'cone', args: { radius: cm(2.2), height: cm(3.6) }, position: [cm(-9), 0, 0], rotation: [0, 0, 90], material: 'fishPale' },
      { shape: 'sphere', args: { width: cm(1.4), height: cm(1.4), depth: cm(1.4) }, position: [cm(6), cm(1), cm(1.8)], material: 'dairyWhite' },
    ],
  },
  {
    key: 'prawn_cluster', label: 'Prawns', category: 'seafood', dims: [cm(8), cm(3), cm(6)], fillFactor: 0.4,
    parts: [
      { shape: 'sphere', args: { width: cm(4), height: cm(2.2), depth: cm(2.8) }, position: [cm(-1.6), 0, 0], rotation: [0, 15, 8], material: 'fishPink' },
      { shape: 'sphere', args: { width: cm(3.6), height: cm(2), depth: cm(2.6) }, position: [cm(1.4), 0, cm(1)], rotation: [0, -20, -6], material: 'produceOrange' },
      { shape: 'sphere', args: { width: cm(3.2), height: cm(1.8), depth: cm(2.4) }, position: [cm(0.6), 0, cm(-1.6)], material: 'fishPink' },
      { shape: 'cone', args: { radius: cm(0.7), height: cm(1.4) }, position: [cm(3.4), 0, cm(1.2)], rotation: [0, 0, 100], material: 'fishPale' },
    ],
  },
  {
    key: 'seafood_container', label: 'Seafood box', category: 'seafood', dims: [cm(25), cm(6), cm(15)], fillFactor: 0.5,
    parts: [
      { shape: 'box', args: { width: cm(25), height: cm(4.6), depth: cm(15) }, position: [0, cm(-0.5), 0], material: 'plasticClear' },
      { shape: 'sphere', args: { width: cm(14), height: cm(2.6), depth: cm(8) }, position: [0, cm(-1), 0], material: 'fishPink' },
      { shape: 'box', args: { width: cm(25.5), height: cm(1.1), depth: cm(15.5) }, position: [0, cm(2.4), 0], material: 'plasticWhite' },
      { shape: 'box', args: { width: cm(6), height: cm(1.6), depth: cm(0.2) }, position: [0, cm(2.4), cm(7.8)], material: 'labelCream' },
    ],
  },
  // --------------------------------------------------------------------- Meat
  {
    key: 'chicken_portions', label: 'Chicken portions', category: 'meat', dims: [cm(10), cm(5), cm(8)], fillFactor: 0.5,
    parts: [
      { shape: 'sphere', args: { width: cm(6), height: cm(4), depth: cm(5) }, position: [cm(-2), 0, 0], rotation: [0, 20, 0], material: 'chickenPale' },
      { shape: 'sphere', args: { width: cm(5.4), height: cm(3.6), depth: cm(4.6) }, position: [cm(2), 0, cm(0.8)], rotation: [0, -25, 0], material: 'chickenPale' },
      { shape: 'sphere', args: { width: cm(4.6), height: cm(3), depth: cm(4) }, position: [cm(0.4), 0, cm(-2)], material: 'meatRed' },
    ],
  },
  {
    key: 'meat_portion', label: 'Meat portion', category: 'meat', dims: [cm(10), cm(4), cm(7)], fillFactor: 0.6,
    parts: [
      { shape: 'box', args: { width: cm(10), height: cm(3.6), depth: cm(7) }, material: 'meatRed' },
      { shape: 'box', args: { width: cm(8), height: cm(0.4), depth: cm(5) }, position: [0, cm(1.8), 0], material: 'chickenPale' },
    ],
  },
  {
    key: 'meat_package', label: 'Sealed meat pack', category: 'meat', dims: [cm(12), cm(3), cm(8)], fillFactor: 0.55,
    parts: [
      { shape: 'box', args: { width: cm(12), height: cm(2.2), depth: cm(8) }, material: 'plasticWhite' },
      { shape: 'box', args: { width: cm(10), height: cm(1.2), depth: cm(6) }, position: [0, cm(0.2), 0], material: 'meatRed' },
      { shape: 'box', args: { width: cm(12.2), height: cm(0.3), depth: cm(8.2) }, position: [0, cm(1.3), 0], material: 'plasticClear' },
    ],
  },
  // ------------------------------------------------------------------- Dairy
  {
    key: 'orange', label: 'Orange', category: 'fruits', dims: [cm(7.4), cm(7.4), cm(7.4)], fillFactor: 0.62,
    parts: [
      { shape: 'sphere', args: { width: cm(7.4), height: cm(6.9), depth: cm(7.4) }, material: 'citrusOrange' },
      { shape: 'sphere', args: { width: cm(2.1), height: cm(0.7), depth: cm(2.1) }, position: [0, cm(3.25), 0], material: 'leafDark' },
      { shape: 'cone', args: { radius: cm(0.9), height: cm(0.6) }, position: [0, cm(3.45), 0], material: 'leafGreen' },
      { shape: 'cylinder', args: { radius: cm(0.28), height: cm(0.9) }, position: [0, cm(3.65), 0], material: 'stemBrown' },
    ],
  },
  {
    key: 'coconut', label: 'Coconut', category: 'fruits', dims: [cm(10), cm(9.5), cm(9.5)], fillFactor: 0.62,
    parts: [
      { shape: 'sphere', args: { width: cm(9.8), height: cm(9.1), depth: cm(9.2) }, material: 'coconutBrown' },
      { shape: 'sphere', args: { width: cm(8.8), height: cm(7.8), depth: cm(8.6) }, position: [cm(0.2), cm(-0.2), 0], material: 'coconutBrown' },
      // characteristic 3 dark eyes at the stem end
      { shape: 'sphere', args: { width: cm(1.2), height: cm(1.2), depth: cm(0.8) }, position: [cm(-1.1), cm(0.8), cm(4.2)], material: 'coconutDark' },
      { shape: 'sphere', args: { width: cm(1.1), height: cm(1.1), depth: cm(0.8) }, position: [cm(1.1), cm(0.6), cm(4.2)], material: 'coconutDark' },
      { shape: 'sphere', args: { width: cm(1.0), height: cm(1.0), depth: cm(0.8) }, position: [cm(0), cm(-0.9), cm(4.3)], material: 'coconutDark' },
    ],
  },
  {
    key: 'capsicum', label: 'Capsicum', category: 'vegetables', dims: [cm(7.6), cm(8.4), cm(7.6)], fillFactor: 0.58,
    parts: [
      // 4 plump glossy bell-pepper lobes around a square-ish silhouette
      { shape: 'sphere', args: { width: cm(4.4), height: cm(6.8), depth: cm(4.4) }, position: [cm(-1.5), cm(-0.5), cm(-1.4)], material: 'capsicumGreen' },
      { shape: 'sphere', args: { width: cm(4.4), height: cm(6.8), depth: cm(4.4) }, position: [cm(1.5), cm(-0.5), cm(-1.4)], material: 'capsicumGreen' },
      { shape: 'sphere', args: { width: cm(4.4), height: cm(6.8), depth: cm(4.4) }, position: [cm(-1.5), cm(-0.5), cm(1.4)], material: 'capsicumGreen' },
      { shape: 'sphere', args: { width: cm(4.4), height: cm(6.8), depth: cm(4.4) }, position: [cm(1.5), cm(-0.5), cm(1.4)], material: 'capsicumGreen' },
      // calyx crown + slightly curved thick stem
      { shape: 'cone', args: { radius: cm(1.8), height: cm(1.1) }, position: [0, cm(2.7), 0], material: 'leafDark' },
      { shape: 'cylinder', args: { radius: cm(0.55), height: cm(2.1) }, position: [cm(0.2), cm(3.55), 0], rotation: [0, 0, -14], material: 'leafGreen' },
    ],
  },
  {
    key: 'green_chilli', label: 'Green chillies', category: 'vegetables', dims: [cm(9), cm(3.2), cm(5)], fillFactor: 0.35,
    parts: [
      { shape: 'cone', args: { radius: cm(0.85), height: cm(7.4) }, position: [cm(-0.4), cm(0.1), cm(-1.2)], rotation: [0, 12, -88], material: 'chilliGreen' },
      { shape: 'cylinder', args: { radius: cm(0.18), height: cm(1.6) }, position: [cm(-4.2), cm(0.25), cm(-1.6)], rotation: [0, 12, 72], material: 'leafDark' },
      { shape: 'cone', args: { radius: cm(0.8), height: cm(7.0) }, position: [cm(0.3), cm(-0.15), cm(0.2)], rotation: [0, -8, -94], material: 'chilliGreen' },
      { shape: 'cylinder', args: { radius: cm(0.18), height: cm(1.5) }, position: [cm(-3.4), cm(0.1), cm(0.6)], rotation: [0, -8, 76], material: 'leafDark' },
      { shape: 'cone', args: { radius: cm(0.75), height: cm(6.4) }, position: [cm(-0.1), cm(0.2), cm(1.5)], rotation: [0, -24, -86], material: 'produceGreen' },
      { shape: 'cylinder', args: { radius: cm(0.16), height: cm(1.3) }, position: [cm(-3.3), cm(0.4), cm(2.0)], rotation: [0, -24, 70], material: 'leafDark' },
    ],
  },
  {
    key: 'beans', label: 'Beans', category: 'vegetables', dims: [cm(12), cm(3.2), cm(5.5)], fillFactor: 0.4,
    parts: [
      { shape: 'cylinder', args: { radius: cm(0.55), height: cm(10.8) }, position: [0, cm(-0.4), cm(-1.5)], rotation: [0, 6, 90], material: 'beanGreen' },
      { shape: 'cylinder', args: { radius: cm(0.52), height: cm(11.2) }, position: [cm(0.2), cm(-0.3), cm(-0.4)], rotation: [0, -4, 90], material: 'produceGreen' },
      { shape: 'cylinder', args: { radius: cm(0.55), height: cm(10.5) }, position: [cm(-0.2), cm(-0.2), cm(0.8)], rotation: [0, 8, 90], material: 'beanGreen' },
      { shape: 'cylinder', args: { radius: cm(0.5), height: cm(10.2) }, position: [cm(0.3), cm(0.35), cm(-0.8)], rotation: [0, -10, 88], material: 'produceGreen' },
      { shape: 'cylinder', args: { radius: cm(0.5), height: cm(9.8) }, position: [cm(-0.3), cm(0.45), cm(0.4)], rotation: [0, 5, 92], material: 'beanGreen' },
      // small tie band
      { shape: 'cylinder', args: { radius: cm(1.8), height: cm(0.7) }, position: [0, 0, cm(-0.2)], rotation: [0, 0, 90], material: 'labelCream' },
    ],
  },
  {
    key: 'coriander', label: 'Coriander', category: 'vegetables', dims: [cm(10), cm(4.5), cm(9)], fillFactor: 0.42,
    parts: [
      { shape: 'cylinder', args: { radius: cm(0.28), height: cm(5.5) }, position: [cm(-2.2), cm(-0.8), 0], rotation: [0, 0, 82], material: 'produceGreen' },
      { shape: 'cylinder', args: { radius: cm(0.25), height: cm(5.2) }, position: [cm(-2.0), cm(-0.6), cm(0.8)], rotation: [8, 12, 86], material: 'leafGreen' },
      { shape: 'sphere', args: { width: cm(5.2), height: cm(1.1), depth: cm(4.2) }, position: [cm(1.2), cm(-0.2), cm(-1.2)], rotation: [8, 22, 12], material: 'herbFresh' },
      { shape: 'sphere', args: { width: cm(5.4), height: cm(1.0), depth: cm(4.4) }, position: [cm(1.6), cm(0.4), cm(0.8)], rotation: [-6, -24, -10], material: 'leafGreen' },
      { shape: 'sphere', args: { width: cm(4.8), height: cm(0.95), depth: cm(3.8) }, position: [cm(2.0), cm(1.1), cm(-0.3)], rotation: [14, 5, -24], material: 'herbFresh' },
      { shape: 'sphere', args: { width: cm(4.2), height: cm(0.9), depth: cm(3.4) }, position: [cm(0.4), cm(1.3), cm(1.6)], rotation: [-10, 42, 18], material: 'leafGreen' },
    ],
  },
  {
    key: 'curry_leaves', label: 'Curry leaves', category: 'vegetables', dims: [cm(9), cm(3.5), cm(8)], fillFactor: 0.36,
    parts: [
      // central dark-green stem with paired pointed leaf blades
      { shape: 'cylinder', args: { radius: cm(0.22), height: cm(8.0) }, position: [0, cm(-0.2), 0], rotation: [0, 8, 90], material: 'stemBrown' },
      { shape: 'sphere', args: { width: cm(3.4), height: cm(0.45), depth: cm(1.7) }, position: [cm(-2.2), cm(0.2), cm(-1.4)], rotation: [10, 35, 6], material: 'leafDark' },
      { shape: 'sphere', args: { width: cm(3.4), height: cm(0.45), depth: cm(1.7) }, position: [cm(-2.0), cm(0.3), cm(1.4)], rotation: [-10, -35, 6], material: 'leafDark' },
      { shape: 'sphere', args: { width: cm(3.6), height: cm(0.45), depth: cm(1.8) }, position: [cm(0), cm(0.45), cm(-1.6)], rotation: [8, 32, -4], material: 'leafGreen' },
      { shape: 'sphere', args: { width: cm(3.6), height: cm(0.45), depth: cm(1.8) }, position: [cm(0.2), cm(0.4), cm(1.6)], rotation: [-8, -32, -4], material: 'leafDark' },
      { shape: 'sphere', args: { width: cm(3.0), height: cm(0.4), depth: cm(1.5) }, position: [cm(2.1), cm(0.55), cm(-1.2)], rotation: [6, 28, -8], material: 'leafDark' },
      { shape: 'sphere', args: { width: cm(3.0), height: cm(0.4), depth: cm(1.5) }, position: [cm(2.2), cm(0.55), cm(1.2)], rotation: [-6, -28, -8], material: 'leafGreen' },
    ],
  },
  {
    key: 'ginger', label: 'Ginger', category: 'vegetables', dims: [cm(9), cm(4), cm(6)], fillFactor: 0.45,
    parts: [
      { shape: 'sphere', args: { width: cm(6.2), height: cm(2.9), depth: cm(3.2) }, position: [cm(-0.6), cm(-0.2), 0], rotation: [0, 10, 6], material: 'gingerTan' },
      { shape: 'sphere', args: { width: cm(3.8), height: cm(2.4), depth: cm(2.5) }, position: [cm(2.1), cm(0.3), cm(0.8)], rotation: [0, -28, 18], material: 'gingerTan' },
      { shape: 'sphere', args: { width: cm(3.2), height: cm(2.2), depth: cm(2.3) }, position: [cm(-1.8), cm(0.6), cm(-1.1)], rotation: [12, 34, -14], material: 'gingerDark' },
      { shape: 'sphere', args: { width: cm(2.6), height: cm(1.9), depth: cm(1.9) }, position: [cm(0.6), cm(0.75), cm(-1.3)], rotation: [-8, 12, 22], material: 'gingerTan' },
    ],
  },
  {
    key: 'milk_bottle', label: 'Milk bottle', category: 'dairy', dims: [cm(7.5), cm(25), cm(7.5)], fillFactor: 0.52, labelable: true,
    parts: [
      { shape: 'bottleBody', args: { radius: cm(3.55), height: cm(22.6) }, position: [0, cm(-1.0), 0], material: 'milkGlass' },
      { shape: 'bottleBody', args: { radius: cm(3.2), height: cm(17.2) }, position: [0, cm(-2.4), 0], material: 'dairyWhite' },
      { shape: 'cylinder', args: { radius: cm(1.65), height: cm(1.6) }, position: [0, cm(10.6), 0], material: 'capBlue' },
      { shape: 'cylinder', args: { radius: cm(1.75), height: cm(0.45) }, position: [0, cm(9.7), 0], material: 'capBlue' },
    ],
  },
  {
    key: 'orange_juice', label: 'Orange juice', category: 'liquids', dims: [cm(5.2), cm(16), cm(5.2)], fillFactor: 0.52, labelable: true,
    parts: [
      { shape: 'bottleBody', args: { radius: cm(2.5), height: cm(14.5) }, position: [0, cm(-0.55), 0], material: 'glassBlue' },
      { shape: 'bottleBody', args: { radius: cm(2.28), height: cm(12.2) }, position: [0, cm(-1.2), 0], material: 'juiceOrange' },
      { shape: 'cylinder', args: { radius: cm(1.22), height: cm(1.4) }, position: [0, cm(7.15), 0], material: 'capOrange' },
    ],
  },
  {
    key: 'tomato_ketchup', label: 'Tomato ketchup', category: 'liquids', dims: [cm(5.2), cm(15), cm(4.2)], fillFactor: 0.55, labelable: true,
    parts: [
      { shape: 'roundedBox', args: { width: cm(5.0), height: cm(12.2), depth: cm(3.8) }, position: [0, cm(-0.8), 0], material: 'ketchupRed' },
      { shape: 'cylinder', args: { radius: cm(1.25), height: cm(1.2) }, position: [0, cm(5.8), 0], material: 'ketchupRed' },
      { shape: 'roundedBox', args: { width: cm(2.6), height: cm(1.1), depth: cm(2.4) }, position: [0, cm(6.8), 0], material: 'capRed' },
    ],
  },
  {
    key: 'oil_bottle', label: 'Cooking oil', category: 'liquids', dims: [cm(5.2), cm(16), cm(5.2)], fillFactor: 0.48, labelable: true,
    parts: [
      { shape: 'bottleBody', args: { radius: cm(2.4), height: cm(14.6) }, position: [0, cm(-0.5), 0], material: 'glassBlue' },
      { shape: 'bottleBody', args: { radius: cm(2.15), height: cm(11.6) }, position: [0, cm(-1.4), 0], material: 'oilGold' },
      { shape: 'cylinder', args: { radius: cm(1.15), height: cm(1.4) }, position: [0, cm(7.1), 0], material: 'capGreen' },
    ],
  },
  {
    key: 'yogurt_container', label: 'Yogurt cup', category: 'dairy', dims: [cm(6), cm(5), cm(6)], fillFactor: 0.58,
    parts: [
      { shape: 'tub', args: { radius: cm(2.8), height: cm(4.1) }, position: [0, cm(-0.4), 0], material: 'dairyWhite' },
      { shape: 'cylinder', args: { radius: cm(2.95), height: cm(0.7) }, position: [0, cm(1.95), 0], material: 'capBlue' },
    ],
  },
  {
    key: 'butter_block', label: 'Butter', category: 'dairy', dims: [cm(8.5), cm(3), cm(4.6)], fillFactor: 0.72, labelable: true,
    parts: [
      { shape: 'roundedBox', args: { width: cm(8.4), height: cm(2.8), depth: cm(4.5) }, material: 'butterYellow' },
      { shape: 'roundedBox', args: { width: cm(8.5), height: cm(1.2), depth: cm(4.6) }, position: [0, cm(-0.2), 0], material: 'labelCream' },
    ],
  },
  {
    key: 'cheese_block', label: 'Cheese block', category: 'dairy', dims: [cm(7), cm(3.4), cm(5.4)], fillFactor: 0.68, labelable: true,
    parts: [
      { shape: 'roundedBox', args: { width: cm(6.9), height: cm(3.1), depth: cm(5.3) }, material: 'cheeseOrange' },
      { shape: 'roundedBox', args: { width: cm(7.0), height: cm(0.5), depth: cm(5.4) }, position: [0, cm(1.4), 0], material: 'butterYellow' },
    ],
  },
  {
    key: 'egg_carton', label: 'Egg carton', category: 'eggs', dims: [cm(30), cm(7), cm(11)], fillFactor: 0.52,
    parts: [
      { shape: 'roundedBox', args: { width: cm(29.8), height: cm(1.9), depth: cm(10.8) }, position: [0, cm(-2.4), 0], material: 'eggCream' },
      // realistic tapered eggs visible in the tray (2 rows x 3)
      { shape: 'egg', args: { width: cm(3.0), height: cm(4.0), depth: cm(3.0) }, position: [cm(-9), cm(-0.55), cm(-2.5)], material: 'eggShell' },
      { shape: 'egg', args: { width: cm(3.0), height: cm(4.0), depth: cm(3.0) }, position: [cm(0), cm(-0.55), cm(-2.5)], material: 'eggShell' },
      { shape: 'egg', args: { width: cm(3.0), height: cm(4.0), depth: cm(3.0) }, position: [cm(9), cm(-0.55), cm(-2.5)], material: 'eggShell' },
      { shape: 'egg', args: { width: cm(3.0), height: cm(4.0), depth: cm(3.0) }, position: [cm(-9), cm(-0.55), cm(2.5)], material: 'eggShell' },
      { shape: 'egg', args: { width: cm(3.0), height: cm(4.0), depth: cm(3.0) }, position: [cm(0), cm(-0.55), cm(2.5)], material: 'eggShell' },
      { shape: 'egg', args: { width: cm(3.0), height: cm(4.0), depth: cm(3.0) }, position: [cm(9), cm(-0.55), cm(2.5)], material: 'eggShell' },
      // lid leaning behind the tray
      { shape: 'roundedBox', args: { width: cm(29.8), height: cm(2.0), depth: cm(10.6) }, position: [0, cm(2.55), cm(-4.5)], rotation: [-24, 0, 0], material: 'eggCream' },
    ],
  },
  // ------------------------------------------------- Storage & packaging
  {
    key: 'food_container', label: 'Food container', category: 'leftovers', dims: [cm(20), cm(8), cm(15)], fillFactor: 0.55, labelable: true,
    parts: [
      { shape: 'box', args: { width: cm(19.6), height: cm(0.6), depth: cm(14.6) }, position: [0, cm(-3.7), 0], material: 'plasticClear' },
      { shape: 'box', args: { width: cm(19.6), height: cm(7), depth: cm(0.6) }, position: [0, 0, cm(-7)], material: 'plasticClear' },
      { shape: 'box', args: { width: cm(19.6), height: cm(7), depth: cm(0.6) }, position: [0, 0, cm(7)], material: 'plasticClear' },
      { shape: 'box', args: { width: cm(0.6), height: cm(7), depth: cm(13.4) }, position: [cm(-9.5), 0, 0], material: 'plasticClear' },
      { shape: 'box', args: { width: cm(0.6), height: cm(7), depth: cm(13.4) }, position: [cm(9.5), 0, 0], material: 'plasticClear' },
      { shape: 'box', args: { width: cm(16), height: cm(3), depth: cm(11) }, position: [0, cm(-1.8), 0], material: 'labelCream' },
      { shape: 'box', args: { width: cm(20.2), height: cm(0.8), depth: cm(15.2) }, position: [0, cm(3.9), 0], material: 'plasticWhite' },
    ],
  },
  {
    key: 'sealed_container', label: 'Sealed container', category: 'packaged', dims: [cm(12), cm(7), cm(9)], fillFactor: 0.6, labelable: true,
    parts: [
      { shape: 'box', args: { width: cm(12), height: cm(5.8), depth: cm(9) }, position: [0, cm(-0.5), 0], material: 'plasticWhite' },
      { shape: 'box', args: { width: cm(12.4), height: cm(1.2), depth: cm(9.4) }, position: [0, cm(2.7), 0], material: 'plasticGrey' },
      { shape: 'box', args: { width: cm(6), height: cm(3), depth: cm(0.2) }, position: [0, cm(-0.5), cm(4.6)], material: 'labelCream' },
    ],
  },
  {
    key: 'small_packet', label: 'Packet', category: 'packaged', dims: [cm(8), cm(2), cm(5)], fillFactor: 0.7, labelable: true,
    parts: [
      { shape: 'box', args: { width: cm(8), height: cm(2), depth: cm(5) }, material: 'labelCream' },
      { shape: 'box', args: { width: cm(7.6), height: cm(0.6), depth: cm(4.6) }, position: [0, cm(0.8), 0], material: 'produceOrange' },
    ],
  },
  {
    key: 'bottle', label: 'Bottle', category: 'liquids', dims: [cm(5), cm(16), cm(5)], fillFactor: 0.45, labelable: true,
    parts: [
      { shape: 'bottleBody', args: { radius: cm(2.3), height: cm(14.6) }, position: [0, cm(-0.5), 0], material: 'jarAmber' },
      { shape: 'cylinder', args: { radius: cm(1.1), height: cm(1.2) }, position: [0, cm(7.1), 0], material: 'capBlue' },
    ],
  },
  {
    key: 'jar', label: 'Jar', category: 'liquids', dims: [cm(6), cm(9), cm(6)], fillFactor: 0.58, labelable: true,
    parts: [
      { shape: 'tub', args: { radius: cm(2.9), height: cm(7.4) }, position: [0, cm(-0.6), 0], material: 'glassBlue' },
      { shape: 'tub', args: { radius: cm(2.5), height: cm(5.8) }, position: [0, cm(-1.0), 0], material: 'jarAmber' },
      { shape: 'cylinder', args: { radius: cm(3.0), height: cm(1.3) }, position: [0, cm(3.4), 0], material: 'metalSteel' },
    ],
  },
  {
    key: 'generic_placeholder', label: 'Unknown item', category: 'general', dims: [cm(8), cm(6), cm(6)], fillFactor: 0.6, labelable: true,
    parts: [
      { shape: 'box', args: { width: cm(8), height: cm(6), depth: cm(6) }, material: 'plasticWhite' },
      { shape: 'box', args: { width: cm(8.2), height: cm(1), depth: cm(6.2) }, position: [0, cm(2.6), 0], material: 'capBlue' },
      { shape: 'box', args: { width: cm(5), height: cm(2.4), depth: cm(0.2) }, position: [0, cm(-0.4), cm(3.1)], material: 'labelCream' },
    ],
  },
  {
    key: 'bulk_sack', label: 'Bulk sack', category: 'packaged', dims: [cm(14), cm(20), cm(12)], fillFactor: 0.5, labelable: true,
    parts: [
      { shape: 'sphere', args: { width: cm(14), height: cm(16), depth: cm(12) }, position: [0, cm(-1.5), 0], material: 'labelCream' },
      { shape: 'sphere', args: { width: cm(10), height: cm(6), depth: cm(9) }, position: [0, cm(-7), 0], material: 'labelCream' },
      { shape: 'cone', args: { radius: cm(2.4), height: cm(3.4) }, position: [0, cm(8.4), 0], material: 'stemBrown' },
      { shape: 'sphere', args: { width: cm(6), height: cm(3), depth: cm(5) }, position: [0, cm(7), 0], material: 'produceGreen' },
    ],
  },
  {
    key: 'pizza_box', label: 'Pizza box', category: 'frozen', dims: [cm(24), cm(4), cm(24)], fillFactor: 0.65, labelable: true,
    parts: [
      { shape: 'box', args: { width: cm(24), height: cm(4), depth: cm(24) }, material: 'labelCream' },
      { shape: 'box', args: { width: cm(5), height: cm(0.3), depth: cm(3), }, position: [cm(2), cm(2.05), cm(8)], material: 'produceRed' },
    ],
  },
  {
    // Ported from the reference model library
    key: 'milk_carton', label: 'Milk carton', category: 'dairy', dims: [cm(9), cm(20), cm(9)], fillFactor: 0.65, labelable: true,
    parts: [
      { shape: 'roundedBox', args: { width: cm(8.6), height: cm(15), depth: cm(8.6) }, position: [0, cm(-2.2), 0], material: 'dairyWhite' },
      { shape: 'pyramid', args: { width: cm(8.6), height: cm(3.4), depth: cm(8.6) }, position: [0, cm(7), 0], rotation: [0, 45, 0], material: 'sageGreen' },
      { shape: 'cylinder', args: { radius: cm(1.2), height: cm(0.9) }, position: [0, cm(8.9), 0], material: 'capBlue' },
    ],
  },
  {
    key: 'curd_tub', label: 'Curd tub', category: 'dairy', dims: [cm(10), cm(8.5), cm(10)], fillFactor: 0.62, labelable: true,
    parts: [
      { shape: 'tub', args: { radius: cm(4.7), height: cm(7.1) }, position: [0, cm(-0.55), 0], material: 'dairyWhite' },
      { shape: 'cylinder', args: { radius: cm(4.95), height: cm(1.1) }, position: [0, cm(3.35), 0], material: 'sageGreen' },
    ],
  },
  {
    key: 'dosa_batter', label: 'Dosa batter', category: 'general', dims: [cm(11), cm(9.5), cm(11)], fillFactor: 0.64, labelable: true,
    parts: [
      { shape: 'tub', args: { radius: cm(5.1), height: cm(8.0) }, position: [0, cm(-0.6), 0], material: 'milkGlass' },
      { shape: 'tub', args: { radius: cm(4.65), height: cm(6.4) }, position: [0, cm(-1.1), 0], material: 'batterCream' },
      { shape: 'cylinder', args: { radius: cm(5.3), height: cm(1.1) }, position: [0, cm(3.85), 0], material: 'capGreen' },
    ],
  },
  {
    key: 'tiffin_box', label: 'Tiffin box', category: 'leftovers', dims: [cm(14), cm(6), cm(11)], fillFactor: 0.62,
    parts: [
      { shape: 'roundedBox', args: { width: cm(13.6), height: cm(4.9), depth: cm(10.6) }, position: [0, cm(-0.4), 0], material: 'metalSteel' },
      { shape: 'roundedBox', args: { width: cm(14.0), height: cm(1.1), depth: cm(11.0) }, position: [0, cm(2.3), 0], material: 'metalSteel' },
      { shape: 'roundedBox', args: { width: cm(3.2), height: cm(1.0), depth: cm(0.8) }, position: [0, cm(1.5), cm(5.4)], material: 'plasticGrey' },
    ],
  },
  {
    key: 'bread_loaf', label: 'Bread loaf', category: 'packaged', dims: [cm(20), cm(10), cm(10)], fillFactor: 0.62, labelable: true,
    parts: [
      { shape: 'roundedBox', args: { width: cm(19.4), height: cm(7.2), depth: cm(9.4) }, position: [0, cm(-1.2), 0], material: 'breadCrust' },
      { shape: 'sphere', args: { width: cm(19.2), height: cm(5.8), depth: cm(9.2) }, position: [0, cm(2.3), 0], material: 'breadCrust' },
    ],
  },
  {
    key: 'icecream_tub', label: 'Ice cream tub', category: 'frozen', dims: [cm(14), cm(10), cm(14)], fillFactor: 0.62, labelable: true,
    parts: [
      { shape: 'tub', args: { radius: cm(6.7), height: cm(8.5) }, position: [0, cm(-0.65), 0], material: 'creamWhite' },
      { shape: 'cylinder', args: { radius: cm(7.0), height: cm(1.3) }, position: [0, cm(4.1), 0], material: 'berryAccent' },
    ],
  },
  {
    key: 'frozen_pouch', label: 'Frozen pouch', category: 'frozen', dims: [cm(16), cm(4.2), cm(12)], fillFactor: 0.62, labelable: true,
    parts: [
      { shape: 'roundedBox', args: { width: cm(15.6), height: cm(3.9), depth: cm(11.6) }, material: 'pouchGreen' },
      { shape: 'roundedBox', args: { width: cm(15.2), height: cm(0.8), depth: cm(1.0) }, position: [0, cm(0.2), cm(5.6)], material: 'parathaBlue' },
    ],
  },
  {
    key: 'frozen_paratha', label: 'Frozen paratha', category: 'frozen', dims: [cm(18), cm(3.6), cm(16)], fillFactor: 0.64, labelable: true,
    parts: [
      { shape: 'roundedBox', args: { width: cm(17.6), height: cm(3.2), depth: cm(15.6) }, material: 'parathaCream' },
      { shape: 'roundedBox', args: { width: cm(17.8), height: cm(1.0), depth: cm(4.0) }, position: [0, cm(1.25), cm(5.8)], material: 'parathaBlue' },
    ],
  },
  {
    key: 'tomato_bowl', label: 'Tomato bowl', category: 'vegetables', dims: [cm(16), cm(7), cm(16)], fillFactor: 0.5,
    parts: [
      { shape: 'cylinder', args: { radius: cm(7), height: cm(3.6) }, position: [0, cm(-1.4), 0], material: 'bowlCream' },
      { shape: 'sphere', args: { width: cm(4.6), height: cm(4.2), depth: cm(4.6) }, position: [0, cm(1.4), 0], material: 'produceRed' },
      { shape: 'sphere', args: { width: cm(4), height: cm(3.6), depth: cm(4) }, position: [cm(-3.4), cm(1.2), cm(1.6)], material: 'produceRedDark' },
      { shape: 'sphere', args: { width: cm(4.2), height: cm(3.8), depth: cm(4.2) }, position: [cm(3.2), cm(1.2), cm(1.2)], material: 'produceRed' },
      { shape: 'sphere', args: { width: cm(3.8), height: cm(3.4), depth: cm(3.8) }, position: [cm(0.4), cm(1.2), cm(-3)], material: 'produceRedDark' },
    ],
  },
];

export const MODELS: Record<string, FoodModelDef> = Object.fromEntries(MODEL_LIST.map((m) => [m.key, m]));

/** Exact ingredient → model matches (level 1). */
export const EXACT_MODELS: Record<string, string> = {
  tomato: 'tomato',
  tomatoes: 'tomato',
  apple: 'apple',
  apples: 'apple',
  orange: 'orange',
  oranges: 'orange',
  coconut: 'coconut',
  capsicum: 'capsicum',
  'bell pepper': 'capsicum',
  'green chilli': 'green_chilli',
  'green chillies': 'green_chilli',
  chilli: 'green_chilli',
  chillies: 'green_chilli',
  beans: 'beans',
  'green beans': 'beans',
  'french beans': 'beans',
  coriander: 'coriander',
  cilantro: 'coriander',
  'curry leaves': 'curry_leaves',
  ginger: 'ginger',
  carrot: 'carrot',
  carrots: 'carrot',
  cucumber: 'cucumber',
  spinach: 'leafy_cluster',
  lettuce: 'leafy_cluster',
  milk: 'milk_bottle',
  egg: 'egg_carton',
  eggs: 'egg_carton',
  yogurt: 'yogurt_container',
  yoghurt: 'yogurt_container',
  butter: 'butter_block',
  cheese: 'cheese_block',
  paneer: 'cheese_block',
  salmon: 'fish_fillet',
  fish: 'whole_fish',
  sardines: 'seafood_container',
  crab: 'whole_fish',
  prawns: 'prawn_cluster',
  chicken: 'chicken_portions',
  beef: 'meat_portion',
  bread: 'bread_loaf',
  'ice cream': 'icecream_tub',
  curd: 'curd_tub',
  'dosa batter': 'dosa_batter',
  tiffin: 'tiffin_box',
  'frozen peas': 'frozen_pouch',
  'frozen paratha': 'frozen_paratha',
  'orange juice': 'orange_juice',
  'tomato ketchup': 'tomato_ketchup',
  ketchup: 'tomato_ketchup',
  'cooking oil': 'oil_bottle',
  oil: 'oil_bottle',
  'milk carton': 'milk_carton',
};

/** Category defaults (level 2). */
export const CATEGORY_MODELS: Record<VisualCategory, string> = {
  vegetables: 'produce_generic',
  fruits: 'fruit_generic',
  seafood: 'seafood_container',
  meat: 'meat_package',
  dairy: 'sealed_container',
  eggs: 'egg_carton',
  liquids: 'bottle',
  packaged: 'small_packet',
  leftovers: 'food_container',
  frozen: 'sealed_container',
  general: 'food_container',
};

/** Level 3: the generic container every category can fall back to. */
export const FALLBACK_MODEL = 'food_container';
/** Level 4: last resort, still shows a physical representation. */
export const PLACEHOLDER_MODEL = 'generic_placeholder';
