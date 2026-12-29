import React from 'react';
import { X, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { translations } from '../i18n/translations';
import { formatPrice, getProductName, getProductCategory } from '../utils/format';
export const WishlistDrawer = ({
  isOpen,
  onClose,
  wishlistProducts,
  onRemoveFromWishlist,
  onAddToCart,
  onSelectProduct,
  lang,
  currency,
}) => {
  if (!isOpen) return null;
  const t = translations[lang];
  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-8 md:pl-10">
        <div className="modal-panel w-screen max-w-full sm:max-w-md bg-[#FAF8F5] shadow-2xl flex flex-col border-l border-[#EBE3DC] animate-slide-in-right">
          <div className="p-4 sm:p-5 border-b border-[#EBE3DC] flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <Heart className="w-5 h-5 text-[#A35C5C] fill-[#A35C5C] animate-pulse-subtle" />
              <h3 className="font-serif text-lg font-bold text-[#2B2323]">
                {t.wishlist.title} ({wishlistProducts.length})
              </h3>
            </div>
            <button
              onClick={onClose}
              className="w-11 h-11 -mr-2 shrink-0 flex items-center justify-center text-[#8A7C76] hover:text-[#2B2323] hover:bg-[#F5EFEA] rounded-full transition-all duration-300 hover:rotate-90 active:scale-90 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
            {wishlistProducts.length === 0 ? (
              <div className="text-center py-16 text-[#8A7C76]">
                <Heart className="w-12 h-12 mx-auto stroke-1 text-[#C4B7AF] mb-3" />
                <p className="font-serif text-lg text-[#2B2323]">{t.wishlist.emptyTitle}</p>
                <p className="text-xs text-[#8A7C76] mt-1 max-w-xs mx-auto">
                  {t.wishlist.emptyDesc}
                </p>
              </div>
            ) : (
              wishlistProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex gap-3 xs:gap-4 p-3 xs:p-3.5 bg-white rounded-2xl border border-[#ECE4DC] shadow-xs"
                >
                  <img
                    src={product.image}
                    alt={getProductName(product, lang)}
                    onClick={() => {
                      onSelectProduct(product);
                      onClose();
                    }}
                    className="w-16 h-16 xs:w-20 xs:h-20 object-cover rounded-xl bg-[#FAF5F0] shrink-0 cursor-pointer"
                  />

                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <h4
                          onClick={() => {
                            onSelectProduct(product);
                            onClose();
                          }}
                          className="text-sm font-medium text-[#2B2323] line-clamp-1 cursor-pointer hover:text-[#A35C5C]"
                        >
                          {getProductName(product, lang)}
                        </h4>
                        <p className="text-xs text-[#8A7C76]">
                          {getProductCategory(product, lang)}
                        </p>
                      </div>
                      <button
                        onClick={() => onRemoveFromWishlist(product.id)}
                        className="tap-44 shrink-0 text-[#B5A8A0] hover:text-[#A35C5C] p-1.5 -m-1 transition cursor-pointer"
                        aria-label={lang === 'km' ? 'ដកចេញ' : 'Remove'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-[#F5EFEA]">
                      <span className="text-sm font-bold text-[#A35C5C]">
                        {formatPrice(product.priceUsd, currency)}
                      </span>

                      <button
                        onClick={() => {
                          onAddToCart(product);
                          onRemoveFromWishlist(product.id);
                        }}
                        className="flex items-center gap-1.5 min-h-11 sm:min-h-9 text-xs font-semibold bg-[#9E5555] hover:bg-[#8A4545] text-white px-3 rounded-lg transition cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{t.wishlist.moveToCart}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
