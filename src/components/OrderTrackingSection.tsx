import { BellRing, Check, Clock, MapPin, PackageCheck, Search, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language, Order, OrderStageKey } from '../types.ts';

interface OrderTrackingSectionProps {
  lang: Language;
  trackedOrderId: string;
  userOrders: Order[];
  onAdvanceOrder: (order: Order) => Promise<Order | null>;
}

const STAGE_ORDER: OrderStageKey[] = [
  'confirmed',
  'quality_check',
  'dispatched',
  'out_for_delivery',
  'delivered',
];

export function OrderTrackingSection({
  lang,
  trackedOrderId,
  userOrders,
  onAdvanceOrder,
}: OrderTrackingSectionProps) {
  const t = TRANSLATIONS[lang];
  const [queryId, setQueryId] = useState(trackedOrderId || 'MB-2611-8421');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const fetchOrder = async (idToFetch: string) => {
    const clean = idToFetch.trim().toUpperCase();
    if (!clean) return;

    const localMatch = userOrders.find((o) => o.orderId.toUpperCase() === clean);
    if (localMatch) {
      setOrder(localMatch);
      setNotFound(false);
      return;
    }

    setLoading(true);
    setNotFound(false);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(clean)}`);
      if (!res.ok) {
        setOrder(null);
        setNotFound(true);
        return;
      }
      const data = await res.json();
      setOrder(data.order);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (trackedOrderId) {
      setQueryId(trackedOrderId);
      void fetchOrder(trackedOrderId);
    }
  }, [trackedOrderId, userOrders]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchOrder(queryId);
  };

  const handleSimulateAdvance = async () => {
    if (!order || order.currentStage === 'delivered') return;
    setAdvancing(true);
    try {
      const updated = await onAdvanceOrder(order);
      if (updated) {
        setOrder(updated);
      }
    } finally {
      setAdvancing(false);
    }
  };

  const currentStageIndex = order ? STAGE_ORDER.indexOf(order.currentStage) : -1;

  return (
    <section id="tracking" className="py-14 sm:py-16 bg-[#F2F1ED] border-t border-b border-[#E4E2DC]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#161816] text-balance">
            {t.tracking.heading}
          </h2>
          <p className="text-sm sm:text-base text-[#5E635E] mt-1.5">{t.tracking.subheading}</p>
        </div>

        {/* Search Input Bar */}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-xl mb-4">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#5E635E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder={t.tracking.inputPlaceholder}
              aria-label={t.tracking.inputPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 min-h-[44px] text-sm font-mono rounded-lg border border-[#E4E2DC] bg-white text-[#161816] focus:outline-none focus:border-[#166534]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 min-h-[44px] rounded-lg bg-[#166534] text-white text-sm font-medium hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.tracking.trackBtn}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#5E635E] mb-8">
          <span>{t.tracking.sampleOrdersLabel}</span>
          {['MB-2611-8421', 'MB-2611-7190'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQueryId(sample);
                void fetchOrder(sample);
              }}
              className="font-mono underline underline-offset-4 hover:text-[#161816] cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        {notFound && (
          <div className="p-5 rounded-xl border border-[#E4E2DC] bg-white text-sm text-[#5E635E]">
            {t.tracking.notFound}
          </div>
        )}

        {order && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: 5-Stage Timeline */}
            <div className="lg:col-span-8 rounded-xl border border-[#E4E2DC] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E4E2DC]">
                <div>
                  <div className="text-xs text-[#5E635E] flex items-center gap-2">
                    <span className="font-mono text-[#161816] font-semibold">
                      #{order.orderId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{order.courierPartner}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#161816] mt-1">
                    {t.tracking.stages[order.currentStage].title}
                  </h3>
                </div>

                {order.currentStage !== 'delivered' ? (
                  <button
                    type="button"
                    onClick={handleSimulateAdvance}
                    disabled={advancing}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg border border-[#166534] text-[#166534] text-xs sm:text-sm font-medium hover:bg-[#166534] hover:text-white transition-colors cursor-pointer"
                  >
                    <BellRing className="w-4 h-4" aria-hidden="true" />
                    <span>{advancing ? t.tracking.advancing : t.tracking.advanceStepBtn}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#166534]">
                    <PackageCheck className="w-4 h-4" aria-hidden="true" />
                    <span>{t.tracking.deliveredBadge}</span>
                  </span>
                )}
              </div>

              {/* Progress Stepper */}
              <ol className="mt-6 space-y-5">
                {STAGE_ORDER.map((stageKey, idx) => {
                  const completed = idx <= currentStageIndex;
                  const timelineEntry = order.timeline.find((ev) => ev.stage === stageKey);
                  return (
                    <li key={stageKey} className="flex items-start gap-4">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 border ${
                          completed
                            ? 'bg-[#166534] border-[#166534] text-white'
                            : 'bg-[#FAFAF8] border-[#D4D1C7] text-[#868A84]'
                        }`}
                      >
                        {completed ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <span className="font-mono text-xs tabular-nums">{idx + 1}</span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 pb-4 border-b border-[#F2F1ED] last:border-b-0 last:pb-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4
                            className={`text-sm font-semibold ${
                              completed ? 'text-[#161816]' : 'text-[#868A84]'
                            }`}
                          >
                            {t.tracking.stages[stageKey].title}
                          </h4>
                          {timelineEntry && (
                            <span className="font-mono tabular-nums text-xs text-[#5E635E]">
                              {new Date(timelineEntry.timestamp).toLocaleString(
                                lang === 'bn' ? 'bn-BD' : 'en-US',
                                { dateStyle: 'medium', timeStyle: 'short' },
                              )}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-[#5E635E] mt-0.5">
                          {timelineEntry
                            ? timelineEntry.note[lang]
                            : t.tracking.stages[stageKey].desc}
                        </p>
                        {timelineEntry && (
                          <div className="flex items-center gap-1.5 text-xs text-[#5E635E] mt-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                            <span>{timelineEntry.hub[lang]}</span>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Right: Order Receipt & Delivery Telemetry */}
            <div className="lg:col-span-4 rounded-xl border border-[#E4E2DC] bg-white p-6 space-y-5">
              <h3 className="font-display text-lg font-semibold text-[#161816]">
                {t.tracking.orderSummary}
              </h3>

              <div className="space-y-2.5 text-xs sm:text-sm border-b border-[#E4E2DC] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5E635E] inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.tracking.estimatedDelivery}
                  </span>
                  <span className="font-mono tabular-nums text-[#161816]">
                    {new Date(order.estimatedDelivery).toLocaleDateString(
                      lang === 'bn' ? 'bn-BD' : 'en-US',
                      { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' },
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5E635E] inline-flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.tracking.transactionId}
                  </span>
                  <span className="font-mono tabular-nums text-[#161816]">
                    {order.transactionId}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5E635E]">{t.cart.methods[order.paymentMethod]}</span>
                  <span className="font-medium text-[#166534]">
                    {order.paymentStatus === 'paid'
                      ? t.tracking.paymentStatusPaid
                      : t.tracking.paymentStatusCod}
                  </span>
                </div>
              </div>

              <ul className="space-y-3 text-xs sm:text-sm border-b border-[#E4E2DC] pb-4">
                {order.items.map((item) => (
                  <li
                    key={`${item.productId}-${item.variantGrams}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#161816] truncate">
                        {lang === 'bn' ? item.nameBn : item.nameEn}
                      </div>
                      <div className="text-xs text-[#5E635E] font-mono tabular-nums">
                        {item.variantLabel} × {item.quantity}
                      </div>
                    </div>
                    <div className="font-mono tabular-nums font-medium text-[#161816] shrink-0">
                      ৳{(item.unitPriceBdt * item.quantity).toLocaleString('en-US')}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between text-base font-semibold text-[#161816]">
                <span>{t.cart.total}</span>
                <span className="font-mono tabular-nums">
                  ৳{order.totalBdt.toLocaleString('en-US')}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
