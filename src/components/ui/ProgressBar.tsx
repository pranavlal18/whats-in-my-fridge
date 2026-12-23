import { StyleSheet, View } from 'react-native';
import { radii } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

type ProgressBarProps = {
  /** 0 to 1. */
  value: number;
  color?: string;
  trackColor?: string;
  height?: number;
};

export function ProgressBar({ value, color, trackColor, height = 6 }: ProgressBarProps) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={[styles.track, { backgroundColor: trackColor ?? colors.surfaceSunken, height, borderRadius: height / 2 }]}>
      <View
        style={{
          width: `${pct * 100}%`,
          height,
          borderRadius: height / 2,
          backgroundColor: color ?? colors.forest,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    overflow: 'hidden',
    width: '100%',
    borderRadius: radii.pill,
  },
});
