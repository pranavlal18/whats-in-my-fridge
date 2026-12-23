import { useRouter } from 'expo-router';
import { BellRing, Gauge, Info, Leaf, RotateCcw, ShieldCheck, SunMoon, User, UtensilsCrossed } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Alert, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Stepper } from '@/components/ui/Stepper';
import { ALLERGY_OPTIONS, CUISINE_OPTIONS, DIET_OPTIONS } from '@/features/profile/labels';
import { useAppStore, type Appearance, type UnitSystem } from '@/store/appStore';
import { spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

function SectionTitle({ icon, title }: { icon: ReactNode; title: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      {icon}
      <AppText variant="h3">{title}</AppText>
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const resetAppData = useAppStore((s) => s.resetAppData);
  const store = useAppStore;

  const toggleIn = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const backup = async () => {
    const state = store.getState();
    const payload = {
      app: "What's in My Fridge?",
      exportedAt: new Date().toISOString(),
      onboarded: state.onboarded,
      preferences: state.preferences,
      inventory: state.inventory,
      favorites: state.favorites,
      planner: state.planner,
      shopping: state.shopping,
      notifications: state.notifications,
    };
    try {
      await Share.share({
        title: 'WhatsinMyFridge backup',
        message: JSON.stringify(payload, null, 2),
      });
    } catch {
      Alert.alert('Backup unavailable', 'Sharing is not supported on this device.');
    }
  };

  const confirmReset = () => {
    Alert.alert(
      'Reset app data?',
      'Your inventory, preferences, favourites, meal plan and shopping list will be restored to fresh demo data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetAppData();
            router.replace('/onboarding');
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <ScreenHeader title="Profile & Settings" subtitle="Make the kitchen yours" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Card style={styles.profileCard}>
          <View style={[styles.avatar, { backgroundColor: colors.forestTint }]}>
            <User size={26} color={colors.forest} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="h3">Your kitchen</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Local-first · your data stays on this device
            </AppText>
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <SectionTitle icon={<User size={17} color={colors.forest} />} title="Household" />
          <View style={styles.rowSpread}>
            <AppText variant="small" color={colors.textSecondary} style={{ flex: 1 }}>
              How many people are you cooking for?
            </AppText>
            <Stepper
              compact
              value={preferences.householdSize}
              onIncrement={() => updatePreferences({ householdSize: Math.min(12, preferences.householdSize + 1) })}
              onDecrement={() => updatePreferences({ householdSize: Math.max(1, preferences.householdSize - 1) })}
            />
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <SectionTitle icon={<Leaf size={17} color={colors.forest} />} title="Diet" />
          <View style={styles.wrap}>
            {DIET_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                small
                label={option.label}
                selected={preferences.diet === option.value}
                onPress={() => updatePreferences({ diet: preferences.diet === option.value ? null : option.value })}
              />
            ))}
          </View>

          <SectionTitle icon={<ShieldCheck size={17} color={colors.forest} />} title="Allergies" />
          <View style={styles.wrap}>
            {ALLERGY_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                small
                label={option.label}
                selected={preferences.allergies.includes(option.value)}
                onPress={() => updatePreferences({ allergies: toggleIn(preferences.allergies, option.value) })}
              />
            ))}
          </View>

          <SectionTitle icon={<UtensilsCrossed size={17} color={colors.forest} />} title="Favourite cuisines" />
          <View style={styles.wrap}>
            {CUISINE_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                small
                label={option.label}
                selected={preferences.cuisines.includes(option.value)}
                onPress={() => updatePreferences({ cuisines: toggleIn(preferences.cuisines, option.value) })}
              />
            ))}
          </View>
        </Card>

        <Card style={{ gap: spacing.lg }}>
          <View style={{ gap: spacing.sm }}>
            <SectionTitle icon={<Gauge size={17} color={colors.forest} />} title="Measurement units" />
            <SegmentedControl<UnitSystem>
              value={preferences.units}
              onChange={(units) => updatePreferences({ units })}
              options={[
                { label: 'Metric', value: 'metric' },
                { label: 'Mixed', value: 'mixed' },
              ]}
            />
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionTitle icon={<SunMoon size={17} color={colors.forest} />} title="Appearance" />
            <SegmentedControl<Appearance>
              value={preferences.appearance}
              onChange={(appearance) => updatePreferences({ appearance })}
              options={[
                { label: 'System', value: 'system' },
                { label: 'Light', value: 'light' },
                { label: 'Dark', value: 'dark' },
              ]}
            />
          </View>

          <View style={styles.rowSpread}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}>
              <BellRing size={17} color={colors.forest} />
              <AppText variant="h3">Notifications</AppText>
            </View>
            <Switch
              value={preferences.notificationsEnabled}
              onValueChange={(notificationsEnabled) => updatePreferences({ notificationsEnabled })}
              trackColor={{ true: colors.forest, false: colors.borderStrong }}
              thumbColor={colors.white}
            />
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <SectionTitle icon={<RotateCcw size={17} color={colors.forest} />} title="Data" />
          <AppText variant="caption" color={colors.textSecondary}>
            Everything is stored locally with AsyncStorage. Export a JSON backup or start over.
          </AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Chip label="Backup data" onPress={backup} style={{ flex: 1, justifyContent: 'center' }} />
            <Chip label="Reset app" tone="danger" onPress={confirmReset} style={{ flex: 1, justifyContent: 'center' }} />
          </View>
        </Card>

        <Card style={{ gap: spacing.xs }}>
          <SectionTitle icon={<Info size={17} color={colors.forest} />} title="About" />
          <AppText variant="smallMedium" style={{ marginTop: spacing.xs }}>
            What&apos;s in My Fridge? · v1.0.0
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            Waste Less. Save More. Cook Smarter.
          </AppText>
          <AppText variant="caption" color={colors.textTertiary} style={{ marginTop: spacing.xs, lineHeight: 16 }}>
            Demo build: recipes, ratings, prices and recognition results are illustrative. Expiry reminders reflect only the dates you enter and are not
            food-safety advice.
          </AppText>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowSpread: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
