import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  LayoutDashboard,
  ShoppingBag,
  Package,
  Send,
  Wallet,
  CalendarDays,
  AlertTriangle,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  Search,
  Lock,
  Check,
  Loader2,
  AlertCircle,
  Banknote,
  BellRing,
  Info,
  Receipt,
  X,
} from "lucide-react";
import { translations } from "../i18n/translations";
import { sellerApi, productToPayload } from "../services/sellerApi";
import { formatPrice, getProductName } from "../utils/format";
import { BrandLogo } from "./BrandLogo";
import { ProductFormModal } from "./ProductFormModal";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const STEPS = ["pending", "confirmed", "shipped", "delivered"];
const LOW_STOCK_AT = 5; // products with fewer than this many left are flagged

const STATUS_STYLE = {
  pending: "bg-[#FBF0DA] text-[#7A4E0C]",
  confirmed: "bg-[#E5EFFA] text-[#245482]",
  shipped: "bg-[#EDEAFB] text-[#4B3D9C]",
  delivered: "bg-[#E4F2E6] text-[#2A6438]",
  cancelled: "bg-[#F7E3E3] text-[#8A3434]",
};
const STATUS_BAR = {
  pending: "bg-[#E2B45C]",
  confirmed: "bg-[#6C9BCF]",
  shipped: "bg-[#8E80D6]",
  delivered: "bg-[#6FAE7D]",
  cancelled: "bg-[#D08A8A]",
};

const SANS = { fontFamily: "'Plus Jakarta Sans', 'Kantumruy Pro', sans-serif" };

/**
 * Seller Dashboard: sales numbers, orders, the seller's own products and
 * Telegram alerts. Sellers land here right after logging in.
 */
