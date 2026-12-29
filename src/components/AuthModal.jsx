import React, { useEffect, useState } from 'react';
import {
  X,
  Lock,
  Phone,
  User,
  ShoppingBag,
  Store,
  AlertCircle,
  Info,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import { translations } from '../i18n/translations';
import { api, normalizePhone } from '../services/api';

/**
 * Log in / create account with phone + password.
 * Shown when a guest tries to add to cart or buy, or opens Account.
 */
export const AuthModal = ({ isOpen, onClose, onSuccess, lang, showGateMessage = false }) => {
  const t = translations[lang];
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [forgotStep, setForgotStep] = useState('ask'); // 'ask' (send code) | 'reset' (enter code)
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState(''); // green info message
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('buyer');
  const [error, setError] = useState('');
  const [isWorking, setIsWorking] = useState(false);

  // Close with Escape
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && !isWorking && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isWorking, onClose]);

  if (!isOpen) return null;

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setNotice('');
    setForgotStep('ask');
    setCode('');
  };

  // Current value of a form input by id (falls back to React state if missing).
  const readField = (form, id, fallback) => {
    const el = form.elements.namedItem(id);
    return el && typeof el.value === 'string' ? el.value : fallback;
  };

  // ---- Forgot password (code sent to the user's Telegram) ----
  const handleForgot = async (e) => {
    e.preventDefault();
    if (isWorking) return;
    setError('');
    if (!/^0\d{8,9}$/.test(normalizePhone(phone))) {
      setError(t.auth.invalidPhone);
      return;
    }

    setIsWorking(true);
    if (forgotStep === 'ask') {
      const result = await api.forgotPassword(phone);
      setIsWorking(false);
      if (!result.ok) {
        setError(result.error || t.auth.genericError);
        return;
      }
      setNotice(t.auth.codeSent);
      setForgotStep('reset');
      return;
    }

    const newPassword = readField(e.currentTarget, 'forgot-new', password);
    const newPassword2 = readField(e.currentTarget, 'forgot-new2', passwordConfirmation);
    if (newPassword !== newPassword2) {
      setIsWorking(false);
      setError(t.auth.passwordMismatch);
      return;
    }
    const result = await api.resetPassword({
      phone,
      code,
      password: newPassword,
      passwordConfirmation: newPassword2,
    });
    setIsWorking(false);
    if (!result.ok) {
      setError(result.error || t.auth.genericError);
      return;
    }
    setPassword('');
    setPasswordConfirmation('');
    switchMode('login');
    setNotice(t.auth.resetDone);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isWorking) return;
    setError('');

    // Read what is really in the inputs: browser autofill does not always fire
    // onChange, so React state can lag behind what the user sees on screen.
    const form = e.currentTarget;
    const phoneValue = readField(form, 'auth-phone', phone);
    const passwordValue = readField(form, 'auth-password', password);
    const password2Value = readField(form, 'auth-password2', passwordConfirmation);
    const nameValue = readField(form, 'auth-name', name);

    if (!/^0\d{8,9}$/.test(normalizePhone(phoneValue))) {
      setError(t.auth.invalidPhone);
      return;
    }
    if (mode === 'register' && passwordValue !== password2Value) {
      setError(t.auth.passwordMismatch);
      return;
    }

    setIsWorking(true);
    const result =
      mode === 'login'
        ? await api.login({ phone: phoneValue, password: passwordValue })
        : await api.register({
            name: nameValue.trim(),
            phone: phoneValue,
            password: passwordValue,
            passwordConfirmation: password2Value,
            role,
          });
    setIsWorking(false);

    if (!result.ok) {
      setError(result.error || t.auth.genericError);
      return;
    }
    setPassword('');
    setPasswordConfirmation('');
    onSuccess(result.user);
  };

  const inputClass =
    'w-full min-h-11 pl-10 pr-3 py-2.5 bg-white border border-[#E5DAD0] rounded-xl text-sm text-[#2B2323] placeholder:text-[#B5A79F] focus:outline-none focus:border-[#A35C5C] focus:ring-2 focus:ring-[#A35C5C]/15 transition';
  const labelClass = 'block text-xs font-semibold text-[#5D4E47] mb-1.5';
  const passwordType = showPassword ? 'text' : 'password';
  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((v) => !v)}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      aria-pressed={showPassword}
      className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#B5A79F] hover:text-[#5D4E47] rounded-md cursor-pointer"
    >
      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  );

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
        onClick={() => !isWorking && onClose()}
      />
      <div className="min-h-full flex items-center justify-center p-2.5 sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-title"
          className="modal-panel relative bg-[#FAF8F5] rounded-2xl sm:rounded-3xl max-w-md w-full shadow-2xl border border-[#EAE1DA] p-4 xs:p-5 sm:p-7 animate-in fade-in zoom-in-95 duration-200"
        >
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <h3 id="auth-title" className="font-serif text-xl font-bold text-[#2B2323]">
                {mode === 'forgot'
                  ? t.auth.forgotTitle
                  : mode === 'login'
                    ? t.auth.loginTitle
                    : t.auth.registerTitle}
              </h3>
              {showGateMessage && (
                <p className="text-xs text-[#8A7C76] mt-1">{t.auth.gateMessage}</p>
              )}
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-11 h-11 -mr-2 -mt-1 shrink-0 flex items-center justify-center text-[#8A7C76] hover:text-[#2B2323] hover:bg-[#F5EFEA] rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {notice && (
            <div
              role="status"
              className="flex items-start gap-2 p-3 mb-4 rounded-xl border border-[#BFE0C6] bg-[#EAF5EC] text-xs text-[#2F6D3E]"
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {mode === 'forgot' ? (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-xs text-[#5D4E47]">{t.auth.forgotIntro}</p>

              <div>
                <label htmlFor="forgot-phone" className={labelClass}>
                  {t.auth.phone}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#B5A79F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="forgot-phone"
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={forgotStep === 'reset'}
                    placeholder={t.auth.phonePlaceholder}
                    className={inputClass}
                  />
                </div>
              </div>

              {forgotStep === 'reset' && (
                <>
                  <div>
                    <label htmlFor="forgot-code" className={labelClass}>
                      {t.auth.code}
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#B5A79F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="forgot-code"
                        required
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="\d{6}"
                        maxLength={6}
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="123456"
                        className={`${inputClass} tracking-[0.3em]`}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="forgot-new" className={labelClass}>
                      {t.auth.newPassword}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#B5A79F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="forgot-new"
                        required
                        type={passwordType}
                        minLength={8}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setError('');
                        }}
                        className={`${inputClass} pr-12`}
                      />
                      {passwordToggle}
                    </div>
                    <p className="text-[11px] text-[#8A7C76] mt-1">{t.auth.passwordHint}</p>
                  </div>
                  <div>
                    <label htmlFor="forgot-new2" className={labelClass}>
                      {t.auth.confirmPassword}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#B5A79F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="forgot-new2"
                        required
                        type={passwordType}
                        autoComplete="new-password"
                        value={passwordConfirmation}
                        onChange={(e) => {
                          setPasswordConfirmation(e.target.value);
                          setError('');
                        }}
                        className={`${inputClass} pr-12`}
                      />
                      {passwordToggle}
                    </div>
                  </div>
                </>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-xl border border-[#E8B4B4] bg-[#FCEEEE] text-xs text-[#8A3B3B]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isWorking}
                className="w-full min-h-11 bg-[#2B2323] hover:bg-[#3E3232] disabled:opacity-60 text-white py-3 rounded-full text-sm font-semibold transition cursor-pointer"
              >
                {isWorking
                  ? t.auth.working
                  : forgotStep === 'ask'
                    ? t.auth.sendCode
                    : t.auth.resetBtn}
              </button>

              <p className="text-[11px] text-center text-[#8A7C76]">{t.auth.noTelegramHint}</p>

              <p className="text-center text-xs">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center min-h-11 px-1 font-semibold text-[#A35C5C] hover:underline cursor-pointer"
                >
                  ← {t.auth.backToLogin}
                </button>
              </p>
            </form>
          ) : (
            <>
              {/* Tabs */}
              <div className="grid grid-cols-2 bg-[#EFE4DC] rounded-full p-1 mb-5">
                {['login', 'register'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => switchMode(m)}
                    aria-pressed={mode === m}
                    className={`min-h-11 sm:min-h-9 rounded-full text-xs font-semibold transition cursor-pointer ${
                      mode === m ? 'bg-white text-[#2B2323] shadow-xs' : 'text-[#8A7C76]'
                    }`}
                  >
                    {m === 'login' ? t.auth.loginTab : t.auth.registerTab}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-name" className={labelClass}>
                      {t.auth.name}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#B5A79F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-name"
                        required
                        maxLength={100}
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t.auth.namePlaceholder}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-phone" className={labelClass}>
                    {t.auth.phone}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#B5A79F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-phone"
                      required
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t.auth.phonePlaceholder}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-password" className={labelClass}>
                    {t.auth.password}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#B5A79F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-password"
                      required
                      type={passwordType}
                      minLength={mode === 'register' ? 8 : undefined}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                      }}
                      className={`${inputClass} pr-12`}
                    />
                    {passwordToggle}
                  </div>
                  {mode === 'register' && (
                    <p className="text-[11px] text-[#8A7C76] mt-1">{t.auth.passwordHint}</p>
                  )}
                </div>

                {mode === 'register' && (
                  <>
                    <div>
                      <label htmlFor="auth-password2" className={labelClass}>
                        {t.auth.confirmPassword}
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#B5A79F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="auth-password2"
                          required
                          type={passwordType}
                          autoComplete="new-password"
                          value={passwordConfirmation}
                          onChange={(e) => {
                            setPasswordConfirmation(e.target.value);
                            setError('');
                          }}
                          className={`${inputClass} pr-12`}
                        />
                        {passwordToggle}
                      </div>
                    </div>

                    
                  </>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 rounded-xl border border-[#E8B4B4] bg-[#FCEEEE] text-xs text-[#8A3B3B]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isWorking}
                  className="w-full min-h-11 bg-[#2B2323] hover:bg-[#3E3232] disabled:opacity-60 text-white py-3 rounded-full text-sm font-semibold transition cursor-pointer"
                >
                  {isWorking
                    ? t.auth.working
                    : mode === 'login'
                      ? t.auth.loginBtn
                      : t.auth.registerBtn}
                </button>

                <p className="text-center text-xs text-[#8A7C76]">
                  {mode === 'login' ? t.auth.noAccount : t.auth.haveAccount}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                    className="inline-flex items-center min-h-11 px-1 font-semibold text-[#A35C5C] hover:underline cursor-pointer"
                  >
                    {mode === 'login' ? t.auth.registerTab : t.auth.loginTab}
                  </button>
                </p>

                {mode === 'login' && (
                  <p className="text-center text-xs">
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="inline-flex items-center min-h-11 px-1 text-[#8A7C76] hover:text-[#A35C5C] hover:underline cursor-pointer"
                    >
                      {t.auth.forgotLink}
                    </button>
                  </p>
                )}

              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
