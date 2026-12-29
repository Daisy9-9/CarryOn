import React, { useState, useEffect, useMemo, useRef } from "react";
import { Header } from "./components/Header";
import { HeroSection } from "./components/HeroSection";
import { CategoriesSection } from "./components/CategoriesSection";
import { FeaturedProductsSection } from "./components/FeaturedProductsSection";
import { Footer } from "./components/Footer";
import { CartDrawer } from "./components/CartDrawer";
import { WishlistDrawer } from "./components/WishlistDrawer";
import { ProductDetailModal } from "./components/ProductDetailModal";
import { CheckoutModal } from "./components/CheckoutModal";
import { AccountModal } from "./components/AccountModal";
import { AuthModal } from "./components/AuthModal";
import { ContactModal } from "./components/ContactModal";
import { ShopCatalogView } from "./components/ShopCatalogView";
import { AboutView } from "./components/AboutView";
import { SellerDashboard } from "./components/SellerDashboard";
import { api, setUnauthorizedHandler } from "./services/api";
import { getProductName, cartLineKey } from "./utils/format";
import { translations } from "./i18n/translations";
import { usePersistentState } from "./hooks/usePersistentState";
const LANGS = ["en", "km"];
const CURRENCIES = ["USD", "KHR"];
const THEMES = ["light", "dark"];
const isArray = (v) => Array.isArray(v);

