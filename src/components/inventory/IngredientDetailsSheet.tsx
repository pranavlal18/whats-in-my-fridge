import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COMPARTMENTS } from '../../domain/Compartments';
import { describeResolution, resolveVisual } from '../../domain/FoodVisualResolver';
import type { IngredientRecord, PlacedItem, UnplacedItem } from '../../domain/types';

type IngredientDetailsSheetProps = {
  record: IngredientRecord | null;
  placed?: PlacedItem;
  unplaced?: UnplacedItem;
  onClose: () => void;
  onRemove: (recordId: string) => void;
  onMove: (recordId: string) => void;
  onChangeVisual: (recordId: string) => void;
};

/** Native bottom sheet with everything known about one ingredient. */
export function IngredientDetailsSheet({ record, placed, unplaced, onClose, onRemove, onMove, onChangeVisual }: IngredientDetailsSheetProps) {
  if (!record) return null;
  const visual = resolveVisual(record);
  const compartment = placed ? COMPARTMENTS.find((c) => c.id === placed.compartmentId) : undefined;
  const dimsCm = visual.dimensions.map((d) => Math.round((d / 0.005) * 10) / 10);
  const daysLeft = record.expiryDate
    ? Math.ceil((new Date(record.expiryDate + 'T00:00:00').getTime() - Date.now()) / 86400000)
    : null;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.name}>{record.name}</Text>
        <Text style={styles.meta}>
          {record.quantity} {record.unit} · {record.category}
        </Text>
        <View style={styles.facts}>
          <Text style={styles.fact}>Storage: {compartment ? compartment.name : `${record.storageLocation} (preferred)`}</Text>
          <Text style={styles.fact}>Status: {placed ? 'placed' : unplaced ? unplaced.status + ' - ' + unplaced.reason : 'unplaced'}</Text>
          {record.expiryDate ? (
            <Text style={[styles.fact, daysLeft !== null && (daysLeft <= 2 ? styles.expiryUrgent : daysLeft <= 5 ? styles.expirySoon : null)]}>
              Expiry: {record.expiryDate}
              {daysLeft !== null ? ` · ${daysLeft < 0 ? 'expired' : `${daysLeft} day(s) left`}` : ''}
            </Text>
          ) : null}
          <Text style={styles.fact}>
            Visual: {visual.modelKey} ({describeResolution(visual.resolutionLevel)})
          </Text>
          <Text style={styles.fact}>
            Size: {dimsCm[0]} × {dimsCm[1]} × {dimsCm[2]} cm · scale {visual.displayScale.toFixed(2)}
          </Text>
        </View>
        <View style={styles.actions}>
          <Pressable style={styles.action} onPress={() => onMove(record.id)}>
            <Text style={styles.actionText}>Move to next compartment</Text>
          </Pressable>
          <Pressable style={styles.action} onPress={() => onChangeVisual(record.id)}>
            <Text style={styles.actionText}>Change visual model</Text>
          </Pressable>
          <Pressable style={[styles.action, styles.remove]} onPress={() => onRemove(record.id)}>
            <Text style={[styles.actionText, styles.removeText]}>Remove from inventory</Text>
          </Pressable>
          <Pressable style={styles.action} onPress={onClose}>
            <Text style={styles.actionText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,20,20,0.35)' },
  sheet: {
    backgroundColor: '#f7f5f1',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    gap: 4,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#d0ccc4', marginBottom: 8 },
  name: { fontSize: 18, fontWeight: '700', color: '#2c2a27' },
  meta: { fontSize: 13, color: '#6b675f' },
  facts: { marginTop: 8, gap: 3 },
  fact: { fontSize: 12, color: '#3a3833' },
  expiryUrgent: { color: '#a03a2a', fontWeight: '700' },
  expirySoon: { color: '#9a6a2a', fontWeight: '600' },
  actions: { marginTop: 12, gap: 6 },
  action: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: '#ffffff', borderWidth: StyleSheet.hairlineWidth, borderColor: '#c8c4bc', alignItems: 'center' },
  actionText: { fontSize: 13, fontWeight: '600', color: '#333' },
  remove: { borderColor: '#d9b8b8' },
  removeText: { color: '#8a3a2a' },
});
