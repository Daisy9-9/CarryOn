import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  X,
  User,
  Package,
  Heart,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Send,
  CheckCircle2,
  LogOut,
  Loader2,
  ShoppingBag,
  Store,
} from "lucide-react";
import { translations } from "../i18n/translations";
import { api } from "../services/api";
import { formatPrice } from "../utils/format";

const POLL_EVERY_MS = 3000;
const POLL_FOR_MS = 10 * 60 * 1000; // same as the link lifetime on the server

export const AccountModal = ({
  isOpen,
  onClose,
  user,
  onUserUpdate,
  onLogout,
  orderCount,
  wishlistCount,
  lang,
  currency,
  showToast,
  onGoToAbout,
  onOpenSellerDashboard,
}) => {
  const t = translations[lang];
  const [orders, setOrders] = useState([]);
  const [telegramUrl, setTelegramUrl] = useState(null); // set while waiting for the user to press Start
  const [telegramError, setTelegramError] = useState("");
  const [isLinking, setIsLinking] = useState(false);
  const [sendingRef, setSendingRef] = useState(null);
  const pollTimer = useRef(null);

  const stopPolling = () => {
    clearInterval(pollTimer.current);
    pollTimer.current = null;
  };

  // Load my orders when the panel opens
  useEffect(() => {
    if (!isOpen || !user) return;
    api.myOrders().then(setOrders);
  }, [isOpen, user]);

  // Stop polling when the panel closes
  useEffect(() => stopPolling, []);

  const checkTelegramStatus = useCallback(async () => {
    const fresh = await api.me();
    if (fresh?.telegramConnected) {
      stopPolling();
      setTelegramUrl(null);
      onUserUpdate(fresh);
      showToast(t.telegram.connectedToast);
    }
  }, [onUserUpdate, showToast, t]);

  if (!isOpen || !user) return null;

  const handleConnectTelegram = async () => {
    setTelegramError("");
    setIsLinking(true);
    // Open the tab right away (browsers block pop-ups opened after an await)
    const tab = window.open("", "_blank");
    const result = await api.createTelegramLink();
    setIsLinking(false);

    if (!result.ok) {
      tab?.close();
      setTelegramError(result.error || t.auth.genericError);
      return;
    }
    if (tab) tab.location.href = result.url;
    setTelegramUrl(result.url);

    // Wait until the user presses Start in the bot
    stopPolling();
    const startedAt = Date.now();
    pollTimer.current = setInterval(() => {
      if (Date.now() - startedAt > POLL_FOR_MS) {
        stopPolling();
        setTelegramUrl(null);
        setTelegramError(t.telegram.linkExpired);
        return;
      }
      checkTelegramStatus();
    }, POLL_EVERY_MS);
  };

  const handleDisconnectTelegram = async () => {
    const result = await api.disconnectTelegram();
    if (!result.ok) {
      setTelegramError(result.error || t.auth.genericError);
      return;
    }
    onUserUpdate(result.user);
    showToast(t.telegram.disconnectedToast);
  };

  const handleResend = async (ref) => {
    setSendingRef(ref);
    const result = await api.resendReceipt(ref);
    setSendingRef(null);
    showToast(
      result.ok ? t.telegram.receiptSent : result.error || t.auth.genericError,
    );
  };

  const isSeller = user.role === "seller";
  const cardClass = "bg-white rounded-2xl border border-[#ECE2D8] p-4";

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="min-h-full flex items-center justify-center p-2.5 sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-title"
          className="modal-panel relative bg-[#FAF8F5] rounded-2xl sm:rounded-3xl max-w-lg w-full text-left overflow-y-auto overscroll-contain max-h-[calc(100dvh-1.25rem)] sm:max-h-[92dvh] shadow-2xl border border-[#EAE1DA] p-4 xs:p-5 sm:p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200"
        >
          {/* Profile */}
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#ECE2D8]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 shrink-0 rounded-full bg-[#EFE4DC] text-[#A35C5C] flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h3
                  id="account-title"
                  className="font-serif text-lg font-bold text-[#2B2323] truncate"
                >
                  {t.auth.welcome}, {user.name}
                </h3>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-[#8A7C76]">
                  <span>{user.phone}</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                      isSeller
                        ? "bg-[#EAF0F5] text-[#3D5A80]"
                        : "bg-[#FAF2EF] text-[#A35C5C]"
                    }`}
                  >
                    {isSeller ? (
                      <Store className="w-3 h-3" />
                    ) : (
                      <ShoppingBag className="w-3 h-3" />
                    )}
                    {isSeller ? t.auth.seller : t.auth.buyer}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-11 h-11 -mr-2 -mt-1 shrink-0 flex items-center justify-center text-[#8A7C76] hover:text-[#2B2323] hover:bg-[#F5EFEA] rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {user.sellerStatus === "pending" && (
            <div className="p-3.5 rounded-2xl border border-[#F0D9A8] bg-[#F9EEDA] text-xs text-[#8A5A12]">
              <p className="font-semibold">⏳ {t.auth.sellerPending}</p>
              <p className="mt-0.5">{t.auth.sellerPendingDesc}</p>
            </div>
          )}

          {user.sellerStatus === "approved" && onOpenSellerDashboard && (
            <button
              onClick={onOpenSellerDashboard}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#2B2323] text-white font-semibold hover:bg-[#3D3232] transition cursor-pointer"
            >
              <Store className="w-5 h-5" />
              {t.seller.openDashboard}
            </button>
          )}

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-white rounded-2xl border border-[#ECE2D8] flex items-center gap-3">
              <Package className="w-5 h-5 text-[#A35C5C]" />
              <div>
                <p className="text-xs text-[#8A7C76]">{t.account.orders}</p>
                <p className="text-sm font-bold text-[#2B2323]">
                  {orders.length} {t.account.ordersSuffix}
                </p>
              </div>
            </div>
            <div className="p-3.5 bg-white rounded-2xl border border-[#ECE2D8] flex items-center gap-3">
              <Heart className="w-5 h-5 text-[#A35C5C]" />
              <div>
                <p className="text-xs text-[#8A7C76]">{t.account.favorites}</p>
                <p className="text-sm font-bold text-[#2B2323]">
                  {wishlistCount} {t.account.favoritesSuffix}
                </p>
              </div>
            </div>
          </div>

          {/* Telegram */}
          <div className={`${cardClass} space-y-3`}>
            <h4 className="font-semibold text-sm text-[#2B2323] flex items-center gap-2">
              <Send className="w-4 h-4 text-[#229ED9]" />
              {t.telegram.title}
            </h4>

            {user.telegramConnected ? (
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-[#2F6D3E] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.telegram.connected}
                  {user.telegramUsername && (
                    <span className="font-semibold">
                      @{user.telegramUsername}
                    </span>
                  )}
                </p>
                <button
                  onClick={handleDisconnectTelegram}
                  className="shrink-0 inline-flex items-center min-h-11 px-1 text-xs text-[#8A7C76] hover:text-[#A35C5C] underline cursor-pointer"
                >
                  {t.telegram.disconnectBtn}
                </button>
              </div>
            ) : telegramUrl ? (
              <div className="space-y-2">
                <p className="text-xs text-[#5D4E47] flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#229ED9]" />
                  {t.telegram.waiting}
                </p>
                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center min-h-11 text-xs font-semibold text-[#229ED9] hover:underline"
                >
                  {t.telegram.openAgain} →
                </a>
              </div>
            ) : (
              <>
                <p className="text-xs text-[#5D4E47]">
                  {t.telegram.notConnected}
                </p>
                <button
                  onClick={handleConnectTelegram}
                  disabled={isLinking}
                  className="w-full flex items-center justify-center gap-2 bg-[#229ED9] hover:bg-[#1B8BC2] disabled:opacity-60 text-white min-h-11 py-2.5 rounded-full text-xs font-semibold transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {isLinking ? t.auth.working : t.telegram.connectBtn}
                </button>
              </>
            )}

            {telegramError && (
              <p role="alert" className="text-xs text-[#8A3B3B]">
                {telegramError}
              </p>
            )}
          </div>

          {/* My orders */}
          {
            <div className={`${cardClass} space-y-3`}>
              <h4 className="font-semibold text-sm text-[#2B2323] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#A35C5C]" />
                {t.myOrders.title}
              </h4>
              {orders.length === 0 ? (
                <p className="text-xs text-[#8A7C76]">{t.myOrders.empty}</p>
              ) : (
                <ul className="divide-y divide-[#F0E8E1]">
                  {orders.slice(0, 5).map((o) => (
                    <li
                      key={o.ref}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#2B2323]">{o.ref}</p>
                        <p className="text-[#8A7C76]">
                          {new Date(o.createdAt).toLocaleDateString(
                            lang === "km" ? "km-KH" : "en-GB",
                          )}{" "}
                          · {o.itemCount} {t.myOrders.items} ·{" "}
                          {formatPrice(o.totalUsd, currency)}
                        </p>
                      </div>
                      {user.telegramConnected && (
                        <button
                          onClick={() => handleResend(o.ref)}
                          disabled={sendingRef === o.ref}
                          title={t.telegram.resend}
                          aria-label={`${t.telegram.resend} ${o.ref}`}
                          className="shrink-0 flex items-center justify-center gap-1 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 px-2.5 rounded-full border border-[#D6E9F3] text-[#229ED9] hover:bg-[#EFF8FC] disabled:opacity-60 cursor-pointer"
                        >
                          {sendingRef === o.ref ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span className="hidden sm:inline">
                            {t.telegram.resend}
                          </span>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          }

          {/* Contact & Support */}
          <div className={`${cardClass} space-y-3 text-xs text-[#5D4E47]`}>
            <h4 className="font-semibold text-sm text-[#2B2323] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#A35C5C]" />
              {t.account.supportTitle}
            </h4>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#8A7C76]" />
              <span>{t.account.phone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#8A7C76]" />
              <span>{t.account.email}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#8A7C76]" />
              <span>{t.account.showroom}</span>
            </div>
          </div>

          {/* About CarryOn link */}
          {onGoToAbout && (
            <button
              onClick={() => {
                onClose();
                onGoToAbout();
              }}
              className="w-full min-h-11 flex items-center justify-between p-3.5 bg-white rounded-2xl border border-[#ECE2D8] hover:border-[#A35C5C] text-xs font-medium text-[#2B2323] transition cursor-pointer group"
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#A35C5C]" />
                <span>{t.account.aboutLink}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8A7C76] group-hover:translate-x-1 transition-transform" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                stopPolling();
                onLogout();
              }}
              className="flex items-center justify-center gap-2 min-h-11 border border-[#E5DAD0] text-[#5D4E47] py-3 rounded-full text-xs font-semibold hover:border-[#A35C5C] hover:text-[#A35C5C] transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {t.auth.logout}
            </button>
            <button
              onClick={onClose}
              className="min-h-11 bg-[#2B2323] text-white py-3 rounded-full text-xs font-semibold hover:bg-[#3E3232] transition cursor-pointer"
            >
              {t.account.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
