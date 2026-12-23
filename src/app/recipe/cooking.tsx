import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, Lightbulb, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { getRecipe } from '@/data/recipes';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

export default function CookingModeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const recipe = getRecipe(id);
  const [index, setIndex] = useState(0);

  if (!recipe) {
    return (
      <Screen edges={['top', 'bottom']}>
        <EmptyState
          title="Recipe not found"
          message="Head back and pick another recipe."
          action={<Button label="Close" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const steps = recipe.steps;
  const step = steps[index];
  const isLast = index === steps.length - 1;

  const finish = () => {
    Alert.alert('Cooking complete', `You made ${recipe.title}. Enjoy!`, [
      { text: 'Back to recipe', onPress: () => router.back() },
      { text: 'Done', style: 'cancel', onPress: () => router.dismissTo?.('/home') },
    ]);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton accessibilityLabel="Exit cooking mode" variant="plain" icon={<X size={22} color={colors.text} />} onPress={() => router.back()} />
        <View style={{ flex: 1, gap: 1 }}>
          <AppText variant="smallMedium" numberOfLines={1}>
            {recipe.title}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            Step {index + 1} of {steps.length}
          </AppText>
        </View>
        <View style={[styles.stepBadge, { backgroundColor: colors.forestTint }]}>
          <AppText style={{ fontFamily: fonts.label, fontSize: 12, color: colors.forest }}>
            {index + 1}/{steps.length}
          </AppText>
        </View>
      </View>

      <View style={styles.progress}>
        <ProgressBar value={(index + 1) / steps.length} height={5} />
      </View>

      <View style={styles.body}>
        <View style={[styles.stepCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.stepNumber, { backgroundColor: colors.forest }]}>
            <AppText style={{ fontFamily: fonts.heading, fontSize: 20, color: colors.white }}>{index + 1}</AppText>
          </View>
          <AppText variant="h2" style={{ marginTop: spacing.lg }}>
            {step.title}
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={{ marginTop: spacing.sm, lineHeight: 24 }}>
            {step.instruction}
          </AppText>
          {step.tip ? (
            <View style={[styles.tip, { backgroundColor: colors.orangeSoft }]}>
              <Lightbulb size={16} color={colors.orangeDeep} />
              <AppText variant="small" color={colors.orangeDeep} style={{ flex: 1 }}>
                {step.tip}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.dots}>
          {steps.map((s, i) => (
            <Pressable key={s.title} onPress={() => setIndex(i)} accessibilityLabel={`Go to step ${i + 1}`} hitSlop={6}>
              <View
                style={{
                  width: i === index ? 18 : 7,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor: i === index ? colors.forest : i < index ? colors.sage : colors.border,
                }}
              />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <Button
          label="Previous"
          variant="secondary"
          icon={<ChevronLeft size={17} color={colors.text} />}
          onPress={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          style={{ flex: 1 }}
        />
        {isLast ? (
          <Button label="Finish cooking" onPress={finish} style={{ flex: 1.4 }} />
        ) : (
          <Button
            label="Next step"
            icon={<ChevronRight size={17} color={colors.white} />}
            onPress={() => setIndex((i) => Math.min(steps.length - 1, i + 1))}
            style={{ flex: 1.4 }}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  stepBadge: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  progress: {
    paddingHorizontal: spacing.lg,
  },
  body: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.xl,
    justifyContent: 'center',
  },
  stepCard: {
    borderRadius: radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.xl,
  },
  stepNumber: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
