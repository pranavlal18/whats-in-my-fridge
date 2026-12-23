import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { hitSize, radii, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

type CheckboxProps = {
  checked: boolean;
  onToggle: () => void;
  label?: string;
  accessibilityLabel?: string;
};

export function Checkbox({ checked, onToggle, label, accessibilityLabel }: CheckboxProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onToggle}
      hitSlop={8}
      style={[styles.row, { minHeight: hitSize }]}
    >
      <View
        style={[
          styles.box,
          {
            backgroundColor: checked ? colors.forest : 'transparent',
            borderColor: checked ? colors.forest : colors.borderStrong,
          },
        ]}
      >
        {checked ? <Check size={14} color={colors.white} strokeWidth={3} /> : null}
      </View>
      {label ? <AppText variant="bodyMedium">{label}</AppText> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: radii.sm - 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
