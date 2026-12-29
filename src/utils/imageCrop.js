// How a product photo sits inside the ProductCard image frame.
// Saved per product by the seller (products.image_crop) as { fit, positionX, positionY, zoom }.

/** The card's image frame ratio. The seller's preview box uses the same class. */
export const CARD_IMAGE_ASPECT = 'aspect-[4/3]';

/** Soft studio backdrop shown around the photo in "Fit whole product" mode. */
export const STUDIO_BACKDROP = '#EAE4DC';

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 1.5;

export const DEFAULT_CROP = Object.freeze({ fit: 'cover', positionX: 50, positionY: 50, zoom: 1 });

const clamp = (value, min, max, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Any saved value (or nothing) -> a complete, safe crop object. */
export const normalizeCrop = (raw) => ({
  fit: raw?.fit === 'contain' ? 'contain' : 'cover',
  positionX: clamp(raw?.positionX, 0, 100, DEFAULT_CROP.positionX),
  positionY: clamp(raw?.positionY, 0, 100, DEFAULT_CROP.positionY),
  zoom: clamp(raw?.zoom, ZOOM_MIN, ZOOM_MAX, DEFAULT_CROP.zoom),
});

/**
 * Inline style for the <img>. The zoom lives in a CSS variable so the card's
 * hover zoom can grow from the seller's zoom level (see CROP_IMG_CLASS).
 * Zoom grows from the focal point, so a re-centred strap stays in view.
 */
export const cropImgStyle = (raw) => {
  const c = normalizeCrop(raw);
  const position = `${c.positionX}% ${c.positionY}%`;
  return {
    objectFit: c.fit,
    objectPosition: position,
    transformOrigin: position,
    '--crop-zoom': c.zoom,
  };
};

/** Base zoom from the seller, plus a gentle 5% extra on card hover. */
export const CROP_IMG_CLASS =
  'w-full h-full [transform:scale(var(--crop-zoom,1))] group-hover:[transform:scale(calc(var(--crop-zoom,1)*1.05))] transition-transform duration-700 ease-out';
