# What's in My Fridge?

<div align="center">
  <img src="assets/brand/icon.png" alt="What's in My Fridge? app icon" width="128" />
</div>

<p align="center">
  <strong>Waste Less. Save More. Cook Smarter.</strong>
</p>

<p align="center">
  A mobile kitchen companion that helps you track what is in your fridge, pantry and freezer,
  discover recipes from ingredients you already have, reduce food waste, plan meals for the week,
  and build a smarter shopping list.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-SDK%2058-245C45?style=for-the-badge" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88.2-245C45?style=for-the-badge" alt="React Native 0.88.2" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-245C45?style=for-the-badge" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/Platform-Android%20%7C%20iOS%20%7C%20Web-245C45?style=for-the-badge" alt="Android, iOS and Web" />
</p>

---

## Overview

**What's in My Fridge?** is a complete mobile-application prototype designed around one idea:

> **The inventory is the source of truth.**

Every ingredient is kept as a complete record, even if it cannot physically fit in the 3D refrigerator. The app combines a polished consumer experience with the existing Milestone 3 3D refrigerator prototype, giving users both a practical inventory list and an interactive 3D view.

The experience is designed especially for students, working professionals, families, shared households, budget-conscious users, fitness-conscious users, and Indian households.

---

## Features

### Home dashboard

- Time-aware greeting
- Notification and profile shortcuts
- My Fridge summary with total ingredients and items needing attention
- Quick actions for adding ingredients, scanning, and opening the 3D fridge
- Personalized **“You can cook today”** recipe recommendations
- Match percentages and missing-ingredient counts
- Quick-meal suggestions
- Use Soon preview
- Weekly meal-plan preview
- Shopping-list summary

### My Fridge inventory

- Complete fridge, freezer, and pantry inventory
- Search by ingredient name
- Storage-location filters: **All, Fridge, Freezer, Pantry**
- Category filters for vegetables, fruits, dairy, meat, seafood, grains, spices, bakery, beverages, leftovers, and more
- List and grid views
- Quantity and unit display
- Expiry/use-by reminders based on user-entered dates
- Quantity steppers directly on inventory rows
- Ingredient detail sheet for editing quantity, category, and dates
- Every inventory item remains visible, including overflow from the 3D scene

### Add and scan ingredients

- Polished add-ingredient form with:
  - Ingredient name
  - Category
  - Quantity and unit
  - Fridge/freezer/pantry storage location
  - Purchase date
  - Expiry/use-by date
  - Optional notes
- Ingredient suggestions and category guessing
- Input validation and keyboard-aware layout
- Camera capture and gallery import on the scan screen
- Clearly labelled simulated recognition results
- Fully editable review step before saving detected ingredients

> **Note:** Scan recognition is currently a labelled demonstration flow. No on-device ML recognition is claimed.

### Recipes

- Fifteen-recipe local demonstration catalogue
- Indian and international recipes
- Search by recipe or ingredient
- Filters for cuisine, diet, cooking time, difficulty, and meal type
- **Cook with What You Have** featured section
- Collections such as:
  - All ingredients available
  - Almost there
  - Use soon ingredients
  - Quick meals
  - Breakfast, lunch, dinner, and snacks
  - Indian recipes
  - Healthy meals
- Recipe matching based on the current inventory, including quantity checks for convertible mass/volume/count units
- Available, missing, and optional ingredient sections
- Serving-size adjustment with proportional quantity scaling; new recipes default to household size
- Favourite recipes
- Add missing ingredients directly to the shopping list
- Step-by-step cooking mode with tips, progress, previous/next navigation, and step indicators
- Dietary preferences, allergies, and preferred cuisines are respected by recommendations

### Meal planner

- Seven-day planner starting on Monday
- Breakfast, lunch, dinner, and snacks slots
- Previous/next week navigation
- Assign, replace, view, and remove meals
- Recipe picker with inventory match badges, filtered by diet/allergies and sorted by preferred cuisines
- New assignments use the configured household size as servings
- Clear-week action with confirmation
- **Generate Shopping List** action that gathers missing ingredients and merges duplicates

### Shopping list

- Grouped checklist:
  - Vegetables and fruits
  - Dairy
  - Meat and seafood
  - Grains and staples
  - Other
- Manual add, edit, delete, check/uncheck, and quantity changes
- Clear purchased items or the entire list
- Total, purchased, and remaining counts
- Progress indicator
- Clearly labelled demo rupee estimate

### Use Soon

- **Use It Before You Lose It** experience
- Tabs for:
  - Use First
  - Use Soon
  - Recently Added
- Ingredient dates, quantities, and priority badges
- Mark items as consumed
- Update quantities or dates
- Rescue recipes based on ingredients approaching their user-entered dates

> Expiry reminders are based only on dates entered by the user. They are not food-safety judgments.

### Notifications and settings

