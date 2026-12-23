import { ChevronRight } from 'lucide-react-native';
import type { ComponentType, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

type IconComponent = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

type SettingsRowProps = {
  icon: IconComponent;
  label: string;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  last?: boolean;
};

/** One row of the settings list: icon, label, current value, chevron. */
export function SettingsRow({ icon: Icon, label, value, onPress, right, last = false }: SettingsRowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
        pressed && onPress ? { opacity: 0.6 } : null,
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: colors.forestTint }]}>
        <Icon size={17} color={colors.forest} strokeWidth={1.9} />
      </View>
      <AppText variant="smallMedium" style={{ flex: 1 }} numberOfLines={1}>
        {label}
      </AppText>
      {value ? (
        <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ maxWidth: 150 }}>
          {value}
        </AppText>
      ) : null}
      {right ?? (onPress ? <ChevronRight size={16} color={colors.textTertiary} /> : null)}
    </Pressable>
  );
}

/** Rounded card that groups settings rows. */
export function SettingsGroup({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
