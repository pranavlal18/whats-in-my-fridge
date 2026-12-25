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
- `c5b07c5` chore(app): establish app foundation and design tokens
- `8554da0` feat(app): navigation shell with onboarding and home dashboard
- `9f6ca8f` feat(inventory): implement fridge inventory and ingredient workflows
- `2be129f` feat(recipes): implement discovery, details and cooking mode
- `38f39fb` feat(planner): implement weekly meal planner and shopping list
- `bb1f1f5` feat(profile): implement notifications and settings
- (final verification and cleanup commits follow)

## Tests

- `npx tsc --noEmit` - clean after every stage.
- `npm run verify:app` - 43 pure-logic assertions (name normalization, expiry
  status, recipe matching, diet/allergy rules, shopping aggregation, planner
  weeks, notification times, catalogue integrity) - all passing.
- `npx expo-doctor` - 20/20 checks passed.
- `npx expo export --platform android` - succeeded twice, final bundle
  8.7 MB Hermes bytecode (`dist/`, ignored by git).
- No device testing was performed: no Android device or emulator is available
  in this environment. This is reported honestly rather than claimed.

## Known issues

- Recipe/food photography is replaced by hand-drawn vector plates (no
  licensed local photography was available, and image generation has no
  billing balance in this environment).
- Scan recognition is a clearly-labelled simulation; no ML model runs on device.
- Ratings, rupee prices and recipe data are illustrative demo content.
- The design mockup image was only supplied inline in chat; it cannot be
  visually inspected in this session, so the written design direction and
  the described style were followed.

## Post-review polish

- Hermes `process.emitWarning` shim moved from the unused `index.ts` entry
  into the Expo Router root layout (`src/polyfills/processWarning.ts`), so the
  3D stack no longer crashes when opened in Expo Go.
- Food artwork upgraded: `FoodPlate` hand-drawn SVG illustration (plate, food
  mound, pieces, garnish, steam) rendered deterministically per recipe inside
  every `FoodArt` card and hero.
- `README.md` added with Expo Go troubleshooting (SDK version, same network,
  firewall, tunnel, cache).

### Mockup alignment pass

1. Settings restyled as grouped icon rows with value + chevron and bottom-sheet editors.
2. Home dashboard: light My Fridge card with icon, chevron and Add Ingredient / Scan / 3D actions.
3. Use Soon: Use First / Use Soon / Recently Added tabs with counts.
4. Recipe detail: Ingredients / Steps / Tips tabs with the servings stepper.
5. Meal planner: Add Meal row and bottom Generate Shopping List CTA.
6. Shopping list: total/purchased/remaining summary tiles and estimate banner.
7. Onboarding: hero + bottom-sheet welcome layout with dots and radio diet rows.

Note: the mockup image itself could only be supplied inline in chat (not
readable as a file in this session), so these alignments follow the written
descriptions of its screens.

### Brand

- Logo: a refrigerator mark whose door seam and handle are true holes
  (concept A, chosen by the product owner).
- Full kit in `assets/brand/`: colour/black/white marks, small-size cut,
  horizontal and stacked lockups with the outlined Manrope wordmark,
  1024 app icon, Android adaptive foreground + monochrome layers, 64 px
  favicon and a 512 splash mark.
- `design/branding/`: concept sheet, brand board and one-page guidelines.
- `scripts/build-brand-assets.mjs` regenerates every asset - including the
  in-app `markPaths.ts` - from a single geometry source.
- App config now points at the new icon set.

### 3D integration and polish

- Synced the newer refrigerator work from the original worktree into the app
  (17 files, including `FoodLabel` and `BitmapFont`) and pushed it to `main`.
- Connected `/fridge-3d` to the real Zustand inventory: fridge/freezer records
  are adapted to the domain layer; pantry items stay in the main inventory and
  are counted in a scene notice rather than drawn inside the fridge.
- Consumer mode hides demo scenarios and the animation-debug panel, uses the
  app palette, and writes remove/move/visual changes back to the app store.
- Added camera inspections for shelves and doors in addition to freezer and
  vegetable drawer, including item strips for the inspected compartments.
- Added a scene notice for render-budget summaries, engine overflow, and
  pantry exclusions.
- Added cheap fake contact shadows under food items, a hemisphere fill light,
  forest-green selection highlighting, and adaptive DPR for larger screens.
- Fixed double application of quantity display scale in the visual resolver /
  placement volume path.
- Device safety: native expo-gl context creation segfaults on OnePlus Nord 5
  (bare GLView probe exits even with measured size and MSAA off), which JS
  cannot catch. OnePlus Android devices therefore use a WebView-hosted
  three.js renderer (`webview/fridgeScene.ts`, bundled to
  `assets/webview/fridge.html`) mirroring the same fridge, pivots, foods, and
  labels; other devices keep the native renderer behind a staged GL probe and
  a crash-loop guard that falls back to the inventory list.

Verification after the polish: `npx tsc --noEmit` clean;
`npm run verify:app` 43/43; `npm run verify:fridge` passed;
domain verification passed for scenarios A–D. No Expo build/export was run.

### App logic and placeholder pass

- Strict calendar-date validation (`isValidDateString`, `datesOutOfOrder`) in
  Add Ingredient and the ingredient detail sheet.
- Scan saves now use each guessed category's default storage zone instead of
  always using the fridge.
- Recipe matching is quantity-aware for convertible mass/volume/count units
  (for example g↔kg, ml↔litre↔tsp/tbsp/cup, pieces); incompatible units fall
  back to presence.
- Preferred cuisines now influence recommendation ranking and planner sorting.
- Household size now sets default servings for new planner assignments and
  recipe details.
- Planner picker now respects diet/allergies through the shared filter.
- Recipe details show optional ingredients separately from required missing items.
- Notifications toggle now suppresses new in-app notifications, hides the Home
  unread badge, and shows a paused banner in the notification centre.
- Removed the unused `Placeholder` screen component and the unused planner
  `RecipeCard` import.
- Recipe imagery is image-ready: `Recipe.image` (local bundled asset) is
  rendered by `FoodArt` in cards/details and planner thumbnails when present;
  the hand-drawn `FoodPlate` remains the fallback until licensed photos are
  added (see `assets/food/README.md`). No remote/hotlinked images were added.

Verification after this pass: `npx tsc --noEmit` clean;
`npm run verify:app` 55/55; `npx expo-doctor` 20/20. No Expo build/export
was run and no physical-device test was performed.

## Next steps

All planned stages (A-F) are complete. Remaining optional polish:

- Real device smoke test on Android/iOS when hardware is available.
- Replace designed food art with licensed photography.
- Wire the app inventory into the 3D preview once its protected API allows
  external records (not changed in this branch by design).
