import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { CalendarDays, ChefHat, Home, Refrigerator, ShoppingBasket } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { radii, shadows, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type IconComponent = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

const TAB_META: Record<string, { label: string; icon: IconComponent }> = {
  home: { label: 'Home', icon: Home },
  fridge: { label: 'Fridge', icon: Refrigerator },
  recipes: { label: 'Recipes', icon: ChefHat },
  plan: { label: 'Plan', icon: CalendarDays },
  shopping: { label: 'Shopping', icon: ShoppingBasket },
};

/** Floating pill tab bar - the app's primary navigation. */
export function AppTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
      <View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border }, shadows.floating]}>
        {state.routes.map((route, index) => {
          const meta = TAB_META[route.name] ?? { label: route.name, icon: Home };
          const active = state.index === index;
          const Icon = meta.icon;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={meta.label}
              onPress={() => navigateToTab(route.key)}
              style={styles.tab}
            >
              <View style={[styles.iconWrap, active && { backgroundColor: colors.forest }]}>
                <Icon size={19} color={active ? colors.white : colors.textSecondary} strokeWidth={active ? 2.2 : 1.8} />
              </View>
              <AppText
                style={{
                  fontSize: 10,
                  fontFamily: active ? fonts.label : fonts.body,
                  color: active ? colors.forest : colors.textSecondary,
                }}
              >
                {meta.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  bar: {
    flexDirection: 'row',
    borderRadius: radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  iconWrap: {
    width: 34,
    height: 30,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
