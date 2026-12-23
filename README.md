# What's in My Fridge?

**Waste Less. Save More. Cook Smarter.**

A mobile app for Indian households: a living kitchen inventory, recipe discovery
matched to what you actually have, a weekly meal planner and a shopping list -
plus the Milestone 3 3D refrigerator preview.

Built with Expo SDK 58, React Native, TypeScript and Expo Router.

## Run it

```bash
npm install
```

### In Expo Go (phone)

```bash
npx expo start
```

Then scan the QR code with **Expo Go** (Android) or the Camera app (iOS).

If Expo Go cannot open the project, check these in order:

1. **Expo Go version** - the app in the store must support SDK 58. Update
   Expo Go from the Play Store / App Store.
2. **Same network** - phone and computer must be on the same Wi-Fi. If your
   router isolates clients, use a tunnel instead:
   `npx expo start --tunnel`
3. **Windows firewall** - allow Node.js on private networks (port 8081), or use
   the tunnel option above.
4. **Stale cache** - restart with a clean cache: `npx expo start -c`
5. **Right directory** - run the command inside this project folder
   (where `package.json` lives).

### In the browser

```bash
npx expo start --web
```

### On a device build

```bash
npx expo run:android    # or run:ios on macOS
```

## The 3D fridge

The Milestone 3 preview is available inside the app at **My Fridge -> 3D button**.
Its internals are untouched; it is mounted through `src/app/fridge-3d.tsx`.

## Verification

```bash
npx tsc --noEmit      # typecheck
npm run verify:app   # pure-logic assertions (matching, merges, weeks, ...)
npx expo-doctor      # project health
npx expo export --platform android
```

## Honest demo notes

- Recipe photography is replaced by hand-drawn vector art (no licensed photos
  were available and image generation is not available in this environment).
- Scan recognition is a clearly-labelled simulation - no ML runs on device.
- Ratings, rupee prices and recipe data are illustrative.
- Expiry reminders reflect only the dates you enter; they are not food-safety
  advice.
- The 3D preview can only show what physically fits; the inventory list always
  keeps every item.
