import { img } from "../utils/assets";

// Real Laravel API only: accounts, products and orders always come from the server.
const API_BASE_URL =
  // Default '/api/v1' goes through the website's own address (Vite proxy -> Laravel),
  // so it works from any device on the network, not only this computer.
  (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(/\/$/, "");

const JSON_HEADERS = {
  "Content-Type": "application/json",
  Accept: "application/json",
};

// ---- Login token (Laravel Sanctum) ----
const TOKEN_KEY = "carryon:token";
export const authToken = {
  get() {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      else window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

const authHeaders = () => {
  const token = authToken.get();
  return token
    ? { ...JSON_HEADERS, Authorization: `Bearer ${token}` }
    : JSON_HEADERS;
};

/** Called when the server says the token is no longer valid (set by the app). */
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

/**
 * Authenticated JSON request. Returns { ok, status, data, error }.
 * Never throws: network problems come back as { ok: false, status: 0 }.
 */
const request = async (method, path, body) => {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: authHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) {
      authToken.set(null);
      onUnauthorized();
    }
    if (!res.ok) {
      return { ok: false, status: res.status, error: await readError(res) };
    }
    const json = await res.json();
    return { ok: true, status: res.status, data: json.data };
  } catch {
    return { ok: false, status: 0, error: null };
  }
};

const mapUser = (u) => ({
  id: u.id,
  name: u.name,
  phone: u.phone,
  role: u.role, // 'buyer' | 'seller'
  sellerStatus: u.seller_status || null, // 'pending' | 'approved' | null (buyers)
  telegramConnected: !!u.telegram_connected,
  telegramUsername: u.telegram_username || null,
});

const mapOrder = (o) => ({
  ref: o.order_ref,
  status: o.status,
  totalUsd: Number(o.total_usd),
  createdAt: o.created_at,
  receiptSentAt: o.receipt_sent_at,
  itemCount: (o.items || []).reduce((n, i) => n + Number(i.quantity), 0),
});

/** Same phone normalization as the server: "+855 12 345 678" -> "012345678". */
export const normalizePhone = (phone) => {
  let digits = String(phone || "").replace(/\D+/g, "");
  if (digits.startsWith("855")) digits = `0${digits.slice(3)}`;
  return digits;
};
// ---- Laravel (snake_case) -> frontend (camelCase) mappers ----
export const mapProduct = (p) => {
  const cat = p.category || {};
  const priceUsd = Number(p.price_usd);
  const originalUsd =
    p.original_price_usd != null ? Number(p.original_price_usd) : undefined;
  const discount =
    originalUsd && priceUsd
      ? Math.round((1 - priceUsd / originalUsd) * 100)
      : undefined;
  const colors = p.colors || [];
  return {
    id: String(p.id),
    name: p.name,
    nameEn: p.name_en || p.name,
    nameKm: p.name_km || p.name,
    category: cat.name || "",
    categoryEn: cat.name_en || cat.name || "",
    categoryKm: cat.name_km || cat.name || "",
    priceUsd,
    originalPriceUsd: originalUsd,
    discountPercent: discount,
    badge: p.badge || undefined,
    rating: Number(p.rating),
    reviewCount: p.reviews_count,
    image: img(p.image || ""),
    description: p.description || "",
    descEn: p.description || "",
    descKm: p.description_km || p.description || "",
    sizes: p.sizes || [],
    colors,
    colorsEn: colors,
    colorsKm: p.colors_km?.length === colors.length ? p.colors_km : colors,
    stock: Number(p.stock ?? 0),
    inStock: Number(p.stock ?? 0) > 0,
    featured: !!p.is_featured,
    // Seller's photo framing ({ fit, positionX, positionY, zoom }); null = card defaults
    imageCrop: p.image_crop && typeof p.image_crop === "object" ? p.image_crop : null,
  };
};

const mapCategory = (c) => ({
  id: String(c.id),
  name: c.name,
  nameEn: c.name_en || c.name,
  nameKm: c.name_km || c.name,
  slug: c.slug,
  image: img(c.image || ""),
  itemCount: c.products_count ?? 0,
});

/** Build a readable message from a Laravel error response (422 validation, 429, 500...). */
const readError = async (res) => {
  try {
    const body = await res.json();
    if (body.errors) return Object.values(body.errors).flat()[0];
    if (body.message) return body.message;
  } catch {
    /* response was not JSON */
  }
  return null;
};

export const api = {
  // ------------------------------------------------------------------
  // Accounts
  // ------------------------------------------------------------------

  /** Register with phone + password. Returns { ok, user } or { ok: false, error, fieldErrors }. */
  async register({ name, phone, password, passwordConfirmation, role }) {
    const res = await request("POST", "/auth/register", {
      name,
      phone,
      password,
      password_confirmation: passwordConfirmation,
      role,
    });
    if (!res.ok) return { ok: false, error: res.error };
    authToken.set(res.data.token);
    return { ok: true, user: mapUser(res.data.user) };
  },

  async login({ phone, password }) {
    const res = await request("POST", "/auth/login", { phone, password });
    if (!res.ok) return { ok: false, error: res.error };
    authToken.set(res.data.token);
    return { ok: true, user: mapUser(res.data.user) };
  },

  /** The logged-in user, or null when there is no valid token. */
  /** Forgot password, step 1: ask for a code on Telegram. Always "ok" unless the request failed. */
  async forgotPassword(phone) {
    const res = await request("POST", "/auth/forgot-password", { phone });
    return { ok: res.ok, error: res.error };
  },

  /** Forgot password, step 2: code from Telegram + new password. */
  async resetPassword({ phone, code, password, passwordConfirmation }) {
    const res = await request("POST", "/auth/reset-password", {
      phone,
      code,
      password,
      password_confirmation: passwordConfirmation,
    });
    return { ok: res.ok, error: res.error };
  },

  async me() {
    const token = authToken.get();
    if (!token) return null;
    const res = await request("GET", "/auth/me");
    if (res.ok) return mapUser(res.data);
    // Keep the session if the server is just unreachable; drop it only when rejected
    return res.status === 0 ? undefined : null;
  },

  async logout() {
    if (authToken.get()) await request("POST", "/auth/logout");
    authToken.set(null);
  },

  async myOrders() {
    const res = await request("GET", "/my/orders");
    return res.ok ? res.data.map(mapOrder) : [];
  },

  // ------------------------------------------------------------------
  // Telegram
  // ------------------------------------------------------------------

  /** One-time link that opens the CarryOn bot. Returns { ok, url } or { ok: false, error }. */
  async createTelegramLink() {
    const res = await request("POST", "/telegram/link");
    return res.ok
      ? { ok: true, url: res.data.url }
      : { ok: false, error: res.error };
  },

  async disconnectTelegram() {
    const res = await request("DELETE", "/telegram/link");
    return res.ok
      ? { ok: true, user: mapUser(res.data) }
      : { ok: false, error: res.error };
  },

  async resendReceipt(orderRef) {
    const res = await request(
      "POST",
      `/my/orders/${encodeURIComponent(orderRef)}/telegram`,
    );
    return { ok: res.ok, error: res.error };
  },

  /** Fetch all categories from the API (empty list if the API is unreachable). */
  async getCategories() {
    try {
      const res = await fetch(`${API_BASE_URL}/categories`, {
        headers: JSON_HEADERS,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return data.data.map(mapCategory);
    } catch (err) {
      console.error("[api] categories unavailable:", err.message);
      return [];
    }
  },

  /**
   * Fetch the product catalog from the API. Never falls back to demo data: demo products
   * do not exist in the database, so they could not be ordered.
   */
  async getProducts(category, search, sort) {
    try {
      const params = new URLSearchParams();
      if (category && category !== "all") params.append("category", category);
      if (search) params.append("search", search);
      if (sort) params.append("sort", sort);
      params.append("per_page", "100");
      const res = await fetch(`${API_BASE_URL}/products?${params.toString()}`, {
        headers: JSON_HEADERS,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list = data.data?.data ?? data.data;
      return Array.isArray(list) ? list.map(mapProduct) : [];
    } catch (err) {
      console.error("[api] products unavailable:", err.message);
      return [];
    }
  },

  /**
   * Submit an order.
   * Returns { success: true, orderRef, totalUsd } or { success: false, error }.
   * A failed request is NEVER reported as a success.
   */
  async submitOrder(payload) {
    try {
      const fields = {
        full_name: payload.fullName,
        phone: payload.phone,
        city: payload.city,
        address: payload.address,
        payment_method: payload.paymentMethod,
        order_ref: payload.orderRef || null,
        currency: payload.currency,
        idempotency_key: payload.idempotencyKey,
        // Only ids, quantities and options are sent: the server looks up names and prices.
        items: payload.items.map((i) => ({
          product_id: i.productId,
          quantity: i.quantity,
          selected_size: i.selectedSize ?? null,
          selected_color: i.selectedColor ?? null,
        })),
      };
      let body = JSON.stringify(fields);
      let headers = authHeaders();
      if (payload.paymentReceipt) {
        // A KHQR screenshot is attached: send multipart form data instead of JSON
        body = new FormData();
        Object.entries(fields).forEach(([key, value]) => {
          if (key !== "items" && value != null) body.append(key, value);
        });
        fields.items.forEach((item, index) => {
          Object.entries(item).forEach(([key, value]) => {
            if (value != null) body.append(`items[${index}][${key}]`, value);
          });
        });
        body.append("payment_receipt", payload.paymentReceipt);
        // Let the browser set the multipart Content-Type (with its boundary)
        const { "Content-Type": _omit, ...rest } = headers;
        headers = rest;
      }
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: "POST",
        headers,
        body,
      });
      if (res.status === 401) {
        authToken.set(null);
        onUnauthorized();
        return {
          success: false,
          error: "Please log in again to place your order.",
        };
      }
      if (!res.ok) {
        return { success: false, error: await readError(res) };
      }
      const result = await res.json();
      return {
        success: true,
        orderRef: result.data.order_ref,
        receiptToTelegram: !!result.data.receipt_to_telegram,
        totalUsd: Number(result.data.order?.total_usd ?? NaN) || undefined,
      };
    } catch {
      return { success: false, error: null }; // network error: UI shows the generic message
    }
  },

  /** Subscribe to the newsletter. Returns true on success. */
  async subscribeNewsletter(email) {
    try {
      const res = await fetch(`${API_BASE_URL}/newsletter/subscribe`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ email }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};
