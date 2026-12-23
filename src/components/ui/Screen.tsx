import type { ReactNode } from 'react';
import { ScrollView, type ScrollViewProps, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';

type ScreenProps = {
  children: ReactNode;
  style?: ViewStyle;
  edges?: Edge[];
};

/** Full-height themed screen container with safe-area handling. */
export function Screen({ children, style, edges = ['top'] }: ScreenProps) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.background }, style]}>
      {children}
    </SafeAreaView>
  );
}

type ScrollScreenProps = ScrollViewProps & {
  children: ReactNode;
  bottomInset?: number;
  edges?: Edge[];
};

/** Screen with a keyboard-aware scrolling body. */
export function ScrollScreen({ children, contentContainerStyle, bottomInset = 120, edges = ['top'], ...rest }: ScrollScreenProps) {
  return (
    <Screen edges={edges}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        {...rest}
        contentContainerStyle={[{ paddingBottom: bottomInset }, contentContainerStyle]}
      >
        {children}
      </ScrollView>
    </Screen>
  );
}
