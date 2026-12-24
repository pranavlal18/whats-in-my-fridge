import { useRouter } from 'expo-router';
import { Bell, CalendarDays, Check, Clock, ShoppingBasket, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { timeAgo } from '@/features/notifications/timeAgo';
import { useAppStore, type AppNotification } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

function kindIcon(kind: AppNotification['kind'], color: string) {
  switch (kind) {
    case 'expiry':
      return <Clock size={18} color={color} />;
    case 'shopping':
      return <ShoppingBasket size={18} color={color} />;
    case 'planner':
      return <CalendarDays size={18} color={color} />;
    default:
      return <Bell size={18} color={color} />;
  }
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const notifications = useAppStore((s) => s.notifications);
  const notificationsEnabled = useAppStore((s) => s.preferences.notificationsEnabled);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAllRead = useAppStore((s) => s.markAllNotificationsRead);
  const clearAll = useAppStore((s) => s.clearNotifications);

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible = notifications.filter((n) => (filter === 'unread' ? !n.read : true));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const open = (n: AppNotification) => {
    markRead(n.id);
    if (n.route) router.push(n.route);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        title="Notifications"
        subtitle={`${unreadCount} unread`}
        backIcon="close"
        onBack={() => router.back()}
        right={
          <View style={{ flexDirection: 'row' }}>
            {unreadCount > 0 ? (
              <IconButton accessibilityLabel="Mark all as read" icon={<Check size={19} color={colors.text} />} onPress={markAllRead} />
            ) : null}
            {notifications.length > 0 ? (
              <IconButton accessibilityLabel="Clear notifications" icon={<Trash2 size={18} color={colors.redDeep} />} onPress={clearAll} />
            ) : null}
          </View>
        }
      />

      {!notificationsEnabled ? (
        <View style={[styles.pausedBanner, { backgroundColor: colors.orangeSoft, borderColor: colors.orange }]}>
          <AppText variant="smallMedium" color={colors.orangeDeep} style={{ flex: 1 }}>
            Notifications are paused in Settings. Existing notifications remain below.
          </AppText>
        </View>
      ) : null}

      <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
        <SegmentedControl<'all' | 'unread'>
          value={filter}
          onChange={setFilter}
          options={[
            { label: `All (${notifications.length})`, value: 'all' },
            { label: `Unread (${unreadCount})`, value: 'unread' },
          ]}
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {visible.length === 0 ? (
          <EmptyState
            icon={<Bell size={24} color={colors.textSecondary} />}
            title="All caught up"
            message={filter === 'unread' ? 'No unread notifications.' : 'Notifications about your food, lists and plans will appear here.'}
          />
        ) : (
          visible.map((n) => (
            <Pressable
              key={n.id}
              onPress={() => open(n)}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: n.read ? colors.surface : colors.forestTint,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View style={[styles.icon, { backgroundColor: n.read ? colors.surfaceMuted : colors.sageSoft }]}>
                {kindIcon(n.kind, n.read ? colors.textSecondary : colors.forest)}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText style={{ fontFamily: n.read ? fonts.bodyMedium : fonts.headingMedium, fontSize: 14 }}>{n.title}</AppText>
                <AppText variant="caption" color={colors.textSecondary} style={{ lineHeight: 17 }}>
                  {n.body}
                </AppText>
                <AppText variant="caption" color={colors.textTertiary}>
                  {timeAgo(n.createdAt)}
                </AppText>
              </View>
              {!n.read ? <View style={[styles.unreadDot, { backgroundColor: colors.orange }]} /> : null}
            </Pressable>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pausedBanner: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
});
