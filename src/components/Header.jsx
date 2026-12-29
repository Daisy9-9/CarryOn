import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, ShoppingBag, User, Menu, X, Sun, Moon, Search } from 'lucide-react';
import { translations } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';
import { getProductName, getProductCategory, formatPrice } from '../utils/format';

/** Scroll to an element on the home page once it has rendered. */
const scrollToId = (id) => {
  setTimeout(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 80);
};

export const Header = ({
  activeTab,
  setActiveTab,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenWishlist,
  onOpenAccount,
  onSelectProduct,
  products = [],
  user,
  lang,
  onSetLang,
  currency,
  onSetCurrency,
  theme,
  onToggleTheme,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef(null);
  const t = translations[lang];
  const isDark = theme === 'dark';

  const handleNavClick = (tabId) => {
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
  };

  // Primary navigation (matches the editorial mockup)
  const navLinks = [
    { id: 'home', label: t.nav.home },
    { id: 'shop', label: t.nav.shop },
    {
      id: 'collections',
      label: t.nav.collections,
      action: () => {
        setActiveTab('home');
        scrollToId('collections');
      },
    },
    { id: 'new-arrivals', label: t.nav.newArrivals, action: () => setActiveTab('shop') },
    { id: 'about', label: t.nav.about },
    { id: 'contact', label: t.nav.contact },
  ];

  const isLinkActive = (id) =>
    activeTab === id ||
    (id === 'shop' && activeTab === 'catalog') ||
    (id === 'about' && activeTab === 'location');

  const runLink = (link) => {
    if (link.action) link.action();
    else handleNavClick(link.id);
    setIsMobileMenuOpen(false);
  };

  // Search
  useEffect(() => {
    if (isSearchOpen) searchInputRef.current?.focus();
    else setQuery('');
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setIsSearchOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) =>
        [p.name, p.nameEn, p.nameKm, p.category, p.categoryEn, p.categoryKm]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [query, products]);

  // Shared styles
  // The navbar is always dark (#211A1A) with cream (#FFF8F0) text and icons.
  // 44px square on phones/tablets (easy to tap), 40px on desktop. Display is set per button.
  const iconBtn =
    'relative w-11 h-11 lg:w-9 lg:h-9 xl:w-10 xl:h-10 items-center justify-center rounded-full text-[#FFF8F0] hover:bg-[#FFF8F0]/10 transition-all duration-200 active:scale-90 cursor-pointer';
  // Count badge: solid cream pill with dark text, ringed in the navbar colour so it reads clearly.
  const badge =
    'absolute top-1 right-0.5 min-w-[18px] h-[18px] px-1 bg-[#FFF8F0] text-[#211A1A] text-[11px] font-bold leading-none rounded-full ring-2 ring-[#211A1A] flex items-center justify-center';

  return (
    <header
      className="sticky top-0 z-40 bg-[#211A1A] text-[#FFF8F0]"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 h-16 sm:h-[72px]">
          {/* Brand Logo: CarryOn Bag&More */}
          <button
            onClick={() => handleNavClick('home')}
            className="flex items-center min-h-11 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8F0]/70 cursor-pointer shrink-0"
          >
            <BrandLogo className="h-12 sm:h-14" alt={t.brand.logoAlt} />
          </button>

          {/* Center Navigation Links (lg and up) */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-8">
            {navLinks.map((link) => {
              const isActive = isLinkActive(link.id);
              return (
                <button
                  key={link.id}
                  onClick={() => runLink(link)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 whitespace-nowrap text-[12px] xl:text-sm font-medium uppercase tracking-[0.04em] transition-colors cursor-pointer ${
                    isActive ? 'text-[#FFF8F0]' : 'text-[#FFF8F0]/85 hover:text-[#FFF8F0]'
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute -bottom-0.5 left-0 right-0 h-[1.5px] origin-left transition-transform duration-300 bg-[#FFF8F0] ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center shrink-0 gap-0.5 sm:gap-1 lg:gap-0.5 xl:gap-1">
            {/* Search */}
            <button
              onClick={() => setIsSearchOpen((v) => !v)}
              title={t.nav.search}
              aria-label={t.nav.search}
              aria-expanded={isSearchOpen}
              className={`flex ${iconBtn}`}
            >
              <Search className="w-[18px] h-[18px] sm:w-5 sm:h-5 stroke-[1.6]" />
            </button>

            {/* Language Switcher (EN | ខ្មែរ) */}
            {/* Phones: the language switch lives in the menu, to keep cart and login visible. */}
            <div className="hidden sm:flex items-center px-1 text-[13px]">
              <button
                onClick={() => onSetLang('en')}
                title="Switch to English"
                aria-pressed={lang === 'en'}
                className={`min-h-11 lg:min-h-9 px-1.5 lg:px-1 xl:px-1.5 transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'text-[#FFF8F0] font-semibold'
                    : 'text-[#FFF8F0]/60 hover:text-[#FFF8F0]'
                }`}
              >
                EN
              </button>
              <span className="text-[#FFF8F0]/35">|</span>
              <button
                onClick={() => onSetLang('km')}
                title="ប្តូរទៅជាភាសាខ្មែរ (Khmer)"
                aria-pressed={lang === 'km'}
                className={`min-h-11 lg:min-h-9 px-1.5 lg:px-1 xl:px-1.5 transition-colors cursor-pointer ${
                  lang === 'km'
                    ? 'text-[#FFF8F0] font-semibold'
                    : 'text-[#FFF8F0]/60 hover:text-[#FFF8F0]'
                }`}
              >
                ខ្មែរ
              </button>
            </div>

            {/* Currency selector: toggles USD ($) / KHR (៛) */}
            <button
              onClick={() => onSetCurrency(currency === 'USD' ? 'KHR' : 'USD')}
              title={currency === 'USD' ? 'US Dollar (switch to Riel)' : 'Cambodian Riel (switch to Dollar)'}
              aria-label={`Currency: ${currency}`}
              className={`hidden sm:flex text-sm font-semibold ${iconBtn}`}
            >
              {currency === 'USD' ? '$' : '៛'}
            </button>

            {/* Wishlist */}
            <button
              onClick={onOpenWishlist}
              title={t.nav.favorite}
              aria-label={t.nav.favorite}
              className={`hidden sm:flex ${iconBtn}`}
            >
              <Heart className="w-5 h-5 stroke-[1.6]" />
              {wishlistCount > 0 && <span className={badge}>{wishlistCount}</span>}
            </button>

            {/* Account */}
            <button
              onClick={onOpenAccount}
              title={user ? user.name : lang === 'km' ? 'ចូលគណនី' : 'Log in'}
              aria-label={user ? `Account: ${user.name}` : 'Log in'}
              className={`flex ${iconBtn}`}
            >
              {user ? (
                <span className="w-5 h-5 rounded-full bg-[#FFF8F0] text-[#211A1A] text-[11px] font-semibold flex items-center justify-center">
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
              ) : (
                <User className="w-5 h-5 stroke-[1.6]" />
              )}
            </button>

            {/* Cart with count badge */}
            <button onClick={onOpenCart} title={t.nav.cart} aria-label={t.nav.cart} className={`flex ${iconBtn}`}>
              <ShoppingBag className="w-[18px] h-[18px] sm:w-5 sm:h-5 stroke-[1.6]" />
              {cartCount > 0 && <span className={badge}>{cartCount}</span>}
            </button>

            {/* Theme toggle (kept from previous header, styled as a quiet outline icon) */}
            <button
              onClick={onToggleTheme}
              title={isDark ? t.theme.light : t.theme.dark}
              aria-label="Toggle Dark/Light Mode"
              className={`hidden md:flex ${iconBtn}`}
            >
              {isDark ? (
                <Sun className="w-[18px] h-[18px] stroke-[1.6]" />
              ) : (
                <Moon className="w-[18px] h-[18px] stroke-[1.6]" />
              )}
            </button>

            {/* Mobile/Tablet menu trigger */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`flex lg:hidden ${iconBtn}`}
              aria-label="Menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Search Panel */}
      {isSearchOpen && (
        <div
          className="border-t border-[#FFF8F0]/10 bg-[#211A1A] text-[#FFF8F0]"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4">
            <div
              className="flex items-center gap-3 border-b pb-2 border-[#FFF8F0]/30"
            >
              <Search className="w-5 h-5 stroke-[1.6] opacity-60" />
              <input
                ref={searchInputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="flex-1 min-w-0 min-h-11 bg-transparent outline-none text-base placeholder:opacity-60"
              />
              <button
                onClick={() => setIsSearchOpen(false)}
                aria-label="Close search"
                className="w-11 h-11 -my-2 -mr-2 flex items-center justify-center shrink-0 opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {query.trim() && (
              <div className="pt-3">
                {results.length === 0 ? (
                  <p className="text-sm opacity-70 py-2">
                    {t.nav.noResults} “{query.trim()}”
                  </p>
                ) : (
                  <ul className="divide-y divide-current/10 max-h-[60dvh] overflow-y-auto overscroll-contain">
                    {results.map((p) => (
                      <li key={p.id}>
                        <button
                          onClick={() => {
                            onSelectProduct?.(p);
                            setIsSearchOpen(false);
                          }}
                          className="w-full flex items-center gap-3 py-2.5 text-left cursor-pointer rounded-md px-1 hover:bg-[#FFF8F0]/5"
                        >
                          {p.image && (
                            <img src={p.image} alt="" className="w-10 h-10 rounded object-cover" />
                          )}
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-medium truncate">
                              {getProductName(p, lang)}
                            </span>
                            <span className="block text-xs opacity-60">
                              {getProductCategory(p, lang)}
                            </span>
                          </span>
                          <span className="text-sm font-medium shrink-0">
                            {formatPrice(p.priceUsd, currency)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile/Tablet Menu Overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t px-4 sm:px-8 py-5 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200 bg-[#211A1A] border-[#FFF8F0]/10 text-[#FFF8F0]"
        >
          <div
            className="grid grid-cols-2 sm:grid-cols-3 gap-2 pb-3 border-b border-[#FFF8F0]/10"
          >
            {[
              ...navLinks,
              { id: 'cart', label: t.nav.cart, action: onOpenCart },
              { id: 'favorite', label: t.nav.favorite, action: onOpenWishlist },
              { id: 'account', label: t.nav.account, action: onOpenAccount },
            ].map((link) => {
              const isActive = isLinkActive(link.id);
              return (
                <button
                  key={link.id}
                  onClick={() => runLink(link)}
                  className={`min-h-11 text-left py-2.5 px-3 rounded-md text-sm font-medium uppercase tracking-[0.04em] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#FFF8F0]/10 text-[#FFF8F0] font-semibold'
                      : 'text-[#FFF8F0]/85 hover:bg-[#FFF8F0]/5 hover:text-[#FFF8F0]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div
              className="flex items-center gap-1 rounded-md p-0.5 border border-[#FFF8F0]/20"
            >
              {['USD', 'KHR'].map((code) => (
                <button
                  key={code}
                  onClick={() => onSetCurrency(code)}
                  aria-pressed={currency === code}
                  className={`min-h-11 px-3 rounded font-semibold cursor-pointer transition ${
                    currency === code ? 'bg-[#FFF8F0] text-[#211A1A]' : 'text-[#FFF8F0]/85'
                  }`}
                >
                  {code === 'USD' ? '$ USD' : '៛ KHR'}
                </button>
              ))}
            </div>
            {/* Language (moved here from the navbar on phones) */}
            <div className="sm:hidden flex items-center gap-1 rounded-md p-0.5 border border-[#FFF8F0]/20">
              {[
                ['en', 'EN'],
                ['km', 'ខ្មែរ'],
              ].map(([code, text]) => (
                <button
                  key={code}
                  onClick={() => onSetLang(code)}
                  aria-pressed={lang === code}
                  className={`min-h-11 px-3 rounded font-semibold cursor-pointer transition ${
                    lang === code ? 'bg-[#FFF8F0] text-[#211A1A]' : 'text-[#FFF8F0]/85'
                  }`}
                >
                  {text}
                </button>
              ))}
            </div>
            <button
              onClick={onToggleTheme}
              className="min-h-11 flex items-center gap-2 px-3 rounded-md border cursor-pointer transition border-[#FFF8F0]/20 text-[#FFF8F0]"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? t.theme.light : t.theme.dark}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
