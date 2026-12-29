import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { translations } from '../i18n/translations';
import { ProductCard } from './ProductCard';
export const FeaturedProductsSection = ({
  products,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSelectProduct,
  lang,
  currency,
  theme,
}) => {
  const [page, setPage] = React.useState(0);
  const t = translations[lang];
  // 12 products per view, or toggle between pages if more than 12
  const pageSize = 12;
  const totalPages = Math.ceil(products.length / pageSize);
  const displayProducts = products.slice(page * pageSize, (page + 1) * pageSize);
  const prevPage = () => {
    setPage((p) => (p === 0 ? Math.max(0, totalPages - 1) : p - 1));
  };
  const nextPage = () => {
    setPage((p) => (p >= totalPages - 1 ? 0 : p + 1));
  };
  return (
    <section className="max-w-7xl mx-auto px-4 py-8 sm:py-10">
      {/* Section Header */}
      <div className="flex items-end justify-between gap-3 mb-5 sm:mb-8">
        <div>
          <span className="text-[11px] sm:text-xs uppercase tracking-widest font-semibold text-[#8C7A70] block mb-0.5 sm:mb-1">
            {t.featuredSection.kicker}
          </span>
          <h2
            className={`font-serif text-xl xs:text-2xl sm:text-3xl font-bold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-[#2B2323]'}`}
          >
            {t.featuredSection.title}
          </h2>
        </div>

        {/* Carousel controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={prevPage}
            aria-label="Previous products"
            className={`w-11 h-11 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center transition-all shadow-xs cursor-pointer active:scale-90 ${
              theme === 'dark'
                ? 'border-[#423131] bg-[#241A1A] hover:bg-[#332424] text-white'
                : 'border-[#D9CECE] hover:border-[#2B2323] bg-white text-[#2B2323]'
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            onClick={nextPage}
            aria-label="Next products"
            className={`w-11 h-11 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center transition-all shadow-xs cursor-pointer active:scale-90 ${
              theme === 'dark'
                ? 'border-[#423131] bg-[#241A1A] hover:bg-[#332424] text-white'
                : 'border-[#D9CECE] hover:border-[#2B2323] bg-white text-[#2B2323]'
            }`}
          >
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* Grid: 1 col on phones, 2 on tablets, 4 on desktop; the arrows page through 12 at a time (3 rows of 4) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
        {displayProducts.map((product, index) => (
          <ProductCard
            key={`${product.id}-${index}`}
            product={product}
            isWishlisted={wishlistIds.includes(product.id)}
            onToggleWishlist={onToggleWishlist}
            onSelectProduct={onSelectProduct}
            onAddToCart={onAddToCart}
            onBuyNow={onBuyNow}
            lang={lang}
            currency={currency}
            theme={theme}
          />
        ))}
      </div>
    </section>
  );
};
