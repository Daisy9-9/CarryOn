import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { THREE_CATEGORIES } from '../data/mockData';
import { translations } from '../i18n/translations';
import { getCategoryName } from '../utils/format';

// English body text uses Inter; Khmer keeps the site's Khmer-capable font.
// "font-serif" is Playfair Display in English and Kantumruy Pro in Khmer (see index.css).
const SANS = "font-['Inter',ui-sans-serif,system-ui,sans-serif]";

// Text that only this section uses (English / Khmer)
const COPY = {
  en: {
    subtitle: 'Hand-picked bags, shoes and charms to finish every look.',
    viewAll: 'View all products',
    item: 'item',
    items: 'items',
  },
  km: {
    subtitle: 'កាបូប ស្បែកជើង និងគ្រឿងលម្អ ដែលបានជ្រើសរើសសម្រាប់គ្រប់ការតុបតែងខ្លួន។',
    viewAll: 'មើលផលិតផលទាំងអស់',
    item: 'មុខ',
    items: 'មុខ',
  },
};

// Short line under each category name, matched by the category's slug
const TAGLINES = {
  bags: { en: 'Everyday totes to evening clutches', km: 'ពីកាបូបប្រចាំថ្ងៃ ដល់កាបូបពេលល្ងាច' },
  shoes: { en: 'Comfort that walks with style', km: 'ផាសុកភាព និងស្ទីលក្នុងគ្រប់ជំហាន' },
  'bag-charms': { en: 'Small details, big personality', km: 'លម្អតូចៗ ប៉ុន្តែមានអត្តចរិតធំ' },
};

