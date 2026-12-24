import type { VisualCategory } from './types';

/**
 * A tiny 5x7 bitmap font so food packages can carry real text labels in the
 * 3D scene (React Native has no DOM canvas for CanvasTexture, so label
 * textures are generated pixel by pixel here and uploaded as DataTextures).
 * Pure data + math - testable headlessly.
 */

const GLYPHS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  "'": ['00100', '00100', '00000', '00000', '00000', '00000', '00000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
};

const GLYPH_W = 5;
const GLYPH_H = 7;
const SPACING = 1;

export type TextMask = { width: number; height: number; mask: Uint8Array };

/** Rasterize text into a 1-bit mask (row-major, top-down). */
export function drawTextMask(text: string, maxChars = 12): TextMask {
  const chars = text
    .toUpperCase()
    .replace(/[^A-Z0-9 .&'-]/g, ' ')
    .slice(0, maxChars)
    .trimEnd();
  const width = Math.max(1, chars.length * (GLYPH_W + SPACING) - SPACING);
  const height = GLYPH_H;
  const mask = new Uint8Array(width * height);
  let x = 0;
  for (const ch of chars) {
    const glyph = GLYPHS[ch] ?? GLYPHS[' '];
    for (let row = 0; row < GLYPH_H; row++) {
      for (let col = 0; col < GLYPH_W; col++) {
        if (glyph[row][col] === '1') mask[row * width + x + col] = 1;
      }
    }
    x += GLYPH_W + SPACING;
  }
  return { width, height, mask };
}

export type LabelStyle = { bg: string; accent: string; ink: string };

/** Label palette per visual category (distinct, low-saturation). */
export function labelStyleFor(category: VisualCategory): LabelStyle {
  const styles: Record<VisualCategory, LabelStyle> = {
    vegetables: { bg: '#D6E4C9', accent: '#6E8F58', ink: '#22301B' },
    fruits: { bg: '#F2E3C0', accent: '#C69A3E', ink: '#33280F' },
    seafood: { bg: '#F3CBC0', accent: '#C4705C', ink: '#33160F' },
    meat: { bg: '#EEC4BE', accent: '#B85B4E', ink: '#33120E' },
    dairy: { bg: '#DCE8F2', accent: '#6C8FA8', ink: '#16232E' },
    eggs: { bg: '#F2EBD6', accent: '#C2A863', ink: '#2E2712' },
    liquids: { bg: '#EADFC4', accent: '#A98A4C', ink: '#2B2310' },
    packaged: { bg: '#E6E2D6', accent: '#9A917A', ink: '#29251B' },
    leftovers: { bg: '#D9E6DE', accent: '#6E9480', ink: '#182A20' },
    frozen: { bg: '#D8E8F0', accent: '#5E8FA6', ink: '#122630' },
    general: { bg: '#E2E0DA', accent: '#8F8A7E', ink: '#26241F' },
  };
  return styles[category] ?? styles.general;
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

export type LabelImage = { width: number; height: number; data: Uint8Array };

/**
 * Render a package label into RGBA pixels, ready for a THREE.DataTexture.
 * Rows are written bottom-up because DataTexture UVs start at the bottom.
 */
export function renderLabelRGBA(text: string, category: VisualCategory, scale = 3): LabelImage {
  const { width: maskW, height: maskH, mask } = drawTextMask(text);
  const pad = 2;
  const width = (maskW + pad * 2) * scale;
  const height = (maskH + pad * 2 + 2) * scale; // + 2 font px for the accent bar
  const data = new Uint8Array(width * height * 4);
  const style = labelStyleFor(category);
  const bg = hexToRgb(style.bg);
  const accent = hexToRgb(style.accent);
  const ink = hexToRgb(style.ink);
  const barHeight = 2 * scale;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const topDownY = height - 1 - y; // texture rows are bottom-up
      const i = (y * width + x) * 4;
      const inBar = topDownY < barHeight;
      const mx = Math.floor(x / scale) - pad;
      const my = Math.floor(topDownY / scale) - pad - 2;
      const on = mx >= 0 && my >= 0 && mx < maskW && my < maskH && mask[my * maskW + mx] === 1;
      const color = on ? ink : inBar ? accent : bg;
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = 255;
    }
  }
  return { width, height, data };
}
