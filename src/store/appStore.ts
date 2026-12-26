import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { addDaysIso, createAppIngredient, daysUntil, expiryStatus, normalizeIngredientName, visualCategoryFor, compartmentFor } from '@/adapters/inventoryAdapter';
import { CATEGORY_MODELS, FALLBACK_MODEL } from '@/domain/FoodRegistry';
import { seedInventory } from '@/data/seedInventory';
import type { AppIngredient, AppCategory, NewIngredientInput, StorageZone } from '@/features/inventory/types';
import { currentWeekKey } from '@/features/planner/week';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Diet = 'vegetarian' | 'non-vegetarian' | 'eggetarian' | 'vegan';
export type Allergy = 'dairy' | 'nuts' | 'gluten' | 'seafood' | 'soy' | 'other';
export type Cuisine = 'indian' | 'south-indian' | 'north-indian' | 'continental' | 'asian' | 'other';
export type Appearance = 'system' | 'light' | 'dark';
export type UnitSystem = 'metric' | 'mixed';

export type Preferences = {
  diet: Diet | null;
  allergies: Allergy[];
  cuisines: Cuisine[];
  householdSize: number;
  units: UnitSystem;
  appearance: Appearance;
  notificationsEnabled: boolean;
};

export type ShoppingGroup = 'produce' | 'dairy' | 'meat' | 'grains' | 'other';

export type ShoppingItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  group: ShoppingGroup;
  checked: boolean;
  source: 'manual' | 'recipe' | 'planner';
  recipeIds?: string[];
  createdAt: string;
};

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export type PlannedMeal = { recipeId: string; servings?: number };

/** Key: `${weekKey}|${dayIndex}|${slot}` */
export type PlannerEntries = Record<string, PlannedMeal>;

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  kind: 'expiry' | 'shopping' | 'planner' | 'system';
  route?: string;
};

export type IngredientPatch = Partial<{
  name: string;
  appCategory: AppCategory;
  quantity: number;
  unit: string;
  zone: StorageZone;
  storageLocation: string;
  visual: AppIngredient['visual'];
  purchaseDate: string | undefined;
  expiryDate: string | undefined;
  notes: string | undefined;
}>;