export const CategoriesSection = ({
  categories = THREE_CATEGORIES,
  products = [],
  onSelectCategory,
  onViewAllCategories,
  lang,
  theme,
}) => {
  const s = translations[lang].categorySection;
  const isKm = lang === 'km';
  const c = COPY[isKm ? 'km' : 'en'];
  const isDark = theme === 'dark';
  const sans = isKm ? '' : SANS;

  // Use the API's product count; fall back to counting the products already loaded.
  const getCount = (cat) => {
    if (cat.itemCount) return cat.itemCount;
    return products.filter((p) => p.category === cat.name || p.categoryEn === cat.nameEn).length;
  };
  const countText = (n) => `${n} ${n === 1 ? c.item : c.items}`;

  // Colours that change with light / dark mode
  const titleColor = isDark ? 'text-[#F3EEE8]' : 'text-[#2B2323]';
  const mutedColor = isDark ? 'text-[#C9BBB3]' : 'text-[#6F625C]';
  // Kicker text and its small line: warm grey, same as the subtitle
  const kickerColor = isDark ? 'text-[#C9BBB3]' : 'text-[#6F625C]';
  const kickerLine = isDark ? 'bg-[#C9BBB3]' : 'bg-[#6F625C]';
  const ringOffset = isDark ? 'focus-visible:ring-offset-[#1A1414]' : 'focus-visible:ring-offset-[#EFEBE6]';

  // "View all products" outline pill (desktop: in the header, phone: under the cards)
  const viewAllClass = `${sans} group/all items-center justify-center gap-2 rounded-full border-[1.5px] px-6 text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A35C5C] focus-visible:ring-offset-2 ${ringOffset} ${
    isDark
      ? 'border-[#F3EEE8] text-[#F3EEE8] hover:bg-[#F3EEE8] hover:text-[#1A1414]'
      : 'border-[#2B2323] text-[#2B2323] hover:bg-[#2B2323] hover:text-white'
  }`;
  const viewAllContent = (
    <>
      <span>{c.viewAll}</span>
      <ArrowRight
        aria-hidden="true"
        className="w-4 h-4 transition-transform duration-300 motion-safe:group-hover/all:translate-x-0.5"
      />
    </>
  );

  return (
    <section
      id="collections"
      className={`scroll-mt-24 w-full ${isDark ? 'bg-[#1A1414]' : 'bg-[#EFEBE6]'}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
        {/* ---------- Header: text on the left, "View all" on the right ---------- */}
        <div className="flex items-end justify-between gap-6 mb-6 md:mb-8">
          <div className="min-w-0">
            <p
              className={`${sans} flex items-center gap-2.5 text-[11px] md:text-xs font-semibold uppercase ${
                isKm ? 'tracking-normal' : 'tracking-[3px]'
              } ${kickerColor}`}
            >
              <span aria-hidden="true" className={`block w-6 h-px ${kickerLine}`} />
              {s.kicker}
            </p>
            <h2
              className={`font-serif mt-2.5 text-[28px] md:text-[40px] font-semibold tracking-tight ${
                isKm ? 'leading-[1.4]' : 'leading-[1.15]'
              } ${titleColor}`}
            >
              {s.title}
            </h2>
            {/* Subtitle: desktop only, to keep the phone header short */}
            <p className={`${sans} hidden md:block mt-2 text-[15px] leading-relaxed ${mutedColor}`}>
              {c.subtitle}
            </p>
          </div>

          {onViewAllCategories && (
            <button
              type="button"
              onClick={onViewAllCategories}
              className={`${viewAllClass} hidden md:inline-flex shrink-0 h-11`}
            >
              {viewAllContent}
            </button>
          )}
        </div>

        {/* ---------- Cards: one row of 3 (phone: one row that scrolls sideways) ---------- */}
        <ul
          className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-px-4 scrollbar-none -mx-4 px-4 py-1.5 -my-1.5 sm:-mx-6 sm:px-6 sm:scroll-px-6 md:mx-0 md:px-0 md:py-0 md:my-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible"
        >
          {categories.slice(0, 3).map((cat) => {
            const title = getCategoryName(cat, lang);
            const count = getCount(cat);
            const tagline = TAGLINES[cat.slug]?.[isKm ? 'km' : 'en'];

            return (
              <li
                key={cat.id ?? cat.slug ?? cat.name}
                className="snap-start shrink-0 w-[250px] h-[320px] md:w-auto md:h-[380px]"
              >
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.name)}
                  aria-label={`${title}, ${countText(count)}`}
                  className={`group relative block w-full h-full overflow-hidden rounded-[20px] md:rounded-[22px] text-left cursor-pointer focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#A35C5C] focus-visible:ring-offset-2 ${ringOffset} ${
                    isDark ? 'bg-[#261E1D]' : 'bg-[#E6DED5]'
                  }`}
                >
                  {/* Photo fills the card; zooms a little on hover (not with reduced motion) */}
                  <img
                    src={cat.image}
                    alt={title}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-[600ms] ease-out motion-safe:group-hover:scale-[1.06] motion-safe:group-focus-visible:scale-[1.06]"
                  />

                  {/* Item count badge */}
                  <span
                    className={`${sans} absolute top-3.5 right-3.5 inline-flex items-center h-7 px-3 rounded-full text-xs font-semibold whitespace-nowrap shadow-sm ${
                      isDark ? 'bg-[#1A1414]/90 text-[#F3EEE8]' : 'bg-white text-[#2B2323]'
                    }`}
                  >
                    {countText(count)}
                  </span>

                  {/* Label panel */}
                  <span
                    className={`absolute left-3.5 right-3.5 bottom-3.5 flex items-center justify-between gap-2.5 rounded-2xl px-4 py-3.5 shadow-[0_10px_24px_-14px_rgba(43,35,35,0.5)] ${
                      isDark ? 'bg-[#261E1D]' : 'bg-white'
                    }`}
                  >
                    <span className="min-w-0">
                      <span
                        className={`font-serif block truncate text-xl md:text-2xl font-semibold tracking-tight ${
                          isKm ? 'leading-[1.45]' : 'leading-tight'
                        } ${titleColor}`}
                      >
                        {title}
                      </span>
                      {tagline && (
                        <span className={`${sans} block mt-0.5 text-xs md:text-[13px] leading-snug ${mutedColor}`}>
                          {tagline}
                        </span>
                      )}
                    </span>

                    {/* Round arrow: rose, turns dark on hover */}
                    <span
                      aria-hidden="true"
                      className={`shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#A35C5C] text-white transition-colors duration-300 ${
                        isDark
                          ? 'group-hover:bg-[#F3EEE8] group-hover:text-[#1A1414] group-focus-visible:bg-[#F3EEE8] group-focus-visible:text-[#1A1414]'
                          : 'group-hover:bg-[#2B2323] group-focus-visible:bg-[#2B2323]'
                      }`}
                    >
                      <ArrowUpRight className="w-5 h-5" />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Phone: "View all products" under the cards, full width */}
        {onViewAllCategories && (
          <button
            type="button"
            onClick={onViewAllCategories}
            className={`${viewAllClass} flex md:hidden mt-6 w-full h-[46px]`}
          >
            {viewAllContent}
          </button>
        )}
      </div>
    </section>
  );
};
