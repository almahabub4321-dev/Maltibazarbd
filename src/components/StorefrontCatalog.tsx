import {
  Check,
  Gift,
  Leaf,
  Package,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { BRAND_ASSETS } from '../data/catalog.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { CategoryId, Language, Product } from '../types.ts';

interface StorefrontCatalogProps {
  lang: Language;
  products: Product[];
  selectedCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  searchQuery: string;
  onClearSearch: () => void;
  promoApplied: boolean;
  onApplyPromo: () => void;
  onAddToCart: (productId: string, variantGrams: number, qty?: number) => void;
  onOrderNow: (productId: string, variantGrams: number) => void;
}

const CATEGORY_THUMBS: Record<Exclude<CategoryId, 'all'>, string> = {
  nuts: BRAND_ASSETS.nutsMix,
  dates: BRAND_ASSETS.datesImage,
  dry_fruits: BRAND_ASSETS.dryFruitsPlumsRaisins,
  organic_oils: BRAND_ASSETS.oilMustardKalojira,
  honey: BRAND_ASSETS.honeySundarbans,
};

export function StorefrontCatalog({
  lang,
  products,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onClearSearch,
  promoApplied,
  onApplyPromo,
  onAddToCart,
  onOrderNow,
}: StorefrontCatalogProps) {
  const t = TRANSLATIONS[lang];
  const [selectedVariants, setSelectedVariants] = useState<Record<string, number>>({});
  const [recentlyAdded, setRecentlyAdded] = useState<Record<string, boolean>>({});
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [modalQty, setModalQty] = useState(1);

  const q = searchQuery.trim().toLowerCase();
  const visibleProducts = products.filter((item) => {
    const catMatch = selectedCategory === 'all' || item.category === selectedCategory;
    if (!catMatch) return false;
    if (!q) return true;
    return (
      item.name.bn.toLowerCase().includes(q) ||
      item.name.en.toLowerCase().includes(q) ||
      item.shortDesc.bn.toLowerCase().includes(q) ||
      item.shortDesc.en.toLowerCase().includes(q) ||
      item.origin.bn.toLowerCase().includes(q) ||
      item.origin.en.toLowerCase().includes(q)
    );
  });

  const getActiveVariant = (product: Product) => {
    const chosen = selectedVariants[product.id];
    return product.variants.find((v) => v.grams === chosen) ?? product.variants[0];
  };

  const handleAdd = (product: Product, grams: number, qty = 1) => {
    onAddToCart(product.id, grams, qty);
    const key = `${product.id}-${grams}`;
    setRecentlyAdded((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setRecentlyAdded((prev) => ({ ...prev, [key]: false }));
    }, 1200);
  };

  return (
    <section id="shop" className="py-8 sm:py-10 bg-[#FAFAF8]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-10">
        {/* 5 Category Cards Strip matching screenshot */}
        <div>
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14532D]">
              {t.categoriesSection.title}
            </h2>
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#166534] text-white border-[#166534]'
                  : 'bg-white text-[#14532D] border-[#C6DFB8] hover:bg-[#EAF3E6]'
              }`}
            >
              {t.catalog.categories.all}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {t.categoriesSection.cards.map((cat) => {
              const isActive = selectedCategory === cat.id;
              const thumb = CATEGORY_THUMBS[cat.id as Exclude<CategoryId, 'all'>];
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`group rounded-2xl p-3 text-center transition-all border cursor-pointer ${
                    isActive
                      ? 'bg-[#166534] text-white border-[#166534] shadow-md -translate-y-0.5'
                      : 'bg-[#EAF3E6] text-[#14532D] border-[#D5E6CE] hover:bg-[#DFECDA] hover:-translate-y-0.5'
                  }`}
                >
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white mb-2.5 border border-black/5">
                    <img
                      src={thumb}
                      alt={cat.label}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="font-display text-base sm:text-lg font-bold leading-snug">
                    {cat.label}
                  </div>
                  <div
                    className={`text-xs mt-0.5 ${isActive ? 'text-white/85' : 'text-[#3F5F42]'}`}
                  >
                    {cat.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 2-Column Storefront: Products Left + Highlights & Special Offer Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left 9 Columns: Product Cards */}
          <div className="lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-[#E2E8DF]">
              <div>
                <div className="flex items-center gap-2">
                  <Leaf className="w-5 h-5 text-[#166534]" aria-hidden="true" />
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14532D]">
                    {selectedCategory === 'all'
                      ? t.catalog.featuredHeading
                      : t.catalog.categories[selectedCategory]}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
                  {t.catalog.featuredSub}
                </p>
              </div>

              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => onSelectCategory('all')}
                  className="text-xs sm:text-sm font-semibold text-[#166534] hover:underline cursor-pointer"
                >
                  {t.catalog.viewAllBtn} →
                </button>
              )}
            </div>

            {visibleProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8DF] bg-white p-10 text-center space-y-4">
                <p className="text-sm sm:text-base text-[#4B5563]">{t.catalog.noResults}</p>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('all');
                    onClearSearch();
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] cursor-pointer"
                >
                  {t.catalog.resetFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {visibleProducts.map((product) => {
                  const variant = getActiveVariant(product);
                  const addedKey = `${product.id}-${variant.grams}`;
                  const isAdded = Boolean(recentlyAdded[addedKey]);

                  return (
                    <article
                      key={product.id}
                      className="flex flex-col rounded-2xl border border-[#DCE6D8] bg-white overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
                    >
                      {/* Clean Product Photo with Attractive Label Overlay */}
                      <div className="relative aspect-[4/3] bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            setModalQty(1);
                            setActiveProduct(product);
                          }}
                          className="w-full h-full block cursor-pointer"
                        >
                          <img
                            src={product.image}
                            alt={product.name[lang]}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </button>

                        {/* Top-right Tag matching screenshot ("Best Seller" / "Popular") */}
                        {product.badge && (
                          <span
                            className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-semibold text-white shadow-xs ${
                              product.badge === 'bestseller'
                                ? 'bg-[#166534]'
                                : product.badge === 'popular'
                                  ? 'bg-[#EA580C]'
                                  : 'bg-[#0F766E]'
                            }`}
                          >
                            {t.catalog.badges[product.badge]}
                          </span>
                        )}

                        {/* Beautiful Typographic Label on the Image */}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14532D]/90 via-[#14532D]/60 to-transparent px-3.5 pt-6 pb-2.5 pointer-events-none">
                          <div className="text-white font-display text-sm font-bold leading-tight truncate">
                            {product.name[lang]}
                          </div>
                          <div className="text-[#DCFCE7] text-[11px] truncate">
                            {product.origin[lang]} · {product.grade[lang]}
                          </div>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-4 flex-1 flex flex-col">
                        <h3 className="font-display text-base font-bold text-[#14532D] leading-snug mb-1">
                          <button
                            type="button"
                            onClick={() => {
                              setModalQty(1);
                              setActiveProduct(product);
                            }}
                            className="text-left hover:text-[#F58220] transition-colors cursor-pointer"
                          >
                            {product.name[lang]}
                          </button>
                        </h3>

                        <p className="text-xs text-[#4B5563] leading-relaxed line-clamp-2 mb-3">
                          {product.shortDesc[lang]}
                        </p>

                        {/* Pack Weight / Volume Selector */}
                        <div className="flex flex-wrap items-center gap-1.5 mb-3">
                          {product.variants.map((v) => {
                            const selected = v.grams === variant.grams;
                            return (
                              <button
                                key={v.grams}
                                type="button"
                                onClick={() =>
                                  setSelectedVariants((prev) => ({
                                    ...prev,
                                    [product.id]: v.grams,
                                  }))
                                }
                                className={`px-2 py-1 rounded-md text-[11px] font-mono tabular-nums border cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-[#14532D] text-white border-[#14532D]'
                                    : 'bg-[#F4F9F1] text-[#14532D] border-[#D5E6CE] hover:border-[#166534]'
                                }`}
                              >
                                {v.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Price + Order / Add to Cart Buttons */}
                        <div className="mt-auto pt-3 border-t border-[#EDF2EA] space-y-2.5">
                          <div className="flex items-baseline justify-between">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono tabular-nums text-lg font-bold text-[#14532D]">
                                ৳{variant.priceBdt.toLocaleString('en-US')}
                              </span>
                              <span className="text-xs text-[#6B7280] font-mono">
                                / {variant.label}
                              </span>
                            </div>
                            {variant.compareAtBdt && (
                              <span className="font-mono tabular-nums text-xs text-[#9CA3AF] line-through">
                                ৳{variant.compareAtBdt.toLocaleString('en-US')}
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => onOrderNow(product.id, variant.grams)}
                              className="py-2 px-2.5 min-h-[38px] rounded-lg bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532D] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {t.catalog.orderNow}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleAdd(product, variant.grams)}
                              className={`py-2 px-2.5 min-h-[38px] rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                                isAdded
                                  ? 'bg-[#F58220] text-white border-[#F58220]'
                                  : 'bg-[#EAF3E6] text-[#14532D] border-[#C6DFB8] hover:bg-[#DCEBD5]'
                              }`}
                            >
                              {isAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t.catalog.addedFeedback}</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t.catalog.addToCart}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right 3 Columns: Trust Sidebar, Special Offer & Delivery Process */}
          <aside className="lg:col-span-3 space-y-5">
            {/* Sage Trust Card matching screenshot */}
            <div className="rounded-2xl bg-[#EAF3E6] border border-[#D5E6CE] p-5 space-y-4">
              {t.sidebar.trustItems.map((item, idx) => {
                const Icon = idx === 0 ? Leaf : idx === 1 ? Truck : ShieldCheck;
                return (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white text-[#166534] flex items-center justify-center shrink-0 border border-[#C6DFB8]">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#14532D] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#3F5F42] mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Special Offer Card matching screenshot */}
            <div className="rounded-2xl bg-gradient-to-br from-[#14532D] to-[#166534] text-white p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE047]">
                  <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.sidebar.offerKicker}
                </span>
                <Gift className="w-7 h-7 text-[#FDE047]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold leading-snug">
                {t.sidebar.offerTitle}
              </h3>
              <p className="font-mono text-xs text-[#DCFCE7]">{t.sidebar.offerCode}</p>
              <button
                type="button"
                onClick={onApplyPromo}
                className={`w-full py-2.5 px-4 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  promoApplied
                    ? 'bg-[#86EFAC] text-[#14532D]'
                    : 'bg-[#F58220] text-white hover:bg-[#EA580C]'
                }`}
              >
                {promoApplied ? t.sidebar.offerApplied : t.sidebar.offerBtn}
              </button>
            </div>

            {/* Delivery Process Guide */}
            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                <Package className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                <span>{t.sidebar.deliveryTitle}</span>
              </div>
              <ul className="space-y-2 text-xs text-[#374151]">
                {t.sidebar.deliverySteps.map((step) => (
                  <li
                    key={step}
                    className="py-1.5 px-2.5 rounded-lg bg-[#F4F9F1] border border-[#E2EEDF]"
                  >
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* Product Detail Modal */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveProduct(null)}
        >
          <div
            className="bg-white border border-[#DCE6D8] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-5 bg-[#F4F9F1] relative">
                <img
                  src={activeProduct.image}
                  alt={activeProduct.name[lang]}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover min-h-[220px]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14532D]/90 to-transparent p-4">
                  <div className="text-white font-display font-bold text-base">
                    {activeProduct.name[lang]}
                  </div>
                  <div className="text-[#DCFCE7] text-xs">{activeProduct.origin[lang]}</div>
                </div>
              </div>

              <div className="md:col-span-7 p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs text-[#4B5563]">
                    {activeProduct.grade[lang]} · {t.catalog.moistureSealed}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveProduct(null)}
                    aria-label="Close"
                    className="w-8 h-8 rounded-lg border border-[#E5E7EB] inline-flex items-center justify-center text-[#4B5563] hover:text-[#161816] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="font-display text-2xl font-bold text-[#14532D]">
                  {activeProduct.name[lang]}
                </h3>
                <p className="text-sm text-[#374151] leading-relaxed">
                  {activeProduct.description[lang]}
                </p>

                <div className="border-t border-b border-[#E5E7EB] py-3 space-y-2">
                  <div className="text-xs font-semibold text-[#14532D]">{t.catalog.per100g}</div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="bg-[#F4F9F1] p-2 rounded-lg">
                      <div className="font-mono font-bold text-[#14532D]">
                        {activeProduct.nutritionPer100g.calories} kcal
                      </div>
                      <div className="text-[#4B5563]">{t.catalog.calories}</div>
                    </div>
                    <div className="bg-[#F4F9F1] p-2 rounded-lg">
                      <div className="font-mono font-bold text-[#14532D]">
                        {activeProduct.nutritionPer100g.protein}
                      </div>
                      <div className="text-[#4B5563]">{t.catalog.protein}</div>
                    </div>
                    <div className="bg-[#F4F9F1] p-2 rounded-lg">
                      <div className="font-mono font-bold text-[#14532D]">
                        {activeProduct.nutritionPer100g.fiber}
                      </div>
                      <div className="text-[#4B5563]">{t.catalog.fiber}</div>
                    </div>
                  </div>
                  <ul className="space-y-1 text-xs text-[#374151] pt-1">
                    {activeProduct.nutritionPer100g.highlights[lang].map((hl) => (
                      <li key={hl} className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {(() => {
                  const activeVar = getActiveVariant(activeProduct);
                  return (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        {activeProduct.variants.map((v) => {
                          const selected = v.grams === activeVar.grams;
                          return (
                            <button
                              key={v.grams}
                              type="button"
                              onClick={() =>
                                setSelectedVariants((prev) => ({
                                  ...prev,
                                  [activeProduct.id]: v.grams,
                                }))
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                                selected
                                  ? 'bg-[#14532D] text-white border-[#14532D]'
                                  : 'bg-white text-[#14532D] border-[#D5E6CE]'
                              }`}
                            >
                              {v.label} · ৳{v.priceBdt}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="inline-flex items-center border border-[#D1D5DB] rounded-lg">
                          <button
                            type="button"
                            onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                            className="px-3 py-2 text-sm font-bold cursor-pointer"
                          >
                            −
                          </button>
                          <span className="px-3 font-mono text-sm font-semibold">{modalQty}</span>
                          <button
                            type="button"
                            onClick={() => setModalQty((q) => Math.min(20, q + 1))}
                            className="px-3 py-2 text-sm font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onOrderNow(activeProduct.id, activeVar.grams);
                            setActiveProduct(null);
                          }}
                          className="flex-1 py-2.5 px-4 rounded-lg bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] cursor-pointer"
                        >
                          {t.catalog.orderNow} · ৳
                          {(activeVar.priceBdt * modalQty).toLocaleString('en-US')}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
