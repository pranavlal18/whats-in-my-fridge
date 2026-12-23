import { Text, type TextProps } from 'react-native';
import { typeScale, type TypeVariant } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type AppTextProps = TextProps & {
  variant?: TypeVariant;
  color?: string;
};

/** Themed text with the app type scale. Always prefer this over raw <Text>. */
export function AppText({ variant = 'body', color, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  return <Text {...rest} style={[typeScale[variant], { color: color ?? colors.text }, style]} />;
}