- Notification centre with read/unread states
- All/unread filtering
- Mark all as read
- Clear notifications
- Tap-through navigation to related content
- Dietary preferences
- Allergy selections
- Preferred cuisines
- Household size
- Metric/mixed units
- System, light, and dark appearance
- Notification toggle (pauses new in-app notifications and hides the Home unread badge)
- JSON backup through the native share sheet
- Confirmed app-data reset

### 3D refrigerator

- Interactive 3D fridge at `/fridge-3d`, populated from the app's real fridge/freezer inventory
- Built with React Three Fiber and Three.js
- Items are placed using the existing deterministic placement engine
- Camera inspections for shelves, doors, freezer, and vegetable drawer
- Fake contact shadows ground each food item without enabling expensive shadow maps
- Overflow, render-budget summaries, and pantry exclusions are surfaced in a scene notice instead of disappearing silently
- Pantry items remain in the main inventory list; they are not drawn inside the refrigerator
- On OnePlus Android devices where native expo-gl crashes during context creation, the same scene is rendered with three.js inside a WebView instead
- Lazy loading keeps the standard inventory experience independent of the 3D layer

---

## Tech stack

| Area | Technology |
|---|---|
| Framework | Expo SDK 58 |
| Runtime | React 19.3 / React Native 0.88.2 |
| Language | TypeScript |
| Routing | Expo Router |
| State | Zustand |
| Persistence | AsyncStorage |
| 3D | Three.js, React Three Fiber, drei |
| Icons | Lucide |
| Typography | Manrope and Inter |
| Styling | React Native StyleSheet with design tokens |

---

## Getting started

### Prerequisites

- Node.js LTS
- npm
- Expo Go for testing on a physical phone, or an Android/iOS emulator/simulator

### Install dependencies

```bash
git clone https://github.com/pranavlal18/whats-in-my-fridge.git
cd whats-in-my-fridge
npm install
```

The project uses a postinstall script to patch React Three Fiber’s MSAA handling for the native bundle.

### Run with Expo Go

```bash
npx expo start
```

Then scan the terminal QR code with:

- **Expo Go** on Android
- The **Camera app** on iOS

### Run on the web

```bash
npm run web
```

### Run with platform shortcuts

```bash
npm run android
npm run ios
```

### Run a native development build

```bash
npx expo run:android
npx expo run:ios
```

> iOS native builds require macOS with Xcode.

---

## Expo Go troubleshooting

<details>
<summary><strong>Expo Go cannot connect or the first bundle appears stuck</strong></summary>

The first Android bundle can take several minutes because the 3D stack pulls in thousands of modules. The progress bar may remain near 99% while the final large modules finish transforming. Let the first bundle complete; later reloads use Metro’s cache and load much faster.

If problems continue:

1. Update Expo Go so it supports Expo SDK 58.
2. Keep the phone and computer on the same Wi-Fi network.
3. If the router isolates connected clients, use a tunnel:

   ```bash
   npx expo start --tunnel
   ```

4. On Windows, allow Node.js through the firewall on private networks.
5. Restart Metro with a clean cache only when necessary:

   ```bash
   npx expo start --clear
   ```

6. If bundling takes more than 15 minutes:

   ```bash
   npx expo start --max-workers 4
   ```

7. Increase Node’s memory limit before starting:

   ```powershell
   $env:NODE_OPTIONS = "--max-old-space-size=8192"
   ```

8. Exclude the project from antivirus real-time scanning.
9. Avoid running the project from a OneDrive-synced folder, which can interfere with Metro’s file watching on Windows.

</details>

<details>
<summary><strong>Expo Go shows “JSBigFileString::fromPath - Could not open file”</strong></summary>

This usually means Expo Go’s downloaded bundle cache is incomplete or corrupted, often after an interrupted first load.

1. Wait until Metro reports that bundling is complete.
2. Tap **RELOAD** on the Expo Go error screen.
3. If the error remains, clear Expo Go’s cache from Android Settings:
   **Apps → Expo Go → Storage & cache → Clear cache**.
4. Make sure the phone has free storage space.
5. Disable any VPN on the phone and reconnect to the same Wi-Fi as the computer.
6. Reinstall Expo Go only if the cached error persists.

</details>

---

## Available scripts

| Command | Description |
|---|---|
| `npm run start` | Start the Expo development server |
| `npm run android` | Start Expo for Android |
| `npm run ios` | Start Expo for iOS |
| `npm run web` | Start the web version |
| `npm run verify:app` | Run 55 pure-logic application assertions |
| `npm run verify:fridge` | Run the refrigerator verification script |
| `npm run prepare:asset` | Prepare the fridge 3D asset |
| `node scripts/build-brand-assets.mjs` | Regenerate logo, icon, favicon, and brand-board assets |

---

## Project structure

