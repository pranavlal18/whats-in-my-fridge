# App Development Log - What's in My Fridge?

Branch: `feature/app-experience` (linked worktree `whats-in-my-fridge-app`)
Baseline: `c94c671` chore(fridge): checkpoint milestones 1-3

## Design reference

- `design-reference/whats-in-my-fridge-mockup.png` was **not present** in the workspace.
  The written visual direction in the brief was followed instead. This is noted
  honestly rather than claiming the mockup was inspected.

## Ground rules

- Protected folders are read-only: `src/components/fridge/`, `src/components/food/`,
  `src/domain/`, `assets/3d/fridge/`, `src/screens/Fridge3DPreviewScreen.tsx`.
- The 3D preview is routed at `/fridge-3d` unchanged.
- Inventory is the source of truth; the app store keeps full records even when the
  3D refrigerator cannot place an item.

## Completed features

### Stage A - foundation

- Expo Router entry (`expo-router/entry`), scheme `whatsinmyfridge`, routes in `src/app/`.
- Design tokens: forest/sage/off-white/orange palette, dark appearance variant,
  spacing scale, Manrope + Inter typography.
- Shared UI kit: Screen, ScrollScreen, Card, Button, Chip, IconButton, Badge,
  SectionHeader, TextField, Stepper, ProgressBar, EmptyState, Sheet,
  SegmentedControl, Checkbox, SearchBar, Divider.
- App-facing domain adapter (`src/adapters/inventoryAdapter.ts`) bridging
  `AppIngredient` and the protected `IngredientRecord` domain.
- Zustand store with AsyncStorage persistence (inventory, preferences, favorites,
  planner, shopping list, notifications, onboarding flag).
- Recipe catalogue (15 Indian/international recipes) + pure matching engine
  (diet/allergy aware).
- Indian household seed inventory and shopping helpers.
- Five-tab navigation: Home, Fridge, Recipes, Plan, Shopping.

### Stage B - onboarding and home

- Two-step onboarding: branded welcome hero, then diet/allergy/cuisine preferences
  (all optional, persisted through the store).
- Home dashboard: greeting header, notification/settings shortcuts, My Fridge
  summary card (counts, quick add, scan, 3D fridge), "You can cook today"
  recommendations with match percentages, quick bites, Use Soon rail, weekly
  plan preview and shopping summary.

### Stage C - inventory and ingredient workflows

- My Fridge screen: search, storage filters (fridge/freezer/pantry), category
  chips, list/grid toggle, expiry banner, per-row quantity steppers and an
  app-owned detail sheet (quantity, category, date, removal).
- Add Ingredient form: suggestions with category guessing, category/unit/storage
  pickers, dates with quick options, validation, save to inventory.
- Scan Ingredient: camera capture or gallery import, clearly-labelled
  simulated recognition, fully editable review list before saving.
- Use Soon: "Use It Before You Lose It" with use-first/use-soon grouping,
  consumed/quantity/edit actions and rescue recipes.

### Stage D - recipes

- Discover screen: search, diet chips, filter sheet (cuisine, time,
  difficulty, meal, cookable-only), "Cook with what you have" featured rail and
  ten curated collections; respects diet preferences and allergies.
- Recipe details: hero art, demo ratings clearly labelled, stats, serving-size
  scaling with proportional ingredient quantities, available vs need-to-buy
  split, favourite toggle, add-missing-to-shopping action.
- Cooking mode: step-by-step cards with progress, tips, dots and prev/next.

### Stage E - planning and shopping

- Weekly meal planner: week navigation, day selector, four meal slots
  (breakfast/lunch/dinner/snacks), assign/replace/remove meals through a recipe
  picker, clear week, and one-tap shopping list generation that aggregates
  missing ingredients and merges duplicates.
- Shopping list: grouped checklist (produce, dairy, meat, grains, other),
  manual add, edit sheet (name/quantity/unit/group), check/uncheck, delete,
  clear purchased or all, progress bar and a clearly-labelled demo rupee estimate.

### Stage F - notifications and settings

- Notification centre: all/unread filter, kind icons, read state, mark-all-read,
  clear, relative timestamps, tap-through to related screens.
- Profile & settings: household size, diet/allergy/cuisine editors, unit system,
  appearance (system/light/dark with a real dark palette), notification toggle,
  JSON backup via the native share sheet and a confirmed full reset.

## Current branch and commits

- Branch: `feature/app-experience`
- Commits: (filled in as stages land)

## Tests

- `npx tsc --noEmit` - clean (Stage A)
- `npx expo export --platform android` - pending Stage A result
- No device testing was performed (no Android device available in this environment).

## Known issues

- Recipe/food photography is replaced by designed vector art fallbacks (no
  licensed local photography was available).

## Next steps

- Stage B: onboarding, food preferences, home dashboard.
- Stage C: inventory, add/scan ingredient, use-soon.
- Stage D: recipe discovery, details, cooking mode.
- Stage E: meal planner, shopping list.
- Stage F: notifications, profile/settings.
- Stage G: UX audit, functional verification, Android bundling, final cleanup.
