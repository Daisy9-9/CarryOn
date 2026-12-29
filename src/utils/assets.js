// Resolves bundled images by file name so they work in dev AND in production builds.
const images = import.meta.glob('../assets/images/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** Bundled images that are not product pictures (kept out of the seller's image picker). */
const NON_PRODUCT_IMAGES = ['payment_qr.png'];

/** File names of all images bundled with the shop (for the seller's image picker). */
export const shopImageNames = Object.keys(images)
  .map((k) => k.split('/').pop())
  .filter((name) => !NON_PRODUCT_IMAGES.includes(name));

export const img = (fileName) => {
  if (!fileName) return '';
  // A full https:// link (set by the seller) is used as it is
  if (/^https:\/\//i.test(fileName)) return fileName;
  const base = fileName.split('/').pop() || fileName;
  const key = Object.keys(images).find((k) => k.endsWith('/' + base));
  return key ? images[key] : '';
};