```text
.
├── assets/
│   ├── 3d/fridge/              # Refrigerator GLTF assets
│   └── brand/                  # Logo, app icons, favicon, and lockups
├── design/branding/            # Brand board, concept sheet, and guidelines
├── docs/
│   └── app-development-log.md  # Development history and verification notes
├── scripts/                    # Verification, asset, and brand-generation scripts
├── src/
│   ├── adapters/               # App-to-domain inventory adapter
│   ├── app/                    # Expo Router routes
│   │   ├── (tabs)/             # Home, Fridge, Recipes, Plan, Shopping
│   │   ├── ingredient/         # Add and scan ingredient flows
│   │   ├── recipe/             # Recipe details and cooking mode
│   │   ├── fridge-3d.tsx       # App-inventory entry point for the 3D fridge
│   │   ├── notifications.tsx
│   │   ├── onboarding.tsx
│   │   ├── settings.tsx
│   │   └── use-soon.tsx
│   ├── components/
│   │   ├── brand/              # Generated logo geometry and LogoMark
│   │   ├── cards/              # Food artwork components
│   │   ├── food/               # Existing 3D food components
│   │   ├── fridge/             # Existing 3D refrigerator components
│   │   ├── inventory/          # Existing inventory presentation components
│   │   ├── navigation/         # Custom floating tab bar
│   │   └── ui/                 # Shared design-system components
│   ├── data/                   # Demo inventory and recipe catalogue
│   ├── domain/                 # Existing serializable inventory/placement domain
│   ├── features/               # Feature-oriented app logic and components
│   ├── polyfills/              # Hermes compatibility shims
│   ├── screens/                # Existing 3D preview screen
│   ├── store/                  # Zustand store and AsyncStorage persistence
│   └── theme/                  # Colours, spacing, typography, and dark palette
├── app.json
├── metro.config.js
├── package.json
└── tsconfig.json
```

---

## Architecture notes

### Inventory as the source of truth

The application store keeps complete, serializable ingredient records. The 3D layer receives an adapter view of that data and computes placements, but it never becomes the inventory database.

This means:

- Items that do not fit in the 3D refrigerator are never lost.
- Pantry and freezer items remain visible in the normal inventory experience.
- Quantities, dates, and categories can be edited independently of the 3D scene.
- No Three.js objects are stored in persisted application data.

### Local persistence

The following data is stored locally with AsyncStorage through Zustand:

- Inventory
- Onboarding completion
- Dietary and household preferences
- Favourite recipes
- Weekly meal plans
- Shopping list
- Notification read states

No backend or account is required for the current prototype.

### Protected 3D implementation

The existing refrigerator implementation remains in its original locations:

```text
src/components/fridge/
src/components/food/
src/domain/
assets/3d/fridge/
src/screens/Fridge3DPreviewScreen.tsx
```

The mobile app route supplies real fridge/freezer records to the existing scene. The standalone preview screen still defaults to demo scenarios when no records are supplied, and demo scenarios/debug controls are hidden in consumer mode. Geometry, food models, placement engine, and inventory domain remain in their original locations.

---

## Brand assets

The app logo is a clean refrigerator mark whose door seam and handle are true negative-space holes.

The complete brand kit includes:

- Primary, black, white, and small-size marks
- Horizontal and stacked lockups
- Outlined Manrope wordmark
- 1024 × 1024 app icon
- Android adaptive foreground and monochrome layers
- Favicon
- Splash-screen mark
- Brand board and one-page usage guide

Regenerate all brand assets from the single geometry source:

```bash
node scripts/build-brand-assets.mjs
```

See [`design/branding/guidelines.md`](design/branding/guidelines.md) for clear-space, sizing, colour, and misuse rules.

---

## Verification

Run the main quality checks with:

```bash
npx tsc --noEmit
npm run verify:app
npx expo-doctor
```

The current verification status includes:

- TypeScript check passing
- 55/55 pure-logic application assertions passing
- Expo Doctor reporting 20/20 checks passing
- Android bundle export exercised successfully during development
- iOS bundle export exercised successfully during development

Build output is intentionally excluded from Git through `.gitignore`.

---

## Demo limitations

This repository is a working local prototype designed for exploration without a backend:

- Recipe ratings, prices, and catalogue data are illustrative demo data.
- Recipe cards/details are image-ready: a local licensed `Recipe.image` asset is used when supplied; until photos are bundled, the designed hand-drawn vector plate artwork is the fallback (see `assets/food/README.md`).
- Ingredient scanning uses a clearly labelled simulated recognition flow with category-based default storage zones.
- Expiry reminders use only user-entered dates and are not food-safety guidance.
- The 3D scene can display only items that physically fit; the inventory list always retains the complete record.

---

## Contributing

Contributions are welcome.

1. Create a feature branch.
2. Keep changes focused and consistent with the existing architecture.
3. Run the TypeScript and application verification checks.
4. Commit with a clear, conventional message.
5. Open a pull request describing the change and how it was tested.

---

## License

This project is available under the MIT License. See [`LICENSE`](LICENSE) for details.
