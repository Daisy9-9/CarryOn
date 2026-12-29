import React from 'react';
import { Truck, ShieldCheck, Headphones } from 'lucide-react';
import { HERO_MODEL_CUTOUT } from '../data/mockData';
import { translations } from '../i18n/translations';

export const HeroSection = ({ onDiscoverClick, onViewCollectionClick, lang, theme }) => {
  const t = translations[lang];
  const isDark = theme === 'dark';

  // Fall back to scrolling to the categories block when no handler is passed.
  const handleViewCollection =
    onViewCollectionClick ||
    (() =>
      document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));

  const bg = isDark ? '#211A19' : '#F0EAE3';
  const headline = t.hero.headline || [t.hero.titleMain, t.hero.titleSub];

  const trustItems = [
    { Icon: Truck, title: t.hero.trust1Title, sub: t.hero.trust1Sub },
    { Icon: ShieldCheck, title: t.hero.trust2Title, sub: t.hero.trust2Sub },
    { Icon: Headphones, title: t.hero.trust3Title, sub: t.hero.trust3Sub },
  ];

  return (
    <section
      className="relative w-full overflow-hidden transition-colors duration-300"
      style={{ backgroundColor: bg }}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:gap-6 lg:gap-10">
        {/* ---------- Left: copy, CTAs and trust row ---------- */}
        <div className="flex flex-col md:min-h-[560px] lg:min-h-[680px] pt-12 pb-4 sm:pt-16 md:pt-14 md:pb-10">
          {/* Copy block: vertically centred in the space above the trust row */}
          <div className="md:flex-1 flex flex-col justify-center">
            {/* Eyebrow */}
            <p
              className={`text-[11px] sm:text-xs lg:text-[13px] font-medium uppercase tracking-[0.14em] ${
                isDark ? 'text-[#C9A98C]' : 'text-[#8C6A4F]'
              }`}
            >
              {t.hero.tag}
            </p>

            {/* Headline */}
            <h1
              className={`mt-4 sm:mt-5 font-serif font-normal text-[36px] xs:text-[40px] sm:text-6xl md:text-[52px] lg:text-[60px] xl:text-[68px] leading-[1.1] tracking-[-0.01em] ${
                isDark ? 'text-white' : 'text-[#241C1A]'
              }`}
            >
              {headline.map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </h1>

            {/* Subtext */}
            <p
              className={`mt-5 sm:mt-6 text-sm sm:text-[15px] lg:text-base max-w-md leading-relaxed ${
                isDark ? 'text-[#D2C5BE]' : 'text-[#4A3E38]'
              }`}
            >
              {t.hero.description}
            </p>

            {/* CTAs */}
            <div className="mt-7 sm:mt-9 flex flex-wrap gap-3 sm:gap-4">
              <button
                onClick={onDiscoverClick}
                className="inline-flex items-center justify-center min-h-11 min-w-[132px] px-6 xs:px-7 sm:px-8 py-3.5 rounded-[4px] bg-[#241C1A] hover:bg-[#3E2F2B] text-white text-xs sm:text-[13px] font-medium uppercase tracking-[0.06em] border border-[#241C1A] transition-colors duration-200 active:scale-[0.98] cursor-pointer"
              >
                {t.hero.ctaShop}
              </button>
              <button
                onClick={handleViewCollection}
                className={`inline-flex items-center justify-center min-h-11 px-6 xs:px-7 sm:px-8 py-3.5 rounded-[4px] bg-transparent border text-xs sm:text-[13px] font-medium uppercase tracking-[0.06em] transition-colors duration-200 active:scale-[0.98] cursor-pointer ${
                  isDark
                    ? 'border-[#8A7A72] text-white hover:bg-white/10'
                    : 'border-[#8C7B70] text-[#241C1A] hover:bg-[#241C1A]/5'
                }`}
              >
                {t.hero.ctaCollection}
              </button>
            </div>
          </div>

          {/* Trust badges, one horizontal row, pinned to the bottom of the hero */}
          <div
            className={`mt-12 sm:mt-16 md:mt-10 pt-6 border-t grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x ${
              isDark ? 'border-[#3D2D2D] sm:divide-[#3D2D2D]' : 'border-[#DCCFC2] sm:divide-[#DCCFC2]'
            }`}
          >
            {trustItems.map(({ Icon, title, sub }, i) => (
              <div
                key={i}
                className={`flex items-center gap-2.5 ${i === 0 ? 'sm:pr-3' : 'sm:px-3 lg:px-4'}`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 stroke-[1.4] ${isDark ? 'text-[#C9A98C]' : 'text-[#6E5D54]'}`}
                />
                <div className="leading-tight min-w-0">
                  <p
                    className={`text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.04em] ${
                      isDark ? 'text-white' : 'text-[#241C1A]'
                    }`}
                  >
                    {title}
                  </p>
                  <p
                    className={`mt-0.5 text-[10px] sm:text-[11px] ${isDark ? 'text-[#AFA29C]' : 'text-[#7A6A61]'}`}
                  >
                    {sub}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ---------- Right (md+) / below the copy (mobile): the model ----------
            Transparent cut-out, so there is no photo box. It sits on the bottom
            edge of the hero (the photo is cropped at her waist) and is shorter
            than the hero, which leaves open space between the navbar and her head. */}
        <div className="flex items-end justify-center md:justify-start pt-6 md:pt-0">
          <img
            src={HERO_MODEL_CUTOUT}
            alt="CarryOn model carrying a taupe structured handbag"
            className="block h-[380px] xs:h-[420px] sm:h-[500px] md:h-[480px] lg:h-[590px] w-auto max-w-full object-contain object-bottom select-none"
            draggable="false"
          />
        </div>
      </div>
    </section>
  );
};
