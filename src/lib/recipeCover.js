/**
 * Shared helpers for resolving a recipe's cover photo.
 *
 * Used by every place that renders a recipe card / thumbnail so they
 * all consistently prefer the user's uploaded photo (honoring the
 * `cover_index` they marked as the thumbnail) and fall back to the
 * cuisine-based stock cover only when the recipe has no uploads.
 */

/**
 * @param {object} recipe       — the recipe document
 * @param {object} cuisineMap   — `{ Italian: 'https://…', Indian: '…', … }`
 * @param {string} fallback     — last-resort image URL
 * @returns {string}            — the cover image src for an <img>
 */
export function pickRecipeCover(recipe, cuisineMap, fallback) {
  const photos = Array.isArray(recipe?.photos) ? recipe.photos : [];
  if (photos.length > 0) {
    const idx = Math.max(
      0,
      Math.min(recipe?.cover_index ?? 0, photos.length - 1)
    );
    const picked = photos[idx];
    if (picked) return picked;
  }
  return (cuisineMap && cuisineMap[recipe?.cuisine]) || fallback;
}

/**
 * Reorder a recipe's photos so the user's chosen cover (`cover_index`)
 * is first. Used by RecipePhotoSlider so the first slide is always the
 * thumbnail the chef picked.
 *
 * @param {string[]} photos
 * @param {number} coverIdx
 * @returns {string[]}
 */
export function orderRecipePhotos(photos, coverIdx) {
  if (!Array.isArray(photos) || photos.length <= 1) return photos || [];
  const idx = Math.max(0, Math.min(coverIdx ?? 0, photos.length - 1));
  if (idx === 0) return photos;
  return [photos[idx], ...photos.slice(0, idx), ...photos.slice(idx + 1)];
}
