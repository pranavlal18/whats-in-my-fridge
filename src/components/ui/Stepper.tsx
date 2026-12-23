import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { hitSize, radii, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

type StepperProps = {
  value: number;
  unit?: string;
  onIncrement: () => void;
  onDecrement: () => void;
  compact?: boolean;
};

/** Quantity stepper (- value +) used on ingredient and shopping rows. */
export function Stepper({ value, unit, onIncrement, onDecrement, compact = false }: StepperProps) {
  const { colors } = useTheme();
  const buttonSize = compact ? 30 : 38;

  const renderButton = (icon: 'minus' | 'plus', onPress: () => void, label: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        {
          width: buttonSize,
          height: buttonSize,
          borderRadius: radii.pill,
          backgroundColor: colors.surfaceMuted,
          opacity: pressed ? 0.6 : 1,
        },
      ]}
    >
      {icon === 'minus' ? <Minus size={compact ? 14 : 16} color={colors.text} /> : <Plus size={compact ? 14 : 16} color={colors.text} />}
    </Pressable>
  );

  return (
    <View style={[styles.row, { minHeight: hitSize }]}>
      {renderButton('minus', onDecrement, 'Decrease quantity')}
      <View style={styles.valueWrap}>
        <AppText variant={compact ? 'smallMedium' : 'bodySemiBold'} numberOfLines={1}>
          {value}
          {unit ? ` ${unit}` : ''}
        </AppText>
      </View>
      {renderButton('plus', onIncrement, 'Increase quantity')}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueWrap: {
    minWidth: 52,
    alignItems: 'center',
  },
});
