import React, { useState } from 'react';
import { X, Loader2, AlertCircle } from 'lucide-react';
import { translations } from '../i18n/translations';
import { sellerApi, productToPayload } from '../services/sellerApi';
import { img, shopImageNames } from '../utils/assets';
import { DEFAULT_CROP, normalizeCrop } from '../utils/imageCrop';
import { ImageFramingControl } from './ImageFramingControl';

const IMAGE_DIR = '/assets/images/';

const emptyForm = (categories) => ({
  categoryId: categories[0]?.id || '',
  nameEn: '',
  nameKm: '',
  basePrice: '',
  discount: '0',
  stock: '1',
  imagePath: shopImageNames[0] ? IMAGE_DIR + shopImageNames[0] : '',
  crop: { ...DEFAULT_CROP },
  sizes: '',
  colors: '',
  descEn: '',
  descKm: '',
  featured: false,
  isActive: true,
});

/** Turns a product from the dashboard into the editable (all text) form state. */
const toForm = (p) => {
  const payload = productToPayload(p);
  const hasDiscount = payload.original_price_usd > payload.price_usd;
  const base = hasDiscount ? payload.original_price_usd : payload.price_usd;
  return {
    categoryId: p.categoryId,
    nameEn: payload.name_en,
    nameKm: payload.name_km,
    basePrice: String(base),
    discount: hasDiscount
      ? String(Math.round((1 - payload.price_usd / base) * 10000) / 100)
      : '0',
    stock: String(payload.stock),
    imagePath: payload.image,
    crop: normalizeCrop(p.imageCrop),
    sizes: payload.sizes.join(', '),
    colors: payload.colors.join(', '),
    descEn: payload.description,
    descKm: payload.description_km,
    featured: payload.is_featured,
    isActive: payload.is_active,
  };
};

/**
 * The shop stores a selling price plus an optional "price before discount".
 * The form asks for the full price and a discount %, and works out both.
 */
const toPrices = (basePrice, discount) => {
  const base = Number(basePrice) || 0;
  const d = Math.min(99, Math.max(0, Number(discount) || 0));
  if (!d) return { price: Math.round(base * 100) / 100, original: null };
  return {
    price: Math.round(base * (1 - d / 100) * 100) / 100,
    original: Math.round(base * 100) / 100,
  };
};

const splitList = (text) =>
  text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * Add / edit a product. `product` is null for a new one.
 * The server validates everything again; its first error is shown at the top.
 */
