import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { colors, darkColors, type Palette } from './colors';
import { useAppStore } from '@/store/appStore';

type Theme = {
  colors: Palette;
  isDark: boolean;
};

const ThemeContext = createContext<Theme>({ colors, isDark: false });

/** Resolves the appearance preference (system / light / dark) into palette values. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const appearance = useAppStore((s) => s.preferences.appearance);
  const systemScheme = useColorScheme();
  const isDark = appearance === 'dark' || (appearance === 'system' && systemScheme === 'dark');

  const value = useMemo<Theme>(() => ({ colors: isDark ? darkColors : colors, isDark }), [isDark]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
