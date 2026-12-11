import {
  Bell,
  Globe,
  Headphones,
  Leaf,
  Menu,
  Phone,
  Search,
  ShieldCheck,
  ShoppingCart,
  Truck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { COMPANY_INFO } from '../data/catalog.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { ActivePage, Language } from '../types.ts';

interface NavbarProps {
  lang: Language;
  onToggleLang: () => void;
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  cartCount: number;
  ordersCount: number;
  onOpenCart: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
}

export function Navbar({
  lang,
  onToggleLang,
  activePage,
  onNavigate,
  searchQuery,
  onSearchChange,
  cartCount,
  ordersCount,
  onOpenCart,
  unreadNotifications,
  onOpenNotifications,
}: NavbarProps) {
  const t = TRANSLATIONS[lang];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: ActivePage; label: string; count?: number }[] = [
    { id: 'home', label: t.nav.home },
    { id: 'orders', label: t.nav.orders, count: ordersCount },
    { id: 'track', label: t.nav.track },
    { id: 'dashboard', label: t.nav.dashboard },
    { id: 'contact', label: t.nav.contact },
  ];

  const handleNavClick = (page: ActivePage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 shadow-xs">
      {/* Top Green Utility Bar matching Maltibazar design */}
      <div className="bg-[#14532D] text-white text-xs">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 min-h-[36px] py-1.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#FDE047]" aria-hidden="true" />
              <span>{t.utilityBanner.delivery}</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-white/90">
              <ShieldCheck className="w-3.5 h-3.5 text-[#86EFAC]" aria-hidden="true" />
              <span>{t.utilityBanner.organic}</span>
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-white/90">
              <Headphones className="w-3.5 h-3.5 text-[#86EFAC]" aria-hidden="true" />
              <span>
                {t.utilityBanner.support} · {COMPANY_INFO.phonePrimary}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenNotifications}
              className="inline-flex items-center gap-1.5 hover:text-[#FDE047] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.nav.notifications}</span>
              {unreadNotifications > 0 && (
                <span className="font-mono tabular-nums bg-[#F58220] text-white px-1.5 py-0.5 rounded text-[10px] font-semibold">
                  {unreadNotifications}
                </span>
              )}
            </button>
            <span className="text-white/30" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 hover:text-[#FDE047] transition-colors whitespace-nowrap shrink-0 cursor-pointer font-medium"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.nav.language}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main White Header Bar */}
      <div className="bg-white border-b border-[#E2E8DF]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-6">
          {/* Brand Logo + Wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home');
            }}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EAF3E6] border border-[#C6DFB8] flex items-center justify-center text-[#166534] relative shrink-0">
              <ShoppingCart className="w-5 h-5" aria-hidden="true" />
              <Leaf
                className="w-3 h-3 text-[#22C55E] absolute -top-0.5 -right-0.5 fill-[#22C55E]"
                aria-hidden="true"
              />
            </div>
            <div className="leading-tight">
              <span className="block font-display text-xl font-bold tracking-tight text-[#14532D]">
                {t.brandName}
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-[#4B5563]">
                {t.brandTagline}
              </span>
            </div>
          </a>

          {/* Primary Navigation Links */}
          <nav
            aria-label="Main Navigation"
            className="hidden lg:flex items-center gap-1.5 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#166534] text-white'
                      : 'text-[#1F2937] hover:bg-[#EAF3E6] hover:text-[#14532D]'
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-full ${
                        active ? 'bg-white/20 text-white' : 'bg-[#EAF3E6] text-[#14532D]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Search Input + Cart Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:block relative">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activePage !== 'home') onNavigate('home');
                }}
                placeholder={t.nav.searchPlaceholder}
                aria-label={t.nav.searchPlaceholder}
                className="w-52 lg:w-60 pl-4 pr-9 py-2 text-sm rounded-full border border-[#D1D5DB] bg-[#F9FAF8] text-[#161816] placeholder:text-[#6B7280] focus:outline-none focus:border-[#166534] focus:bg-white"
              />
              <Search
                className="w-4 h-4 text-[#6B7280] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Open Shopping Cart"
              className="relative inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#EAF3E6] border border-[#C6DFB8] text-[#14532D] hover:bg-[#166534] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <ShoppingCart className="w-5 h-5" aria-hidden="true" />
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#EA580C] text-white font-mono tabular-nums text-[11px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#D1D5DB] text-[#1F2937] hover:bg-[#F3F4F6] cursor-pointer"
              aria-label="Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search + Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E5E7EB] bg-white px-4 py-3 space-y-3">
            <div className="relative">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activePage !== 'home') onNavigate('home');
                }}
                placeholder={t.nav.searchPlaceholder}
                className="w-full pl-4 pr-9 py-2.5 text-sm rounded-xl border border-[#D1D5DB] bg-[#F9FAF8] focus:outline-none focus:border-[#166534]"
              />
              <Search className="w-4 h-4 text-[#6B7280] absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>

            <nav className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`px-3.5 py-2.5 rounded-xl text-sm font-medium text-left flex items-center justify-between cursor-pointer ${
                      active
                        ? 'bg-[#166534] text-white'
                        : 'bg-[#F3F7F1] text-[#1F2937] hover:bg-[#EAF3E6]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className="font-mono tabular-nums text-xs px-1.5 py-0.5 rounded bg-black/15">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <a
              href={`tel:${COMPANY_INFO.phonePrimary.replace(/\s+/g, '')}`}
              className="flex items-center gap-2 text-xs text-[#14532D] font-medium pt-1"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{COMPANY_INFO.phonePrimary}</span>
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
