import { useMemo } from 'react';
import * as THREE from 'three';
import { renderLabelRGBA } from '../../domain/BitmapFont';
import type { VisualCategory } from '../../domain/types';
import { UNIT_PLANE } from './FoodAssets';

/**
 * Text label for generic packages, rendered from the bitmap font into a
 * DataTexture (no DOM canvas on native). Textures are cached by text+category
 * so repeated names share one small texture.
 */
const MAX_CACHED_LABELS = 64;
const textureCache = new Map<string, THREE.DataTexture>();

function getLabelTexture(text: string, category: VisualCategory): THREE.DataTexture {
  const key = `${category}|${text}`;
  const existing = textureCache.get(key);
  if (existing) {
    // Refresh insertion order for simple LRU eviction.
    textureCache.delete(key);
    textureCache.set(key, existing);
    return existing;
  }
  const { width, height, data } = renderLabelRGBA(text, category);
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.needsUpdate = true;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  if (textureCache.size >= MAX_CACHED_LABELS) {
    const oldestKey = textureCache.keys().next().value;
    if (oldestKey !== undefined) {
      textureCache.get(oldestKey)?.dispose();
      textureCache.delete(oldestKey);
    }
  }
  textureCache.set(key, texture);
  return texture;
}

type FoodLabelProps = {
  text: string;
  category: VisualCategory;
  /** The item's AABB dimensions. */
  size: [number, number, number];
};

export function FoodLabel({ text, category, size }: FoodLabelProps) {
  // Isolate texture failures to this label: a device whose GL stack rejects
  // the DataTexture should lose the label, not the whole 3D scene.
  const texture = useMemo(() => {
    try {
      return getLabelTexture(text, category);
    } catch {
      return null;
    }
  }, [text, category]);
  if (!texture) return null;
  const image = texture.image as { width: number; height: number };
  const aspect = image.width / image.height;
  const maxWidth = size[0] * 0.8;
  const maxHeight = size[1] * 0.45;
  const width = Math.min(maxWidth, maxHeight * aspect);
  const height = width / aspect;

  return (
    <mesh geometry={UNIT_PLANE} position={[0, -size[1] * 0.08, size[2] / 2 + 0.0014]} scale={[width, height, 1]} renderOrder={3}>
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}
