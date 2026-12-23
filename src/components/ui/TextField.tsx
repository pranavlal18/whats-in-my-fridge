import type { ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { forwardRef, useState } from 'react';
import { AppText } from './AppText';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type TextFieldProps = TextInputProps & {
  label?: string;
  error?: string;
  hint?: string;
  right?: ReactNode;
  containerStyle?: ViewStyle;
};

/** Labelled, themed text input with error state. */
export function TextField({ label, error, hint, right, containerStyle, style, onFocus, onBlur, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={[{ gap: spacing.xs }, containerStyle]}>
      {label ? (
        <AppText variant="smallMedium" color={colors.textSecondary}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.red : focused ? colors.forest : colors.border,
            borderWidth: focused || error ? 1.5 : StyleSheet.hairlineWidth,
          },
        ]}
      >
        <TextInput
          placeholderTextColor={colors.textTertiary}
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            { color: colors.text, fontFamily: fonts.body },
            rest.multiline && { minHeight: 88, textAlignVertical: 'top' },
            style,
          ]}
        />
        {right}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.redDeep}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors.textTertiary}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inputWrap: {
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: spacing.md,
    fontSize: 15,
  },
});
