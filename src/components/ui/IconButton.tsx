import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { hitSize, radii } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

type IconButtonProps = {
  icon: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'surface' | 'plain' | 'forest';
  size?: number;
  style?: ViewStyle;
  disabled?: boolean;
};

export function IconButton({ icon, onPress, accessibilityLabel, variant = 'surface', size = 40, style, disabled }: IconButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.base,
        {
          width: Math.max(size, hitSize),
          height: Math.max(size, hitSize),
          borderRadius: radii.pill,
          backgroundColor: variant === 'forest' ? colors.forest : variant === 'surface' ? colors.surface : 'transparent',
          borderWidth: variant === 'surface' ? StyleSheet.hairlineWidth : 0,
          borderColor: colors.border,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
