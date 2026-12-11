import { ArrowLeft, BellRing, CheckCircle2, MapPin, Package, Phone, Truck } from 'lucide-react';
import { useState } from 'react';
import { COMPANY_INFO } from '../data/catalog.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language, Order, OrderStageKey } from '../types.ts';

interface OrdersPageProps {
  lang: Language;
  orders: Order[];
  onBackToShop: () => void;
  onTrackOrder: (orderId: string) => void;
  onAdvanceOrder: (order: Order) => Promise<Order | null>;
}

const STAGES: OrderStageKey[] = [
  'confirmed',
  'quality_check',
  'dispatched',
  'out_for_delivery',
  'delivered',
];

export function OrdersPage({
  lang,
  orders,
  onBackToShop,
  onTrackOrder,
  onAdvanceOrder,
}: OrdersPageProps) {
  const t = TRANSLATIONS[lang];
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleAdvance = async (order: Order) => {
    setUpdatingId(order.orderId);
    try {
      await onAdvanceOrder(order);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="py-10 sm:py-12 bg-[#FAFAF8] min-h-[65vh]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#DCE6D8]">
          <div>
            <button
              type="button"
              onClick={onBackToShop}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] hover:underline mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.ordersPage.goToShop}</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14532D]">
              {t.ordersPage.heading}
            </h1>
            <p className="text-sm text-[#4B5563] mt-1">{t.ordersPage.subheading}</p>
          </div>

          <div className="rounded-xl bg-[#EAF3E6] border border-[#C6DFB8] px-4 py-2.5 text-xs text-[#14532D]">
            <div className="font-bold">{lang === 'bn' ? COMPANY_INFO.nameBn : COMPANY_INFO.nameEn}</div>
            <div className="font-mono mt-0.5">{COMPANY_INFO.phonePrimary}</div>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE6D8] bg-white p-12 text-center space-y-4">
            <Package className="w-10 h-10 text-[#166534] mx-auto" />
            <p className="text-base text-[#4B5563]">{t.ordersPage.empty}</p>
            <button
              type="button"
              onClick={onBackToShop}
              className="px-6 py-2.5 rounded-full bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] cursor-pointer"
            >
              {t.ordersPage.goToShop}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => {
              const stageIdx = STAGES.indexOf(order.currentStage);
              return (
                <article
                  key={order.orderId}
                  className="rounded-2xl border border-[#DCE6D8] bg-white p-5 sm:p-6 shadow-xs space-y-5"
                >
                  {/* Top Summary Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EDF2EA]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-base font-bold text-[#14532D]">
                          #{order.orderId}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EAF3E6] text-[#14532D]">
                          {t.tracking.stages[order.currentStage].title}
                        </span>
                        <span className="text-xs text-[#6B7280] font-mono tabular-nums">
                          {new Date(order.createdAt).toLocaleString(
                            lang === 'bn' ? 'bn-BD' : 'en-US',
                            { dateStyle: 'medium', timeStyle: 'short' },
                          )}
                        </span>
                      </div>
                      <div className="text-xs text-[#4B5563] flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>
                          <strong>{t.ordersPage.customerLabel}:</strong> {order.customerName}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3 text-[#166534]" />
                          {order.customerPhone}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#166534]" />
                          {order.deliveryAddress}, {order.city} {order.postalCode}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono tabular-nums text-xl font-bold text-[#14532D]">
                        ৳{order.totalBdt.toLocaleString('en-US')}
                      </div>
                      <div className="text-xs text-[#4B5563]">
                        {t.cart.methods[order.paymentMethod]} ·{' '}
                        <span className="font-mono">{order.transactionId}</span>
                      </div>
                    </div>
                  </div>

                  {/* Ordered Items */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {order.items.map((item) => (
                      <div
                        key={`${order.orderId}-${item.productId}-${item.variantGrams}`}
                        className="flex items-center gap-3 p-3 rounded-xl bg-[#F4F9F1] border border-[#E2EEDF]"
                      >
                        <img
                          src={item.image}
                          alt={lang === 'bn' ? item.nameBn : item.nameEn}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover bg-white shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#14532D] truncate">
                            {lang === 'bn' ? item.nameBn : item.nameEn}
                          </div>
                          <div className="text-[11px] font-mono text-[#4B5563]">
                            {item.variantLabel} × {item.quantity} · ৳
                            {(item.unitPriceBdt * item.quantity).toLocaleString('en-US')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 5-Stage Delivery Progress Bar & Actions */}
                  <div className="pt-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1 grid grid-cols-5 gap-1.5">
                      {STAGES.map((st, idx) => {
                        const done = idx <= stageIdx;
                        return (
                          <div key={st} className="space-y-1">
                            <div
                              className={`h-2 rounded-full ${
                                done ? 'bg-[#166534]' : 'bg-[#E5E7EB]'
                              }`}
                            />
                            <div
                              className={`text-[10px] sm:text-[11px] truncate ${
                                done ? 'font-semibold text-[#14532D]' : 'text-[#9CA3AF]'
                              }`}
                            >
                              {t.tracking.stages[st].title}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTrackOrder(order.orderId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C6DFB8] bg-[#EAF3E6] text-[#14532D] text-xs font-semibold hover:bg-[#DCEBD5] cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>{t.ordersPage.trackBtn}</span>
                      </button>

                      {order.currentStage !== 'delivered' ? (
                        <button
                          type="button"
                          disabled={updatingId === order.orderId}
                          onClick={() => void handleAdvance(order)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
                        >
                          <BellRing className="w-3.5 h-3.5" />
                          <span>
                            {updatingId === order.orderId
                              ? t.ordersPage.advancing
                              : t.ordersPage.advanceBtn}
                          </span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] px-2">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t.ordersPage.deliveredDone}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
