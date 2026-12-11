import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type {
  CartItem,
  CustomerProfile,
  Language,
  Order,
  PaymentMethod,
  Product,
} from '../types.ts';

interface CartCheckoutDrawerProps {
  open: boolean;
  initialStep?: 'bag' | 'checkout';
  onClose: () => void;
  lang: Language;
  products: Product[];
  cart: CartItem[];
  profile: CustomerProfile;
  isAuthenticated: boolean;
  promoApplied: boolean;
  onApplyPromoCode: (applied: boolean) => void;
  onSignInGoogle: () => Promise<void>;
  onUpdateQty: (productId: string, variantGrams: number, qty: number) => void;
  onRemoveItem: (productId: string, variantGrams: number) => void;
  onOrderCreated: (order: Order, updatedProfile?: CustomerProfile) => void;
  onTrackOrder: (orderId: string) => void;
  onOpenOrdersPage: () => void;
}

export function CartCheckoutDrawer({
  open,
  initialStep = 'bag',
  onClose,
  lang,
  products,
  cart,
  profile,
  isAuthenticated,
  promoApplied,
  onApplyPromoCode,
  onSignInGoogle,
  onUpdateQty,
  onRemoveItem,
  onOrderCreated,
  onTrackOrder,
  onOpenOrdersPage,
}: CartCheckoutDrawerProps) {
  const t = TRANSLATIONS[lang];
  const [step, setStep] = useState<'bag' | 'checkout' | 'success'>(initialStep);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [couponInput, setCouponInput] = useState(promoApplied ? 'MALTI10' : '');

  const defaultAddr = profile.addresses.find((a) => a.isDefault) || profile.addresses[0];
  const [customerName, setCustomerName] = useState(profile.name || '');
  const [customerEmail, setCustomerEmail] = useState(profile.email || '');
  const [customerPhone, setCustomerPhone] = useState(
    defaultAddr?.phone || profile.phone || '',
  );
  const [deliveryAddress, setDeliveryAddress] = useState(defaultAddr?.street || '');
  const [city, setCity] = useState(defaultAddr?.city || 'Dhaka');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '1209');

  useEffect(() => {
    if (open) {
      setStep(initialStep);
      setErrorMsg('');
      const addr = profile.addresses.find((a) => a.isDefault) || profile.addresses[0];
      setCustomerName(profile.name || '');
      setCustomerEmail(profile.email || '');
      setCustomerPhone(addr?.phone || profile.phone || '');
      setDeliveryAddress(addr?.street || '');
      setCity(addr?.city || 'Dhaka');
      setPostalCode(addr?.postalCode || '1209');
    }
  }, [open, initialStep, profile]);

  useEffect(() => {
    if (promoApplied) {
      setCouponInput('MALTI10');
    }
  }, [promoApplied]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [walletNumber, setWalletNumber] = useState(profile.phone || '01711004582');
  const [walletPin, setWalletPin] = useState('1234');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const resolvedItems = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        const variant = product?.variants.find((v) => v.grams === item.variantGrams);
        if (!product || !variant) return null;
        return {
          ...item,
          product,
          variant,
          lineTotal: variant.priceBdt * item.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart, products]);

  const rawSubtotalBdt = useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [resolvedItems],
  );
  const isPromoActive = promoApplied || couponInput.trim().toUpperCase() === 'MALTI10';
  const discountBdt = isPromoActive && rawSubtotalBdt > 0 ? Math.round(rawSubtotalBdt * 0.1) : 0;
  const subtotalBdt = rawSubtotalBdt === 0 ? 0 : Math.max(1, rawSubtotalBdt - discountBdt);
  const deliveryFeeBdt =
    subtotalBdt === 0 ? 0 : subtotalBdt >= 1500 ? 0 : city.toLowerCase().includes('dhaka') ? 60 : 120;
  const totalBdt = subtotalBdt + deliveryFeeBdt;
  const remainingForFree = Math.max(0, 1500 - subtotalBdt);

  if (!open) return null;

  const handleApplyCoupon = () => {
    const clean = couponInput.trim().toUpperCase();
    onApplyPromoCode(clean === 'MALTI10');
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim() || !customerEmail.includes('@') || !customerPhone.trim() || !deliveryAddress.trim()) {
      setErrorMsg(t.cart.validationError);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          deliveryAddress,
          city,
          postalCode,
          paymentMethod,
          promoCode: isPromoActive ? 'MALTI10' : '',
          walletNumber,
          walletPin,
          cardNumber,
          cardExpiry,
          cardCvv,
          items: resolvedItems.map((i) => ({
            productId: i.productId,
            variantGrams: i.variantGrams,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || t.cart.validationError);
        setSubmitting(false);
        return;
      }

      setCompletedOrder(data.order);
      setStep('success');
      onOrderCreated(data.order, data.profile);
    } catch {
      setErrorMsg(t.cart.validationError);
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('bag');
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t.cart.title}
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-lg bg-[#FAFAF8] h-full flex flex-col border-l border-[#DCE6D8]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#DCE6D8] flex items-center justify-between gap-4 bg-white">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => {
                  setStep('bag');
                  setErrorMsg('');
                }}
                aria-label={t.cart.backToBag}
                className="w-8 h-8 rounded-lg border border-[#DCE6D8] inline-flex items-center justify-center text-[#14532D] hover:bg-[#EAF3E6] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-bold text-[#14532D]">
              {step === 'bag'
                ? t.cart.title
                : step === 'checkout'
                  ? t.cart.checkoutTitle
                  : t.tracking.stages.confirmed.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg border border-[#DCE6D8] inline-flex items-center justify-center text-[#4B5563] hover:text-[#14532D] hover:bg-[#EAF3E6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'success' && completedOrder ? (
            <div className="space-y-6 py-4">
              <div className="p-6 rounded-2xl border border-[#C6DFB8] bg-[#EAF3E6] text-center space-y-3">
                <CheckCircle2 className="w-11 h-11 text-[#166534] mx-auto" />
                <h3 className="font-display text-2xl font-bold text-[#14532D]">
                  {t.tracking.stages.confirmed.title}
                </h3>
                <p className="text-sm text-[#3F5F42]">
                  {t.tracking.stages.confirmed.desc}
                </p>
                <div className="pt-2 font-mono tabular-nums text-lg font-bold text-[#14532D]">
                  #{completedOrder.orderId}
                </div>
              </div>

              <div className="rounded-2xl border border-[#DCE6D8] bg-white p-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">{t.tracking.transactionId}</span>
                  <span className="font-mono tabular-nums text-[#14532D] font-semibold">
                    {completedOrder.transactionId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">{t.cart.total}</span>
                  <span className="font-mono tabular-nums font-bold text-[#14532D]">
                    ৳{completedOrder.totalBdt.toLocaleString('en-US')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">{t.tracking.courierPartner}</span>
                  <span className="text-[#14532D] font-medium">{completedOrder.courierPartner}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onOpenOrdersPage();
                  }}
                  className="w-full py-3 min-h-[44px] rounded-xl bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] transition-colors cursor-pointer"
                >
                  {t.cart.viewOrdersPageBtn}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const id = completedOrder.orderId;
                    resetAndClose();
                    onTrackOrder(id);
                  }}
                  className="w-full py-3 min-h-[44px] rounded-xl border border-[#C6DFB8] bg-[#EAF3E6] text-[#14532D] text-sm font-semibold hover:bg-[#DCEBD5] transition-colors cursor-pointer"
                >
                  {t.tracking.trackBtn}
                </button>
              </div>
            </div>
          ) : resolvedItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-10 h-10 text-[#166534] mb-4" />
              <h3 className="font-display text-xl font-bold text-[#14532D] mb-2">
                {t.cart.emptyTitle}
              </h3>
              <p className="text-sm text-[#4B5563] max-w-xs mb-6">{t.cart.emptyDesc}</p>
              <button
                type="button"
                onClick={resetAndClose}
                className="px-6 py-2.5 min-h-[42px] rounded-full bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] transition-colors cursor-pointer"
              >
                {t.cart.browseBtn}
              </button>
            </div>
          ) : step === 'bag' ? (
            <div className="space-y-4">
              {remainingForFree > 0 && (
                <div className="px-4 py-3 rounded-xl bg-[#EAF3E6] border border-[#C6DFB8] text-xs font-medium text-[#14532D]">
                  {t.cart.freeThresholdHint.replace(
                    '{amount}',
                    remainingForFree.toLocaleString('en-US'),
                  )}
                </div>
              )}

              <ul className="divide-y divide-[#EDF2EA] border border-[#DCE6D8] rounded-2xl bg-white">
                {resolvedItems.map((item) => (
                  <li
                    key={`${item.productId}-${item.variantGrams}`}
                    className="p-4 flex items-center gap-4"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name[lang]}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-xl object-cover bg-[#F4F9F1] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-[#14532D] truncate">
                        {item.product.name[lang]}
                      </h4>
                      <p className="text-xs text-[#4B5563] font-mono tabular-nums mt-0.5">
                        {item.variant.label} · ৳{item.variant.priceBdt.toLocaleString('en-US')}
                      </p>

                      <div className="flex items-center gap-3 mt-2.5">
                        <div className="inline-flex items-center border border-[#DCE6D8] rounded-lg bg-[#F4F9F1]">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(item.productId, item.variantGrams, item.quantity - 1)
                            }
                            aria-label="Decrease"
                            className="p-1.5 text-[#14532D] hover:bg-[#EAF3E6] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-mono tabular-nums font-semibold text-[#14532D]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(item.productId, item.variantGrams, item.quantity + 1)
                            }
                            aria-label="Increase"
                            className="p-1.5 text-[#14532D] hover:bg-[#EAF3E6] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId, item.variantGrams)}
                          aria-label="Remove item"
                          className="p-1.5 text-[#6B7280] hover:text-red-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="font-mono tabular-nums text-sm font-bold text-[#14532D] shrink-0">
                      ৳{item.lineTotal.toLocaleString('en-US')}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <form id="maltibazar-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-6">
              {!isAuthenticated && (
                <div className="p-3.5 rounded-xl border border-[#DCE6D8] bg-[#EAF3E6] flex items-center justify-between gap-3">
                  <p className="text-xs text-[#14532D]">{t.dashboard.guestModeHint}</p>
                  <button
                    type="button"
                    onClick={() => void onSignInGoogle()}
                    className="px-3 py-1.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.dashboard.signInGoogle}
                  </button>
                </div>
              )}

              {/* Customer Delivery Information */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#14532D]">{t.cart.customerInfo}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">{t.cart.nameLabel}</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-lg border border-[#DCE6D8] bg-white focus:outline-none focus:border-[#166534]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">{t.cart.phoneLabel}</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-lg border border-[#DCE6D8] bg-white focus:outline-none focus:border-[#166534]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#4B5563] mb-1">{t.cart.emailLabel}</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-lg border border-[#DCE6D8] bg-white focus:outline-none focus:border-[#166534]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#4B5563] mb-1">{t.cart.addressLabel}</label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-lg border border-[#DCE6D8] bg-white focus:outline-none focus:border-[#166534]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">{t.cart.cityLabel}</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-lg border border-[#DCE6D8] bg-white focus:outline-none focus:border-[#166534]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">{t.cart.postalLabel}</label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="w-full px-3 py-2.5 min-h-[42px] text-sm font-mono rounded-lg border border-[#DCE6D8] bg-white focus:outline-none focus:border-[#166534]"
                    />
                  </div>
                </div>
              </div>

              {/* Promo Code Box */}
              <div className="p-3.5 rounded-xl border border-[#DCE6D8] bg-[#F4F9F1] space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                  <Tag className="w-3.5 h-3.5 text-[#166534]" />
                  <span>{t.cart.couponLabel}</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="MALTI10"
                    className="flex-1 px-3 py-2 text-xs font-mono uppercase rounded-lg border border-[#DCE6D8] bg-white focus:outline-none focus:border-[#166534]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 rounded-lg bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532D] cursor-pointer"
                  >
                    {t.cart.applyCoupon}
                  </button>
                </div>
              </div>

              {/* Payment Gateway Selection */}
              <div className="space-y-3 pt-4 border-t border-[#DCE6D8]">
                <h3 className="text-sm font-bold text-[#14532D]">
                  {t.cart.paymentMethodTitle}
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'bkash', icon: Smartphone },
                      { id: 'nagad', icon: Smartphone },
                      { id: 'card', icon: CreditCard },
                      { id: 'cod', icon: Truck },
                    ] as const
                  ).map(({ id, icon: Icon }) => {
                    const selected = paymentMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMethod(id)}
                        className={`p-3 min-h-[48px] rounded-xl border text-left flex items-center gap-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#166534] bg-[#EAF3E6] text-[#14532D]'
                            : 'border-[#DCE6D8] bg-white text-[#4B5563] hover:border-[#166534]/50'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#166534] shrink-0" />
                        <span className="truncate">{t.cart.methods[id]}</span>
                      </button>
                    );
                  })}
                </div>

                {(paymentMethod === 'bkash' || paymentMethod === 'nagad') && (
                  <div className="p-4 rounded-xl border border-[#DCE6D8] bg-white space-y-3">
                    <div>
                      <label className="block text-xs text-[#4B5563] mb-1">
                        {t.cart.walletLabel}
                      </label>
                      <input
                        type="tel"
                        required
                        value={walletNumber}
                        onChange={(e) => setWalletNumber(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full px-3 py-2 min-h-[40px] text-sm font-mono rounded-lg border border-[#DCE6D8] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#4B5563] mb-1">
                        {t.cart.otpLabel}
                      </label>
                      <input
                        type="password"
                        required
                        maxLength={6}
                        value={walletPin}
                        onChange={(e) => setWalletPin(e.target.value)}
                        className="w-full px-3 py-2 min-h-[40px] text-sm font-mono rounded-lg border border-[#DCE6D8] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="p-4 rounded-xl border border-[#DCE6D8] bg-white space-y-3">
                    <div>
                      <label className="block text-xs text-[#4B5563] mb-1">
                        {t.cart.cardNumberLabel}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="4242 4242 4242 4242"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full px-3 py-2 min-h-[40px] text-sm font-mono rounded-lg border border-[#DCE6D8] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#4B5563] mb-1">
                          {t.cart.cardExpiryLabel}
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="12/28"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="w-full px-3 py-2 min-h-[40px] text-sm font-mono rounded-lg border border-[#DCE6D8] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#4B5563] mb-1">
                          {t.cart.cardCvvLabel}
                        </label>
                        <input
                          type="password"
                          required
                          maxLength={4}
                          placeholder="123"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          className="w-full px-3 py-2 min-h-[40px] text-sm font-mono rounded-lg border border-[#DCE6D8] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'cod' && (
                  <div className="p-4 rounded-xl border border-[#DCE6D8] bg-white text-xs text-[#4B5563] leading-relaxed">
                    {t.cart.codHint}
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {errorMsg}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Sticky Drawer Footer Summary */}
        {step !== 'success' && resolvedItems.length > 0 && (
          <div className="px-6 py-4 border-t border-[#DCE6D8] bg-white space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#4B5563]">
                <span>{t.cart.subtotal}</span>
                <span className="font-mono tabular-nums">
                  ৳{rawSubtotalBdt.toLocaleString('en-US')}
                </span>
              </div>
              {discountBdt > 0 && (
                <div className="flex justify-between text-[#166534] font-medium">
                  <span>{t.cart.discountLabel}</span>
                  <span className="font-mono tabular-nums">
                    −৳{discountBdt.toLocaleString('en-US')}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#4B5563]">
                <span>{t.cart.deliveryFee}</span>
                <span className="font-mono tabular-nums">
                  {deliveryFeeBdt === 0 ? t.cart.freeDelivery : `৳${deliveryFeeBdt}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#14532D] pt-2 border-t border-[#DCE6D8]">
                <span>{t.cart.total}</span>
                <span className="font-mono tabular-nums">৳{totalBdt.toLocaleString('en-US')}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 min-h-[44px] rounded-xl bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] transition-colors cursor-pointer"
              >
                {t.cart.proceedCheckout}
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="submit"
                  form="maltibazar-checkout-form"
                  disabled={submitting}
                  className="w-full py-3 min-h-[44px] rounded-xl bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting
                    ? t.cart.processing
                    : `${t.cart.payNow} · ৳${totalBdt.toLocaleString('en-US')}`}
                </button>
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#4B5563]">
                  <Lock className="w-3 h-3 text-[#166534]" aria-hidden="true" />
                  <span>{t.cart.securityNote}</span>
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
