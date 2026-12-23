import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Apple, Carrot, Egg, Leaf, Milk, Refrigerator, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ALLERGY_OPTIONS, CUISINE_OPTIONS, DIET_OPTIONS } from '@/features/profile/labels';
import { useAppStore, type Allergy, type Cuisine, type Diet } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

function HeroArt() {
  const { colors } = useTheme();
  return (
    <LinearGradient
      colors={[colors.forest, '#3E7A5C', colors.sage]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <View style={[styles.heroOrb, { backgroundColor: 'rgba(255,255,255,0.12)' }]} />
      <View style={[styles.heroOrbSmall, { backgroundColor: 'rgba(255,255,255,0.10)' }]} />
      <View style={styles.heroCenter}>
        <View style={styles.fridgeCircle}>
          <Refrigerator size={44} color={colors.forest} strokeWidth={1.6} />
        </View>
      </View>
      {[
        { icon: Apple, style: { top: 26, left: 26 }, rotate: '-8deg' },
        { icon: Carrot, style: { top: 60, right: 30 }, rotate: '10deg' },
        { icon: Milk, style: { bottom: 70, left: 34 }, rotate: '6deg' },
        { icon: Egg, style: { bottom: 30, right: 46 }, rotate: '-6deg' },
      ].map(({ icon: Icon, style, rotate }, i) => (
        <View key={i} style={[styles.floatingPill, style, { transform: [{ rotate }] }]}>
          <Icon size={18} color={colors.forest} strokeWidth={1.8} />
        </View>
      ))}
      <View style={styles.heroBadge}>
        <Leaf size={12} color={colors.white} />
        <AppText style={{ fontSize: 11, color: colors.white, fontFamily: fonts.label }}>Waste less · Cook smarter</AppText>
      </View>
    </LinearGradient>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const updatePreferences = useAppStore((s) => s.updatePreferences);

  const [step, setStep] = useState<0 | 1>(0);
  const [diet, setDiet] = useState<Diet | null>(null);
  const [allergies, setAllergies] = useState<Allergy[]>([]);
  const [cuisines, setCuisines] = useState<Cuisine[]>([]);

  const finish = (skipPreferences: boolean) => {
    if (!skipPreferences) {
      updatePreferences({ diet, allergies, cuisines });
    }
    setOnboarded(true);
    router.replace('/home');
  };

  const toggle = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <View style={styles.topRow}>
        <AppText variant="overline" color={colors.textSecondary}>
          {step === 0 ? 'Welcome' : 'Step 2 of 2'}
        </AppText>
        <Pressable onPress={() => finish(true)} hitSlop={10} accessibilityRole="button">
          <AppText variant="smallMedium" color={colors.textSecondary}>
            Skip
          </AppText>
        </Pressable>
      </View>
      <View style={styles.progress}>
        <ProgressBar value={step === 0 ? 0.5 : 1} height={4} />
      </View>

      {step === 0 ? (
        <View style={styles.flex}>
          <ScrollView contentContainerStyle={styles.welcomeContent} showsVerticalScrollIndicator={false}>
            <HeroArt />
            <View style={styles.headlineBlock}>
              <AppText variant="h1">Your kitchen, organized.</AppText>
              <AppText variant="body" color={colors.textSecondary} style={{ lineHeight: 23 }}>
                Know what is in your fridge, cook with what you already have, and let nothing go to waste.
              </AppText>
            </View>
            <View style={styles.featureList}>
              {[
                { icon: Refrigerator, title: 'A living inventory', body: 'Fridge, freezer and pantry in one place - with a 3D view.' },
                { icon: Sparkles, title: 'Cook what you have', body: 'Recipes ranked by what is already in your kitchen.' },
                { icon: Leaf, title: 'Waste less', body: 'Gentle nudges before food goes past its date.' },
              ].map(({ icon: Icon, title, body }) => (
                <View key={title} style={styles.featureRow}>
                  <View style={[styles.featureIcon, { backgroundColor: colors.forestTint }]}>
                    <Icon size={18} color={colors.forest} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="smallMedium">{title}</AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {body}
                    </AppText>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
          <View style={styles.footer}>
            <Button label="Get Started" size="lg" onPress={() => setStep(1)} />
          </View>
        </View>
      ) : (
        <View style={styles.flex}>
          <ScrollView contentContainerStyle={styles.prefsContent} showsVerticalScrollIndicator={false}>
            <View style={styles.headlineBlock}>
              <AppText variant="h1">Make it yours</AppText>
              <AppText variant="body" color={colors.textSecondary}>
                Tell us how you eat so recommendations fit you. Everything is optional and editable later.
              </AppText>
            </View>

            <View style={styles.section}>
              <AppText variant="h3">Diet</AppText>
              <View style={styles.chipWrap}>
                {DIET_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={diet === option.value}
                    onPress={() => setDiet(diet === option.value ? null : option.value)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <AppText variant="h3">Allergies</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                We will hide recipes containing these.
              </AppText>
              <View style={styles.chipWrap}>
                {ALLERGY_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={allergies.includes(option.value)}
                    onPress={() => setAllergies((list) => toggle(list, option.value))}
                  />
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <AppText variant="h3">Cuisines you love</AppText>
              <View style={styles.chipWrap}>
                {CUISINE_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={cuisines.includes(option.value)}
                    onPress={() => setCuisines((list) => toggle(list, option.value))}
                  />
                ))}
              </View>
            </View>
          </ScrollView>
          <View style={styles.footer}>
            <Button label="Continue" size="lg" onPress={() => finish(false)} />
            <Button label="Back" variant="ghost" onPress={() => setStep(0)} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },
  progress: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },
  welcomeContent: {
    padding: spacing.xl,
    gap: spacing.xxl,
  },
  hero: {
    height: 300,
    borderRadius: radii.xl + 6,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: spacing.xl,
  },
  heroOrb: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    right: -60,
    top: -40,
  },
  heroOrbSmall: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    left: -30,
    bottom: 40,
  },
  heroCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fridgeCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingPill: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  headlineBlock: {
    gap: spacing.sm,
  },
  featureList: {
    gap: spacing.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  prefsContent: {
    padding: spacing.xl,
    gap: spacing.xxl,
  },
  section: {
    gap: spacing.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
