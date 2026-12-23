import * as Haptics from 'expo-haptics';
import { CheckCircle2, Clock, Pencil, Plus, ShoppingBasket, Trash2, Wallet } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { UNITS } from '@/features/inventory/types';
import { SHOPPING_GROUPS, demoPriceFor, groupForName } from '@/features/shopping/shoppingUtils';
import { useAppStore, type ShoppingGroup, type ShoppingItem } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

export default function ShoppingScreen() {
  const { colors } = useTheme();
  const shopping = useAppStore((s) => s.shopping);
  const addShoppingItems = useAppStore((s) => s.addShoppingItems);
  const toggleShoppingItem = useAppStore((s) => s.toggleShoppingItem);
  const updateShoppingItem = useAppStore((s) => s.updateShoppingItem);
  const removeShoppingItem = useAppStore((s) => s.removeShoppingItem);
  const clearPurchased = useAppStore((s) => s.clearPurchased);
  const clearShopping = useAppStore((s) => s.clearShopping);

  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<ShoppingItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editUnit, setEditUnit] = useState('pieces');
  const [editGroup, setEditGroup] = useState<ShoppingGroup>('other');

  const purchased = shopping.filter((i) => i.checked).length;
  const remaining = shopping.length - purchased;
  const estimate = useMemo(
    () => shopping.reduce((sum, item) => sum + demoPriceFor(item.quantity, item.unit), 0),
    [shopping],
  );

  const addManual = () => {
    const name = newName.trim();
    if (name.length === 0) return;
    addShoppingItems([{ name, quantity: 1, unit: 'pieces', group: groupForName(name), source: 'manual' }]);
    setNewName('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const openEdit = (item: ShoppingItem) => {
    setEditing(item);
    setEditName(item.name);
    setEditQty(String(item.quantity));
    setEditUnit(item.unit);
    setEditGroup(item.group);
  };

  const saveEdit = () => {
    if (!editing) return;
    const qty = Number.parseFloat(editQty.replace(',', '.'));
    if (editName.trim().length === 0 || !Number.isFinite(qty) || qty <= 0) {
      Alert.alert('Check the item', 'The name cannot be empty and the quantity must be a positive number.');
      return;
    }
    updateShoppingItem(editing.id, { name: editName.trim(), quantity: qty, unit: editUnit, group: editGroup });
    setEditing(null);
  };

  const confirmClearAll = () => {
    Alert.alert('Clear shopping list?', 'Every item, purchased or not, will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => clearShopping() },
    ]);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <AppText variant="h1">Shopping</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {remaining} to buy · {purchased} in the basket
          </AppText>
        </View>
        <View style={styles.headerActions}>
          {purchased > 0 ? (
            <IconButton accessibilityLabel="Clear purchased items" icon={<Trash2 size={18} color={colors.text} />} onPress={clearPurchased} />
          ) : null}
          {shopping.length > 0 ? (
            <IconButton accessibilityLabel="Clear whole list" icon={<Trash2 size={18} color={colors.redDeep} />} onPress={confirmClearAll} />
          ) : null}
        </View>
      </View>

      <View style={styles.controls}>
        <TextField
          value={newName}
          onChangeText={setNewName}
          placeholder="Add an item to buy"
          returnKeyType="done"
          onSubmitEditing={addManual}
          right={
            <Pressable onPress={addManual} hitSlop={8} accessibilityRole="button" accessibilityLabel="Add item">
              <View style={[styles.addButton, { backgroundColor: colors.forest }]}>
                <Plus size={16} color={colors.white} />
              </View>
            </Pressable>
          }
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {shopping.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <View style={styles.summaryRow}>
              {[
                { icon: ShoppingBasket, label: 'Total items', value: shopping.length, bg: colors.forestTint, fg: colors.forest },
                { icon: CheckCircle2, label: 'Purchased', value: purchased, bg: colors.sageSoft, fg: colors.forest },
                { icon: Clock, label: 'Remaining', value: remaining, bg: colors.orangeSoft, fg: colors.orangeDeep },
              ].map(({ icon: Icon, label, value, bg, fg }) => (
                <View key={label} style={[styles.statTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={[styles.statIcon, { backgroundColor: bg }]}>
                    <Icon size={15} color={fg} />
                  </View>
                  <AppText style={{ fontFamily: fonts.heading, fontSize: 18 }}>{value}</AppText>
                  <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                    {label}
                  </AppText>
                </View>
              ))}
            </View>
            <View style={[styles.estimateBanner, { backgroundColor: colors.orangeSoft, borderColor: colors.orange }]}>
              <Wallet size={15} color={colors.orangeDeep} />
              <AppText variant="smallMedium" color={colors.orangeDeep} style={{ flex: 1 }}>
                Estimated cost
              </AppText>
              <AppText style={{ fontFamily: fonts.heading, fontSize: 16, color: colors.orangeDeep }}>~₹{estimate}</AppText>
              <AppText variant="caption" color={colors.orangeDeep} style={{ opacity: 0.7 }}>
                demo
              </AppText>
            </View>
            <ProgressBar value={purchased / shopping.length} height={5} color={colors.orange} />
          </View>
        ) : null}

        {shopping.length === 0 ? (
          <EmptyState
            icon={<ShoppingBasket size={24} color={colors.textSecondary} />}
            title="Nothing to buy"
            message="Add items above, or let a recipe or your meal plan fill the list for you."
          />
        ) : (
          SHOPPING_GROUPS.map((group) => {
            const items = shopping
              .filter((i) => i.group === group.key)
              .sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name));
            if (items.length === 0) return null;
            return (
              <View key={group.key}>
                <SectionHeader
                  title={group.label}
                  subtitle={`${items.filter((i) => !i.checked).length} remaining`}
                />
                <View style={{ gap: spacing.sm }}>
                  {items.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => toggleShoppingItem(item.id)}
                      style={({ pressed }) => [
                        styles.itemRow,
                        {
                          backgroundColor: item.checked ? colors.surfaceSunken : colors.surface,
                          borderColor: colors.border,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <Checkbox checked={item.checked} onToggle={() => toggleShoppingItem(item.id)} accessibilityLabel={`Toggle ${item.name}`} />
                      <View style={{ flex: 1, gap: 1 }}>
                        <AppText
                          variant="smallMedium"
                          color={item.checked ? colors.textTertiary : colors.text}
                          style={item.checked ? { textDecorationLine: 'line-through' } : undefined}
                        >
                          {item.name}
                        </AppText>
                        <AppText variant="caption" color={colors.textSecondary}>
                          {item.quantity} {item.unit}
                          {item.source !== 'manual' ? ' · from recipe' : ''}
                        </AppText>
                      </View>
                      <Pressable onPress={() => openEdit(item)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Edit ${item.name}`}>
                        <Pencil size={16} color={colors.textSecondary} />
                      </Pressable>
                      <Pressable
                        onPress={() => removeShoppingItem(item.id)}
                        hitSlop={6}
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${item.name}`}
                      >
                        <Trash2 size={16} color={colors.redDeep} />
                      </Pressable>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })
        )}

        {purchased > 0 ? <Button label="Clear purchased" variant="ghost" onPress={clearPurchased} /> : null}
      </ScrollView>

      <Sheet visible={editing !== null} onClose={() => setEditing(null)} title="Edit item">
        <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
          <TextField label="Name" value={editName} onChangeText={setEditName} />
          <TextField label="Quantity" value={editQty} onChangeText={setEditQty} keyboardType="decimal-pad" />
          <View style={{ gap: spacing.sm }}>
            <AppText variant="smallMedium" color={colors.textSecondary}>
              Unit
            </AppText>
            <View style={styles.wrap}>
              {UNITS.map((u) => (
                <Chip key={u} small label={u} selected={editUnit === u} onPress={() => setEditUnit(u)} />
              ))}
            </View>
          </View>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="smallMedium" color={colors.textSecondary}>
              Group
            </AppText>
            <View style={styles.wrap}>
              {SHOPPING_GROUPS.map((g) => (
                <Chip key={g.key} small label={g.label} selected={editGroup === g.key} onPress={() => setEditGroup(g.key)} />
              ))}
            </View>
          </View>
          <Button label="Save changes" onPress={saveEdit} />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  controls: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  addButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statTile: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm + 2,
    gap: 2,
  },
  statIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  estimateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
