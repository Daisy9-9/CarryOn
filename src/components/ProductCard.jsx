import React, { useState } from 'react';
import { Heart, Eye, ShoppingBag, Zap, Check } from 'lucide-react';
import { translations } from '../i18n/translations';
import { formatPrice, getProductName, getProductColors } from '../utils/format';
import { swatchHex } from '../utils/swatch';
import { CARD_IMAGE_ASPECT, STUDIO_BACKDROP, CROP_IMG_CLASS, cropImgStyle, normalizeCrop } from '../utils/imageCrop';

const MAX_SWATCHES = 3;

/**
 * Product card used by the home page grid and the shop catalog.
 * The chosen colour goes into the cart line (Add to cart) or straight to
 * checkout (Buy now). Prices and the KHQR total come from the cart, as before.
 */
export const ProductCard = ({
  product,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  lang,
  currency,
  theme = 'light',
}) => {
  const t = translations[lang];
  const dark = theme === 'dark';
  const [colorIndex, setColorIndex] = useState(0);

  const name = getProductName(product, lang);
  // The cart stores the base (English) colour name so it matches across languages
  const baseColors = product.colors || [];
  const colorLabels = getProductColors(product, lang);
  const selectedColor = baseColors[colorIndex];
  // A photo per colour, when the product has one ({ "Onyx Black": url, ... })
  const image = (selectedColor && product.colorImages?.[selectedColor]) || product.image;
  // The seller's framing for this photo (fit, focal point, zoom); defaults when none was saved
  const crop = normalizeCrop(product.imageCrop);

  const soldOut = product.inStock === false || product.stock === 0;
  const stockText = soldOut
    ? t.featuredSection.soldOut
    : typeof product.stock === 'number'
      ? t.featuredSection.inStockCount.replace('{n}', product.stock)
      : t.pdp.inStock;

  const iconBtn = `tap-44 w-7 h-7 rounded-full shadow-xs flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-90 cursor-pointer ${
    dark ? 'bg-[#2A2020] text-[#D8CECA] hover:text-[#E49E9E]' : 'bg-white/95 text-[#6F6058] hover:text-[#9E5353]'
  }`;

  return (
    <div
      className={`@container group rounded-xl overflow-hidden border shadow-xs flex flex-col transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
        dark ? 'bg-[#221919] border-[#382828] hover:border-[#5C3F3F]' : 'bg-white border-[#EAE2DC] hover:border-[#D8C7BC]'
      }`}
    >
      {/* Photo frame: the seller sets fit, focal point and zoom (product.imageCrop) */}
      <div
        className={`relative ${CARD_IMAGE_ASPECT} overflow-hidden isolate ${dark ? 'bg-[#1C1414]' : 'bg-[#F5F1EC]'}`}
        style={crop.fit === 'contain' && !dark ? { backgroundColor: STUDIO_BACKDROP } : undefined}
      >
        <button
          onClick={() => onSelectProduct(product)}
          aria-label={name}
          className="absolute inset-0 w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7A5A4A]"
        >
          <img
            key={image}
            src={image}
            alt={name}
            loading="lazy"
            className={CROP_IMG_CLASS}
            style={cropImgStyle(crop)}
          />
        </button>

        {product.discountPercent > 0 && (
          <span className="absolute top-2 left-2 z-10 bg-red-600 text-white text-[10px] @min-[16rem]:text-[11px] font-semibold px-1.5 py-0.5 leading-none rounded-full shadow-xs pointer-events-none">
            -{product.discountPercent}%
          </span>
        )}

        <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
          <button
            onClick={() => onToggleWishlist(product.id)}
            aria-label="Wishlist"
            aria-pressed={isWishlisted}
            className={iconBtn}
          >
            <Heart
              className={`w-3.5 h-3.5 ${isWishlisted ? 'text-[#9E5353] fill-[#9E5353]' : 'stroke-[1.8]'}`}
            />
          </button>
          <button
            onClick={() => onSelectProduct(product)}
            aria-label="Quick View"
            title={t.featuredSection.quickView}
            className={iconBtn}
          >
            <Eye className="w-3.5 h-3.5 stroke-[1.8]" />
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="p-3 flex-1 flex flex-col gap-2">
        <h3
          onClick={() => onSelectProduct(product)}
          title={name}
          className={`font-serif text-sm font-semibold leading-snug truncate whitespace-nowrap cursor-pointer transition-colors ${
            dark ? 'text-white hover:text-[#E49E9E]' : 'text-[#2B2323] hover:text-[#A35C5C]'
          }`}
        >
          {name}
        </h3>

        <p
          className={`-mt-1 flex items-center gap-1 text-xs font-medium whitespace-nowrap ${
            soldOut ? (dark ? 'text-[#F0A8A8]' : 'text-[#8A3B3B]') : dark ? 'text-[#8FD19E]' : 'text-green-700'
          }`}
        >
          {!soldOut && <Check className="w-3 h-3 shrink-0 stroke-[3]" />}
          {stockText}
        </p>

        {/* Price + colour swatches */}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className={`text-[15px] font-bold tracking-tight ${dark ? 'text-[#F2E9E4]' : 'text-[#4A3428]'}`}>
              {formatPrice(product.priceUsd, currency)}
            </span>
            {product.originalPriceUsd > product.priceUsd && (
              <span className="text-[11px] text-[#8C7E77] line-through">
                {formatPrice(product.originalPriceUsd, currency)}
              </span>
            )}
          </div>

          {baseColors.length > 0 && (
            <div role="radiogroup" aria-label={t.featuredSection.color} className="flex items-center gap-1.5 shrink-0">
              {baseColors.slice(0, MAX_SWATCHES).map((c, i) => {
                const active = i === colorIndex;
                return (
                  <button
                    key={c}
                    role="radio"
                    aria-checked={active}
                    aria-label={colorLabels[i] || c}
                    title={colorLabels[i] || c}
                    onClick={() => setColorIndex(i)}
                    className={`tap-44 w-4 h-4 sm:w-3.5 sm:h-3.5 rounded-full shrink-0 cursor-pointer transition ${
                      active
                        ? `ring-[1.5px] ring-offset-[1.5px] ${dark ? 'ring-[#F2E9E4] ring-offset-[#221919]' : 'ring-[#4A3428] ring-offset-white'}`
                        : `ring-1 ${dark ? 'ring-white/20' : 'ring-black/15'} hover:scale-110`
                    }`}
                    style={{ backgroundColor: swatchHex(c) }}
                  />
                );
              })}
              {baseColors.length > MAX_SWATCHES && (
                <button
                  onClick={() => onSelectProduct(product)}
                  className="tap-44 text-[10px] sm:text-[11px] font-semibold text-[#8C7E77] hover:text-[#A35C5C] cursor-pointer"
                >
                  +{baseColors.length - MAX_SWATCHES}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Add to cart + Buy now */}
        <div className="mt-auto pt-0.5 grid grid-cols-[2.75rem_1fr] @min-[12.5rem]:grid-cols-2 gap-1.5">
          <button
            onClick={() => onAddToCart(product, selectedColor)}
            disabled={soldOut}
            aria-label={t.featuredSection.addToCart}
            title={t.featuredSection.addToCart}
            className={`h-11 sm:h-9 flex items-center justify-center gap-1.5 px-1.5 rounded-lg border text-xs @min-[16rem]:text-[13px] font-semibold whitespace-nowrap transition active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              dark
                ? 'border-[#5C4545] text-[#F2E9E4] hover:bg-[#2E2222]'
                : 'border-[#CDBBAE] text-[#4A3428] hover:border-[#4A3428] hover:bg-[#FAF5F0]'
            }`}
          >
            <ShoppingBag className="w-4 h-4 @min-[12.5rem]:hidden @min-[15rem]:block @min-[12.5rem]:w-3.5 @min-[12.5rem]:h-3.5 shrink-0" />
            <span className="hidden @min-[12.5rem]:inline truncate">{t.featuredSection.addToCart}</span>
          </button>
          <button
            onClick={() => onBuyNow(product, selectedColor)}
            disabled={soldOut}
            className="h-11 sm:h-9 flex items-center justify-center gap-1.5 px-1.5 rounded-lg bg-[#4A3428] hover:bg-[#3A281F] text-white text-xs @min-[16rem]:text-[13px] font-semibold whitespace-nowrap shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Zap className="hidden @min-[15rem]:block w-3.5 h-3.5 shrink-0 fill-current" />
            <span className="truncate">{t.featuredSection.buyNow}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
