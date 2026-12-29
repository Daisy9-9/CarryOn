import React, { useState, useEffect } from 'react';
import { X, Heart, ShoppingBag, Check } from 'lucide-react';
import { translations } from '../i18n/translations';
import { formatPrice, getProductName, getProductCategory, getProductColors } from '../utils/format';
import { swatchHex } from '../utils/swatch';
export const ProductDetailModal = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
  onDirectBuy,
  isWishlisted,
  onToggleWishlist,
  lang,
  currency,
  theme = 'light',
}) => {
  const t = translations[lang];
  // Options come from the product itself (bags: one size, shoes: 36-41, etc.)
  const availableSizes = product?.sizes || [];
  const baseColors = product?.colors || [];
  const localizedColors = product ? getProductColors(product, lang) : [];
  const [selectedSize, setSelectedSize] = useState(availableSizes[0]);
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedToast, setAddedToast] = useState(false);
  useEffect(() => {
    setSelectedSize(product?.sizes?.[0]);
    setSelectedColorIndex(0);
    setQuantity(1);
  }, [product?.id]);
  // Close with the Escape key
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);
  if (!isOpen || !product) return null;
  // Stock: demo products have no stock number, so treat them as available
  const stock = typeof product.stock === 'number' ? product.stock : null;
  const soldOut = product.inStock === false;
  const lowStock = stock !== null && stock > 0 && stock <= 5;
  const maxQuantity = stock !== null && stock > 0 ? Math.min(stock, 20) : 20;
  // The cart stores the base (English) colour name so it matches across languages
  const selectedColor = baseColors[selectedColorIndex];
  const selectedColorLabel = localizedColors[selectedColorIndex] || selectedColor;
  const handleAdd = () => {
    // Returns false when the visitor has to log in first (the login window opens instead)
    const added = onAddToCart(product, quantity, selectedSize, selectedColor);
    if (added === false) return;
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2500);
  };
  const handleBuy = () => {
    onDirectBuy(product, quantity, selectedSize, selectedColor);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Dimmed backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
      />

      <div className="min-h-full flex items-center justify-center p-2.5 sm:p-4 text-center">
        <div
          className={`relative rounded-2xl sm:rounded-3xl max-w-3xl w-full text-left overflow-hidden shadow-2xl border my-2 sm:my-6 animate-scale-in transition-colors max-h-[calc(100dvh-1.5rem)] sm:max-h-[92dvh] flex flex-col ${
            theme === 'dark'
              ? 'bg-[#201818] border-[#3D2C2C] text-[#F6EFEA]'
              : 'bg-[#FAF8F5] border-[#EAE1DA] text-[#2B2323]'
          }`}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            aria-label="Close"
            className={`tap-44 absolute top-3 right-3 sm:top-4 sm:right-4 z-20 w-9 h-9 rounded-full shadow-sm flex items-center justify-center transition-all duration-300 hover:rotate-90 active:scale-90 cursor-pointer ${
              theme === 'dark'
                ? 'bg-[#2E2020] hover:bg-[#3D2C2C] text-white'
                : 'bg-white/90 hover:bg-white text-[#4A403A] hover:text-[#2B2323]'
            }`}
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2 overflow-y-auto">
            {/* Left: Product Visual */}
            <div
              className={`relative p-5 sm:p-6 md:p-8 flex items-center justify-center min-h-60 sm:min-h-75 md:min-h-110 ${theme === 'dark' ? 'bg-[#181212]' : 'bg-[#F5ECE3]'}`}
            >
              {product.discountPercent && (
                <span className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 bg-[#9E5353] text-white text-[11px] sm:text-xs font-semibold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full shadow-xs">
                  -{product.discountPercent}%
                </span>
              )}

              <button
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Toggle Wishlist"
                className={`tap-44 absolute top-3 right-15 md:top-4 md:right-4 z-10 w-9 h-9 rounded-full shadow-xs flex items-center justify-center transition cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[#2A2020] text-[#D8CECA] hover:text-[#E49E9E]'
                    : 'bg-white/80 hover:bg-white text-[#4A403A]'
                }`}
              >
                <Heart
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${isWishlisted ? 'text-[#9E5353] fill-[#9E5353]' : 'stroke-[1.8]'}`}
                />
              </button>

              <img
                src={product.image}
                alt={getProductName(product, lang)}
                className="w-auto h-auto max-h-55 xs:max-h-[260px] sm:max-h-80 md:max-h-90 max-w-full object-contain rounded-2xl shadow-sm"
              />
            </div>

            {/* Right: Details & Purchase Module */}
            <div
              className={`p-4 sm:p-6 md:p-8 flex flex-col justify-between space-y-4 sm:space-y-5 ${theme === 'dark' ? 'bg-[#201818]' : 'bg-white'}`}
            >
              <div>
                <span className="text-[11px] sm:text-xs uppercase tracking-widest font-semibold text-[#8C7A70]">
                  {getProductCategory(product, lang)}
                </span>

                <h2
                  className={`font-serif text-xl sm:text-2xl md:text-3xl font-bold mt-1 leading-snug ${theme === 'dark' ? 'text-white' : 'text-[#2B2323]'}`}
                >
                  {getProductName(product, lang)}
                </h2>

                {/* Price */}
                <div className="flex items-baseline gap-3 mt-4">
                  <span className="text-2xl font-bold text-[#A35C5C]">
                    {formatPrice(product.priceUsd, currency)}
                  </span>
                  {product.originalPriceUsd && (
                    <span className="text-sm text-[#8C7E77] line-through">
                      {formatPrice(product.originalPriceUsd, currency)}
                    </span>
                  )}
                  {soldOut ? (
                    <span className="text-xs bg-[#FBEBEB] text-[#8A3B3B] font-semibold px-2 py-0.5 rounded-full">
                      {t.pdp.soldOut}
                    </span>
                  ) : (
                    <span className="text-xs bg-[#EAF5EC] text-[#3F7C4E] font-semibold px-2 py-0.5 rounded-full">
                      {lowStock ? t.pdp.onlyLeft.replace('{n}', stock) : t.pdp.inStock}
                    </span>
                  )}
                </div>

                {/* Color Selector (only when the product has colours) */}
                {baseColors.length > 0 && (
                  <div className="mt-5">
                    <label
                      className={`text-xs font-semibold block mb-2.5 ${theme === 'dark' ? 'text-[#D8CECA]' : 'text-[#4A3D36]'}`}
                    >
                      {t.pdp.color}{' '}
                      <span className="font-normal text-[#8A7B72]">{selectedColorLabel}</span>
                    </label>

                    {/* The exact circular color swatch design from image 2 */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {baseColors.map((colorName, idx) => {
                        const isSelected = selectedColorIndex === idx;
                        const label = localizedColors[idx] || colorName;
                        return (
                          <button
                            key={colorName}
                            type="button"
                            onClick={() => setSelectedColorIndex(idx)}
                            title={label}
                            aria-label={label}
                            aria-pressed={isSelected}
                            className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer ${
                              isSelected
                                ? 'ring-2 ring-[#9E5555] ring-inset'
                                : 'hover:scale-115 opacity-90 hover:opacity-100 active:scale-90'
                            }`}
                          >
                            <span
                              className="w-7 h-7 rounded-full shadow-inner block border border-black/10"
                              style={{ backgroundColor: swatchHex(colorName) }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Size Selector (only when the product has sizes) */}
                {availableSizes.length > 0 && (
                  <div className="mt-5">
                    <label
                      className={`text-xs font-semibold block mb-2.5 ${theme === 'dark' ? 'text-[#D8CECA]' : 'text-[#4A3D36]'}`}
                    >
                      {t.pdp.size}{' '}
                      <span className="font-normal text-[#8A7B72]">{selectedSize}</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                      {availableSizes.map((s) => {
                        const isSelected = selectedSize === s;
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setSelectedSize(s)}
                            className={`min-w-11 h-11 sm:h-10 px-3 rounded-xl text-xs font-semibold transition-all duration-200 border cursor-pointer active:scale-95 ${
                              isSelected
                                ? 'border-[#9E5555] bg-[#9E5555] text-white shadow-xs scale-105'
                                : theme === 'dark'
                                  ? 'border-[#443333] bg-[#2A2020] text-[#D8CECA] hover:border-[#664E4E] hover:scale-105'
                                  : 'border-[#DDD3CB] bg-white text-[#4A3E38] hover:border-[#8C7A70] hover:scale-105'
                            }`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity */}
                <div className="mt-5 flex items-center gap-3">
                  <label
                    className={`text-xs font-semibold ${theme === 'dark' ? 'text-[#D8CECA]' : 'text-[#4A3D36]'}`}
                  >
                    {t.pdp.quantity}
                  </label>
                  <div
                    className={`flex items-center border rounded-lg ${
                      theme === 'dark'
                        ? 'border-[#443333] bg-[#2A2020]'
                        : 'border-[#E2D8D0] bg-[#FAF8F5]'
                    }`}
                  >
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      aria-label="Decrease quantity"
                      className="w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center text-base hover:text-[#9E5555] active:scale-90 transition cursor-pointer"
                    >
                      -
                    </button>
                    <span
                      className={`min-w-8 text-center text-sm sm:text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-[#2B2323]'}`}
                    >
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                      aria-label="Increase quantity"
                      className="w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center text-base hover:text-[#9E5555] active:scale-90 transition cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <div className="flex flex-col xs:flex-row gap-2">
                  <button
                    onClick={handleAdd}
                    disabled={soldOut}
                    className="disabled:opacity-50 disabled:cursor-not-allowed flex-1 min-h-11 flex items-center justify-center gap-2 bg-[#7A5A4A] hover:bg-[#674B3D] text-white py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl font-medium transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-95 cursor-pointer text-xs sm:text-sm"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{t.pdp.addToCart}</span>
                  </button>

                  <button
                    onClick={handleBuy}
                    disabled={soldOut}
                    className="disabled:opacity-50 disabled:cursor-not-allowed flex-1 min-h-11 flex items-center justify-center gap-2 bg-[#2B2323] hover:bg-[#433535] text-white py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl font-medium transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-95 cursor-pointer text-xs sm:text-sm border border-[#443333]"
                  >
                    <span>{t.pdp.buyNow}</span>
                  </button>
                </div>

                {addedToast && (
                  <div className="p-2 bg-[#EAF5EC] text-[#2F6D3E] text-xs rounded-lg text-center font-medium flex items-center justify-center gap-1.5 animate-in fade-in">
                    <Check className="w-3.5 h-3.5" />
                    {t.pdp.addedSuccess}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};