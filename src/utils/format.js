// ---- Shop-wide pricing rules (keep in sync with OrderController.php) ----
export const KHR_PER_USD = 4100; // approximate exchange rate used for display only
export const FREE_SHIPPING_THRESHOLD_USD = 25;
export const SHIPPING_FEE_USD = 2.5;

export const getShippingUsd = (subtotalUsd) =>
  subtotalUsd >= FREE_SHIPPING_THRESHOLD_USD ? 0 : SHIPPING_FEE_USD;

/**
 * Format a USD amount in the selected display currency (USD or KHR).
 */
export const formatPrice = (priceUsd, currency) => {
  const usd = Number(priceUsd) || 0;
  if (currency === 'KHR') {
    const khr = Math.round(usd * KHR_PER_USD);
    return `${khr.toLocaleString('en-US')} ៛`;
  }
  return `$${usd.toFixed(2)}`;
};

/** Unique key for a cart line: the same product in another size/colour is a separate line. */
export const cartLineKey = (item) =>
  `${item.product.id}__${item.selectedSize ?? ''}__${item.selectedColor ?? ''}`;

export const getProductName = (product, lang) => {
  if (lang === 'km') return product.nameKm || product.name;
  return product.nameEn || product.name;
};
export const getProductDesc = (product, lang) => {
  if (lang === 'km') return product.descKm || product.description;
  return product.descEn || product.description;
};
export const getProductCategory = (product, lang) => {
  if (lang === 'km') return product.categoryKm || product.category;
  return product.categoryEn || product.category;
};
export const getCategoryName = (category, lang) => {
  if (lang === 'km') return category.nameKm || category.name;
  return category.nameEn || category.name;
};
export const getProductColors = (product, lang) => {
  if (lang === 'km') return product.colorsKm || product.colors || [];
  return product.colorsEn || product.colors || [];
};
