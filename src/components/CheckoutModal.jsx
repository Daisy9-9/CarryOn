import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  ShieldCheck,
  Truck,
  Banknote,
  ArrowRight,
  AlertCircle,
  Send,
  QrCode,
  Upload,
  Trash2,
} from 'lucide-react';
import { translations } from '../i18n/translations';
import { formatPrice, getShippingUsd } from '../utils/format';
import { api } from '../services/api';
import { img } from '../utils/assets';
import { makeOrderRef, KHQR_MERCHANT_NAME, KHQR_IMAGE } from '../utils/khqr';

const KHQR_IMAGE_URL = img(KHQR_IMAGE);

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024; // keep in sync with OrderController (max:5120)
/** Picture types the server accepts for the payment screenshot (keep in sync with OrderController) */
const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Random 32-character key (works on http:// LAN addresses too, where randomUUID may be missing). */
const makeKey = () => {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

export const CheckoutModal = ({
  isOpen,
  onClose,
  cartItems,
  user,
  onOrderSuccess,
  lang,
  currency,
}) => {
  const t = translations[lang];
  // Pre-fill from the logged-in account (the buyer can still change them for this delivery)
  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState('Phnom Penh'); // option values are always English
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod'); // 'cod' | 'khqr'
  // Reference shown under the KHQR code (and kept by the server), so the transfer matches the order
  const [checkoutRef, setCheckoutRef] = useState(makeOrderRef);
  // True when the KHQR picture is missing or fails to load (a message is shown instead)
  const [qrImageFailed, setQrImageFailed] = useState(!KHQR_IMAGE_URL);
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState('');
  const [confirmedPayment, setConfirmedPayment] = useState({ method: 'cod', receiptName: '' });
  // One random key per checkout: if the same order is sent twice (double click, slow
  // network retry), the server returns the first order instead of making a second one
  const [idempotencyKey, setIdempotencyKey] = useState(makeKey);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [orderRef, setOrderRef] = useState('');
  const [confirmedTotalUsd, setConfirmedTotalUsd] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [receiptToTelegram, setReceiptToTelegram] = useState(false);
  const closeModal = () => {
    if (isSubmitting) return;
    setOrderConfirmed(false);
    onClose();
  };
  // Close with the Escape key
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && closeModal();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const subtotalUsd = cartItems.reduce(
    (sum, item) => sum + item.product.priceUsd * item.quantity,
    0,
  );
  const shippingFeeUsd = getShippingUsd(subtotalUsd);
  const totalUsd = subtotalUsd + shippingFeeUsd;
  // Free the preview image when it is replaced or the modal goes away
  useEffect(() => {
    if (!receiptPreview) return undefined;
    return () => URL.revokeObjectURL(receiptPreview);
  }, [receiptPreview]);
  if (!isOpen) return null;
  const isKhqr = paymentMethod === 'khqr';
  const onReceiptChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // choosing the same file again still fires onChange
    if (!file) return;
    if (!RECEIPT_TYPES.includes(file.type) || file.size > MAX_RECEIPT_BYTES) {
      setErrorMessage(t.checkout.khqrReceiptTooBig);
      return;
    }
    setErrorMessage('');
    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  };
  const removeReceipt = () => {
    setReceiptFile(null);
    setReceiptPreview('');
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (cartItems.length === 0) {
      setErrorMessage(t.checkout.emptyCart);
      return;
    }
    if (isKhqr && !receiptFile) {
      setErrorMessage(t.checkout.khqrReceiptRequired);
      return;
    }
    setErrorMessage('');
    setIsSubmitting(true);
    const result = await api.submitOrder({
      fullName,
      phone,
      city,
      address,
      paymentMethod,
      orderRef: checkoutRef,
      paymentReceipt: isKhqr ? receiptFile : null,
      currency,
      idempotencyKey,
      items: cartItems.map((i) => ({
        productId: i.product.id,
        productName: i.product.nameEn || i.product.name,
        quantity: i.quantity,
        selectedSize: i.selectedSize,
        selectedColor: i.selectedColor,
        unitPriceUsd: i.product.priceUsd,
      })),
    });
    setIsSubmitting(false);
    if (!result.success) {
      // Keep the cart so the customer can try again
      setErrorMessage(result.error || t.checkout.orderFailed);
      return;
    }
    setOrderRef(result.orderRef || checkoutRef);
    setConfirmedPayment({
      method: paymentMethod,
      receiptName: isKhqr ? receiptFile?.name || '' : '',
    });
    setIdempotencyKey(makeKey()); // the next checkout is a new order
    setCheckoutRef(makeOrderRef());
    removeReceipt();
    setReceiptToTelegram(!!result.receiptToTelegram);
    // The server total is the source of truth; fall back to the local total in demo mode
    setConfirmedTotalUsd(result.totalUsd ?? totalUsd);
    setOrderConfirmed(true);
    onOrderSuccess();
  };
  const handleCloseAfterConfirm = closeModal;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={closeModal}
      />

      <div className="min-h-full flex items-center justify-center p-2.5 sm:p-6 text-center">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-title"
          className="modal-panel relative bg-[#FAF8F5] rounded-2xl sm:rounded-3xl max-w-2xl w-full text-left overflow-hidden shadow-2xl border border-[#EAE1DA] my-2 sm:my-8 animate-in fade-in zoom-in-95 duration-200 max-h-[calc(100dvh-1.5rem)] sm:max-h-[92dvh] flex flex-col"
        >
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-[#EAE1DA] flex items-center justify-between gap-3 bg-white shrink-0">
            <h3 id="checkout-title" className="font-serif text-xl font-bold text-[#2B2323]">
              {orderConfirmed ? t.checkout.confirmedTitle : t.checkout.title}
            </h3>
            <button
              onClick={closeModal}
              aria-label="Close"
              className="w-11 h-11 -mr-2 shrink-0 flex items-center justify-center text-[#8A7C76] hover:text-[#2B2323] hover:bg-[#F5EFEA] rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {orderConfirmed ? (
            /* Confirmation View */
            <div className="p-5 sm:p-8 text-center space-y-5 bg-white overflow-y-auto overscroll-contain">
              <div className="w-16 h-16 rounded-full bg-[#EAF5EC] text-[#2F6D3E] mx-auto flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h4 className="font-serif text-2xl font-bold text-[#2B2323]">
                  {t.checkout.thankYou}
                </h4>
                <p className="text-sm text-[#77665E] mt-1">{t.checkout.recordedSuccess}</p>
              </div>

              <div className="bg-[#FAF6F1] p-4 sm:p-5 rounded-2xl border border-[#ECE2D8] text-left space-y-2.5 max-w-md mx-auto text-sm [&>div]:gap-3 [&>div>span:last-child]:text-right [&>div>span:last-child]:break-words [&>div>span:last-child]:min-w-0">
                <div className="flex justify-between">
                  <span className="text-[#887770]">{t.checkout.orderNumber}</span>
                  <span className="font-bold text-[#2B2323]">{orderRef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#887770]">{t.checkout.recipient}</span>
                  <span className="font-semibold text-[#2B2323]">
                    {fullName || (lang === 'km' ? 'អតិថិជន CarryOn' : 'CarryOn Customer')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#887770]">{t.checkout.city}</span>
                  <span className="text-[#2B2323]">{city}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#887770]">{t.checkout.paymentMode}</span>
                  <span className="text-[#2B2323] text-right">
                    {confirmedPayment.method === 'khqr'
                      ? t.checkout.khqrTitle
                      : t.checkout.codTitle}
                  </span>
                </div>
                {confirmedPayment.receiptName && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#887770] shrink-0">{t.checkout.receiptFile}</span>
                    <span className="text-[#2B2323] truncate">{confirmedPayment.receiptName}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-[#E5DAD0] flex justify-between font-bold text-base">
                  <span className="text-[#2B2323]">{t.checkout.totalAmount}</span>
                  <span className="text-[#A35C5C]">{formatPrice(confirmedTotalUsd, currency)}</span>
                </div>
              </div>

              <div className="text-xs text-[#887770] flex items-start sm:items-center justify-center gap-2 text-left sm:text-center">
                <Truck className="w-4 h-4 text-[#A35C5C]" />
                <span>{t.checkout.driverCallNotice}</span>
              </div>

              <div
                className={`text-xs flex items-center justify-center gap-2 ${
                  receiptToTelegram ? 'text-[#229ED9]' : 'text-[#887770]'
                }`}
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>{receiptToTelegram ? t.telegram.checkoutSent : t.telegram.checkoutHint}</span>
              </div>

              <button
                onClick={handleCloseAfterConfirm}
                className="mt-4 w-full xs:w-auto min-h-11 bg-[#2B2323] hover:bg-[#3D3232] text-white py-3 px-8 rounded-full text-sm font-medium transition shadow-sm cursor-pointer"
              >
                {t.checkout.backToHome}
              </button>
            </div>
          ) : (
            /* Checkout Form */
            <form
              onSubmit={handleSubmit}
              className="p-4 sm:p-8 space-y-5 sm:space-y-6 overflow-y-auto overscroll-contain"
            >
              {/* Delivery Details */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-[#695850] flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#A35C5C]" />
                  {t.checkout.deliveryInfo}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3E38] mb-1">
                      {t.checkout.fullName}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={lang === 'km' ? 'ឧទាហរណ៍៖ សុខា ធីតា' : 'e.g. Sarah Connor'}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-white border border-[#DDD3CB] rounded-xl px-3.5 py-2.5 text-sm text-[#2B2323] focus:outline-none focus:ring-2 focus:ring-[#A35C5C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3E38] mb-1">
                      {t.checkout.phone}
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder={lang === 'km' ? 'ឧទាហរណ៍៖ 012 345 678' : 'e.g. +855 12 345 678'}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-white border border-[#DDD3CB] rounded-xl px-3.5 py-2.5 text-sm text-[#2B2323] focus:outline-none focus:ring-2 focus:ring-[#A35C5C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3E38] mb-1">
                      {t.checkout.city}
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-white border border-[#DDD3CB] rounded-xl px-3.5 py-2.5 text-sm text-[#2B2323] focus:outline-none focus:ring-2 focus:ring-[#A35C5C] cursor-pointer"
                    >
                      <option value="Phnom Penh">{t.checkout.cityOption1}</option>
                      <option value="Siem Reap">{t.checkout.cityOption2}</option>
                      <option value="Battambang">{t.checkout.cityOption3}</option>
                      <option value="Sihanoukville">{t.checkout.cityOption4}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3E38] mb-1">
                      {t.checkout.address}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={
                        lang === 'km'
                          ? 'ផ្ទះលេខ ផ្លូវ សង្កាត់ ខណ្ឌ...'
                          : 'Street, building, apartment...'
                      }
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full bg-white border border-[#DDD3CB] rounded-xl px-3.5 py-2.5 text-sm text-[#2B2323] focus:outline-none focus:ring-2 focus:ring-[#A35C5C]"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-3 pt-2 border-t border-[#EAE1DA]">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-[#695850] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#A35C5C]" />
                  {t.checkout.paymentSection}
                </h4>

                <div role="radiogroup" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'cod', Icon: Banknote, title: t.checkout.codTitle, desc: t.checkout.codDesc },
                    { id: 'khqr', Icon: QrCode, title: t.checkout.khqrTitle, desc: t.checkout.khqrDesc },
                  ].map(({ id, Icon, title, desc }) => {
                    const selected = paymentMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setPaymentMethod(id);
                          setErrorMessage('');
                        }}
                        className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? 'border-[#9E5555] bg-[#FAF2EF] ring-1 ring-[#9E5555]'
                            : 'border-[#DDD3CB] bg-white hover:border-[#C9A9A0]'
                        }`}
                      >
                        <Icon
                          className={`w-5 h-5 shrink-0 ${selected ? 'text-[#9E5555]' : 'text-[#A8968D]'}`}
                        />
                        <div className="text-xs">
                          <p className="font-semibold text-[#2B2323]">{title}</p>
                          <p className="text-[#887870]">{desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {isKhqr && (
                  <div className="p-4 sm:p-5 rounded-2xl border border-[#E5DDD5] bg-[#FAF7F3] space-y-4">
                    <div className="flex flex-col sm:flex-row items-center gap-5">
                      <div className="bg-white p-3 rounded-xl border border-[#E5DDD5] shadow-xs shrink-0">
                        {qrImageFailed ? (
                          <div
                            role="alert"
                            className="w-[168px] h-[168px] rounded-lg bg-[#FAF2EF] flex items-center justify-center p-3 text-center text-xs font-medium text-[#9E5555]"
                          >
                            {t.checkout.khqrImageMissing}
                          </div>
                        ) : (
                          <img
                            src={KHQR_IMAGE_URL}
                            alt="CarryOn KHQR payment code"
                            width={168}
                            height={168}
                            onError={() => setQrImageFailed(true)}
                            className="w-[168px] h-[168px] object-contain"
                          />
                        )}
                      </div>

                      <div className="w-full min-w-0 text-sm space-y-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E5555]">
                          {t.checkout.khqrScanTitle}
                        </p>
                        <div className="flex justify-between gap-3">
                          <span className="text-[#887770]">{t.checkout.khqrMerchant}</span>
                          <span className="font-semibold text-[#2B2323] text-right">
                            {KHQR_MERCHANT_NAME}
                          </span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-[#887770]">{t.checkout.khqrAmount}</span>
                          <span className="text-right">
                            <span className="block font-bold text-base text-[#A35C5C]">
                              {formatPrice(totalUsd, currency)}
                            </span>
                            <span className="block text-[11px] text-[#887770]">
                              {t.checkout.khqrEquivalent}{' '}
                              {formatPrice(totalUsd, currency === 'KHR' ? 'USD' : 'KHR')}
                            </span>
                          </span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-[#887770]">{t.checkout.khqrReference}</span>
                          <span className="font-mono font-semibold text-[#2B2323] text-right break-all">{checkoutRef}</span>
                        </div>
                        <p className="text-[11px] text-[#887870]">{t.checkout.khqrRefHint}</p>
                      </div>
                    </div>

                    {/* Screenshot of the transfer, checked by hand by the seller */}
                    <div className="pt-4 border-t border-[#E5DDD5] space-y-2">
                      <label
                        htmlFor="khqr-receipt"
                        className="block text-xs font-semibold text-[#4A3E38]"
                      >
                        {t.checkout.khqrUpload}
                      </label>
                      <p className="text-[11px] text-[#887870]">{t.checkout.khqrUploadHint}</p>
                      {receiptFile ? (
                        <div className="flex items-center gap-3 p-2.5 bg-white rounded-xl border border-[#E5DDD5]">
                          <img
                            src={receiptPreview}
                            alt=""
                            className="w-16 h-16 object-cover rounded-lg border border-[#EAE1DA]"
                          />
                          <div className="min-w-0 flex-1 text-xs">
                            <p className="font-medium text-[#2B2323] truncate">{receiptFile.name}</p>
                            <p className="text-[#887870]">
                              {(receiptFile.size / 1024).toFixed(0)} KB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={removeReceipt}
                            className="shrink-0 flex items-center gap-1 min-h-11 px-2.5 text-xs text-[#9E5555] hover:bg-[#FAF2EF] rounded-lg transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {t.checkout.khqrRemove}
                          </button>
                        </div>
                      ) : (
                        <label
                          htmlFor="khqr-receipt"
                          className="flex items-center justify-center gap-2 min-h-11 p-3 rounded-xl border border-dashed border-[#C9B8AD] bg-white text-xs font-medium text-[#695850] hover:border-[#9E5555] hover:text-[#9E5555] transition cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          {t.checkout.khqrUploadBtn}
                        </label>
                      )}
                      <input
                        id="khqr-receipt"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={onReceiptChange}
                        className="sr-only"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Order Recap */}
              <div className="p-4 bg-white rounded-2xl border border-[#EAE1DA] space-y-2 text-xs">
                <div className="flex justify-between text-[#7E6F67]">
                  <span>
                    {t.cart.title} ({cartItems.reduce((acc, i) => acc + i.quantity, 0)})
                  </span>
                  <span>{formatPrice(subtotalUsd, currency)}</span>
                </div>
                <div className="flex justify-between text-[#7E6F67]">
                  <span>{t.cart.shipping}</span>
                  <span className="font-medium text-[#4E7D59]">
                    {shippingFeeUsd === 0
                      ? t.cart.shippingFree
                      : formatPrice(shippingFeeUsd, currency)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#F2ECE6] flex justify-between text-sm font-bold text-[#2B2323]">
                  <span>{t.cart.total}</span>
                  <span className="text-[#A35C5C] text-base">
                    {formatPrice(totalUsd, currency)}
                  </span>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-xl border border-[#E8B4B4] bg-[#FCEEEE] text-xs text-[#8A3B3B]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || cartItems.length === 0}
                className="w-full flex items-center justify-center gap-2 bg-[#9E5555] hover:bg-[#8A4545] disabled:opacity-60 text-white py-3.5 px-4 rounded-xl font-medium transition shadow-md active:scale-98 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>{t.checkout.processing}</span>
                ) : (
                  <>
                    <span>
                      {isKhqr ? t.checkout.khqrConfirmBtn : t.checkout.confirmOrderBtn} (
                      {formatPrice(totalUsd, currency)})
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};