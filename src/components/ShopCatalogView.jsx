import React, { useState, useMemo } from 'react';
import { ArrowLeft, Search, Filter } from 'lucide-react';
import { translations } from '../i18n/translations';
import { getCategoryName } from '../utils/format';
import { ProductCard } from './ProductCard';
import { THREE_CATEGORIES } from '../data/mockData';
export const ShopCatalogView = ({
  products,
  categories: categoryList = THREE_CATEGORIES,
  selectedCategory,
  onSelectCategory,
  onBackToHome,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSelectProduct,
  lang,
  currency,
  theme = 'light',
}) => {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const t = translations[lang];
  // "All" plus every category that exists (from the API, or the mock catalog)
  const categories = [
    { key: 'all', label: t.catNames.all },
    ...categoryList.map((c) => ({ key: c.name, label: getCategoryName(c, lang) })),
  ];
  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (selectedCategory && selectedCategory !== 'all') {
      list = list.filter(
        (p) => (p.category || '').toLowerCase() === selectedCategory.toLowerCase(),
      );
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.name || '').toLowerCase().includes(q) ||
          (p.nameEn || '').toLowerCase().includes(q) ||
          (p.nameKm || '').includes(search.trim()) ||
          (p.category || '').toLowerCase().includes(q),
      );
    }
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.priceUsd - b.priceUsd);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.priceUsd - a.priceUsd);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [products, selectedCategory, search, sortBy]);
  const activeCategoryLabel =
    categories.find((c) => c.key === selectedCategory)?.label || t.catNames.all;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-300">
      {/* Header & Back button matching screenshot */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b ${theme === 'dark' ? 'border-[#3D2E2E]' : 'border-[#EAE1DA]'}`}
      >
        <div>
          <button
            onClick={onBackToHome}
            className="inline-flex items-center gap-2 min-h-11 sm:min-h-0 text-xs font-semibold text-[#8C7A70] hover:text-[#2B2323] transition-colors mb-1 sm:mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.catalog.backHome}</span>
          </button>
          <h1
            className={`font-serif text-3xl sm:text-4xl font-bold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-[#2B2323]'}`}
          >
            {selectedCategory === 'all' ? t.catalog.allCreations : activeCategoryLabel}
          </h1>
          <p className="text-xs text-[#8C7A70] mt-1">
            {filteredProducts.length} {t.catalog.availableArticles}
          </p>
        </div>

        {/* Filter & Search controls matching screenshot */}
        <div className="flex flex-col xs:flex-row xs:items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 min-w-0 sm:flex-none">
            <input
              type="text"
              placeholder={t.catalog.searchFilter}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full sm:w-56 min-h-11 sm:min-h-10 border rounded-full pl-3.5 pr-9 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#A35C5C] shadow-xs ${
                theme === 'dark'
                  ? 'bg-[#261E1E] border-[#443333] text-white placeholder-[#8A7C76]'
                  : 'bg-white border-[#DDD3CB] text-[#2B2323]'
              }`}
            />
            <Search className="w-3.5 h-3.5 text-[#8C7A70] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div
            className={`flex items-center gap-2 min-h-11 sm:min-h-10 border rounded-full px-3.5 text-xs shadow-xs ${
              theme === 'dark'
                ? 'bg-[#261E1E] border-[#443333] text-white'
                : 'bg-white border-[#DDD3CB] text-[#2B2323]'
            }`}
          >
            <Filter className="w-3.5 h-3.5 shrink-0 text-[#8C7A70]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex-1 min-w-0 min-h-11 sm:min-h-9 bg-transparent focus:outline-none cursor-pointer text-xs"
            >
              <option value="featured">{t.catalog.sortPopular}</option>
              <option value="price-asc">{t.catalog.sortPriceAsc}</option>
              <option value="price-desc">{t.catalog.sortPriceDesc}</option>
              <option value="rating">{t.catalog.sortRating}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Pills Bar: ONLY All, Bags, Shoes, Bag Charms */}
      <div className="flex items-center gap-2.5 overflow-x-auto overscroll-x-contain -mx-4 px-4 sm:mx-0 sm:px-0 py-5 scrollbar-none">
        {categories.map((cat) => {
          const isActive = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              onClick={() => onSelectCategory(cat.key)}
              className={`shrink-0 inline-flex items-center min-h-11 sm:min-h-9 px-5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#2B2323] text-white shadow-md'
                  : theme === 'dark'
                    ? 'bg-[#281E1E] text-[#C4B2AA] hover:bg-[#382B2B] hover:text-white border border-[#3E2E2E]'
                    : 'bg-[#EDE7E0] text-[#5A4D46] hover:bg-[#E2D9CF]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Product Grid: 2 cols on mobile phones, 3 on tablets (md), 4 on laptops (lg/xl) */}
      {filteredProducts.length === 0 ? (
        <div
          className={`text-center py-16 sm:py-20 rounded-3xl border ${theme === 'dark' ? 'bg-[#221919] border-[#382828]' : 'bg-white border-[#ECE2D8]'}`}
        >
          <p
            className={`font-serif text-lg sm:text-xl ${theme === 'dark' ? 'text-white' : 'text-[#2B2323]'}`}
          >
            {t.catalog.noItemsTitle}
          </p>
          <p className="text-xs text-[#8C7A70] mt-1">{t.catalog.noItemsDesc}</p>
          <button
            onClick={() => {
              setSearch('');
              onSelectCategory('all');
            }}
            className="mt-4 min-h-11 px-5 text-xs font-semibold bg-[#9E5555] text-white rounded-full cursor-pointer hover:bg-[#8A4545] transition"
          >
            {t.catalog.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 xs:gap-3 sm:gap-4 md:gap-5 lg:gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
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
      )}
    </div>
  );
};