type AppState = {
  onboarded: boolean;
  preferences: Preferences;
  inventory: AppIngredient[];
  favorites: string[];
  planner: PlannerEntries;
  shopping: ShoppingItem[];
  notifications: AppNotification[];

  setOnboarded: (value: boolean) => void;
  updatePreferences: (patch: Partial<Preferences>) => void;
  resetPreferences: () => void;

  addIngredient: (input: NewIngredientInput) => AppIngredient;
  updateIngredient: (id: string, patch: IngredientPatch) => void;
  removeIngredient: (id: string) => void;
  adjustQuantity: (id: string, delta: number) => void;

  toggleFavorite: (recipeId: string) => void;

  setMeal: (weekKey: string, day: number, slot: MealSlot, meal: PlannedMeal) => void;
  removeMeal: (weekKey: string, day: number, slot: MealSlot) => void;
  clearWeek: (weekKey: string) => void;

  addShoppingItems: (
    items: Array<{ name: string; quantity: number; unit: string; group?: ShoppingGroup; source?: ShoppingItem['source']; recipeIds?: string[] }>,
  ) => number;
  toggleShoppingItem: (id: string) => void;
  updateShoppingItem: (id: string, patch: Partial<Pick<ShoppingItem, 'name' | 'quantity' | 'unit' | 'group' | 'checked'>>) => void;
  removeShoppingItem: (id: string) => void;
  clearPurchased: () => void;
  clearShopping: () => void;

  addNotification: (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  resetAppData: () => void;
};

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

export const DEFAULT_PREFERENCES: Preferences = {
  diet: null,
  allergies: [],
  cuisines: [],
  householdSize: 2,
  units: 'metric',
  appearance: 'light',
  notificationsEnabled: true,
};

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function seedNotifications(): AppNotification[] {
  const now = new Date().toISOString();
  return [
    {
      id: uid('notif'),
      title: 'Use soon',
      body: 'Spinach and Milk are nearing their use-by dates. Plan a meal with them today.',
      createdAt: now,
      read: false,
      kind: 'expiry',
      route: '/use-soon',
    },
    {
      id: uid('notif'),
      title: 'Meal plan ready',
      body: 'You have meals planned for this week. Open the planner to adjust them.',
      createdAt: now,
      read: false,
      kind: 'planner',
      route: '/plan',
    },
    {
      id: uid('notif'),
      title: 'Shopping list',
      body: 'A few staples are missing from your shopping list.',
      createdAt: now,
      read: true,
      kind: 'shopping',
      route: '/shopping',
    },
  ];
}

function seedPlanner(): PlannerEntries {
  const week = currentWeekKey();
  return {
    [`${week}|0|breakfast`]: { recipeId: 'poha', servings: 2 },
    [`${week}|0|lunch`]: { recipeId: 'tomato-rice', servings: 2 },
    [`${week}|0|dinner`]: { recipeId: 'paneer-bhurji', servings: 2 },
    [`${week}|2|breakfast`]: { recipeId: 'masala-dosa', servings: 2 },
    [`${week}|2|dinner`]: { recipeId: 'mixed-vegetable-curry', servings: 2 },
    [`${week}|4|lunch`]: { recipeId: 'vegetable-pulao', servings: 2 },
  };
}

function seedShopping(): ShoppingItem[] {
  const now = new Date().toISOString();
  return [
    { id: uid('shop'), name: 'Milk', quantity: 1, unit: 'litre', group: 'dairy', checked: false, source: 'manual', createdAt: now },
    { id: uid('shop'), name: 'Coriander', quantity: 1, unit: 'packets', group: 'produce', checked: false, source: 'manual', createdAt: now },
    { id: uid('shop'), name: 'Garam masala', quantity: 1, unit: 'packets', group: 'other', checked: true, source: 'manual', createdAt: now },
  ];
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      onboarded: false,
      preferences: DEFAULT_PREFERENCES,
      inventory: seedInventory(),
      favorites: [],
      planner: seedPlanner(),
      shopping: seedShopping(),
      notifications: seedNotifications(),

      setOnboarded: (value) => set({ onboarded: value }),
      updatePreferences: (patch) => set((s) => ({ preferences: { ...s.preferences, ...patch } })),
      resetPreferences: () => set({ preferences: DEFAULT_PREFERENCES }),

      addIngredient: (input) => {
        const record = createAppIngredient(input);
        set((s) => ({ inventory: [record, ...s.inventory] }));
        return record;
      },

      updateIngredient: (id, patch) =>
        set((s) => ({
          inventory: s.inventory.map((item) => {
            if (item.id !== id) return item;
            if (patch.quantity !== undefined && (!Number.isFinite(patch.quantity) || patch.quantity <= 0)) {
              return item;
            }
            const next: AppIngredient = { ...item, ...patch, updatedAt: new Date().toISOString() };
            if (patch.appCategory || patch.name) {
              const visual = visualCategoryFor(next.appCategory, next.name);
              next.category = visual;
              next.visual = { ...next.visual, categoryModel: CATEGORY_MODELS[visual] };
            }
            if (patch.storageLocation && !patch.zone && !patch.appCategory) {
              next.zone = patch.storageLocation === 'freezer' ? 'freezer' : 'fridge';
            }
            if (patch.appCategory || patch.zone) {
              next.storageLocation = compartmentFor(next.zone, next.appCategory, next.name);
            }
            return next;
          }),
        })),

      removeIngredient: (id) => set((s) => ({ inventory: s.inventory.filter((i) => i.id !== id) })),

      adjustQuantity: (id, delta) => {
        if (!Number.isFinite(delta) || delta === 0) return;
        set((s) => ({
          inventory: s.inventory
            .map((i) => (i.id === id ? { ...i, quantity: Math.round((i.quantity + delta) * 100) / 100, updatedAt: new Date().toISOString() } : i))
            .filter((i) => i.quantity > 0.001),
        }));
      },

      toggleFavorite: (recipeId) =>
        set((s) => ({
          favorites: s.favorites.includes(recipeId) ? s.favorites.filter((f) => f !== recipeId) : [...s.favorites, recipeId],
        })),

      setMeal: (weekKey, day, slot, meal) => set((s) => ({ planner: { ...s.planner, [`${weekKey}|${day}|${slot}`]: meal } })),

      removeMeal: (weekKey, day, slot) =>
        set((s) => {
          const next = { ...s.planner };
          delete next[`${weekKey}|${day}|${slot}`];
          return { planner: next };
        }),

      clearWeek: (weekKey) =>
        set((s) => {
          const next: PlannerEntries = {};
          for (const [key, value] of Object.entries(s.planner)) {
            if (!key.startsWith(`${weekKey}|`)) next[key] = value;
          }
          return { planner: next };
        }),

      addShoppingItems: (items) => {
        let added = 0;
        set((s) => {
          const next = [...s.shopping];
          for (const incoming of items) {
            const cleanName = incoming.name.trim();
            if (!cleanName || !Number.isFinite(incoming.quantity) || incoming.quantity <= 0) continue;
            const key = normalizeIngredientName(cleanName);
            const existingIndex = next.findIndex(
              (i) => !i.checked && normalizeIngredientName(i.name) === key && i.unit === incoming.unit,
            );
            if (existingIndex >= 0) {
              const existing = next[existingIndex];
              next[existingIndex] = {
                ...existing,
                quantity: Math.round((existing.quantity + incoming.quantity) * 100) / 100,
                recipeIds: Array.from(new Set([...(existing.recipeIds ?? []), ...(incoming.recipeIds ?? [])])),
              };
            } else {
              next.push({
                id: uid('shop'),
                name: cleanName,
                quantity: Math.round(incoming.quantity * 100) / 100,
                unit: incoming.unit,
                group: incoming.group ?? 'other',
                checked: false,
                source: incoming.source ?? 'manual',
                recipeIds: incoming.recipeIds,
                createdAt: new Date().toISOString(),
              });
              added += 1;
            }
          }
          return { shopping: next };
        });
        return added;
      },

      toggleShoppingItem: (id) =>
        set((s) => ({ shopping: s.shopping.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)) })),

      updateShoppingItem: (id, patch) =>
        set((s) => ({ shopping: s.shopping.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),

      removeShoppingItem: (id) => set((s) => ({ shopping: s.shopping.filter((i) => i.id !== id) })),

      clearPurchased: () => set((s) => ({ shopping: s.shopping.filter((i) => !i.checked) })),

      clearShopping: () => set({ shopping: [] }),

      addNotification: (n) =>
        set((s) =>
          s.preferences.notificationsEnabled
            ? {
                notifications: [{ ...n, id: uid('notif'), createdAt: new Date().toISOString(), read: false }, ...s.notifications],
              }
            : s,
        ),

      markNotificationRead: (id) =>
        set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),

      markAllNotificationsRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),

      clearNotifications: () => set({ notifications: [] }),

      resetAppData: () => {
        set({
          onboarded: false,
          preferences: DEFAULT_PREFERENCES,
          inventory: seedInventory(),
          favorites: [],
          planner: seedPlanner(),
          shopping: seedShopping(),
          notifications: seedNotifications(),
        });
      },
    }),
    {
      name: 'wimf-app-store',
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      migrate: (persistedState: unknown, version: number) => {
        const state = (persistedState ?? {}) as Partial<AppState>;
        if (version < 2 && Array.isArray(state.inventory)) {
          const valid = state.inventory.filter(
            (item): item is AppIngredient => !!item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.storageLocation === 'string',
          );
          const remapped = valid.map((item) => {
            if (item.zone === 'fridge' && item.storageLocation === 'shelf-upper') {
              const target = compartmentFor(item.zone, item.appCategory, item.name);
              return target !== item.storageLocation ? { ...item, storageLocation: target } : item;
            }
            return item;
          });
          const hasFreezer = remapped.some((item) => item.zone === 'freezer');
          const hasRightDoorItem = remapped.some((item) => item.storageLocation.startsWith('door-rack-right-'));
          const extras: AppIngredient[] = [];
          if (remapped.length > 0 && !hasFreezer) {
            extras.push(
              createAppIngredient({ name: 'Frozen peas', appCategory: 'other', quantity: 500, unit: 'g', zone: 'freezer', purchaseDate: addDaysIso(-7), expiryDate: addDaysIso(90) }),
              createAppIngredient({ name: 'Ice cream', appCategory: 'other', quantity: 1, unit: 'tub', zone: 'freezer', purchaseDate: addDaysIso(-4), expiryDate: addDaysIso(60) }),
              createAppIngredient({ name: 'Frozen paratha', appCategory: 'bakery', quantity: 1, unit: 'packets', zone: 'freezer', purchaseDate: addDaysIso(-5), expiryDate: addDaysIso(45) }),
            );
          }
          if (remapped.length > 0 && !hasRightDoorItem) {
            extras.push(
              createAppIngredient({ name: 'Orange juice', appCategory: 'beverages', quantity: 1, unit: 'litre', zone: 'fridge', purchaseDate: addDaysIso(-1), expiryDate: addDaysIso(5) }),
              createAppIngredient({ name: 'Tomato ketchup', appCategory: 'beverages', quantity: 1, unit: 'bottles', zone: 'fridge', purchaseDate: addDaysIso(-10), expiryDate: addDaysIso(60) }),
            );
          }
          return { ...state, inventory: [...remapped, ...extras] };
        }
        return state;
      },
    },
  ),
);

