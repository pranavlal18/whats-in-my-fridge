import { useMemo } from 'react';
import { toDomainRecord } from '@/adapters/inventoryAdapter';
import { COMPARTMENTS } from '@/domain/Compartments';
import { MODELS } from '@/domain/FoodRegistry';
import { Fridge3DPreviewScreen } from '@/screens/Fridge3DPreviewScreen';
import { useAppStore } from '@/store/appStore';

/**
 * App entry point for the 3D refrigerator.
 *
 * The physical scene receives the user's real fridge/freezer inventory from
 * the app store. Pantry items stay in the inventory list and are counted in
 * the 3D screen notice instead of being drawn inside the refrigerator.
 * Moving or removing an item here updates the same store used by My Fridge.
 */
export default function Fridge3DRoute() {
  const inventory = useAppStore((s) => s.inventory);
  const removeIngredient = useAppStore((s) => s.removeIngredient);
  const updateIngredient = useAppStore((s) => s.updateIngredient);

  const records = useMemo(
    () => inventory.filter((item) => item.zone !== 'pantry').map(toDomainRecord),
    [inventory],
  );
  const pantryCount = inventory.length - records.length;

  const onMoveRecord = (id: string) => {
    const item = inventory.find((entry) => entry.id === id);
    if (!item) return;
    const domain = toDomainRecord(item);
    const compatible = COMPARTMENTS.filter(
      (compartment) => compartment.supportedCategories === 'all' || compartment.supportedCategories.includes(domain.category),
    );
    if (compatible.length === 0) return;
    const index = compatible.findIndex((compartment) => compartment.id === domain.storageLocation);
    const next = compatible[(index + 1) % compatible.length];
    updateIngredient(id, { storageLocation: next.id });
  };

  const onChangeVisualRecord = (id: string) => {
    const item = inventory.find((entry) => entry.id === id);
    if (!item) return;
    const options = Object.values(MODELS)
      .filter((model) => model.category === item.category)
      .map((model) => model.key);
    if (options.length === 0) return;
    const index = options.indexOf(item.visual.modelKey ?? '');
    updateIngredient(id, {
      visual: { ...item.visual, modelKey: options[(index + 1) % options.length] },
    });
  };

  return (
    <Fridge3DPreviewScreen
      consumerMode
      recordsOverride={records}
      pantryCount={pantryCount}
      onRemoveRecord={removeIngredient}
      onMoveRecord={onMoveRecord}
      onChangeVisualRecord={onChangeVisualRecord}
    />
  );
}
