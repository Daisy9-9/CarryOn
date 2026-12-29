import React from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { translations } from '../i18n/translations';
import {
  formatPrice,
  getProductName,
  getProductColors,
  getShippingUsd,
  cartLineKey,
  FREE_SHIPPING_THRESHOLD_USD,
} from '../utils/format';
export const CartDrawer = ({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  lang,
  currency,
}) => {
  if (!isOpen) return null;
  const t = translations[lang];
  const subtotalUsd = cartItems.reduce(
    (sum, item) => sum + item.product.priceUsd * item.quantity,
    0,
  );
  const shippingUsd = getShippingUsd(subtotalUsd);
  const progressToFreeShipping = Math.min(100, (subtotalUsd / FREE_SHIPPING_THRESHOLD_USD) * 100);
  const remainingForFreeShippingUsd = Math.max(0, FREE_SHIPPING_THRESHOLD_USD - subtotalUsd);
  // Show the chosen colour in the current language when the product has translations
  const colorLabel = (item) => {
    const base = item.product.colors || [];
    const idx = base.indexOf(item.selectedColor);
    const localized = getProductColors(item.product, lang);
    return idx > -1 && localized[idx] ? localized[idx] : item.selectedColor;
  };
  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-8 md:pl-10">
        <div className="modal-panel w-screen max-w-full sm:max-w-md bg-[#FAF8F5] shadow-2xl flex flex-col border-l border-[#EBE3DC] animate-slide-in-right">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-[#EBE3DC] flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#A35C5C] animate-pulse-subtle" />
              <h3 className="font-serif text-lg font-bold text-[#2B2323]">
                {t.cart.title} ({cartItems.reduce((acc, i) => acc + i.quantity, 0)})
              </h3>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-11 h-11 -mr-2 shrink-0 flex items-center justify-center text-[#8A7C76] hover:text-[#2B2323] hover:bg-[#F5EFEA] rounded-full transition-all duration-300 hover:rotate-90 active:scale-90 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free shipping banner */}
          <div className="px-5 py-3.5 bg-[#F6EDE8] border-b border-[#ECDCD3] text-xs">
            {remainingForFreeShippingUsd > 0 ? (
              <div>
                <p className="text-[#844F4F] font-medium mb-1.5">
                  {t.cart.freeShippingProgress}{' '}
                  <span className="font-bold">
                    {formatPrice(remainingForFreeShippingUsd, currency)}
                  </span>{' '}
                  {lang === 'km'
                    ? 'ទៀត ដើម្បីទទួលបានការដឹកជញ្ជូនឥតគិតថ្លៃ!'
                    : 'away from free delivery!'}
                </p>
                <div className="w-full bg-white h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#A35C5C] h-full rounded-full transition-all duration-300"
                    style={{ width: `${progressToFreeShipping}%` }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-[#4E7D59] font-medium">{t.cart.freeShippingUnlocked}</p>
            )}
          </div>

          {/* Cart items list */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
            {cartItems.length === 0 ? (
              <div className="text-center py-16 text-[#8A7C76]">
                <ShoppingBag className="w-12 h-12 mx-auto stroke-1 text-[#C4B7AF] mb-3" />
                <p className="font-serif text-lg text-[#2B2323]">{t.cart.emptyCartTitle}</p>
                <p className="text-xs text-[#8A7C76] mt-1 max-w-xs mx-auto">
                  {t.cart.emptyCartDesc}
                </p>
                <button
                  onClick={onClose}
                  className="mt-6 inline-flex items-center gap-2 min-h-11 bg-[#2B2323] text-white text-xs font-medium px-5 py-2.5 rounded-full hover:bg-[#433535] transition cursor-pointer"
                >
                  {t.cart.continueShopping}
                </button>
              </div>
            ) : (
              cartItems.map((item) => (
                <div
                  key={cartLineKey(item)}
                  className="flex gap-3 xs:gap-4 p-3 xs:p-3.5 bg-white rounded-2xl border border-[#ECE4DC] shadow-xs"
                >
                  {/* Thumbnail */}
                  <img
                    src={item.product.image}
                    alt={getProductName(item.product, lang)}
                    className="w-16 h-16 xs:w-20 xs:h-20 object-cover rounded-xl bg-[#FAF5F0] shrink-0"
                  />

                  {/* Info */}
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-medium text-[#2B2323] line-clamp-1">
                          {getProductName(item.product, lang)}
                        </h4>
                        <div className="text-[11px] text-[#8C7D75] flex flex-wrap gap-x-2 mt-0.5">
                          {item.selectedSize && (
                            <span>
                              {t.cart.size}: {item.selectedSize}
                            </span>
                          )}
                          {item.selectedColor && (
                            <span>
                              · {t.cart.color}: {colorLabel(item)}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => onRemoveItem(cartLineKey(item))}
                        className="tap-44 shrink-0 text-[#B5A8A0] hover:text-[#A35C5C] p-1.5 -m-1 transition cursor-pointer"
                        title={lang === 'km' ? 'ដកចេញ' : 'Remove'}
                        aria-label={lang === 'km' ? 'ដកចេញ' : 'Remove'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Price and quantity counter */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-[#F5EFEA]">
                      <span className="text-sm font-bold text-[#A35C5C]">
                        {formatPrice(item.product.priceUsd * item.quantity, currency)}
                      </span>

                      <div className="flex items-center border border-[#E2D8D0] rounded-lg bg-[#FAF8F5]">
                        <button
                          onClick={() => onUpdateQuantity(cartLineKey(item), item.quantity - 1)}
                          className="w-11 h-11 sm:w-8 sm:h-8 flex items-center justify-center hover:text-[#A35C5C] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          disabled={item.quantity <= 1}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold text-[#2B2323]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => onUpdateQuantity(cartLineKey(item), item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-11 h-11 sm:w-8 sm:h-8 flex items-center justify-center hover:text-[#A35C5C] transition cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Subtotal & Action */}
          {cartItems.length > 0 && (
            <div className="p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#EBE3DC] bg-white space-y-3">
              <div className="flex justify-between text-sm text-[#7D6E66]">
                <span>{t.cart.subtotal}</span>
                <span className="font-semibold text-[#2B2323]">
                  {formatPrice(subtotalUsd, currency)}
                </span>
              </div>
              <div className="flex justify-between text-sm text-[#7D6E66]">
                <span>{t.cart.shipping}</span>
                <span className="font-medium text-[#4E7D59]">
                  {shippingUsd === 0 ? t.cart.shippingFree : formatPrice(shippingUsd, currency)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#F0E8E2] flex justify-between items-baseline">
                <span className="font-serif text-base font-bold text-[#2B2323]">
                  {t.cart.total}
                </span>
                <span className="font-bold text-xl text-[#A35C5C]">
                  {formatPrice(subtotalUsd + shippingUsd, currency)}
                </span>
              </div>

              <button
                onClick={onProceedToCheckout}
                className="group w-full mt-2 flex items-center justify-center gap-2 bg-[#9E5555] hover:bg-[#8A4545] text-white py-3.5 px-4 rounded-xl font-medium transition-all duration-200 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:scale-95 cursor-pointer"
              >
                <span>{t.cart.checkoutBtn}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-200" />
              </button>

              <button
                onClick={onClose}
                className="w-full text-center text-xs font-medium text-[#8A7C76] hover:text-[#2B2323] transition min-h-11 cursor-pointer"
              >
                {t.cart.continueShopping}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
