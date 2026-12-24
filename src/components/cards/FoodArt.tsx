import { LinearGradient } from 'expo-linear-gradient';
import { Salad } from 'lucide-react-native';
import type { ComponentType, ReactNode } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { FoodPlate } from './FoodPlate';
import type { FoodTint } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';

type IconComponent = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

type FoodArtProps = {
  tint: FoodTint;
  title?: string;
  subtitle?: string;
  icon?: IconComponent;
  /** Local photo asset. When supplied, it covers the tile; otherwise the vector plate fallback is used. */
  image?: ImageSourcePropType;
  height?: number;
  rounded?: number;
  seed?: string;
  style?: ViewStyle;
  children?: ReactNode;
};

/**
 * Designed food-art fallback. Realistic food photography was not available
 * locally, so each dish gets a warm, editorial gradient tile with a category
 * icon and soft shapes - never a grey placeholder.
 */
export function FoodArt({ tint, title, subtitle, icon: Icon = Salad, image, height = 140, rounded = radii.lg, seed, style, children }: FoodArtProps) {
  if (image) {
    return (
      <View style={[{ height, borderRadius: rounded, overflow: 'hidden' }, style]}>
        <Image source={image} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel={title} />
        {children}
      </View>
    );
  }

  return (
    <LinearGradient
      colors={[tint.soft, tint.base]}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ height, borderRadius: rounded, overflow: 'hidden', padding: spacing.md, justifyContent: 'space-between' }, style]}
    >
      <View pointerEvents="none" style={[styles.orbLarge, { backgroundColor: tint.base, opacity: 0.4 }]} />
      <View pointerEvents="none" style={[styles.orbSmall, { backgroundColor: tint.deep, opacity: 0.2 }]} />
      <View pointerEvents="none" style={[styles.ring, { borderColor: tint.deep }]} />

      <View pointerEvents="none" style={styles.plateWrap}>
        <FoodPlate tint={tint} seed={seed ?? title ?? 'dish'} height={Math.max(84, height - 22)} />
      </View>

      <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,255,255,0.65)' }]}>
        <Icon size={20} color={tint.deep} strokeWidth={1.8} />
      </View>

      {title ? (
        <View style={styles.titleBlock}>
          <AppText numberOfLines={2} style={{ fontFamily: fonts.heading, fontSize: 16, lineHeight: 20, color: tint.deep }}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText numberOfLines={1} style={{ fontSize: 11, color: tint.deep, opacity: 0.75 }}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  orbLarge: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    right: -40,
    bottom: -50,
  },
  orbSmall: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    left: -18,
    top: 24,
  },
  ring: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 1,
    opacity: 0.18,
    right: 6,
    top: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plateWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 2,
    alignItems: 'center',
  },
  titleBlock: {
    gap: 1,
  },
});