// ---------------------------------------------------------------------------
// Convenience hooks / selectors
// ---------------------------------------------------------------------------

export function usePreferences(): Preferences {
  return useAppStore((s) => s.preferences);
}

/** Ingredients sorted by urgency: expired/urgent first, then soon, then fresh/undated. */
export function sortByUrgency(items: AppIngredient[]): AppIngredient[] {
  const rank = (item: AppIngredient): number => {
    const status = expiryStatus(daysUntil(item.expiryDate));
    switch (status) {
      case 'expired':
        return 0;
      case 'urgent':
        return 1;
      case 'soon':
        return 2;
      case 'fresh':
        return 3;
      default:
        return 4;
    }
  };
  return [...items].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

export function soonIngredients(items: AppIngredient[]): AppIngredient[] {
  return sortByUrgency(
    items.filter((i) => {
      const status = expiryStatus(daysUntil(i.expiryDate));
      return status === 'urgent' || status === 'soon' || status === 'expired';
    }),
  );
}

export function consumptionHint(item: AppIngredient): string {
  const days = daysUntil(item.expiryDate);
  if (days === null) return 'No use-by date';
  if (days < 0) return 'Past your date';
  if (days === 0) return 'Use today';
  return `${days} day${days === 1 ? '' : 's'} left`;
}

export { addDaysIso };