export const SellerDashboard = ({
  user,
  lang,
  currency,
  showToast,
  onBackToShop,
  onCatalogChanged,
}) => {
  const t = translations[lang].seller;
  const u = t.ui;
  const [tab, setTab] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formProduct, setFormProduct] = useState(undefined); // undefined = closed, null = new, object = edit
  const [busyRef, setBusyRef] = useState(null); // order or product being updated
  // KHQR screenshot viewer: null = closed, else { ref, url, loading, error }
  const [receiptView, setReceiptView] = useState(null);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    const [s, p, o] = await Promise.all([
      sellerApi.summary(),
      sellerApi.products(),
      sellerApi.orders(),
    ]);
    setIsLoading(false);
    if (!s.ok || !p.ok || !o.ok) {
      setLoadError(
        s.error || p.error || o.error || translations[lang].auth.genericError,
      );
      return;
    }
    setStats(s.stats);
    setProducts(p.products);
    setCategories(p.categories);
    setOrders(o.orders);
  }, [lang]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // After any product change: reload the dashboard and the public shop list
  const afterProductChange = (message) => {
    showToast(message);
    loadAll();
    onCatalogChanged();
  };

  const handleSaved = () => {
    setFormProduct(undefined);
    afterProductChange(t.saved);
  };

  const toggleVisible = async (product) => {
    setBusyRef(product.id);
    const result = await sellerApi.saveProduct({
      ...productToPayload(product),
      is_active: !product.isActive,
    });
    setBusyRef(null);
    if (!result.ok)
      return showToast(result.error || translations[lang].auth.genericError);
    afterProductChange(t.saved);
  };

  const handleDelete = async (product) => {
    if (!window.confirm(t.confirmDelete)) return;
    setBusyRef(product.id);
    const result = await sellerApi.deleteProduct(product.id);
    setBusyRef(null);
    if (!result.ok)
      return showToast(result.error || translations[lang].auth.genericError);
    afterProductChange(result.hidden ? t.hiddenInstead : t.deleted);
  };

  const changeStatus = async (order, status) => {
    if (
      status === "cancelled" &&
      !window.confirm(`${t.markAs} ${t.status.cancelled}?`)
    )
      return;
    setBusyRef(order.ref);
    const result = await sellerApi.setOrderStatus(order.ref, status);
    setBusyRef(null);
    if (!result.ok)
      return showToast(result.error || translations[lang].auth.genericError);
    setOrders((list) =>
      list.map((o) => (o.ref === order.ref ? result.order : o)),
    );
    showToast(t.statusUpdated);
    sellerApi.summary().then((s) => s.ok && setStats(s.stats));
  };

  const dateText = (iso) =>
    new Date(iso).toLocaleDateString(lang === "km" ? "km-KH" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  // ---------- derived lists ----------

  const countOf = (status) => orders.filter((o) => o.status === status).length;
  const lowStockProducts = products
    .filter((p) => p.stock < LOW_STOCK_AT)
    .sort((a, b) => a.stock - b.stock);

  const query = search.trim().toLowerCase();
  const visibleOrders = orders.filter(
    (o) =>
      (statusFilter === "all" || o.status === statusFilter) &&
      (!query ||
        o.ref.toLowerCase().includes(query) ||
        (o.buyer.phone || "").replace(/\s/g, "").includes(query.replace(/\s/g, "")) ||
        (o.buyer.name || "").toLowerCase().includes(query)),
  );
  const visibleProducts =
    categoryFilter === "all"
      ? products
      : products.filter((p) => String(p.categoryId) === String(categoryFilter));

  const categoryName = (p) => (lang === "km" ? p.categoryKm : p.categoryEn);
  const paymentText = (m) => (m === "card" ? t.card : m === "khqr" ? t.khqr : t.cod);

  /**
   * Open the KHQR payment screenshot. The file is private on the server, so it is
   * downloaded with the seller's token and shown from a temporary in-page address.
   */
  const openReceipt = async (order) => {
    setReceiptView({ ref: order.ref, url: "", loading: true, error: "" });
    const res = await sellerApi.receiptBlob(order.ref);
    const url = res.ok ? URL.createObjectURL(res.blob) : "";
    setReceiptView((current) => {
      // Closed (or another receipt opened) while loading: throw this one away
      if (!current || current.ref !== order.ref) {
        if (url) URL.revokeObjectURL(url);
        return current;
      }
      if (!res.ok) return { ...current, loading: false, error: res.status === 404 ? u.receiptMissing : u.receiptError };
      return { ...current, loading: false, url };
    });
  };

  const closeReceipt = () => {
    setReceiptView((current) => {
      if (current?.url) URL.revokeObjectURL(current.url);
      return null;
    });
  };

  // Close the viewer with the Escape key
  useEffect(() => {
    if (!receiptView) return undefined;
    const onKey = (e) => e.key === "Escape" && closeReceipt();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [receiptView]);

  /** "View receipt" for KHQR orders (or a note when the screenshot is missing). */
  const receiptButton = (o) => {
    if (o.paymentMethod !== "khqr") return null;
    if (!o.hasReceipt) {
      return <span className="text-[11px] text-[#8A3434] whitespace-nowrap">{u.noReceipt}</span>;
    }
    return (
      <button
        type="button"
        onClick={() => openReceipt(o)}
        className="min-h-11 sm:min-h-8 inline-flex items-center gap-1.5 px-3 rounded-full border border-[#D9CCBF] text-[#4A3D35] hover:border-[#6B4E3D] hover:bg-[#F7F2EC] text-xs font-semibold whitespace-nowrap transition cursor-pointer"
      >
        <Receipt className="w-3.5 h-3.5" /> {u.viewReceipt}
      </button>
    );
  };

  // ---------- shared pieces (plain render helpers) ----------

  const card = "bg-white rounded-2xl border border-[#ECE3D9]";
  const th =
    "px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6E5F55] whitespace-nowrap";
  const td = "px-4 py-3 align-top";

  const statusBadge = (status) => (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-semibold ${STATUS_STYLE[status] || ""}`}
    >
      {status === "cancelled" && <Lock className="w-3 h-3" />}
      {status === "cancelled" ? u.cancelledLocked : t.status[status] || status}
    </span>
  );

  const stepStrip = (status) => {
    if (status === "cancelled") return null;
    const at = STEPS.indexOf(status);
    return (
      <div className="flex items-center gap-1 mt-2" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span
            key={s}
            title={t.status[s]}
            className={`h-1.5 w-6 rounded-full ${i <= at ? "bg-[#6B4E3D]" : "bg-[#ECE3D9]"}`}
          />
        ))}
      </div>
    );
  };

  /** The next-step button, plus Cancel when the server allows it. */
  const orderActions = (order, compact = false) => {
    const next = order.nextStatuses.filter((s) => s !== "cancelled");
    const canCancel = order.nextStatuses.includes("cancelled");
    const busy = busyRef === order.ref;
    if (order.nextStatuses.length === 0) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-[#6E5F55] whitespace-nowrap">
          {order.status === "cancelled" ? (
            <>
              <Lock className="w-3.5 h-3.5" /> {u.locked}
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5" /> {u.completed}
            </>
          )}
        </span>
      );
    }
    return (
      <div className="flex flex-wrap gap-2">
        {next.slice(0, compact ? 1 : next.length).map((s) => (
          <button
            key={s}
            onClick={() => changeStatus(order, s)}
            disabled={busy}
            className="min-h-11 sm:min-h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-full bg-[#6B4E3D] hover:bg-[#5A4033] text-white text-xs font-semibold whitespace-nowrap transition cursor-pointer disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : compact ? (
              <>
                <ArrowRight className="w-3.5 h-3.5" /> {t.status[s]}
              </>
            ) : (
              `${t.markAs} ${t.status[s]}`
            )}
          </button>
        ))}
        {canCancel && !compact && (
          <button
            onClick={() => changeStatus(order, "cancelled")}
            disabled={busy}
            className="min-h-11 sm:min-h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-full border border-[#E3B9B9] text-[#8A3434] hover:bg-[#F7E3E3] text-xs font-semibold whitespace-nowrap transition cursor-pointer disabled:opacity-60"
          >
            <X className="w-3.5 h-3.5" /> {u.cancelOrder}
          </button>
        )}
      </div>
    );
  };

  const itemsText = (order) =>
{
    const n = order.items.reduce((sum, i) => sum + i.quantity, 0);
    return `${n} ${n === 1 ? u.item : u.items}`;
  };

  const stockBar = (stock) => {
    const pct = Math.max(6, Math.min(100, (stock / LOW_STOCK_AT) * 100));
    const color = stock <= 2 ? "bg-[#A33A3A]" : "bg-[#C98A3D]";
    return (
      <div className="h-1.5 w-full rounded-full bg-[#F3ECE4] overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    );
  };

  const empty = (text) => (
    <div className={`${card} p-8 text-center text-sm text-[#6E5F55]`}>{text}</div>
  );

  // ---------- tabs ----------

  // Phone layout (below md): cards instead of wide tables, so actions stay in reach

  const orderCard = (o, compact = false) => (
    <li key={o.ref} className={`${card} p-4 space-y-3 ${o.status === "cancelled" ? "bg-[#FCFAF8]" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-[#2C1E16]">{o.ref}</p>
          <p className="text-[11px] text-[#6E5F55]">{dateText(o.createdAt)}</p>
        </div>
        <div className="text-right shrink-0">
          {statusBadge(o.status)}
          {stepStrip(o.status)}
        </div>
      </div>
      {!compact && (
        <div className="text-sm">
          <p className="text-[#2C1E16] font-medium">{o.buyer.name}</p>
          <a href={`tel:${o.buyer.phone}`} className="inline-flex items-center min-h-11 text-[#4A3D35] underline">
            {o.buyer.phone}
          </a>
          <p className="text-xs text-[#6E5F55] break-words">
            {o.buyer.address}, {o.buyer.city}
          </p>
        </div>
      )}
      <ul className="text-sm divide-y divide-[#F3ECE4] border-y border-[#F3ECE4]">
        {o.items.map((i) => (
          <li key={i.id} className="py-2 flex justify-between gap-3">
            <span className="min-w-0 break-words text-[#4A3D35]">
              {i.name} <span className="text-[#6E5F55]">× {i.quantity}</span>
              {(i.size || i.color) && (
                <span className="block text-[11px] text-[#6E5F55]">
                  {[i.size, i.color].filter(Boolean).join(" · ")}
                </span>
              )}
            </span>
            <span className="whitespace-nowrap text-[#4A3D35]">{formatPrice(i.totalUsd, currency)}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-[#2C1E16]">
            <span className="font-bold">{formatPrice(o.totalUsd, currency)}</span>{" "}
            <span className="text-[11px] text-[#6E5F55]">· {paymentText(o.paymentMethod)}</span>
          </p>
          {receiptButton(o)}
        </div>
        {orderActions(o, compact)}
      </div>
    </li>
  );

  const productCard = (p) => {
    const busy = busyRef === p.id;
    return (
      <li key={p.id} className={`${card} p-3 flex gap-3 ${p.isActive ? "" : "bg-[#FCFAF8]"}`}>
        <img
          src={p.image}
          alt=""
          className={`w-20 h-20 shrink-0 rounded-xl object-cover bg-[#F3ECE4] ${p.isActive ? "" : "opacity-60"}`}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="font-medium text-[#2C1E16] leading-snug break-words">{getProductName(p, lang)}</p>
          <p className="text-xs text-[#6E5F55]">
            {categoryName(p)} · {p.soldQuantity} {t.sold}
          </p>
          <p className="text-sm flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-[#2C1E16]">{formatPrice(p.priceUsd, currency)}</span>
            {p.originalPriceUsd > p.priceUsd && (
              <>
                <span className="text-[11px] text-[#6E5F55] line-through">{formatPrice(p.originalPriceUsd, currency)}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#9E4F4F] text-white text-[10px] font-bold">
                  -{p.discountPercent || Math.round((1 - p.priceUsd / p.originalPriceUsd) * 100)}%
                </span>
              </>
            )}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                p.isActive ? "bg-[#E4F2E6] text-[#2A6438]" : "bg-[#EFEBE7] text-[#5F534B]"
              }`}
            >
              {p.isActive ? t.visible : t.hidden}
            </span>
            {p.featured && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F6EBDD] text-[#7A4E0C]">
                {u.featured}
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FAF7F2] ${
                p.stock < LOW_STOCK_AT ? (p.stock <= 2 ? "text-[#A33A3A]" : "text-[#9A4F12]") : "text-[#4A3D35]"
              }`}
            >
              {p.stock === 0 ? t.soldOut : `${p.stock} ${t.inStock}`}
            </span>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => setFormProduct(p)}
              className="flex-1 min-h-11 inline-flex items-center justify-center gap-1.5 px-3 rounded-full border border-[#ECE3D9] bg-white text-xs font-semibold text-[#2C1E16] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" /> {t.edit}
            </button>
            <button
              onClick={() => toggleVisible(p)}
              disabled={busy}
              aria-label={p.isActive ? t.hide : t.show}
              className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-full border border-[#ECE3D9] bg-white text-[#4A3D35] cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : p.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            {!(p.soldQuantity > 0) && (
              <button
                onClick={() => handleDelete(p)}
                disabled={busy}
                aria-label={t.delete}
                className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-full border border-[#E3B9B9] bg-white text-[#8A3434] cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </li>
    );
  };

  const NAV = [
    { id: "dashboard", label: u.navDashboard, Icon: LayoutDashboard },
    { id: "orders", label: u.navOrders, Icon: ShoppingBag, count: countOf("pending") },
    { id: "products", label: u.navProducts, Icon: Package },
    { id: "telegram", label: u.navTelegram, Icon: Send },
  ];

  const renderDashboard = () => {
    const totalOrders = stats ? stats.orders : orders.length;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 xs:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {/* Total sales */}
          <div className={`${card} p-4 sm:p-5 min-w-0`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#6E5F55]">{u.totalSales}</p>
              <Wallet className="w-4 h-4 text-[#6B4E3D]" />
            </div>
            <p className="font-serif text-2xl sm:text-[28px] font-bold text-[#2C1E16] mt-2 break-words">
              {formatPrice(stats?.revenueUsd || 0, currency)}
            </p>
            <p className="text-[11px] text-[#6E5F55] mt-1">
              {stats?.itemsSold || 0} {u.itemsSold}
            </p>
          </div>
          {/* Sales today */}
          <div className={`${card} p-4 sm:p-5 min-w-0`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#6E5F55]">{u.salesToday}</p>
              <CalendarDays className="w-4 h-4 text-[#6B4E3D]" />
            </div>
            <p className="font-serif text-2xl sm:text-[28px] font-bold text-[#2C1E16] mt-2 break-words">
              {formatPrice(stats?.todayUsd || 0, currency)}
            </p>
            <p className="text-[11px] text-[#6E5F55] mt-1">
              {stats?.pendingOrders || 0} {t.statPending}
            </p>
          </div>
          {/* Total orders + status breakdown */}
          <div className={`${card} p-4 sm:p-5 min-w-0`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#6E5F55]">{u.totalOrders}</p>
              <ShoppingBag className="w-4 h-4 text-[#6B4E3D]" />
            </div>
            <p className="font-serif text-2xl sm:text-[28px] font-bold text-[#2C1E16] mt-2">
              {totalOrders}
            </p>
            {totalOrders > 0 && (
              <div className="flex h-1.5 rounded-full overflow-hidden mt-2 bg-[#F3ECE4]">
                {STATUSES.map((s) => {
                  const n = stats?.byStatus?.[s] ?? countOf(s);
                  return n > 0 ? (
                    <div
                      key={s}
                      title={`${t.status[s]}: ${n}`}
                      className={STATUS_BAR[s]}
                      style={{ width: `${(n / totalOrders) * 100}%` }}
                    />
                  ) : null;
                })}
              </div>
            )}
            <p className="text-[11px] text-[#6E5F55] mt-1.5 flex flex-wrap gap-x-2">
              {STATUSES.map((s) => {
                const n = stats?.byStatus?.[s] ?? countOf(s);
                return n > 0 ? (
                  <span key={s}>
                    {t.status[s]} {n}
                  </span>
                ) : null;
              })}
            </p>
          </div>
          {/* Low stock */}
          <button
            onClick={() => setTab("products")}
            className={`${card} p-4 sm:p-5 min-w-0 flex flex-col text-left cursor-pointer hover:border-[#D9C9B8] transition`}
          >
            <div className="w-full flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#6E5F55]">{u.lowStockAlerts}</p>
              <AlertTriangle
                className={`w-4 h-4 ${lowStockProducts.length ? "text-[#9A4F12]" : "text-[#6B4E3D]"}`}
              />
            </div>
            <p
              className={`font-serif text-2xl sm:text-[28px] font-bold mt-2 ${lowStockProducts.length ? "text-[#9A4F12]" : "text-[#2C1E16]"}`}
            >
              {lowStockProducts.length}
            </p>
            <p className="text-[11px] text-[#6E5F55] mt-1">{u.lowStockSub}</p>
          </button>
        </div>

        <div className="grid 2xl:grid-cols-[minmax(0,1fr)_320px] gap-4 sm:gap-6">
          {/* Recent orders */}
          <div className={`${card} min-w-0`}>
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 sm:pt-5 pb-3">
              <h2 className="font-serif text-lg font-bold text-[#2C1E16]">{u.recentOrders}</h2>
              {orders.length > 0 && (
                <button
                  onClick={() => setTab("orders")}
                  className="inline-flex items-center min-h-11 sm:min-h-0 text-xs font-semibold text-[#6B4E3D] hover:underline cursor-pointer"
                >
                  {t.viewAll} →
                </button>
              )}
            </div>
            {orders.length === 0 ? (
              <p className="px-5 pb-6 text-sm text-[#6E5F55]">{t.noOrders}</p>
            ) : (
              <>
              <ul className="md:hidden space-y-3 px-3 pb-3">{orders.slice(0, 5).map((o) => orderCard(o, true))}</ul>
              <div className="hidden md:block overflow-x-auto overscroll-x-contain border-t border-[#ECE3D9]">
                <table className="w-full min-w-[540px] text-sm">
                  <thead className="bg-[#FAF7F2]">
                    <tr>
                      <th className={th}>{u.colOrder}</th>
                      <th className={th}>{u.colItems}</th>
                      <th className={th}>{u.colTotal}</th>
                      <th className={th}>{u.colStatus}</th>
                      <th className={th}>{u.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3ECE4]">
                    {orders.slice(0, 5).map((o) => (
                      <tr key={o.ref}>
                        <td className={td}>
                          <p className="font-semibold text-[#2C1E16] whitespace-nowrap">{o.ref}</p>
                          <p className="text-[11px] text-[#6E5F55] whitespace-nowrap">
                            {dateText(o.createdAt)} ·{" "}
                            <a href={`tel:${o.buyer.phone}`} className="hover:underline">
                              {o.buyer.phone}
                            </a>
                          </p>
                        </td>
                        <td className={`${td} text-[#4A3D35] whitespace-nowrap`}>{itemsText(o)}</td>
                        <td className={`${td} font-semibold text-[#2C1E16] whitespace-nowrap`}>
                          {formatPrice(o.totalUsd, currency)}
                        </td>
                        <td className={td}>{statusBadge(o.status)}</td>
                        <td className={td}>{orderActions(o, true)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </div>

          {/* Low-stock list */}
          <div className={`${card} p-4 sm:p-5 min-w-0`}>
            <h2 className="font-serif text-lg font-bold text-[#2C1E16] flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-[#9A4F12]" /> {t.lowStock}
            </h2>
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-[#6E5F55]">{u.noLowStock}</p>
            ) : (
              <ul className="grid sm:grid-cols-2 2xl:grid-cols-1 gap-x-8 gap-y-3">
                {lowStockProducts.slice(0, 6).map((p) => (
                  <li key={p.id} className="flex items-center gap-3">
                    <img
                      src={p.image}
                      alt=""
                      className="w-10 h-10 shrink-0 rounded-lg object-cover bg-[#F3ECE4]"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm text-[#2C1E16] truncate">{getProductName(p, lang)}</p>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${p.stock <= 2 ? "text-[#A33A3A]" : "text-[#9A4F12]"}`}
                        >
                          {p.stock === 0 ? t.soldOut : `${p.stock} ${t.left}`}
                        </span>
                      </div>
                      {stockBar(p.stock)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderOrders = () => (
    <div className="space-y-4">
      <div className="flex flex-col xl:flex-row xl:items-center gap-3">
        <label className="relative flex-1 min-w-0 xl:max-w-sm">
          <span className="sr-only">{u.searchOrders}</span>
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E5F55] pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={u.searchOrders}
            className="w-full min-h-11 pl-10 pr-4 rounded-full border border-[#ECE3D9] bg-white text-sm text-[#2C1E16] placeholder:text-[#8F8178] focus:outline-none focus:border-[#6B4E3D]"
          />
        </label>
        <div className="flex gap-2 overflow-x-auto overscroll-x-contain scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          {["all", ...STATUSES].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              aria-pressed={statusFilter === s}
              className={`shrink-0 whitespace-nowrap min-h-11 sm:min-h-9 px-3.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                statusFilter === s
                  ? "bg-[#2C1E16] border-[#2C1E16] text-white"
                  : "bg-white border-[#ECE3D9] text-[#4A3D35] hover:border-[#6B4E3D]"
              }`}
            >
              {s === "all" ? t.all : t.status[s]} ({s === "all" ? orders.length : countOf(s)})
            </button>
          ))}
        </div>
      </div>

      <p className="flex items-start gap-2 text-xs text-[#6E5F55]">
        <Info className="w-4 h-4 shrink-0 text-[#6B4E3D]" /> {u.cancelNote}
      </p>

      {visibleOrders.length === 0 ? (
        empty(orders.length === 0 ? t.noOrders : u.noMatch)
      ) : (
        <>
        <ul className="xl:hidden grid md:grid-cols-2 gap-3 items-start">{visibleOrders.map((o) => orderCard(o))}</ul>
        <div className={`${card} hidden xl:block overflow-x-auto overscroll-x-contain`}>
          <table className="w-full min-w-[920px] text-sm">
            <thead className="bg-[#FAF7F2]">
              <tr>
                <th className={th}>{u.colOrder}</th>
                <th className={th}>{u.colCustomer}</th>
                <th className={th}>{u.colItems}</th>
                <th className={th}>{u.colTotal}</th>
                <th className={th}>{u.colStatus}</th>
                <th className={th}>{u.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE4]">
              {visibleOrders.map((o) => (
                <tr key={o.ref} className={o.status === "cancelled" ? "bg-[#FCFAF8]" : undefined}>
                  <td className={td}>
                    <p className="font-semibold text-[#2C1E16] whitespace-nowrap">{o.ref}</p>
                    <p className="text-[11px] text-[#6E5F55] whitespace-nowrap">{dateText(o.createdAt)}</p>
                  </td>
                  <td className={`${td} max-w-[220px]`}>
                    <p className="text-[#2C1E16] font-medium">{o.buyer.name}</p>
                    <a href={`tel:${o.buyer.phone}`} className="text-xs text-[#4A3D35] hover:underline">
                      {o.buyer.phone}
                    </a>
                    <p className="text-[11px] text-[#6E5F55] break-words mt-0.5">
                      {o.buyer.address}, {o.buyer.city}
                    </p>
                  </td>
                  <td className={`${td} max-w-[240px]`}>
                    <ul className="space-y-1">
                      {o.items.map((i) => (
                        <li key={i.id} className="text-[#4A3D35]">
                          {i.name} <span className="text-[#6E5F55]">× {i.quantity}</span>
                          {(i.size || i.color) && (
                            <span className="block text-[11px] text-[#6E5F55]">
                              {[i.size, i.color].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className={td}>
                    <p className="font-semibold text-[#2C1E16] whitespace-nowrap">
                      {formatPrice(o.totalUsd, currency)}
                    </p>
                    <p className="text-[11px] text-[#6E5F55] whitespace-nowrap">{paymentText(o.paymentMethod)}</p>
                    {o.paymentMethod === "khqr" && <div className="mt-1.5">{receiptButton(o)}</div>}
                  </td>
                  <td className={td}>
                    {statusBadge(o.status)}
                    {stepStrip(o.status)}
                  </td>
                  <td className={td}>{orderActions(o)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );

  const renderProducts = () => (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto overscroll-x-contain scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          {[{ id: "all", label: t.all }, ...categories.map((c) => ({ id: c.id, label: lang === "km" ? c.nameKm : c.nameEn }))].map(
            (c) => (
              <button
                key={c.id}
                onClick={() => setCategoryFilter(c.id)}
                aria-pressed={String(categoryFilter) === String(c.id)}
                className={`shrink-0 whitespace-nowrap min-h-11 sm:min-h-9 px-3.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  String(categoryFilter) === String(c.id)
                    ? "bg-[#2C1E16] border-[#2C1E16] text-white"
                    : "bg-white border-[#ECE3D9] text-[#4A3D35] hover:border-[#6B4E3D]"
                }`}
              >
                {c.label}
              </button>
            ),
          )}
        </div>
        <button
          onClick={() => setFormProduct(null)}
          className="min-h-11 shrink-0 inline-flex items-center justify-center gap-2 px-5 rounded-full bg-[#6B4E3D] hover:bg-[#5A4033] text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> {t.addProduct}
        </button>
      </div>

      {visibleProducts.length === 0 ? (
        empty(t.noProducts)
      ) : (
        <>
        <ul className="xl:hidden grid md:grid-cols-2 gap-3 items-start">{visibleProducts.map((p) => productCard(p))}</ul>
        <div className={`${card} hidden xl:block overflow-x-auto overscroll-x-contain`}>
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-[#FAF7F2]">
              <tr>
                <th className={th}>{u.colProduct}</th>
                <th className={th}>{u.colCategory}</th>
                <th className={th}>{u.colPrice}</th>
                <th className={th}>{u.colStock}</th>
                <th className={th}>{u.colShop}</th>
                <th className={`${th} text-right`}>{u.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE4]">
              {visibleProducts.map((p) => {
                const discount =
                  p.discountPercent ||
                  (p.originalPriceUsd > p.priceUsd
                    ? Math.round((1 - p.priceUsd / p.originalPriceUsd) * 100)
                    : 0);
                const busy = busyRef === p.id;
                return (
                  <tr key={p.id} className={p.isActive ? undefined : "bg-[#FCFAF8]"}>
                    <td className={td}>
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <img
                          src={p.image}
                          alt=""
                          className={`w-12 h-12 shrink-0 rounded-xl object-cover bg-[#F3ECE4] ${p.isActive ? "" : "opacity-60"}`}
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-[#2C1E16] leading-snug">{p.nameEn || getProductName(p, lang)}</p>
                          {p.nameKm && p.nameKm !== p.nameEn && (
                            <p className="text-xs text-[#6E5F55] leading-snug" style={{ fontFamily: "'Kantumruy Pro', sans-serif" }}>
                              {p.nameKm}
                            </p>
                          )}
                          <p className="text-[11px] text-[#6E5F55] mt-0.5">
                            {p.soldQuantity} {t.sold}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className={`${td} text-[#4A3D35] whitespace-nowrap`}>{categoryName(p)}</td>
                    <td className={td}>
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="font-semibold text-[#2C1E16]">{formatPrice(p.priceUsd, currency)}</span>
                        {discount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#9E4F4F] text-white text-[10px] font-bold">
                            -{discount}%
                          </span>
                        )}
                      </div>
                      {p.originalPriceUsd > p.priceUsd && (
                        <p className="text-[11px] text-[#6E5F55] line-through whitespace-nowrap">
                          {formatPrice(p.originalPriceUsd, currency)}
                        </p>
                      )}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      <p
                        className={`font-semibold ${
                          p.stock === 0
                            ? "text-[#A33A3A]"
                            : p.stock < LOW_STOCK_AT
                              ? p.stock <= 2
                                ? "text-[#A33A3A]"
                                : "text-[#9A4F12]"
                              : "text-[#2C1E16]"
                        }`}
                      >
                        {p.stock === 0 ? t.soldOut : p.stock}
                      </p>
                      {p.stock > 0 && p.stock < LOW_STOCK_AT && (
                        <p className="text-[11px] text-[#9A4F12] inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> {u.lowWarning}
                        </p>
                      )}
                    </td>
                    <td className={td}>
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                            p.isActive ? "bg-[#E4F2E6] text-[#2A6438]" : "bg-[#EFEBE7] text-[#5F534B]"
                          }`}
                        >
                          {p.isActive ? t.visible : t.hidden}
                        </span>
                        {p.featured && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap bg-[#F6EBDD] text-[#7A4E0C]">
                            {u.featured}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className={td}>
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setFormProduct(p)}
                          className="min-h-11 sm:min-h-9 inline-flex items-center gap-1.5 px-3.5 rounded-full border border-[#ECE3D9] bg-white text-xs font-semibold text-[#2C1E16] hover:border-[#6B4E3D] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" /> {t.edit}
                        </button>
                        <button
                          onClick={() => toggleVisible(p)}
                          disabled={busy}
                          title={p.isActive ? t.hide : t.show}
                          aria-label={p.isActive ? t.hide : t.show}
                          className="w-11 h-11 sm:w-9 sm:h-9 shrink-0 inline-flex items-center justify-center rounded-full border border-[#ECE3D9] bg-white text-[#4A3D35] hover:border-[#6B4E3D] cursor-pointer disabled:opacity-60"
                        >
                          {busy ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : p.isActive ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                        {/* Sold products can only be hidden, so old orders stay correct */}
                        {!(p.soldQuantity > 0) && (
                          <button
                            onClick={() => handleDelete(p)}
                            disabled={busy}
                            title={t.delete}
                            aria-label={t.delete}
                            className="w-11 h-11 sm:w-9 sm:h-9 shrink-0 inline-flex items-center justify-center rounded-full border border-[#E3B9B9] bg-white text-[#8A3434] hover:bg-[#F7E3E3] cursor-pointer disabled:opacity-60"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
      <p className="text-[11px] text-[#6E5F55]">{u.deleteNote}</p>
    </div>
  );

  const renderTelegram = () => {
    const sample = orders[0];
    const lines = sample
      ? {
          ref: sample.ref,
          date: dateText(sample.createdAt),
          items: sample.items.map((i) => ({
            key: i.id,
            name: i.name,
            options: [i.size, i.color].filter(Boolean).join(" · "),
            qty: i.quantity,
            total: i.totalUsd,
          })),
          total: sample.totalUsd,
          payment: paymentText(sample.paymentMethod),
          buyer: `${sample.buyer.name} · ${sample.buyer.phone}`,
          address: `${sample.buyer.address}, ${sample.buyer.city}`,
        }
      : {
          ref: "CO-000123",
          date: dateText(new Date().toISOString()),
          items: [{ key: 1, name: "Leather Tote Bag", options: "Brown", qty: 1, total: 34 }],
          total: 34,
          payment: t.cod,
          buyer: "Sokha · 012 345 678",
          address: "St. 271, Phnom Penh",
        };
    const money = (v) => "$" + Number(v).toFixed(2);

    return (
      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 items-start">
        <div className="space-y-4 min-w-0">
          <div className={`${card} p-5 sm:p-6`}>
            <div className="flex items-start gap-3">
              <span
                className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center ${
                  user.telegramConnected ? "bg-[#E4F2E6] text-[#2A6438]" : "bg-[#F3ECE4] text-[#6B4E3D]"
                }`}
              >
                <Send className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-serif text-lg font-bold text-[#2C1E16]">
                  {user.telegramConnected ? u.tgOn : u.tgOff}
                </h2>
                <p className="text-sm text-[#4A3D35] mt-1">
                  {user.telegramConnected ? u.tgOnDesc : u.tgOffDesc}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled
              aria-describedby="tg-test-note"
              className="mt-5 w-full min-h-11 inline-flex items-center justify-center gap-2 px-5 rounded-full bg-[#6B4E3D] text-white text-sm font-semibold opacity-50 cursor-not-allowed"
            >
              <BellRing className="w-4 h-4" /> {u.tgTest}
            </button>
            <p id="tg-test-note" className="mt-2 text-[11px] text-[#6E5F55] text-center">
              {u.tgTestNote}
            </p>
          </div>

          <div className={`${card} p-5 sm:p-6`}>
            <h3 className="text-sm font-semibold text-[#2C1E16] mb-3">{u.tgWhenTitle}</h3>
            <ul className="space-y-2.5 text-sm text-[#4A3D35]">
              <li className="flex gap-2.5">
                <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#2A6438]" /> {u.tgWhenNew}
              </li>
              <li className="flex gap-2.5">
                <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#2A6438]" /> {u.tgWhenBuyer}
              </li>
            </ul>
          </div>
        </div>

        {/* Message preview */}
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#6E5F55] mb-2">
            {u.tgPreview} · {sample ? u.tgFromOrder : u.tgSample}
          </p>
          <div className="rounded-2xl bg-[#DCE6EE] p-3 sm:p-4">
            <div className="max-w-sm bg-white rounded-2xl rounded-bl-md shadow-sm p-4 text-[13px] leading-relaxed text-[#1F2328] break-words" style={{ fontFamily: "system-ui, sans-serif" }}>
              <p>
                🛎 <b>New order!</b> Open the seller dashboard to confirm it.
              </p>
              <p className="mt-3">
                🧾 <b>CarryOn — Receipt</b>
              </p>
              <p>
                Order: <code className="px-1 rounded bg-[#F0F2F4] text-[12px]">{lines.ref}</code>
              </p>
              <p>Date: {lines.date}</p>
              <p className="mt-3">
                <b>Items</b>
              </p>
              {lines.items.map((i) => (
                <div key={i.key}>
                  <p>• {i.name}</p>
                  {i.options && <p className="pl-3 italic text-[#57606A]">{i.options}</p>}
                  <p className="pl-3">
                    {i.qty} × {money(i.total / i.qty)} = <b>{money(i.total)}</b>
                  </p>
                </div>
              ))}
              <p className="mt-3">
                <b>Total: {money(lines.total)}</b>
              </p>
              <p>Payment: {lines.payment}</p>
              <p className="mt-3">
                <b>Deliver to</b>
              </p>
              <p>{lines.buyer}</p>
              <p>{lines.address}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const titles = {
    dashboard: [u.navDashboard, u.dashboardSub],
    orders: [u.navOrders, u.ordersSub],
    products: [u.navProducts, u.productsSub],
    telegram: [u.navTelegram, u.telegramSub],
  };

  // ---------- page ----------

  return (
    // modal-panel + seller-ui: dark-mode colour remapping lives in index.css
    <section className="modal-panel seller-ui bg-[#FAF7F2] min-h-[70vh]" style={SANS}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
        {/* Seller bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6">
          <button
            onClick={onBackToShop}
            className="inline-flex items-center gap-1.5 min-h-11 text-xs font-medium text-[#6E5F55] hover:text-[#6B4E3D] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {t.backToShop}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full text-[11px] font-semibold ${
                user.telegramConnected ? "bg-[#E4F2E6] text-[#2A6438]" : "bg-[#F3ECE4] text-[#6E5F55]"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${user.telegramConnected ? "bg-[#2A6438]" : "bg-[#B9A99B]"}`}
              />
              <span className="hidden sm:inline">{user.telegramConnected ? u.tgOn : u.tgOff}</span>
              <span className="sm:hidden" title={user.telegramConnected ? u.tgOn : u.tgOff}>
                Telegram {user.telegramConnected ? "✓" : "✕"}
              </span>
            </span>
            <span className="inline-flex items-center gap-2 min-h-9 pl-1 pr-3 rounded-full bg-white border border-[#ECE3D9]">
              <span className="w-7 h-7 rounded-full bg-[#2C1E16] text-white text-xs font-bold flex items-center justify-center">
                {(user.name || "S").charAt(0).toUpperCase()}
              </span>
              <span className="text-xs leading-tight">
                <span className="block font-semibold text-[#2C1E16] max-w-[140px] truncate">{user.name}</span>
                <span className="block text-[10px] text-[#6E5F55]">{u.sellerAccount}</span>
              </span>
            </span>
            <button
              onClick={loadAll}
              disabled={isLoading}
              aria-label={t.refresh}
              title={t.refresh}
              className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full border border-[#ECE3D9] bg-white text-[#4A3D35] hover:border-[#6B4E3D] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-[232px_minmax(0,1fr)] gap-5 lg:gap-8 items-start">
          {/* Sidebar (a scrolling strip on phones and tablets) */}
          <aside className="lg:sticky lg:top-24 space-y-4 min-w-0">
            <nav
              aria-label={t.dashboard}
              className="bg-[#2C1E16] rounded-2xl p-1.5 lg:p-3 flex lg:flex-col gap-1 overflow-x-auto overscroll-x-contain scrollbar-none"
            >
              <div className="hidden lg:block px-3 pt-2 pb-3">
                <BrandLogo className="h-20" alt={translations[lang].brand.logoAlt} />
                <span className="block mt-2 text-[10px] font-semibold tracking-[0.2em] text-[#C9B8A8]">SELLER</span>
              </div>
              {NAV.map(({ id, label, Icon, count }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  aria-current={tab === id ? "page" : undefined}
                  className={`shrink-0 whitespace-nowrap min-h-11 flex items-center gap-2.5 px-3.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                    tab === id
                      ? "bg-[#FAF7F2] text-[#2C1E16]"
                      : "text-[#D9CCC0] hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="lg:flex-1 text-left">{label}</span>
                  {count > 0 && (
                    <span
                      className={`min-w-5 h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                        tab === id ? "bg-[#6B4E3D] text-white" : "bg-[#E2B45C] text-[#2C1E16]"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="hidden lg:block rounded-2xl border border-[#ECE3D9] bg-white p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#2C1E16]">
                <Banknote className="w-4 h-4 text-[#6B4E3D]" /> {u.codTitle}
              </p>
              <p className="text-xs text-[#6E5F55] mt-1.5 leading-relaxed">{u.codText}</p>
            </div>
          </aside>

          {/* Content */}
          <div className="min-w-0 space-y-5">
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#2C1E16]">{titles[tab][0]}</h1>
              <p className="text-sm text-[#6E5F55] mt-1">{titles[tab][1]}</p>
            </div>

            {loadError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-xl border border-[#E3B9B9] bg-[#F7E3E3] text-sm text-[#8A3434]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {loadError}
              </div>
            )}

            {isLoading && !stats ? (
              <p className="text-sm text-[#6E5F55] flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> {t.loading}
              </p>
            ) : (
              <>
                {tab === "dashboard" && renderDashboard()}
                {tab === "orders" && renderOrders()}
                {tab === "products" && renderProducts()}
                {tab === "telegram" && renderTelegram()}
              </>
            )}
          </div>
        </div>
      </div>

      {formProduct !== undefined && (
        <ProductFormModal
          isOpen
          product={formProduct}
          categories={categories}
          onClose={() => setFormProduct(undefined)}
          onSaved={handleSaved}
          lang={lang}
        />
      )}

      {receiptView && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2C1E16]/60 p-4"
          onClick={closeReceipt}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-title"
            className="w-full max-w-md max-h-[92vh] flex flex-col bg-white rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#ECE3D9]">
              <div className="min-w-0">
                <h3 id="receipt-title" className="font-semibold text-[#2C1E16]">
                  {u.receiptTitle}
                </h3>
                <p className="text-xs text-[#6E5F55]">{receiptView.ref}</p>
              </div>
              <button
                type="button"
                onClick={closeReceipt}
                aria-label={u.closeReceipt}
                className="w-11 h-11 sm:w-9 sm:h-9 shrink-0 inline-flex items-center justify-center rounded-full hover:bg-[#F3ECE4] text-[#4A3D35] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-auto bg-[#F7F2EC] p-4 flex items-center justify-center">
              {receiptView.loading && (
                <p className="text-sm text-[#6E5F55] flex items-center gap-2 py-10">
                  <Loader2 className="w-4 h-4 animate-spin" /> {u.receiptLoading}
                </p>
              )}
              {receiptView.error && (
                <p className="text-sm text-[#8A3434] flex items-center gap-2 py-10">
                  <AlertCircle className="w-4 h-4" /> {receiptView.error}
                </p>
              )}
              {receiptView.url && (
                <img
                  src={receiptView.url}
                  alt={`${u.receiptTitle} ${receiptView.ref}`}
                  className="max-w-full max-h-[70vh] object-contain rounded-lg"
                />
              )}
            </div>
            <p className="px-5 py-3 text-xs text-[#6E5F55] border-t border-[#ECE3D9]">{u.receiptHint}</p>
          </div>
        </div>
      )}
    </section>
  );
};
