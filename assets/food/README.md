# Recipe photos

The app is image-ready, but it does not currently bundle licensed recipe photography.

`FoodArt` renders a local `Recipe.image` when one is supplied; otherwise it falls back to the
hand-drawn `FoodPlate` vector artwork. Recipe cards use the image as a cover, recipe details use
it as the hero, and the meal planner reuses it for slot/picker thumbnails.

## Adding photos

1. Add a licensed image for each recipe, for example:
   - `assets/food/paneer-bhurji.jpg`
   - `assets/food/masala-dosa.jpg`
2. Prefer compressed JPG/WebP files (roughly 800–1200px wide) to keep the app bundle small.
3. Import the asset in `src/data/recipes.ts` and set `image` on the matching recipe.
4. Keep the vector fallback for any recipe without a photo.

Do not hotlink random remote images. Only bundle photos whose licence permits app distribution.
