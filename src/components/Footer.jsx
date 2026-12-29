import React, { useState } from 'react';
import { Instagram, Facebook, Check, ArrowRight } from 'lucide-react';
import { translations } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';
import { api } from '../services/api';
export const Footer = ({ onNavClick, lang }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const t = translations[lang];
  const [subscribeFailed, setSubscribeFailed] = useState(false);
  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    const ok = await api.subscribeNewsletter(email.trim());
    setSubscribeFailed(!ok);
    if (ok) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 5000);
    }
  };
  return (
    <footer className="relative bg-[#221A1A] text-[#D8CECA] mt-10 sm:mt-14 pt-12 sm:pt-16 pb-10 sm:pb-12 overflow-hidden border-t border-[#382B2B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 pb-10 sm:pb-12 border-b border-[#3D2E2E]">
          {/* Col 1: CarryOn Brand Info */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo className="h-24 sm:h-28 brightness-110" alt={t.brand.logoAlt} />

            <p className="text-sm text-[#B7A9A3] leading-relaxed max-w-sm pt-2">
              {t.footer.tagline}
            </p>
          </div>

          {/* Col 2: INFORMATION matching screenshot */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {t.footer.information}
            </h4>
            <ul className="space-y-0 sm:space-y-2 text-sm">
              {[
                { id: 'home', label: t.nav.home },
                { id: 'shop', label: t.nav.shop },
                { id: 'cart', label: t.nav.cart },
                { id: 'about', label: t.nav.about },
                { id: 'account', label: t.nav.account },
                { id: 'contact', label: t.nav.contact },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    onClick={() => onNavClick(link.id)}
                    className="inline-flex items-center min-h-11 sm:min-h-0 px-1 -mx-1 hover:text-white transition-colors text-[#A89891] text-xs cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: CONTACT US */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {t.footer.contactUs}
            </h4>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="#instagram"
                aria-label="Instagram"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#352828] hover:bg-[#E49E9E] hover:text-[#221A1A] text-white flex items-center justify-center transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
              </a>

              <a
                href="#facebook"
                aria-label="Facebook"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#352828] hover:bg-[#E49E9E] hover:text-[#221A1A] text-white flex items-center justify-center transition-colors"
              >
                <Facebook className="w-3.5 h-3.5" />
              </a>

              <a
                href="#tiktok"
                aria-label="TikTok"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#352828] hover:bg-[#E49E9E] hover:text-[#221A1A] text-white flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.17 1.15 2.12 2.31 2.41.97.26 2.04.14 2.87-.41.73-.48 1.2-1.28 1.28-2.15.09-3.23.03-6.47.05-9.7z" />
                </svg>
              </a>

              <a
                href="#pinterest"
                aria-label="Pinterest"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#352828] hover:bg-[#E49E9E] hover:text-[#221A1A] text-white flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345-.09.375-.291 1.199-.334 1.365-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.546.535 6.627 0 12-5.373 12-12 0-6.627-5.373-12-12-12z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Col 4: Newsletter */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {t.footer.newsletter}
            </h4>
            <p className="text-xs text-[#B7A9A3]">{t.footer.newsletterDesc}</p>

            <form onSubmit={handleSubscribe} className="relative mt-1">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.footer.emailPlaceholder}
                className="w-full bg-white text-[#2B2323] placeholder-[#8E807A] text-xs min-h-13 lg:min-h-11 pl-4 pr-14 py-3 rounded-full focus:outline-none focus:ring-2 focus:ring-[#E49E9E] shadow-sm"
              />
              <button
                type="submit"
                aria-label="Submit newsletter"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 lg:w-9 lg:h-9 rounded-full bg-[#9E5555] hover:bg-[#884444] text-white flex items-center justify-center transition-colors shadow-xs cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {subscribeFailed && (
              <p role="alert" className="text-xs text-[#F0A8A8]">
                {lang === 'km'
                  ? 'មិនអាចចុះឈ្មោះបានទេ។ សូមព្យាយាមម្តងទៀត។'
                  : 'Could not subscribe right now. Please try again.'}
              </p>
            )}
            {subscribed && (
              <p className="text-xs text-[#75C48A] flex items-center gap-1.5 pt-1">
                <Check className="w-3.5 h-3.5" />
                {t.footer.subscribedMsg}
              </p>
            )}
          </div>
        </div>

        {/* Bottom Legal bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#8A7C76] gap-3">
          <p className="text-center sm:text-left">{t.footer.copyright}</p>
          <div className="flex items-center gap-4">
            <a href="#terms" className="inline-flex items-center min-h-11 sm:min-h-0 hover:text-white transition-colors">
              {t.footer.terms}
            </a>
            <span>|</span>
            <a href="#privacy" className="inline-flex items-center min-h-11 sm:min-h-0 hover:text-white transition-colors">
              {t.footer.privacy}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};