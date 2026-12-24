import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Camera, Image as ImageIcon, Plus, ScanLine, Sparkles, Trash2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { CATEGORY_META } from '@/adapters/inventoryAdapter';
import { guessCategory } from '@/features/inventory/ingredientCatalog';
import { UNITS } from '@/features/inventory/types';
import { useAppStore } from '@/store/appStore';
import { radii, spacing } from '@/theme/spacing';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/ThemeProvider';

type DetectedItem = {
  id: number;
  name: string;
  quantity: string;
  unit: string;
};

/**
 * Recognition is a labelled simulation: no ML model runs on the device.
 * The user can correct every line before anything is saved.
 */
const DEMO_SETS: Array<Array<{ name: string; quantity: number; unit: string }>> = [
  [
    { name: 'Paneer', quantity: 200, unit: 'g' },
    { name: 'Tomato', quantity: 2, unit: 'pieces' },
    { name: 'Curd', quantity: 250, unit: 'g' },
  ],
  [
    { name: 'Spinach', quantity: 1, unit: 'packets' },
    { name: 'Onion', quantity: 2, unit: 'pieces' },
  ],
  [
    { name: 'Milk', quantity: 1, unit: 'litre' },
    { name: 'Banana', quantity: 4, unit: 'pieces' },
    { name: 'Eggs', quantity: 6, unit: 'pieces' },
  ],
  [
    { name: 'Capsicum', quantity: 2, unit: 'pieces' },
    { name: 'Carrot', quantity: 250, unit: 'g' },
  ],
];

