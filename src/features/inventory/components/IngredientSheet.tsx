import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { Check, Trash2 } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Sheet } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { TextField } from '@/components/ui/TextField';
import { AppText } from '@/components/ui/AppText';
import { CATEGORY_META, addDaysIso, datesOutOfOrder, daysUntil, humanizeDays, isUsableDateString } from '@/adapters/inventoryAdapter';
import { useAppStore } from '@/store/appStore';
import { APP_CATEGORIES } from '@/features/inventory/types';
import { spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

type IngredientSheetProps = {
  itemId: string | null;
  onClose: () => void;
};

/** App-owned details sheet for an inventory item: quantity, date, category, removal. */
export function IngredientSheet({ itemId, onClose }: IngredientSheetProps) {
  const { colors } = useTheme();
  const item = useAppStore((s) => s.inventory.find((i) => i.id === itemId)) ?? null;
  const adjustQuantity = useAppStore((s) => s.adjustQuantity);
  const updateIngredient = useAppStore((s) => s.updateIngredient);
  const removeIngredient = useAppStore((s) => s.removeIngredient);

  const [dateText, setDateText] = useState('');

  useEffect(() => {
    setDateText(item?.expiryDate ?? '');
  }, [item?.id, item?.expiryDate]);

  if (!item) return null;

  const meta = CATEGORY_META[item.appCategory];
  const days = daysUntil(item.expiryDate);

  const step = item.unit === 'kg' || item.unit === 'litre' ? 0.25 : item.unit === 'g' || item.unit === 'ml' ? 50 : 1;

  const saveDate = () => {
    const trimmed = dateText.trim();
    if (!isUsableDateString(trimmed)) {
      Alert.alert('Invalid date', 'Enter a real date as YYYY-MM-DD, for example 2026-12-31.');
      return;
    }
    if (datesOutOfOrder(item.purchaseDate, trimmed)) {
      Alert.alert('Check dates', 'The use-by date is before the purchase date for this item.');
      return;
    }
    updateIngredient(item.id, { expiryDate: trimmed || undefined });
    onClose();
  };

  const confirmRemove = () => {
    Alert.alert('Remove ingredient?', `${item.name} will be removed from your inventory.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          removeIngredient(item.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <Sheet visible={itemId !== null} onClose={onClose} title={item.name}>
      <View style={{ gap: spacing.lg }}>
        <View style={{ gap: 2 }}>
          <AppText variant="small" color={colors.textSecondary}>
            {meta.label} · {item.zone} · {item.expiryDate ? humanizeDays(days) : 'no date set'}
          </AppText>
          {item.notes ? (
            <AppText variant="caption" color={colors.textTertiary}>
              {item.notes}
            </AppText>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <AppText variant="smallMedium">Quantity</AppText>
          <Stepper
            value={item.quantity}
            unit={item.unit}
            onIncrement={() => adjustQuantity(item.id, step)}
            onDecrement={() => adjustQuantity(item.id, -step)}
          />
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="smallMedium">Category</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {APP_CATEGORIES.map((category) => (
              <Chip
                key={category}
                small
                label={CATEGORY_META[category].label}
                selected={item.appCategory === category}
                onPress={() => updateIngredient(item.id, { appCategory: category })}
              />
            ))}
          </View>
        </View>

        <TextField
          label="Use-by date"
          value={dateText}
          onChangeText={setDateText}
          placeholder="YYYY-MM-DD"
          autoCapitalize="none"
          hint="Based on the date you entered - not a food-safety check."
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {[2, 3, 7].map((d) => (
            <Chip key={d} small label={`+${d} days`} onPress={() => setDateText(addDaysIso(d))} />
          ))}
          <Chip small label="Clear date" onPress={() => setDateText('')} />
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button label="Save date" icon={<Check size={16} color={colors.white} />} onPress={saveDate} style={{ flex: 1 }} />
          <Button label="Remove" variant="danger" icon={<Trash2 size={16} color={colors.redDeep} />} onPress={confirmRemove} style={{ flex: 1 }} />
        </View>
      </View>
    </Sheet>
  );
}
