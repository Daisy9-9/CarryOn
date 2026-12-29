import React from 'react';
import { ArrowLeft, Sparkles, Heart, Award } from 'lucide-react';
import { img } from '../utils/assets';
import { translations } from '../i18n/translations';
const STORY_IMAGE = img('story_bag.png');

export const AboutView = ({ onBackToHome, onExploreShop, lang, theme = 'light' }) => {
  const t = translations[lang];
  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 animate-in fade-in duration-300">
      <button
        onClick={onBackToHome}
        className="inline-flex items-center gap-2 min-h-11 text-xs font-semibold text-[#8C7A70] hover:text-[#2B2323] transition-colors mb-2 sm:mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.about.backHome}</span>
      </button>

      <div
        className={`rounded-2xl sm:rounded-3xl border p-4 sm:p-8 md:p-12 space-y-6 sm:space-y-8 shadow-xs transition-colors ${
          theme === 'dark'
            ? 'bg-[#221919] border-[#382828] text-[#F6EFEA]'
            : 'bg-white border-[#EBE3DC] text-[#2B2323]'
        }`}
      >
        {/* Our Story: text on the left, transparent photo on the right (below the text on mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,500px)] gap-6 sm:gap-8 md:gap-10 items-start">
          <div className="space-y-6 sm:space-y-8">
            <div className="max-w-2xl">
              <span className="text-[11px] sm:text-xs uppercase tracking-widest font-semibold text-[#8C7A70]">
                {t.about.ourHouse}
              </span>
              <h1
                className={`font-serif text-2xl xs:text-3xl sm:text-4xl font-bold mt-1.5 leading-tight ${theme === 'dark' ? 'text-white' : 'text-[#2B2323]'}`}
              >
                {t.about.title}
              </h1>
              <p className="font-script text-xl sm:text-2xl text-[#B86868] mt-1">
                {t.about.scriptSubtitle}
              </p>
            </div>

            <div
              className={`space-y-3 sm:space-y-4 text-xs xs:text-sm sm:text-base leading-relaxed ${theme === 'dark' ? 'text-[#D2C5BE]' : 'text-[#67574F]'}`}
            >
              <p>{t.about.p1}</p>
              <p>{t.about.p2}</p>
              <p>{t.about.p3}</p>
            </div>
          </div>

          {STORY_IMAGE && (
            <div className="w-full max-w-[500px] aspect-[735/790] overflow-hidden mx-auto md:mx-0">
              <img
                src={STORY_IMAGE}
                alt="CarryOn boutique"
                className="block w-full h-full object-cover object-top"
              />
            </div>
          )}
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 pt-5 sm:pt-6 border-t ${theme === 'dark' ? 'border-[#3D2D2D]' : 'border-[#F2ECE6]'}`}
        >
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-[#A35C5C] shrink-0 mt-0.5" />
            <div>
              <h4
                className={`font-serif font-bold text-sm sm:text-base ${theme === 'dark' ? 'text-white' : 'text-[#2B2323]'}`}
              >
                {t.about.val1Title}
              </h4>
              <p
                className={`text-xs mt-1 ${theme === 'dark' ? 'text-[#AFA29C]' : 'text-[#7B6C64]'}`}
              >
                {t.about.val1Desc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Award className="w-5 h-5 sm:w-6 sm:h-6 text-[#A35C5C] shrink-0 mt-0.5" />
            <div>
              <h4
                className={`font-serif font-bold text-sm sm:text-base ${theme === 'dark' ? 'text-white' : 'text-[#2B2323]'}`}
              >
                {t.about.val2Title}
              </h4>
              <p
                className={`text-xs mt-1 ${theme === 'dark' ? 'text-[#AFA29C]' : 'text-[#7B6C64]'}`}
              >
                {t.about.val2Desc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-[#A35C5C] shrink-0 mt-0.5" />
            <div>
              <h4
                className={`font-serif font-bold text-sm sm:text-base ${theme === 'dark' ? 'text-white' : 'text-[#2B2323]'}`}
              >
                {t.about.val3Title}
              </h4>
              <p
                className={`text-xs mt-1 ${theme === 'dark' ? 'text-[#AFA29C]' : 'text-[#7B6C64]'}`}
              >
                {t.about.val3Desc}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2 sm:pt-4 text-center">
          <button
            onClick={onExploreShop}
            className="min-h-11 w-full xs:w-auto bg-[#2B2323] hover:bg-[#3E3333] text-white py-2.5 sm:py-3 px-6 sm:px-8 rounded-full text-xs sm:text-sm font-semibold transition active:scale-95 cursor-pointer border border-[#3E3333]"
          >
            {t.about.cta}
          </button>
        </div>
      </div>
    </div>
  );
};
