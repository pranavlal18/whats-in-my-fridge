import { useRouter } from 'expo-router';
import { ChevronLeft, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
  showBack?: boolean;
  backIcon?: 'chevron' | 'close';
};

/** Consistent stack-screen header with back navigation. */
export function ScreenHeader({ title, subtitle, onBack, right, showBack = true, backIcon = 'chevron' }: ScreenHeaderProps) {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={styles.left}>
        {showBack ? (
          <IconButton
            accessibilityLabel={backIcon === 'close' ? 'Close' : 'Go back'}
            variant="plain"
            icon={backIcon === 'close' ? <X size={22} color={colors.text} /> : <ChevronLeft size={22} color={colors.text} />}
            onPress={() => (onBack ? onBack() : router.back())}
          />
        ) : null}
        <View style={styles.titleWrap}>
          <AppText variant="h3" numberOfLines={1}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 52,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  titleWrap: {
    flex: 1,
    gap: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.sm,
  },
});