export default function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [lang, setLang] = usePersistentState("lang", "en", (v) =>
    LANGS.includes(v),
  );
  const [currency, setCurrency] = usePersistentState("currency", "USD", (v) =>
    CURRENCIES.includes(v),
  );
  const [theme, setTheme] = usePersistentState("theme", "light", (v) =>
    THEMES.includes(v),
  );
  const [activeTab, setActiveTab] = useState("home");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");
  // Handle HTML language and theme attributes
  useEffect(() => {
    document.documentElement.setAttribute("data-lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      document.body.style.backgroundColor = "#181212";
      document.body.style.color = "#F6EFEA";
    } else {
      document.documentElement.classList.remove("dark");
      document.body.style.backgroundColor = "var(--color-page)";
      document.body.style.color = "#2B2323";
    }
  }, [theme]);
  // Load the catalog from the Laravel API (real data only, no demo fallback)
  const loadCatalog = () => {
    api.getProducts().then(setProducts);
    api.getCategories().then(setCategories);
  };
  useEffect(loadCatalog, []);
  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };
  // Cart: saved as lightweight lines and joined with the current product list, so
  // lines whose product no longer exists (e.g. mock items after switching to the API)
  // are dropped instead of being sent to the server.
  const [cartLines, setCartLines] = usePersistentState("cart", [], isArray);
  const cartItems = useMemo(
    () =>
      cartLines
        .map((line) => {
          const product = products.find((p) => p.id === line.productId);
          return product ? { ...line, product } : null;
        })
        .filter(Boolean),
    [cartLines, products],
  );
  // Wishlist: starts empty; ids that no longer exist are ignored
  const [wishlistIds, setWishlistIds] = usePersistentState(
    "wishlist",
    [],
    isArray,
  );
  // Modals state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [completedOrdersCount, setCompletedOrdersCount] = usePersistentState(
    "ordersCount",
    0,
    (v) => Number.isInteger(v) && v >= 0,
  );
  // Quick toast notification (a new toast resets the timer of the previous one)
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimer = useRef(null);
  const showToast = (msg) => {
    clearTimeout(toastTimer.current);
    setToastMessage(msg);
    toastTimer.current = setTimeout(() => setToastMessage(null), 2800);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // ---- Account (login required to add to cart or buy) ----
  const [user, setUser] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authFromGate, setAuthFromGate] = useState(false);
  const pendingAction = useRef(null); // what the guest wanted to do before logging in
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null)); // token expired or revoked
    api.me().then((u) => setUser(u || null));
  }, []);
  /** Run `action` now if logged in; otherwise ask to log in and run it right after. */
  const requireLogin = (action) => {
    if (user) {
      action();
      return true;
    }
    pendingAction.current = action;
    setAuthFromGate(true);
    setIsAuthOpen(true);
    return false;
  };
  const isApprovedSeller = user?.sellerStatus === "approved";
  const openSellerDashboard = () => {
    setIsAccountOpen(false);
    setActiveTab("seller");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  // Leave the dashboard if the user logs out or is no longer an approved seller
  useEffect(() => {
    if (activeTab === "seller" && !isApprovedSeller) setActiveTab("home");
  }, [activeTab, isApprovedSeller]);
  const handleAuthSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    setIsAuthOpen(false);
    showToast(`${translations[lang].auth.welcome}, ${loggedInUser.name}!`);
    const action = pendingAction.current;
    pendingAction.current = null;
    if (action) action();
    // Sellers land on their dashboard (unless they were in the middle of something)
    else if (loggedInUser.sellerStatus === "approved") openSellerDashboard();
  };
  const handleCloseAuth = () => {
    pendingAction.current = null;
    setIsAuthOpen(false);
  };
  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setCartLines([]); // the bag belongs to the account (shared computers)
    setIsAccountOpen(false);
    showToast(translations[lang].auth.loggedOut);
  };
  const openAccount = () => {
    if (user) {
      setIsAccountOpen(true);
    } else {
      setAuthFromGate(false);
      setIsAuthOpen(true);
    }
  };
  // Cart operations (a "line" = one product in one size + colour)
  const handleAddToCart = (product, quantity = 1, size, color) =>
    requireLogin(() => addToCart(product, quantity, size, color));
  const addToCart = (product, quantity = 1, size, color) => {
    const selectedSize = size ?? product.sizes?.[0] ?? null;
    const selectedColor = color ?? product.colors?.[0] ?? null;
    setCartLines((prev) => {
      const idx = prev.findIndex(
        (l) =>
          l.productId === product.id &&
          l.selectedSize === selectedSize &&
          l.selectedColor === selectedColor,
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [
        ...prev,
        { productId: product.id, quantity, selectedSize, selectedColor },
      ];
    });
    const name = getProductName(product, lang);
    showToast(
      lang === "km"
        ? `បានបញ្ចូល "${name}" ទៅក្នុងកន្ត្រកទំនិញ`
        : `"${name}" added to cart.`,
    );
    setIsCartOpen(true);
  };
  const lineKeyOf = (line) =>
    cartLineKey({ ...line, product: { id: line.productId } });
  const handleRemoveFromCart = (lineKey) => {
    setCartLines((prev) => prev.filter((l) => lineKeyOf(l) !== lineKey));
  };
  const handleUpdateQuantity = (lineKey, quantity) => {
    if (quantity <= 0) {
      handleRemoveFromCart(lineKey);
      return;
    }
    setCartLines((prev) =>
      prev.map((l) => (lineKeyOf(l) === lineKey ? { ...l, quantity } : l)),
    );
  };
  // Wishlist operations
  const handleToggleWishlist = (productId) => {
    const isSaved = wishlistIds.includes(productId);
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    );
    if (isSaved) {
      showToast(
        lang === "km"
          ? "បានដកចេញពីបញ្ជីទំនិញពេញចិត្ត"
          : "Item removed from favorites.",
      );
    } else {
      showToast(
        lang === "km"
          ? "បានបញ្ចូលទៅក្នុងបញ្ជីទំនិញពេញចិត្ត ♡"
          : "Item saved to favorites ♡",
      );
    }
  };
  // Direct buy flow from PDP
  const handleDirectBuy = (product, quantity = 1, size, color) =>
    requireLogin(() => {
      addToCart(product, quantity, size, color);
      setIsCartOpen(false);
      setIsCheckoutOpen(true);
    });
  // Navigation handler
  const handleNavClick = (tabId) => {
    if (tabId === "cart") {
      setIsCartOpen(true);
      return;
    }
    if (tabId === "favorite") {
      setIsWishlistOpen(true);
      return;
    }
    if (tabId === "account") {
      openAccount();
      return;
    }
    if (tabId === "contact") {
      setIsContactOpen(true);
      return;
    }
    if (tabId === "detail") {
      if (products[0]) setSelectedProduct(products[0]);
      return;
    }
    if (tabId === "shop" || tabId === "catalog") {
      setSelectedCategoryFilter("all");
      setActiveTab("catalog");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (tabId === "about" || tabId === "location") {
      setActiveTab("about");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const handleSelectCategory = (categoryName) => {
    setSelectedCategoryFilter(categoryName);
    setActiveTab("catalog");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const totalCartCount = cartItems.reduce(
    (acc, item) => acc + item.quantity,
    0,
  );
  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));
  const featured = products.filter((p) => p.featured);
  const featuredProducts = featured.length ? featured : products;
  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-colors duration-300 selection:bg-[#A35C5C]/20 ${theme === "dark" ? "bg-[#181212] text-[#F6EFEA]" : "bg-page text-[#2B2323]"}`}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-w-sm z-50 bg-[#261E1E] text-white px-5 py-3 rounded-2xl shadow-2xl text-sm font-medium flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 border border-[#443333]">
          <span className="w-2 h-2 rounded-full bg-[#E49E9E]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header matching screenshot */}
      <Header
        activeTab={activeTab}
        setActiveTab={handleNavClick}
        cartCount={totalCartCount}
        wishlistCount={wishlistProducts.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenAccount={openAccount}
        user={user}
        onSelectProduct={(p) => setSelectedProduct(p)}
        products={products}
        lang={lang}
        onSetLang={setLang}
        currency={currency}
        onSetCurrency={setCurrency}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Main Body Content */}
      <main className={`flex-1 ${theme === "dark" ? "" : "bg-page"}`}>
        {activeTab === "home" && (
          <>
            {/* Hero Banner Section */}
            <HeroSection
              lang={lang}
              theme={theme}
              onDiscoverClick={() => {
                setSelectedCategoryFilter("all");
                setActiveTab("catalog");
              }}
            />

            {/* 3 Categories Section (Bags, Shoes, Bag Charms) */}
            <CategoriesSection
              categories={categories}
              products={products}
              lang={lang}
              theme={theme}
              onSelectCategory={handleSelectCategory}
              onViewAllCategories={() => {
                setSelectedCategoryFilter("all");
                setActiveTab("catalog");
              }}
            />

            {/* 3 Rows x 4 Columns = 12 Featured Products */}
            <FeaturedProductsSection
              products={featuredProducts}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={(p, color) => handleAddToCart(p, 1, undefined, color)}
              onBuyNow={(p, color) => handleDirectBuy(p, 1, undefined, color)}
              onSelectProduct={(p) => setSelectedProduct(p)}
              lang={lang}
              currency={currency}
              theme={theme}
            />
          </>
        )}

        {(activeTab === "catalog" || activeTab === "shop") && (
          <ShopCatalogView
            products={products}
            categories={categories}
            selectedCategory={selectedCategoryFilter}
            onSelectCategory={setSelectedCategoryFilter}
            onBackToHome={() => setActiveTab("home")}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(p, color) => handleAddToCart(p, 1, undefined, color)}
            onBuyNow={(p, color) => handleDirectBuy(p, 1, undefined, color)}
            onSelectProduct={(p) => setSelectedProduct(p)}
            lang={lang}
            currency={currency}
            theme={theme}
          />
        )}

        {activeTab === "seller" && isApprovedSeller && (
          <SellerDashboard
            user={user}
            lang={lang}
            currency={currency}
            showToast={showToast}
            onBackToShop={() => setActiveTab("home")}
            onCatalogChanged={loadCatalog}
          />
        )}

        {(activeTab === "about" || activeTab === "location") && (
          <AboutView
            lang={lang}
            theme={theme}
            onBackToHome={() => setActiveTab("home")}
            onExploreShop={() => {
              setSelectedCategoryFilter("all");
              setActiveTab("catalog");
            }}
          />
        )}
      </main>

      {/* Footer */}
      <Footer onNavClick={handleNavClick} lang={lang} theme={theme} />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveFromCart}
        onProceedToCheckout={() =>
          requireLogin(() => {
            setIsCartOpen(false);
            setIsCheckoutOpen(true);
          })
        }
        lang={lang}
        currency={currency}
      />

      {/* Wishlist Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistProducts={wishlistProducts}
        onRemoveFromWishlist={handleToggleWishlist}
        onAddToCart={(p) => handleAddToCart(p, 1)}
        onSelectProduct={(p) => setSelectedProduct(p)}
        lang={lang}
        currency={currency}
      />

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
          onDirectBuy={handleDirectBuy}
          isWishlisted={wishlistIds.includes(selectedProduct.id)}
          onToggleWishlist={handleToggleWishlist}
          lang={lang}
          currency={currency}
          theme={theme}
        />
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <CheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          cartItems={cartItems}
          user={user}
          onOrderSuccess={() => {
            setCartLines([]);
            setCompletedOrdersCount((prev) => prev + 1);
          }}
          lang={lang}
          currency={currency}
        />
      )}

      {/* Account Modal */}
      {isAccountOpen && user && (
        <AccountModal
          isOpen={isAccountOpen}
          onClose={() => setIsAccountOpen(false)}
          user={user}
          onUserUpdate={setUser}
          onLogout={handleLogout}
          orderCount={completedOrdersCount}
          wishlistCount={wishlistProducts.length}
          lang={lang}
          currency={currency}
          showToast={showToast}
          onGoToAbout={() => handleNavClick("about")}
          onOpenSellerDashboard={
            isApprovedSeller ? openSellerDashboard : undefined
          }
        />
      )}

      {/* Login / Register Modal */}
      {isAuthOpen && (
        <AuthModal
          isOpen={isAuthOpen}
          onClose={handleCloseAuth}
          onSuccess={handleAuthSuccess}
          showGateMessage={authFromGate}
          lang={lang}
        />
      )}

      {/* Contact Modal */}
      {isContactOpen && (
        <ContactModal
          isOpen={isContactOpen}
          onClose={() => setIsContactOpen(false)}
          lang={lang}
        />
      )}
    </div>
  );
}
