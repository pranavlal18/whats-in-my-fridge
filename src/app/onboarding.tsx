import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Apple, Carrot, Check, ChevronLeft, Circle, Drumstick, Egg, Leaf, Milk, Refrigerator, Sprout } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { LogoMark } from '@/components/brand/LogoMark';
import { ALLERGY_OPTIONS, CUISINE_OPTIONS, DIET_OPTIONS } from '@/features/profile/labels';
import { useAppStore, type Allergy, type Cuisine, type Diet } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

const DIET_ICONS = {
  vegetarian: Leaf,
  'non-vegetarian': Drumstick,
  eggetarian: Egg,
  vegan: Sprout,
} as const;

function WelcomeHero() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={[colors.forest, '#3E7A5C', colors.sage]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <View style={[styles.heroOrb, { backgroundColor: 'rgba(255,255,255,0.12)' }]} />
      <View style={[styles.heroOrbSmall, { backgroundColor: 'rgba(255,255,255,0.10)' }]} />

      <View style={[styles.heroTitle, { paddingTop: insets.top + spacing.xxl }]}>
        <AppText style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 44, letterSpacing: -1, color: colors.white }}>
          What&apos;s in{'\n'}My Fridge?
        </AppText>
        <AppText style={{ fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: 'rgba(255,255,255,0.85)', marginTop: spacing.sm }}>
          Waste Less. Save More.{'\n'}Cook Smarter.
        </AppText>
      </View>

      <View style={styles.heroCenter}>
        <View style={styles.fridgeCircle}>
          <LogoMark size={62} color={colors.forest} />
        </View>
      </View>

      {[
        { icon: Apple, style: { top: 120, left: 30 }, rotate: '-8deg' },
        { icon: Carrot, style: { top: 170, right: 34 }, rotate: '10deg' },
        { icon: Milk, style: { bottom: 40, left: 40 }, rotate: '6deg' },
        { icon: Egg, style: { bottom: 26, right: 52 }, rotate: '-6deg' },
      ].map(({ icon: Icon, style, rotate }, i) => (
        <View key={i} style={[styles.floatingPill, style, { transform: [{ rotate }] }]}>
          <Icon size={18} color={colors.forest} strokeWidth={1.8} />
        </View>
      ))}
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

  if (step === 0) {
    return (
      <View style={[styles.welcomeRoot, { backgroundColor: colors.background }]}>
        <WelcomeHero />
        <View style={[styles.welcomeSheet, { backgroundColor: colors.background }]}>
          <AppText variant="h2">Your kitchen, organized.</AppText>
          <AppText variant="small" color={colors.textSecondary} style={{ lineHeight: 20 }}>
            Track what you have, discover recipes, plan meals and reduce food waste.
          </AppText>
          <View style={styles.dots}>
            {[0, 1].map((i) => (
              <View key={i} style={{ width: i === 0 ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === 0 ? colors.forest : colors.borderStrong }} />
            ))}
          </View>
          <Button label="Get Started" size="lg" onPress={() => setStep(1)} />
          <Pressable onPress={() => finish(true)} accessibilityRole="button" style={{ paddingVertical: spacing.sm }}>
            <AppText variant="smallMedium" color={colors.textSecondary} style={{ textAlign: 'center' }}>
              Skip
            </AppText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <View style={styles.topRow}>
        <Pressable onPress={() => setStep(0)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back">
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>
        <AppText variant="overline" color={colors.textSecondary}>
          Step 2 of 2
        </AppText>
      </View>

      <ScrollView contentContainerStyle={styles.prefsContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headlineBlock}>
          <AppText variant="h1">Tell us your food preferences</AppText>
          <AppText variant="body" color={colors.textSecondary}>
            We&apos;ll personalize recipes and meal suggestions for you.
          </AppText>
        </View>

        <View style={styles.section}>
          <AppText variant="h3">Diet</AppText>
          <View style={{ gap: spacing.sm }}>
            {DIET_OPTIONS.map((option) => {
              const Icon = DIET_ICONS[option.value];
              const selected = diet === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setDiet(selected ? null : option.value)}
                  style={[
                    styles.dietRow,
                    {
                      backgroundColor: selected ? colors.forestTint : colors.surface,
                      borderColor: selected ? colors.forest : colors.border,
                    },
                  ]}
                >
                  <View style={[styles.dietIcon, { backgroundColor: selected ? colors.sageSoft : colors.surfaceMuted }]}>
                    <Icon size={18} color={selected ? colors.forest : colors.textSecondary} />
                  </View>
                  <View style={{ flex: 1, gap: 1 }}>
                    <AppText variant="smallMedium">{option.label}</AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {option.hint}
                    </AppText>
                  </View>
                  {selected ? <Check size={18} color={colors.forest} /> : <Circle size={18} color={colors.borderStrong} />}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.labelRow}>
            <AppText variant="h3">Any food allergies?</AppText>
            <AppText variant="caption" color={colors.textTertiary}>
              (Optional)
            </AppText>
          </View>
          <View style={styles.chipWrap}>
            {ALLERGY_OPTIONS.map((option) => (
              <Chip key={option.value} label={option.label} selected={allergies.includes(option.value)} onPress={() => setAllergies((list) => toggle(list, option.value))} />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <AppText variant="h3">Preferred cuisines</AppText>
          <View style={styles.chipWrap}>
            {CUISINE_OPTIONS.map((option) => (
              <Chip key={option.value} label={option.label} selected={cuisines.includes(option.value)} onPress={() => setCuisines((list) => toggle(list, option.value))} />
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button label="Continue" size="lg" onPress={() => finish(false)} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  welcomeRoot: {
    flex: 1,
  },
  hero: {
    flex: 1,
    overflow: 'hidden',
  },
  heroOrb: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    right: -70,
    top: -50,
  },
  heroOrbSmall: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    left: -40,
    bottom: 30,
  },
  heroTitle: {
    paddingHorizontal: spacing.xxl,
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
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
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
  welcomeSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -26,
    padding: spacing.xxl,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginVertical: spacing.xs,
  },
  root: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  prefsContent: {
    padding: spacing.xl,
    gap: spacing.xxl,
  },
  headlineBlock: {
    gap: spacing.sm,
  },
  section: {
    gap: spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  dietRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  dietIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    paddingTop: spacing.sm,
  },
});
