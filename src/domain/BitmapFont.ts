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
export function labelStyleFor(category: VisualCategory, text = ''): LabelStyle {
  const lower = text.toLowerCase();
  if (/orange juice|juice/.test(lower)) return { bg: '#FFF3E0', accent: '#E87B16', ink: '#4A2506' };
  if (/ketchup|sauce/.test(lower)) return { bg: '#FFF5F4', accent: '#B8261E', ink: '#42110E' };
  if (/milk/.test(lower)) return { bg: '#EEF6FC', accent: '#2E6FA8', ink: '#142B40' };
  if (/curd|dosa batter/.test(lower)) return { bg: '#EDF5F0', accent: '#245C45', ink: '#152E24' };
  if (/butter/.test(lower)) return { bg: '#FFF9DF', accent: '#CFA020', ink: '#3B2C05' };
  if (/paneer|cheese/.test(lower)) return { bg: '#F4F7FA', accent: '#4C7A9E', ink: '#192938' };
  if (/ice cream/.test(lower)) return { bg: '#FDF1F4', accent: '#B24B6A', ink: '#3D1522' };
  if (/frozen peas/.test(lower)) return { bg: '#EBF6F1', accent: '#247A59', ink: '#123326' };
  if (/paratha/.test(lower)) return { bg: '#ECF4FA', accent: '#4783B0', ink: '#152D40' };
  if (/oil/.test(lower)) return { bg: '#FBF5E4', accent: '#C6901C', ink: '#362705' };

  const styles: Record<VisualCategory, LabelStyle> = {
    vegetables: { bg: '#E8F2DF', accent: '#5A8542', ink: '#22301B' },
    fruits: { bg: '#FBF1DA', accent: '#C6932E', ink: '#33280F' },
    seafood: { bg: '#FAE3DD', accent: '#C46854', ink: '#33160F' },
    meat: { bg: '#F7DFDC', accent: '#B85144', ink: '#33120E' },
    dairy: { bg: '#EAF2FA', accent: '#5280A4', ink: '#16232E' },
    eggs: { bg: '#F8F2E2', accent: '#BA9B4D', ink: '#2E2712' },
    liquids: { bg: '#F5EBDA', accent: '#A6833C', ink: '#2B2310' },
    packaged: { bg: '#F1EEE5', accent: '#8E846B', ink: '#29251B' },
    leftovers: { bg: '#E7F1EB', accent: '#59846E', ink: '#182A20' },
    frozen: { bg: '#E6F2F8', accent: '#4B82A1', ink: '#122630' },
    general: { bg: '#EEEDE8', accent: '#7E796D', ink: '#26241F' },
  };
  return styles[category] ?? styles.general;
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

export type LabelImage = { width: number; height: number; data: Uint8Array };

/**
 * Render a branded-looking package label into RGBA pixels, ready for a
 * THREE.DataTexture. Includes rounded card corners, header stripe, subtle
 * footer band, and crisp centered text. Rows are bottom-up for DataTexture.
 */
export function renderLabelRGBA(text: string, category: VisualCategory, scale = 3): LabelImage {
  const { width: maskW, height: maskH, mask } = drawTextMask(text);
  const padX = 3;
  const padTop = 4; // accent bar (2) + breathing room (2)
  const padBottom = 3; // breathing room (2) + footer rule (1)
  const width = (maskW + padX * 2) * scale;
  const height = (maskH + padTop + padBottom) * scale;
  const data = new Uint8Array(width * height * 4);
  const style = labelStyleFor(category, text);
  const bg = hexToRgb(style.bg);
  const accent = hexToRgb(style.accent);
  const ink = hexToRgb(style.ink);
  const barHeight = 2 * scale;
  const footerStart = height - scale;
  const cornerR = Math.max(2, scale);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const topDownY = height - 1 - y; // texture rows are bottom-up
      const i = (y * width + x) * 4;

      // Softly mask out the 4 outer corners for a rounded sticker look
      const cx = x < cornerR ? cornerR - x : x >= width - cornerR ? x - (width - 1 - cornerR) : 0;
      const cy = topDownY < cornerR ? cornerR - topDownY : topDownY >= height - cornerR ? topDownY - (height - 1 - cornerR) : 0;
      const outsideCorner = cx > 0 && cy > 0 && cx * cx + cy * cy > cornerR * cornerR;
      if (outsideCorner) {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
        continue;
      }

      const inBar = topDownY < barHeight;
      const inFooter = topDownY >= footerStart;
      const isBorder = x === 0 || x === width - 1 || topDownY === 0 || topDownY === height - 1;
      const mx = Math.floor(x / scale) - padX;
      const my = Math.floor(topDownY / scale) - padTop;
      const on = mx >= 0 && my >= 0 && mx < maskW && my < maskH && mask[my * maskW + mx] === 1;
      const color = on ? ink : inBar || inFooter || isBorder ? accent : bg;
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = 255;
    }
  }
  return { width, height, data };
}
