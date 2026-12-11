import { ArrowRight, Leaf } from 'lucide-react';
import { BRAND_ASSETS } from '../data/catalog.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language } from '../types.ts';

interface HeroBannerProps {
  lang: Language;
  onShopNow: () => void;
  onOpenOrders: () => void;
}

export function HeroBanner({ lang, onShopNow, onOpenOrders }: HeroBannerProps) {
  const t = TRANSLATIONS[lang];

  return (
    <section className="relative overflow-hidden bg-[#EAF3E6] border-b border-[#D8E7D2]">
      <div className="relative max-w-[1280px] mx-auto">
        <div className="relative min-h-[320px] sm:min-h-[380px] lg:min-h-[420px] flex items-center">
          {/* Background Banner Photo */}
          <img
            src={BRAND_ASSETS.heroBanner}
            alt={t.hero.imageAlt}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />

          {/* Left Scrim for Crisp Typography Legibility */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#F4F9F1] via-[#F4F9F1]/92 to-[#F4F9F1]/15 lg:to-transparent"
            aria-hidden="true"
          />

          {/* Top-Right 100% Organic Botanical Seal */}
          <div className="hidden sm:flex absolute top-5 right-6 z-10 w-24 h-24 rounded-full bg-[#EAF3E6]/95 border-2 border-[#166534] flex-col items-center justify-center text-center shadow-sm">
            <Leaf className="w-5 h-5 text-[#166534] mb-0.5" aria-hidden="true" />
            <span className="font-display text-sm font-bold text-[#14532D] leading-none">
              {t.hero.organicSealLine1}
            </span>
            <span className="text-[10px] font-bold tracking-wider text-[#166534] mt-0.5">
              {t.hero.organicSealLine2}
            </span>
          </div>

          {/* Left Editorial Content */}
          <div className="relative z-10 px-5 sm:px-8 lg:px-10 py-10 max-w-2xl">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#166534] text-white text-xs sm:text-sm font-semibold mb-4 shadow-xs">
              {t.hero.badge}
            </span>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-bold leading-[1.12] tracking-tight text-[#14532D] text-balance mb-3">
              {t.hero.headlineLine1}
              <span className="block text-[#F58220] mt-1">{t.hero.headlineLine2}</span>
            </h1>

            <p className="text-sm sm:text-lg font-medium text-[#1F2937] mb-6 max-w-xl">
              {t.hero.subheadline}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onShopNow}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-full bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] transition-colors shadow-sm cursor-pointer"
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenOrders}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-full bg-white/95 border border-[#166534]/30 text-[#14532D] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
              >
                <span>{t.hero.ctaOrders}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
