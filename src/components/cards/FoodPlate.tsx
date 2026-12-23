import { Ellipse, G, Path, Rect, Circle, Svg } from 'react-native-svg';
import type { FoodTint } from '@/theme/colors';

/**
 * Hand-drawn vector food plate used as the recipe/ingredient artwork.
 * Deterministic per seed so every dish gets its own arrangement - no
 * grey placeholders, no emoji, no remote images.
 */

function hashString(input: string): number {
  let h = 7;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) % 9973;
  }
  return h;
}

type FoodPlateProps = {
  tint: FoodTint;
  seed?: string;
  width?: number;
  height?: number;
};

export function FoodPlate({ tint, seed = 'dish', width = 200, height = 120 }: FoodPlateProps) {
  const h = hashString(seed);
  const pieces = 4 + (h % 4); // 4-7
  const steam = h % 3 !== 0;
  const garnish = 2 + (h % 3);
  const rotate = (h % 7) - 3;

  return (
    <Svg width={width} height={height} viewBox="0 0 200 120">
      {/* table shadow */}
      <Ellipse cx={100} cy={104} rx={72} ry={11} fill={tint.deep} opacity={0.14} />
      {/* plate */}
      <Ellipse cx={100} cy={94} rx={66} ry={23} fill="#FFFFFF" opacity={0.8} />
      <Ellipse cx={100} cy={94} rx={52} ry={17} fill="none" stroke={tint.deep} strokeOpacity={0.16} strokeWidth={1.2} />
      {/* curry / food mound */}
      <G rotation={rotate} origin="100, 84">
        <Path d="M58 90 C60 62, 140 62, 142 90 C120 102, 80 102, 58 90 Z" fill={tint.base} />
        <Path d="M66 86 C76 70, 124 70, 134 86" stroke={tint.deep} strokeOpacity={0.22} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <Path d="M72 92 C86 82, 114 82, 128 92" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      </G>
      {/* food pieces */}
      {Array.from({ length: pieces }).map((_, i) => {
        const x = 66 + ((h * (i + 3)) % 68);
        const y = 70 + ((h * (i + 5)) % 18);
        const size = 5 + ((h + i) % 5);
        const fill = i % 3 === 0 ? tint.deep : i % 3 === 1 ? '#FFFFFF' : tint.soft;
        const opacity = i % 3 === 1 ? 0.7 : 0.85;
        return i % 2 === 0 ? (
          <Circle key={i} cx={x} cy={y} r={size / 2} fill={fill} opacity={opacity} />
        ) : (
          <Rect
            key={i}
            x={x - size / 2}
            y={y - size / 2}
            width={size}
            height={size * 0.8}
            rx={2}
            fill={fill}
            opacity={opacity}
            transform={`rotate(${((h + i * 37) % 60) - 30} ${x} ${y})`}
          />
        );
      })}
      {/* garnish leaves */}
      {Array.from({ length: garnish }).map((_, i) => {
        const x = 84 + ((h * (i + 7)) % 36);
        const y = 68 + ((h * (i + 11)) % 10);
        return (
          <Path
            key={i}
            d={`M${x} ${y} q6 -8 12 -2 q-6 8 -12 2 Z`}
            fill={tint.deep}
            opacity={0.55}
            transform={`rotate(${((h + i * 53) % 80) - 40} ${x} ${y})`}
          />
        );
      })}
      {/* steam */}
      {steam ? (
        <G opacity={0.32} stroke={tint.deep} strokeWidth={2.4} fill="none" strokeLinecap="round">
          <Path d="M86 54 C81 46, 92 42, 87 33" />
          <Path d="M112 52 C107 44, 118 40, 113 31" />
        </G>
      ) : null}
    </Svg>
  );
}