export default function ScanIngredientScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const addIngredient = useAppStore((s) => s.addIngredient);

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [detected, setDetected] = useState<DetectedItem[] | null>(null);
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const scanCount = useRef(0);
  const nextId = useRef(1);

  const runDemoRecognition = () => {
    const set = DEMO_SETS[scanCount.current % DEMO_SETS.length];
    scanCount.current += 1;
    setDetected(
      set.map((item) => ({
        id: nextId.current++,
        name: item.name,
        quantity: String(item.quantity),
        unit: item.unit,
      })),
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const captureWithCamera = async () => {
    setCameraMessage(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setCameraMessage('Camera access was denied. You can still import a photo from your gallery.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      runDemoRecognition();
    }
  };

  const pickFromGallery = async () => {
    setCameraMessage(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setCameraMessage('Gallery access was denied. You can enable it in system settings.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      runDemoRecognition();
    }
  };

  const updateItem = (id: number, patch: Partial<DetectedItem>) => {
    setDetected((items) => items?.map((item) => (item.id === id ? { ...item, ...patch } : item)) ?? null);
  };

  const removeItem = (id: number) => {
    setDetected((items) => items?.filter((item) => item.id !== id) ?? null);
  };

  const addBlankItem = () => {
    setDetected((items) => [...(items ?? []), { id: nextId.current++, name: '', quantity: '1', unit: 'pieces' }]);
  };

  const saveAll = () => {
    const valid = (detected ?? []).filter((item) => item.name.trim().length > 0 && Number.parseFloat(item.quantity) > 0);
    for (const item of valid) {
      const appCategory = guessCategory(item.name);
      addIngredient({
        name: item.name.trim(),
        appCategory,
        quantity: Number.parseFloat(item.quantity),
        unit: item.unit,
        zone: CATEGORY_META[appCategory].defaultZone,
      });
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  };

  const validCount = (detected ?? []).filter((i) => i.name.trim().length > 0 && Number.parseFloat(i.quantity) > 0).length;

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Scan ingredient" subtitle="Camera-assisted entry" backIcon="close" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {photoUri ? (
          <View style={styles.photoWrap}>
            <Image source={{ uri: photoUri }} style={styles.photo} accessibilityLabel="Captured ingredient photo" />
            <Pressable
              onPress={() => {
                setPhotoUri(null);
                setDetected(null);
              }}
              style={[styles.retake, { backgroundColor: colors.overlay }]}
              accessibilityRole="button"
              accessibilityLabel="Retake photo"
            >
              <Camera size={16} color={colors.white} />
              <AppText style={{ fontSize: 11, color: colors.white, fontFamily: fonts.label }}>Retake</AppText>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.cameraFrame, { backgroundColor: colors.forestDeep }]}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
            <ScanLine size={44} color="rgba(255,255,255,0.85)" strokeWidth={1.2} />
            <AppText style={{ color: 'rgba(255,255,255,0.9)', fontFamily: fonts.headingMedium, fontSize: 15 }}>
              Point at your ingredients
            </AppText>
            <AppText style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, textAlign: 'center', maxWidth: 260 }}>
              Keep the item centred, well lit and close to the camera.
            </AppText>
          </View>
        )}

        <View style={styles.actionRow}>
          <Button label="Open camera" icon={<Camera size={17} color={colors.white} />} onPress={captureWithCamera} style={{ flex: 1 }} />
          <Button
            label="Gallery"
            variant="secondary"
            icon={<ImageIcon size={17} color={colors.text} />}
            onPress={pickFromGallery}
            style={{ flex: 1 }}
          />
        </View>
        {cameraMessage ? (
          <AppText variant="caption" color={colors.orangeDeep}>
            {cameraMessage}
          </AppText>
        ) : null}

        {detected ? (
          <View style={{ gap: spacing.md }}>
            <View style={styles.resultHeader}>
              <View style={{ gap: 2, flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Sparkles size={16} color={colors.forest} />
                  <AppText variant="h3">Review detected items</AppText>
                </View>
                <AppText variant="caption" color={colors.textSecondary}>
                  Demo recognition only - nothing is genuinely AI-detected. Correct or remove anything before saving.
                </AppText>
              </View>
              <Badge label="Simulated" tone="warning" />
            </View>

            {detected.map((item) => (
              <View key={item.id} style={[styles.itemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={{ flex: 1, gap: spacing.sm }}>
                  <TextField label="Ingredient" value={item.name} onChangeText={(text) => updateItem(item.id, { name: text })} placeholder="Name" />
                  <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' }}>
                    <TextField
                      label="Quantity"
                      value={item.quantity}
                      onChangeText={(text) => updateItem(item.id, { quantity: text })}
                      keyboardType="decimal-pad"
                      containerStyle={{ width: 90 }}
                    />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
                      {UNITS.map((u) => (
                        <Chip key={u} small label={u} selected={item.unit === u} onPress={() => updateItem(item.id, { unit: u })} />
                      ))}
                    </ScrollView>
                  </View>
                </View>
                <Pressable
                  onPress={() => removeItem(item.id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.name || 'item'}`}
                  style={{ padding: spacing.xs }}
                >
                  <Trash2 size={17} color={colors.redDeep} />
                </Pressable>
              </View>
            ))}

            <Button label="Add another item" variant="ghost" icon={<Plus size={16} color={colors.forest} />} onPress={addBlankItem} />
          </View>
        ) : null}
      </ScrollView>

      {detected ? (
        <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <Button label={`Add ${validCount} ingredient${validCount === 1 ? '' : 's'} to inventory`} size="lg" onPress={saveAll} disabled={validCount === 0} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.xl,
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  cameraFrame: {
    height: 280,
    borderRadius: radii.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    overflow: 'hidden',
  },
  corner: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  cornerTL: { top: 18, left: 18, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 10 },
  cornerTR: { top: 18, right: 18, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 10 },
  cornerBL: { bottom: 18, left: 18, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 10 },
  cornerBR: { bottom: 18, right: 18, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 10 },
  photoWrap: {
    borderRadius: radii.xl,
    overflow: 'hidden',
    height: 280,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  retake: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  itemCard: {
    flexDirection: 'row',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
