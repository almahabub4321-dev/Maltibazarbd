import { Clock, Leaf, Mail, MapPin, Phone, ShoppingCart } from 'lucide-react';
import { COMPANY_INFO } from '../data/catalog.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { ActivePage, Language } from '../types.ts';

interface CompanyContactAndFooterProps {
  lang: Language;
  onNavigate: (page: ActivePage) => void;
}

export function CompanyContactAndFooter({ lang, onNavigate }: CompanyContactAndFooterProps) {
  const t = TRANSLATIONS[lang];

  return (
    <>
      {/* Company Address & Contact Number Section */}
      <section id="contact" className="py-12 bg-[#EAF3E6] border-t border-[#D5E6CE]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14532D]">
              {t.company.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#3F5F42] mt-1">{t.company.subheading}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-5 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-[#EAF3E6] text-[#166534] flex items-center justify-center">
                <MapPin className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-bold text-[#14532D]">{t.company.addressTitle}</h3>
              <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                {lang === 'bn' ? COMPANY_INFO.addressBn : COMPANY_INFO.addressEn}
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-5 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-[#EAF3E6] text-[#166534] flex items-center justify-center">
                <Phone className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-bold text-[#14532D]">{t.company.phoneTitle}</h3>
              <div className="space-y-1 font-mono text-xs sm:text-sm text-[#14532D] font-semibold">
                <div>
                  <a
                    href={`tel:${COMPANY_INFO.phonePrimary.replace(/\s+/g, '')}`}
                    className="hover:underline"
                  >
                    {COMPANY_INFO.phonePrimary}
                  </a>
                </div>
                <div>
                  <a
                    href={`tel:${COMPANY_INFO.phoneSecondary.replace(/\s+/g, '')}`}
                    className="hover:underline"
                  >
                    {COMPANY_INFO.phoneSecondary}
                  </a>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-5 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-[#EAF3E6] text-[#166534] flex items-center justify-center">
                <Mail className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-bold text-[#14532D]">{t.company.emailTitle}</h3>
              <a
                href={`mailto:${COMPANY_INFO.email}`}
                className="block font-mono text-xs sm:text-sm text-[#14532D] font-semibold hover:underline"
              >
                {COMPANY_INFO.email}
              </a>
            </div>

            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-5 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-[#EAF3E6] text-[#166534] flex items-center justify-center">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-bold text-[#14532D]">{t.company.hoursTitle}</h3>
              <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                {lang === 'bn' ? COMPANY_INFO.hoursBn : COMPANY_INFO.hoursEn}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Green Bottom Slogan Banner + Footer matching screenshot */}
      <footer className="bg-[#14532D] text-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-white/15">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center relative">
                <ShoppingCart className="w-5 h-5 text-white" aria-hidden="true" />
                <Leaf
                  className="w-3 h-3 text-[#86EFAC] absolute -top-0.5 -right-0.5 fill-[#86EFAC]"
                  aria-hidden="true"
                />
              </div>
              <div>
                <div className="font-display text-lg font-bold">{t.brandName}</div>
                <div className="text-xs text-[#DCFCE7]">
                  {lang === 'bn' ? COMPANY_INFO.nameBn : COMPANY_INFO.nameEn}
                </div>
              </div>
            </div>

            <p className="font-display text-xl sm:text-2xl font-semibold text-[#FDE047] text-center">
              {t.bottomBanner.slogan}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#DCFCE7]">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.home}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.orders}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.track}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.dashboard}
              </button>
            </div>
          </div>

          <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#BBF7D0]">
            <span>{t.bottomBanner.copyright}</span>
            <span className="font-mono">{COMPANY_INFO.phonePrimary}</span>
          </div>
        </div>
      </footer>
    </>
  );
}
