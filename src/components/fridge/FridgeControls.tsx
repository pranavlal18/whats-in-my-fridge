import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FridgePose } from './FridgeModel';

type FridgeControlsProps = {
  pose: FridgePose;
  onChange: (pose: FridgePose) => void;
  onResetView: () => void;
};

function ControlButton({ label, onPress, wide }: { label: string; onPress: () => void; wide?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.button, wide && styles.buttonWide, pressed && styles.buttonPressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

/** Temporary debugging panel for Milestone 2 - replaced by real interactions later. */
export function FridgeControls({ pose, onChange, onResetView }: FridgeControlsProps) {
  const set = (patch: Partial<FridgePose>) => onChange({ ...pose, ...patch });
  const toggleDoor = (key: 'leftDoor' | 'rightDoor') => onChange({ ...pose, [key]: pose[key] > 0 ? 0 : 105 });

  return (
    <View style={styles.panel}>
      <View style={styles.row}>
        <ControlButton label="Open Both Doors" onPress={() => set({ leftDoor: 105, rightDoor: 105 })} />
        <ControlButton label="Close Both Doors" onPress={() => set({ leftDoor: 0, rightDoor: 0 })} />
      </View>
      <View style={styles.row}>
        <ControlButton label={`Left Door · ${Math.round(pose.leftDoor)}°`} onPress={() => toggleDoor('leftDoor')} />
        <ControlButton label={`Right Door · ${Math.round(pose.rightDoor)}°`} onPress={() => toggleDoor('rightDoor')} />
      </View>
      <View style={styles.row}>
        <ControlButton label="Open Freezer" onPress={() => set({ freezer: true })} />
        <ControlButton label="Close Freezer" onPress={() => set({ freezer: false })} />
      </View>
      <View style={styles.row}>
        <ControlButton label="Open Vegetable Drawer" onPress={() => set({ vegetable: true })} />
        <ControlButton label="Close Vegetable Drawer" onPress={() => set({ vegetable: false })} />
      </View>
      <View style={styles.row}>
        <ControlButton label="Reset View" onPress={onResetView} wide />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: '#f4f2ee',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#d0cdc6',
  },
  row: { flexDirection: 'row', gap: 8 },
  button: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#c8c4bc',
    alignItems: 'center',
  },
  buttonWide: { flexBasis: '100%' },
  buttonPressed: { backgroundColor: '#e8e4dc' },
  buttonText: { fontSize: 12, fontWeight: '600', color: '#333' },
});
