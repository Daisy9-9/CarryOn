import React, { useState } from 'react';
import { X, Mail, Phone, Send, Check } from 'lucide-react';
import { translations } from '../i18n/translations';
export const ContactModal = ({ isOpen, onClose, lang }) => {
  const t = translations[lang];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  if (!isOpen) return null;
  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => {
      setSent(false);
      setName('');
      setEmail('');
      setMessage('');
      onClose();
    }, 2000);
  };
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="min-h-full flex items-center justify-center p-2.5 sm:p-4">
        <div className="modal-panel relative bg-[#FAF8F5] rounded-2xl sm:rounded-3xl max-w-lg w-full text-left overflow-y-auto overscroll-contain max-h-[calc(100dvh-1.25rem)] sm:max-h-[92dvh] shadow-2xl border border-[#EAE1DA] p-5 sm:p-8 space-y-5 sm:space-y-6 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#ECE2D8]">
            <div>
              <h3 className="font-serif text-xl xs:text-2xl font-bold text-[#2B2323]">{t.contact.title}</h3>
              <p className="text-xs text-[#8A7C76] mt-0.5">{t.contact.subtitle}</p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-11 h-11 -mr-2 -mt-1 shrink-0 flex items-center justify-center text-[#8A7C76] hover:text-[#2B2323] hover:bg-[#F5EFEA] rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 text-xs text-[#5D4E47]">
            <div className="min-w-0 bg-white p-3 rounded-xl border border-[#ECE2D8]">
              <Phone className="w-4 h-4 text-[#A35C5C] mb-1" />
              <p className="font-semibold text-[#2B2323]">{t.contact.phoneCard}</p>
              <p className="text-[#7A6B63]">+855 23 888 999</p>
            </div>
            <div className="min-w-0 bg-white p-3 rounded-xl border border-[#ECE2D8]">
              <Mail className="w-4 h-4 text-[#A35C5C] mb-1" />
              <p className="font-semibold text-[#2B2323]">{t.contact.serviceCard}</p>
              <p className="text-[#7A6B63] break-all">contact@carryon-fashion.com</p>
            </div>
          </div>

          {sent ? (
            <div className="p-8 text-center bg-[#EAF5EC] rounded-2xl text-[#2F6D3E] space-y-2">
              <Check className="w-8 h-8 mx-auto" />
              <p className="font-bold text-base">{t.contact.sentTitle}</p>
              <p className="text-xs">{t.contact.sentDesc}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A3E38] mb-1">
                  {t.contact.nameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={lang === 'km' ? 'ឈ្មោះរបស់អ្នក...' : 'Your name...'}
                  className="w-full bg-white border border-[#DDD3CB] rounded-xl min-h-11 px-3.5 py-2.5 text-xs text-[#2B2323] focus:outline-none focus:ring-2 focus:ring-[#A35C5C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3E38] mb-1">
                  {t.contact.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@domain.com"
                  className="w-full bg-white border border-[#DDD3CB] rounded-xl min-h-11 px-3.5 py-2.5 text-xs text-[#2B2323] focus:outline-none focus:ring-2 focus:ring-[#A35C5C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3E38] mb-1">
                  {t.contact.messageLabel}
                </label>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.contact.messagePlaceholder}
                  className="w-full bg-white border border-[#DDD3CB] rounded-xl px-3.5 py-2 text-xs text-[#2B2323] focus:outline-none focus:ring-2 focus:ring-[#A35C5C]"
                />
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-[#9E5555] hover:bg-[#8A4545] text-white min-h-11 py-3 rounded-xl text-xs font-medium transition shadow-xs cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{t.contact.sendBtn}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
