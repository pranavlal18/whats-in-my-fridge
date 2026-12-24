import { useRouter } from 'expo-router';
import * as Updates from 'expo-updates';
import { BellRing, Gauge, Info, Leaf, RotateCcw, ShieldCheck, SunMoon, User, Users, UtensilsCrossed, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { SettingsGroup, SettingsRow } from '@/features/profile/components/SettingsRow';
import { ALLERGY_LABEL, ALLERGY_OPTIONS, CUISINE_LABEL, CUISINE_OPTIONS, DIET_LABEL, DIET_OPTIONS } from '@/features/profile/labels';
import { useAppStore, type Appearance, type UnitSystem } from '@/store/appStore';
import { spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

type SheetKey = 'diet' | 'allergies' | 'cuisine' | 'household' | 'appearance' | 'units' | 'data' | 'about' | null;

const SHEET_TITLES: Record<Exclude<SheetKey, null>, string> = {
  diet: 'Dietary preferences',
  allergies: 'Allergies & restrictions',
  cuisine: 'Preferred cuisine',
  household: 'Household size',
  appearance: 'Theme',
  units: 'Measurement units',
  data: 'Data & backup',
  about: 'About the app',
};

export default function SettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const resetAppData = useAppStore((s) => s.resetAppData);

  const [sheet, setSheet] = useState<SheetKey>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);

  const toggleIn = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const appearanceLabel: Record<Appearance, string> = { system: 'System', light: 'Light', dark: 'Dark' };
  const unitsLabel: Record<UnitSystem, string> = { metric: 'Metric', mixed: 'Mixed' };

  const checkForUpdates = async () => {
    if (!Updates.isEnabled) {
      setUpdateStatus('OTA updates run in production builds. This environment loads code from the dev server.');
      return;
    }
    setCheckingUpdate(true);
    setUpdateStatus('Checking for updates…');
    try {
      const result = await Updates.checkForUpdateAsync();
      if (result.isAvailable) {
        setUpdateStatus('Update available — downloading…');
        await Updates.fetchUpdateAsync();
        setUpdateStatus('Update downloaded. Restarting…');
        await Updates.reloadAsync();
        return;
      }
      setUpdateStatus('You are up to date.');
    } catch {
      setUpdateStatus('Could not check for updates right now. Please try again later.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  const backup = async () => {
    const state = useAppStore.getState();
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
      await Share.share({ title: 'WhatsinMyFridge backup', message: JSON.stringify(payload, null, 2) });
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
            setSheet(null);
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

        <View style={{ gap: spacing.sm }}>
          <AppText variant="overline" color={colors.textSecondary} style={{ marginLeft: spacing.xs }}>
            Preferences
          </AppText>
          <SettingsGroup>
            <SettingsRow
              icon={Leaf}
              label="Dietary Preferences"
              value={preferences.diet ? DIET_LABEL[preferences.diet] : 'Not set'}
              onPress={() => setSheet('diet')}
            />
            <SettingsRow
              icon={ShieldCheck}
              label="Allergies & Restrictions"
              value={preferences.allergies.length > 0 ? preferences.allergies.map((a) => ALLERGY_LABEL[a]).join(', ') : 'None'}
              onPress={() => setSheet('allergies')}
            />
            <SettingsRow
              icon={UtensilsCrossed}
              label="Preferred Cuisine"
              value={preferences.cuisines.length > 0 ? preferences.cuisines.map((c) => CUISINE_LABEL[c]).join(', ') : 'Any'}
              onPress={() => setSheet('cuisine')}
            />
            <SettingsRow
              icon={Users}
              label="Household Size"
              value={`${preferences.householdSize} member${preferences.householdSize === 1 ? '' : 's'}`}
              onPress={() => setSheet('household')}
              last
            />
          </SettingsGroup>
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="overline" color={colors.textSecondary} style={{ marginLeft: spacing.xs }}>
            App
          </AppText>
          <SettingsGroup>
            <SettingsRow
              icon={BellRing}
              label="Notifications"
              onPress={() => updatePreferences({ notificationsEnabled: !preferences.notificationsEnabled })}
              right={
                <Switch
                  value={preferences.notificationsEnabled}
                  onValueChange={(notificationsEnabled) => updatePreferences({ notificationsEnabled })}
                  trackColor={{ true: colors.forest, false: colors.borderStrong }}
                  thumbColor={colors.white}
                />
              }
            />
            <SettingsRow icon={SunMoon} label="Theme" value={appearanceLabel[preferences.appearance]} onPress={() => setSheet('appearance')} />
            <SettingsRow icon={Gauge} label="Measurement Units" value={unitsLabel[preferences.units]} onPress={() => setSheet('units')} last />
          </SettingsGroup>
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="overline" color={colors.textSecondary} style={{ marginLeft: spacing.xs }}>
            Data
          </AppText>
          <SettingsGroup>
            <SettingsRow icon={Wallet} label="Data & Backup" value="Local storage" onPress={() => setSheet('data')} />
            <SettingsRow icon={Info} label="About the App" value="v1.0.0" onPress={() => setSheet('about')} last />
          </SettingsGroup>
        </View>
      </ScrollView>

      <Sheet visible={sheet !== null} onClose={() => setSheet(null)} title={sheet ? SHEET_TITLES[sheet] : ''}>
        <View style={{ paddingBottom: spacing.lg, gap: spacing.lg }}>
          {sheet === 'diet' ? (
            <>
              <AppText variant="small" color={colors.textSecondary}>
                Recipes that conflict with your diet are hidden everywhere in the app.
              </AppText>
              <View style={styles.wrap}>
                {DIET_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={preferences.diet === option.value}
                    onPress={() => updatePreferences({ diet: preferences.diet === option.value ? null : option.value })}
                  />
                ))}
              </View>
            </>
          ) : null}

          {sheet === 'allergies' ? (
            <>
              <AppText variant="small" color={colors.textSecondary}>
                Recipes containing these ingredients are hidden from discovery.
              </AppText>
              <View style={styles.wrap}>
                {ALLERGY_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={preferences.allergies.includes(option.value)}
                    onPress={() => updatePreferences({ allergies: toggleIn(preferences.allergies, option.value) })}
                  />
                ))}
              </View>
            </>
          ) : null}

          {sheet === 'cuisine' ? (
            <>
              <AppText variant="small" color={colors.textSecondary}>
                What do you like to cook most?
              </AppText>
              <View style={styles.wrap}>
                {CUISINE_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={preferences.cuisines.includes(option.value)}
                    onPress={() => updatePreferences({ cuisines: toggleIn(preferences.cuisines, option.value) })}
                  />
                ))}
              </View>
            </>
          ) : null}

          {sheet === 'household' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <AppText variant="small" color={colors.textSecondary} style={{ flex: 1 }}>
                How many people are you cooking for?
              </AppText>
              <Stepper
                value={preferences.householdSize}
                unit="people"
                onIncrement={() => updatePreferences({ householdSize: Math.min(12, preferences.householdSize + 1) })}
                onDecrement={() => updatePreferences({ householdSize: Math.max(1, preferences.householdSize - 1) })}
              />
            </View>
          ) : null}

          {sheet === 'appearance' ? (
            <SegmentedControl<Appearance>
              value={preferences.appearance}
              onChange={(appearance) => updatePreferences({ appearance })}
              options={[
                { label: 'System', value: 'system' },
                { label: 'Light', value: 'light' },
                { label: 'Dark', value: 'dark' },
              ]}
            />
          ) : null}

          {sheet === 'units' ? (
            <SegmentedControl<UnitSystem>
              value={preferences.units}
              onChange={(units) => updatePreferences({ units })}
              options={[
                { label: 'Metric', value: 'metric' },
                { label: 'Mixed', value: 'mixed' },
              ]}
            />
          ) : null}

          {sheet === 'data' ? (
            <>
              <AppText variant="small" color={colors.textSecondary}>
                Everything is stored locally with AsyncStorage. Export a JSON backup or start over.
              </AppText>
              <Button label="Backup data" onPress={backup} />
              <Button label="Reset app data" variant="danger" icon={<RotateCcw size={16} color={colors.redDeep} />} onPress={confirmReset} />
            </>
          ) : null}

          {sheet === 'about' ? (
            <View style={{ gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs }}>
                <View style={[styles.avatarSmall, { backgroundColor: colors.forest }]}>
                  <User size={18} color={colors.white} />
                </View>
                <AppText variant="h3">What&apos;s in My Fridge?</AppText>
              </View>
              <AppText variant="caption" color={colors.textSecondary}>
                Version 1.0.0 · Waste Less. Save More. Cook Smarter.
              </AppText>
              <AppText variant="caption" color={colors.textTertiary} style={{ lineHeight: 16, marginTop: spacing.sm }}>
                Demo build: recipes, ratings, prices and recognition results are illustrative. Expiry reminders reflect only the dates you enter and are not
                food-safety advice.
              </AppText>
              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                <Button
                  label={checkingUpdate ? 'Checking…' : 'Check for updates'}
                  variant="secondary"
                  loading={checkingUpdate}
                  disabled={checkingUpdate}
                  onPress={checkForUpdates}
                />
                {updateStatus ? (
                  <AppText variant="caption" color={colors.textSecondary} style={{ textAlign: 'center' }}>
                    {updateStatus}
                  </AppText>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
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
  avatarSmall: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
