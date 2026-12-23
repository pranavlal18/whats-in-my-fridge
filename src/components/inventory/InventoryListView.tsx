import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COMPARTMENTS, litersFromVolume } from '../../domain/Compartments';
import { resolveVisual } from '../../domain/FoodVisualResolver';
import type { IngredientRecord, PlacementResult } from '../../domain/types';

type InventoryListViewProps = {
  records: IngredientRecord[];
  result: PlacementResult;
  onSelect: (recordId: string) => void;
};

/**
 * The definitive inventory view - every ingredient is listed here, including
 * items the 3D refrigerator could not place.
 */
export function InventoryListView({ records, result, onSelect }: InventoryListViewProps) {
  const recordById = new Map(records.map((r) => [r.id, r]));
  const placed = new Map(result.placed.map((p) => [p.recordId, p]));
  const unplaced = new Map(result.unplaced.map((u) => [u.recordId, u]));
  const occupancy = new Map(result.occupancy.map((o) => [o.compartmentId, o]));
  const usedVolume = result.occupancy.reduce((sum, o) => sum + o.usedVolume, 0);
  const capacityVolume = result.occupancy.reduce((sum, o) => sum + o.capacityVolume, 0);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.summary}>
        {records.length} items · {result.placed.length} placed · {result.unplaced.length} overflow
      </Text>
      <Text style={styles.sub}>
        Est. visual capacity {litersFromVolume(capacityVolume).toFixed(0)} L · used {litersFromVolume(usedVolume).toFixed(0)} L
      </Text>

      <Text style={styles.sectionTitle}>Compartments</Text>
      {COMPARTMENTS.map((compartment) => {
        const occ = occupancy.get(compartment.id);
        if (!occ) return null;
        const pct = Math.min(occ.percentage, 100);
        return (
          <View key={compartment.id} style={styles.compartmentRow}>
            <Text style={styles.compartmentName}>{compartment.name}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${Math.max(pct, occ.placedCount ? 4 : 0)}%` }]} />
            </View>
            <Text style={styles.compartmentMeta}>
              {occ.percentage.toFixed(0)}% · {occ.placedCount} items · {litersFromVolume(compartment.capacityVolume).toFixed(0)} L cap
            </Text>
          </View>
        );
      })}

      {result.unplaced.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Overflow (kept in inventory)</Text>
          {result.unplaced.map((u) => {
            const record = recordById.get(u.recordId);
            if (!record) return null;
            return (
              <Pressable key={u.recordId} onPress={() => onSelect(u.recordId)} style={[styles.row, styles.overflowRow]}>
                <View style={styles.rowMain}>
                  <Text style={styles.itemName}>{record.name}</Text>
                  <Text style={styles.itemMeta}>{record.quantity} {record.unit} · {u.reason}</Text>
                </View>
                <Text style={styles.badge}>overflow</Text>
              </Pressable>
            );
          })}
        </>
      ) : null}

      <Text style={styles.sectionTitle}>All ingredients ({records.length})</Text>
      {records.map((record) => {
        const p = placed.get(record.id);
        const u = unplaced.get(record.id);
        const compartment = p ? COMPARTMENTS.find((c) => c.id === p.compartmentId) : undefined;
        const visual = resolveVisual(record);
        return (
          <Pressable key={record.id} onPress={() => onSelect(record.id)} style={styles.row}>
            <View style={styles.rowMain}>
              <Text style={styles.itemName}>{record.name}</Text>
              <Text style={styles.itemMeta}>
                {record.quantity} {record.unit} · {record.category} · {visual.modelKey}
                {record.expiryDate ? ` · exp ${record.expiryDate}` : ''}
              </Text>
            </View>
            <Text style={[styles.badge, p ? styles.badgePlaced : styles.badgeOverflow]}>
              {compartment ? compartment.name : u ? 'overflow' : 'unplaced'}
            </Text>
          </Pressable>
        );
      })}
      <Text style={styles.disclaimer}>
        Capacity figures are an illustrative estimate of visual storage space, not food-safety or shelf-life guidance.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 6 },
  summary: { fontSize: 14, fontWeight: '700', color: '#2c2a27' },
  sub: { fontSize: 12, color: '#6b675f' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#2c2a27', marginTop: 14, marginBottom: 2 },
  compartmentRow: { gap: 3, marginBottom: 6 },
  compartmentName: { fontSize: 12, fontWeight: '600', color: '#3a3833' },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: '#dcd8d0', overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: '#7a9a7e' },
  compartmentMeta: { fontSize: 10.5, color: '#6b675f' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fbfaf7',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#d8d4cc',
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  overflowRow: { borderColor: '#d9b8b8', backgroundColor: '#fdf6f4' },
  rowMain: { flex: 1, gap: 1 },
  itemName: { fontSize: 13, fontWeight: '600', color: '#2c2a27' },
  itemMeta: { fontSize: 10.5, color: '#6b675f' },
  badge: { fontSize: 9.5, fontWeight: '700', color: '#6b675f', backgroundColor: '#eeeae2', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  badgePlaced: { backgroundColor: '#e2ece3', color: '#476b4c' },
  badgeOverflow: { backgroundColor: '#f4e2de', color: '#8a4a3a' },
  disclaimer: { fontSize: 10, color: '#8a867e', marginTop: 12, lineHeight: 14 },
});
