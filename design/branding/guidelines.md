# What's in My Fridge? - brand guide (one page)

The mark is a refrigerator: the door seam and the handle are true holes cut
out of a solid rounded silhouette. Warm, simple, organized - it reads as a
fridge at a glance and stays clean at favicon size.

## Clear space and minimum sizes

- Clear space on all sides: one handle-width (the handle height at the mark's
  scale). Nothing enters this zone.
- Minimum size: 24 px for the full mark, 16 px with the small-size cut
  (`mark-small.svg` - handle removed, seam thickened).
- Keep the mark's proportions: never stretch, squash or rotate it.

## Colour

| Token | Hex | Use |
|---|---|---|
| Forest | `#245C45` | Primary mark, app icon field |
| Sage | `#A9C7AD` | Secondary accents, backgrounds |
| Cream | `#F8F8F2` | Canvas |
| Accent | `#F2A65A` | Highlights, badges |
| Ink | `#252A27` | Wordmark on light surfaces |

Approved combinations:

- Forest mark on cream or white.
- White mark on forest (reversed) - used for the app icon.
- Black mark for one-colour printing.

Do not recolour the mark outside this palette, and never add gradients,
shadows or outlines.

## Typography

Wordmark: Manrope Bold, outlined to paths (`assets/brand/lockup-*.svg`).
Manrope is licensed under the SIL Open Font License; the app bundles it.

## Files

```
assets/brand/
  mark.svg, mark-black.svg, mark-white.svg, mark-small.svg
  lockup-horizontal.svg, lockup-horizontal-white.svg, lockup-horizontal-black.svg
  lockup-stacked.svg
  icon.png (1024)  adaptive-foreground.png  adaptive-monochrome.png
  favicon.png (64)  splash-icon.png (512)
design/branding/
  concept-sheet.svg/png  brand-board.svg/png
```

Regenerate everything from one geometry source:

```bash
node scripts/build-brand-assets.mjs
```

This also rewrites `src/components/brand/markPaths.ts`, which the in-app
`LogoMark` component uses - so the app, the icon and the favicon can never
drift apart.

## Misuse

- No text inside the mark, no leaf/food added inside the doors.
- No drop shadows, strokes, bevels or glow.
- Don't place the forest mark on a busy photo without a light backing shape.
- Don't use the wordmark alone below 18 px of cap height.