export const ProductFormModal = ({ isOpen, product, categories, onClose, onSaved, lang }) => {
  const t = translations[lang].seller;
  const f = t.form;
  const u = t.ui;
  const [form, setForm] = useState(() => (product ? toForm(product) : emptyForm(categories)));
  const [priceTouched, setPriceTouched] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const set = (field) => (e) => {
    if (field === 'basePrice' || field === 'discount') setPriceTouched(true);
    setForm((prev) => ({
      ...prev,
      [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }));
  };

  const isBundledImage = form.imagePath.startsWith(IMAGE_DIR);
  const prices = toPrices(form.basePrice, form.discount);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    // Editing without touching the price keeps the exact saved prices
    const keepPrices = product && !priceTouched;
    const priceUsd = keepPrices ? Number(product.priceUsd) : prices.price;
    const originalUsd = keepPrices
      ? product.originalPriceUsd
        ? Number(product.originalPriceUsd)
        : null
      : prices.original;
    if (!(priceUsd >= 0.01)) {
      setError(u.priceTooLow);
      return;
    }
    setIsSaving(true);
    const result = await sellerApi.saveProduct({
      id: product?.id,
      category_id: Number(form.categoryId),
      name_en: form.nameEn.trim(),
      name_km: form.nameKm.trim(),
      price_usd: priceUsd,
      original_price_usd: originalUsd,
      stock: Number(form.stock),
      image: form.imagePath.trim(),
      image_crop: normalizeCrop(form.crop),
      sizes: splitList(form.sizes),
      colors: splitList(form.colors),
      description: form.descEn.trim(),
      description_km: form.descKm.trim(),
      is_featured: form.featured,
      is_active: form.isActive,
    });
    setIsSaving(false);
    if (!result.ok) {
      setError(result.error || translations[lang].auth.genericError);
      return;
    }
    onSaved(result.product);
  };

  const label = 'block text-xs font-semibold text-[#4A3D35] mb-1';
  const input =
    'w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-[#ECE3D9] bg-white text-sm text-[#2C1E16] focus:outline-none focus:border-[#6B4E3D] focus:ring-2 focus:ring-[#6B4E3D]/15';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />

      <div className="min-h-full flex items-center justify-center p-2.5 sm:p-4">
        <form
          onSubmit={handleSubmit}
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-form-title"
          className="modal-panel seller-ui relative bg-[#FAF7F2] rounded-2xl sm:rounded-3xl max-w-2xl w-full text-left overflow-y-auto overscroll-contain max-h-[calc(100dvh-1.25rem)] sm:max-h-[92dvh] shadow-2xl border border-[#ECE3D9] p-4 xs:p-5 sm:p-7 space-y-5 animate-in fade-in zoom-in-95 duration-200"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#ECE3D9]">
            <h3 id="product-form-title" className="font-serif text-xl font-bold text-[#2C1E16]">
              {product ? f.editTitle : f.newTitle}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-11 h-11 -mr-2 -mt-1 shrink-0 flex items-center justify-center text-[#6E5F55] hover:text-[#2C1E16] hover:bg-[#F3ECE4] rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-xl border border-[#E8B4B4] bg-[#FCEEEE] text-sm text-[#8A3B3B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={label} htmlFor="pf-name-en">
                {f.nameEn} *
              </label>
              <input
                id="pf-name-en"
                required
                maxLength={120}
                value={form.nameEn}
                onChange={set('nameEn')}
                className={input}
              />
            </div>
            <div>
              <label className={label} htmlFor="pf-name-km">
                {f.nameKm}
              </label>
              <input
                id="pf-name-km"
                maxLength={120}
                value={form.nameKm}
                onChange={set('nameKm')}
                placeholder={f.optional}
                className={input}
              />
            </div>

            <div>
              <label className={label} htmlFor="pf-category">
                {f.category} *
              </label>
              <select
                id="pf-category"
                required
                value={form.categoryId}
                onChange={set('categoryId')}
                className={input}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'km' ? c.nameKm : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="pf-stock">
                {f.stock} *
              </label>
              <input
                id="pf-stock"
                type="number"
                required
                min="0"
                step="1"
                value={form.stock}
                onChange={set('stock')}
                className={input}
              />
            </div>

            <div>
              <label className={label} htmlFor="pf-price">
                {f.price} *
              </label>
              <input
                id="pf-price"
                type="number"
                required
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={form.basePrice}
                onChange={set('basePrice')}
                className={input}
              />
            </div>
            <div>
              <label className={label} htmlFor="pf-discount">
                {u.discount}
              </label>
              <input
                id="pf-discount"
                type="number"
                min="0"
                max="99"
                step="any"
                inputMode="decimal"
                value={form.discount}
                onChange={set('discount')}
                className={input}
              />
            </div>
          </div>

          {Number(form.basePrice) > 0 && (
            <p className="-mt-2 flex flex-wrap items-center gap-2 text-sm text-[#4A3D35]" aria-live="polite">
              {u.customersPay}
              <span className="font-semibold text-[#2C1E16]">${prices.price.toFixed(2)}</span>
              {prices.original && (
                <>
                  <span className="text-xs text-[#6E5F55] line-through">${prices.original.toFixed(2)}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#9E4F4F] text-white text-[10px] font-bold">
                    -{Math.round(Number(form.discount) * 100) / 100}%
                  </span>
                </>
              )}
            </p>
          )}

          {/* Image: a bundled shop image or an https:// link */}
          <div className="flex gap-3 xs:gap-4 items-start">
            <div className="w-16 h-16 xs:w-24 xs:h-24 shrink-0 rounded-xl overflow-hidden bg-[#F3ECE4] border border-[#ECE3D9]">
              {img(form.imagePath) && (
                <img src={img(form.imagePath)} alt="" className="w-full h-full object-cover" />
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <label className={label} htmlFor="pf-image">
                {f.image} *
              </label>
              <select
                id="pf-image"
                value={isBundledImage ? form.imagePath : ''}
                onChange={(e) => setForm((prev) => ({ ...prev, imagePath: e.target.value }))}
                className={input}
              >
                {!isBundledImage && <option value="">{f.imageLink}</option>}
                {shopImageNames.map((name) => (
                  <option key={name} value={IMAGE_DIR + name}>
                    {name.replace(/_\d+\.\w+$/, '').replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
              <input
                type="url"
                aria-label={f.imageLink}
                placeholder="https://…"
                value={isBundledImage ? '' : form.imagePath}
                onChange={set('imagePath')}
                className={input}
              />
              <p className="text-[11px] text-[#6E5F55]">{u.photoSoon}</p>
            </div>
          </div>

          {/* How the photo sits in the shop's product card */}
          <ImageFramingControl
            src={img(form.imagePath)}
            crop={form.crop}
            onChange={(crop) => setForm((prev) => ({ ...prev, crop }))}
            discountPercent={prices.original ? Math.round(Number(form.discount)) : 0}
            labels={u}
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={label} htmlFor="pf-sizes">
                {f.sizes}
              </label>
              <input
                id="pf-sizes"
                value={form.sizes}
                onChange={set('sizes')}
                placeholder="36, 37, 38"
                className={input}
              />
            </div>
            <div>
              <label className={label} htmlFor="pf-colors">
                {f.colors}
              </label>
              <input
                id="pf-colors"
                value={form.colors}
                onChange={set('colors')}
                placeholder="Black, Ivory"
                className={input}
              />
            </div>
            <div>
              <label className={label} htmlFor="pf-desc-en">
                {f.descEn}
              </label>
              <textarea
                id="pf-desc-en"
                rows={3}
                maxLength={2000}
                value={form.descEn}
                onChange={set('descEn')}
                className={input}
              />
            </div>
            <div>
              <label className={label} htmlFor="pf-desc-km">
                {f.descKm}
              </label>
              <textarea
                id="pf-desc-km"
                rows={3}
                maxLength={2000}
                value={form.descKm}
                onChange={set('descKm')}
                className={input}
              />
            </div>
          </div>
          <p className="text-[11px] text-[#6E5F55] -mt-2">{f.listHint}</p>

          <div className="flex flex-wrap gap-5 text-sm text-[#2C1E16]">
            <label className="flex items-center gap-2 min-h-11 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={set('isActive')}
                className="w-5 h-5 accent-[#6B4E3D]"
              />
              {f.visible}
            </label>
            <label className="flex items-center gap-2 min-h-11 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={set('featured')}
                className="w-5 h-5 accent-[#6B4E3D]"
              />
              {f.featured}
            </label>
          </div>

          <div className="flex flex-col-reverse xs:flex-row xs:justify-end gap-2 pt-2 border-t border-[#ECE3D9]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-5 py-2.5 rounded-full border border-[#ECE3D9] bg-white text-sm font-semibold text-[#4A3D35] hover:border-[#6B4E3D] cursor-pointer"
            >
              {f.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#6B4E3D] hover:bg-[#5A4033] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              {f.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
