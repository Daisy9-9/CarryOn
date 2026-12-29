import { authToken, mapProduct } from './api';
import { normalizeCrop } from '../utils/imageCrop';

// Same API address as the rest of the shop (see .env -> VITE_API_BASE_URL)
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');

/**
 * Calls a /seller/... route with the logged-in seller's token.
 * Never throws: returns { ok, data } or { ok: false, error }.
 * The server checks that the user really is the seller (buyers get 403).
 */
const call = async (method, path, body) => {
  if (!API_BASE_URL) {
    return { ok: false, error: 'The seller dashboard needs the Laravel API (VITE_API_BASE_URL).' };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/seller${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${authToken.get() || ''}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const firstError = json.errors ? Object.values(json.errors).flat()[0] : null;
      return {
        ok: false,
        status: res.status,
        error: firstError || json.message || `Server error (${res.status}).`,
      };
    }
    return { ok: true, data: json.data, message: json.message };
  } catch {
    return { ok: false, status: 0, error: 'Cannot reach the server. Is "php artisan serve" running?' };
  }
};

// ---- Laravel (snake_case) -> dashboard (camelCase) ----

const mapStats = (s) => {
  const byStatus = s.orders_by_status || {};
  return {
    products: s.products_total,
    activeProducts: s.products_total - s.products_hidden,
    orders: s.orders_total,
    pendingOrders: byStatus.pending || 0,
    byStatus,
    itemsSold: s.items_sold || 0,
    revenueUsd: Number(s.total_sales_usd),
    todayUsd: Number(s.today_sales_usd),
    lowStock: (s.low_stock || []).map((p) => ({
      id: String(p.id),
      name: p.name_en,
      stock: Number(p.stock),
      isActive: !!p.is_active,
    })),
  };
};

const mapSellerProduct = (p) => ({
  ...mapProduct(p),
  categoryId: p.category_id != null ? String(p.category_id) : '',
  imagePath: p.image || '', // as stored (file name or https:// link), for the edit form
  isActive: p.is_active !== false,
  soldQuantity: Number(p.sold_quantity || 0),
});

const mapSellerOrder = (o) => ({
  ref: o.order_ref,
  status: o.status,
  nextStatuses: o.next_statuses || [],
  paymentMethod: o.payment_method,
  paymentReceiptName: o.payment_receipt_name || null,
  hasReceipt: !!o.has_receipt,
  createdAt: o.created_at,
  subtotalUsd: Number(o.subtotal_usd),
  shippingUsd: Number(o.shipping_fee_usd),
  totalUsd: Number(o.total_usd),
  buyer: { name: o.full_name, phone: o.phone, city: o.city, address: o.address },
  items: (o.items || []).map((i, index) => ({
    id: `${o.order_ref}-${index}`,
    name: i.product_name,
    quantity: Number(i.quantity),
    size: i.selected_size,
    color: i.selected_color,
    totalUsd: Number(i.total_price_usd),
  })),
});

/** The full product body the server expects (it validates every field on save). */
export const productToPayload = (p) => ({
  id: p.id,
  category_id: Number(p.categoryId),
  name_en: p.nameEn,
  name_km: p.nameKm === p.nameEn ? '' : p.nameKm,
  price_usd: Number(p.priceUsd),
  original_price_usd: p.originalPriceUsd ? Number(p.originalPriceUsd) : null,
  stock: Number(p.stock),
  image: p.imagePath,
  sizes: p.sizes || [],
  colors: p.colorsEn || p.colors || [],
  description: p.descEn || '',
  description_km: p.descKm === p.descEn ? '' : p.descKm || '',
  is_featured: !!p.featured,
  is_active: !!p.isActive,
  // Sent back unchanged (e.g. when hiding a product) so the seller's framing is kept
  image_crop: p.imageCrop ? normalizeCrop(p.imageCrop) : null,
});

export const sellerApi = {
  async summary() {
    const res = await call('GET', '/summary');
    return res.ok ? { ok: true, stats: mapStats(res.data) } : res;
  },

  async products() {
    const res = await call('GET', '/products');
    if (!res.ok) return res;
    return {
      ok: true,
      products: res.data.products.map(mapSellerProduct),
      categories: res.data.categories.map((c) => ({
        id: String(c.id),
        nameEn: c.name_en,
        nameKm: c.name_km || c.name_en,
      })),
    };
  },

  async orders({ status = '', search = '' } = {}) {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    const query = params.toString();
    const res = await call('GET', `/orders${query ? `?${query}` : ''}`);
    return res.ok ? { ok: true, orders: res.data.map(mapSellerOrder) } : res;
  },

  /**
   * The KHQR payment screenshot of an order, as a picture the page can show.
   * It is private, so it is fetched with the seller's token (a plain link could not send it).
   */
  async receiptBlob(orderRef) {
    try {
      const res = await fetch(`${API_BASE_URL}/seller/orders/${encodeURIComponent(orderRef)}/receipt`, {
        headers: { Accept: 'image/*', Authorization: `Bearer ${authToken.get() || ''}` },
      });
      if (!res.ok) return { ok: false, status: res.status };
      return { ok: true, blob: await res.blob() };
    } catch {
      return { ok: false, status: 0 };
    }
  },

  async setOrderStatus(orderRef, status) {
    const res = await call('PATCH', `/orders/${encodeURIComponent(orderRef)}/status`, { status });
    return res.ok ? { ok: true, order: mapSellerOrder(res.data) } : res;
  },

  /** Create (no id) or update (with id) a product. `payload` is in the server's snake_case shape. */
  async saveProduct({ id, ...payload }) {
    const res = id
      ? await call('PUT', `/products/${id}`, payload)
      : await call('POST', '/products', payload);
    return res.ok ? { ok: true, product: mapSellerProduct(res.data) } : res;
  },

  /** Deletes the product, or hides it if it was ever ordered. Returns { ok, hidden }. */
  async deleteProduct(id) {
    const res = await call('DELETE', `/products/${id}`);
    return res.ok ? { ok: true, hidden: !!res.data?.hidden, message: res.message } : res;
  },
};
