import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { TextField } from '@/components/ui/TextField';
import { CATEGORY_META, addDaysIso, datesOutOfOrder, isUsableDateString, todayIso } from '@/adapters/inventoryAdapter';
import { guessCategory, suggestIngredients } from '@/features/inventory/ingredientCatalog';
import { APP_CATEGORIES, UNITS, type AppCategory, type StorageZone } from '@/features/inventory/types';
import { useAppStore } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

export default function AddIngredientScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const addIngredient = useAppStore((s) => s.addIngredient);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<AppCategory>('vegetables');
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState<string>('pieces');
  const [zone, setZone] = useState<StorageZone>('fridge');
  const [purchaseDate, setPurchaseDate] = useState(todayIso());
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; quantity?: string }>({});

  const suggestions = suggestIngredients(name);
  const dateValid = (value: string) => isUsableDateString(value);

  const onChangeName = (value: string) => {
    setName(value);
    setShowSuggestions(true);
    if (!categoryTouched) setCategory(guessCategory(value));
  };

  const save = () => {
    const trimmed = name.trim();
    const parsedQty = Number.parseFloat(quantity.replace(',', '.'));
    const nextErrors: typeof errors = {};
    if (trimmed.length === 0) nextErrors.name = 'Give the ingredient a name.';
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) nextErrors.quantity = 'Quantity must be a number greater than zero.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (!dateValid(purchaseDate) || !dateValid(expiryDate) || datesOutOfOrder(purchaseDate, expiryDate)) return;

    addIngredient({
      name: trimmed,
      appCategory: category,
      quantity: parsedQty,
      unit,
      zone,
      purchaseDate: purchaseDate || undefined,
      expiryDate: expiryDate || undefined,
      notes: notes.trim() || undefined,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  };

  const dateError = !dateValid(expiryDate) || !dateValid(purchaseDate) || datesOutOfOrder(purchaseDate, expiryDate);

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Add ingredient" subtitle="Goes straight into your inventory" backIcon="close" onBack={() => router.back()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={{ zIndex: 2 }}>
            <TextField
              label="Ingredient name"
              value={name}
              onChangeText={onChangeName}
              placeholder="e.g. Paneer"
              autoCapitalize="words"
              error={errors.name}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            />
            {showSuggestions && suggestions.length > 0 ? (
              <View style={[styles.suggestions, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {suggestions.map((suggestion) => (
                  <Pressable
                    key={suggestion.name}
                    onPress={() => {
                      setName(suggestion.name);
                      if (!categoryTouched) setCategory(suggestion.category);
                      setShowSuggestions(false);
                    }}
                    style={({ pressed }) => [styles.suggestionRow, { borderBottomColor: colors.border, opacity: pressed ? 0.6 : 1 }]}
                  >
                    <AppText variant="small">{suggestion.name}</AppText>
                    <AppText variant="caption" color={colors.textTertiary}>
                      {CATEGORY_META[suggestion.category].label}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.section}>
            <AppText variant="smallMedium" color={colors.textSecondary}>
              Category
            </AppText>
            <View style={styles.wrap}>
              {APP_CATEGORIES.map((c) => (
                <Chip
                  key={c}
                  small
                  label={CATEGORY_META[c].label}
                  selected={category === c}
                  onPress={() => {
                    setCategory(c);
                    setCategoryTouched(true);
                  }}
                />
              ))}
            </View>
          </View>

          <View style={styles.row}>
            <TextField
              label="Quantity"
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="decimal-pad"
              placeholder="1"
              error={errors.quantity}
              containerStyle={{ flex: 1 }}
            />
          </View>

          <View style={styles.section}>
            <AppText variant="smallMedium" color={colors.textSecondary}>
              Unit
            </AppText>
            <View style={styles.wrap}>
              {UNITS.map((u) => (
                <Chip key={u} small label={u} selected={unit === u} onPress={() => setUnit(u)} />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <AppText variant="smallMedium" color={colors.textSecondary}>
              Storage
            </AppText>
            <SegmentedControl<StorageZone>
              value={zone}
              onChange={setZone}
              options={[
                { label: 'Fridge', value: 'fridge' },
                { label: 'Freezer', value: 'freezer' },
                { label: 'Pantry', value: 'pantry' },
              ]}
            />
          </View>

          <View style={styles.row}>
            <TextField
              label="Purchase date"
              value={purchaseDate}
              onChangeText={setPurchaseDate}
              placeholder="YYYY-MM-DD"
              autoCapitalize="none"
              containerStyle={{ flex: 1 }}
            />
            <TextField
              label="Use-by date"
              value={expiryDate}
              onChangeText={setExpiryDate}
              placeholder="YYYY-MM-DD"
              autoCapitalize="none"
              containerStyle={{ flex: 1 }}
            />
          </View>
          <View style={styles.wrap}>
            {[2, 3, 7].map((d) => (
              <Chip key={d} small label={`Use in ${d} days`} onPress={() => setExpiryDate(addDaysIso(d))} />
            ))}
            <Chip small label="No date" onPress={() => setExpiryDate('')} />
          </View>
          {dateError ? (
            <AppText variant="caption" color={colors.redDeep}>
              Enter real YYYY-MM-DD dates, with the use-by date on or after the purchase date.
            </AppText>
          ) : null}

          <TextField
            label="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. Opened packet, bought at the local market"
            multiline
          />
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <Button label="Save ingredient" size="lg" onPress={save} disabled={dateError} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.xl,
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  section: {
    gap: spacing.sm,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  suggestions: {
    position: 'absolute',
    top: 74,
    left: 0,
    right: 0,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    zIndex: 5,
    elevation: 8,
  },
  suggestionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
