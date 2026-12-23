import { MODELS } from '../../domain/FoodRegistry';
import { getMaterial, partScale, UNIT_GEOMETRY, type FoodShape } from './FoodAssets';

const DEG = Math.PI / 180;

/**
 * Renders one registry model from shared unit geometry + shared materials.
 * Parts are positioned around the model's AABB center (what the placement
 * engine positions).
 */
export function FoodModel({ modelKey, size }: { modelKey: string; size?: [number, number, number] }) {
  const def = MODELS[modelKey];
  if (!def) return null;
  // The model is authored inside its declared AABB; scale it to the AABB the
  // placement engine actually reserved so the visual can never overflow its
  // slot (or float tiny inside it).
  const scale: [number, number, number] = size
    ? [size[0] / def.dims[0], size[1] / def.dims[1], size[2] / def.dims[2]]
    : [1, 1, 1];
  return (
    <group scale={scale}>
      {def.parts.map((part, index) => (
        <mesh
          key={index}
          geometry={UNIT_GEOMETRY[part.shape as FoodShape]}
          material={getMaterial(part.material)}
          position={part.position ?? [0, 0, 0]}
          rotation={part.rotation ? (part.rotation.map((d) => d * DEG) as [number, number, number]) : [0, 0, 0]}
          scale={partScale(part.shape as FoodShape, part.args)}
        />
      ))}
    </group>
  );
}

/** Invisible tap target so small foods stay easy to hit on a phone. */
export function FoodHitbox({ dimensions }: { dimensions: [number, number, number] }) {
  const size = dimensions.map((d) => Math.max(d * 1.35, 0.03)) as [number, number, number];
  return <mesh visible={false} geometry={UNIT_GEOMETRY.box} scale={size} />;
}
