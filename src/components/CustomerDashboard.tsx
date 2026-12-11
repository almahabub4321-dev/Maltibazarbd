import { LogIn, LogOut, MapPin, Package, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { CustomerProfile, Language, Order, SavedAddress } from '../types.ts';

interface CustomerDashboardProps {
  lang: Language;
  profile: CustomerProfile;
  orders: Order[];
  isAuthenticated: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (next: CustomerProfile) => Promise<void>;
  onTrackOrder: (orderId: string) => void;
  onReorder: (order: Order) => void;
}

export function CustomerDashboard({
  lang,
  profile,
  orders,
  isAuthenticated,
  onSignInGoogle,
  onSignOut,
  onSaveProfile,
  onTrackOrder,
  onReorder,
}: CustomerDashboardProps) {
  const t = TRANSLATIONS[lang];
  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'preferences'>('orders');

  const [nameInput, setNameInput] = useState(profile.name);
  const [phoneInput, setPhoneInput] = useState(profile.phone);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setNameInput(profile.name);
    setPhoneInput(profile.phone);
  }, [profile.name, profile.phone]);

  const [addrLabel, setAddrLabel] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('Dhaka');
  const [addrPostal, setAddrPostal] = useState('1209');

  const activeShipments = orders.filter((o) => o.currentStage !== 'delivered').length;
  const totalSpent = orders.reduce((sum, o) => sum + o.totalBdt, 0);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    await onSaveProfile({
      ...profile,
      name: nameInput.trim() || profile.name,
      phone: phoneInput.trim(),
    });
    setSavingProfile(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrStreet.trim()) return;

    const newAddr: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: addrLabel.trim(),
      recipientName: profile.name,
      phone: profile.phone,
      street: addrStreet.trim(),
      city: addrCity.trim() || 'Dhaka',
      postalCode: addrPostal.trim() || '1200',
      isDefault: profile.addresses.length === 0,
    };

    await onSaveProfile({
      ...profile,
      addresses: [...profile.addresses, newAddr],
    });
    setAddrLabel('');
    setAddrStreet('');
  };

  const handleSetDefaultAddress = async (id: string) => {
    await onSaveProfile({
      ...profile,
      addresses: profile.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
    });
  };

  const handleDeleteAddress = async (id: string) => {
    const remaining = profile.addresses.filter((a) => a.id !== id);
    if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    await onSaveProfile({ ...profile, addresses: remaining });
  };

  const handleToggleAlerts = async () => {
    await onSaveProfile({
      ...profile,
      expressAlertsEnabled: !profile.expressAlertsEnabled,
    });
  };

  return (
    <section id="dashboard" className="py-14 sm:py-16 bg-[#FAFAF8]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#161816] text-balance">
              {t.dashboard.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#5E635E] mt-1.5">{t.dashboard.subheading}</p>
          </div>

          {!isAuthenticated ? (
            <button
              type="button"
              onClick={() => void onSignInGoogle()}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#161816] text-white text-xs sm:text-sm font-medium hover:bg-[#2A2D2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{t.dashboard.signInGoogle}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-[#E4E2DC] bg-white text-xs sm:text-sm font-medium text-[#161816] hover:bg-[#F2F1ED] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t.dashboard.signOut}</span>
            </button>
          )}
        </div>

        {/* 4-column Tabular KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-5 rounded-xl border border-[#E4E2DC] bg-white">
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#161816]">
              {orders.length}
            </div>
            <div className="text-xs sm:text-sm text-[#5E635E] mt-1">{t.dashboard.kpis.orders}</div>
          </div>
          <div className="p-5 rounded-xl border border-[#E4E2DC] bg-white">
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#166534]">
              {activeShipments}
            </div>
            <div className="text-xs sm:text-sm text-[#5E635E] mt-1">{t.dashboard.kpis.active}</div>
          </div>
          <div className="p-5 rounded-xl border border-[#E4E2DC] bg-white">
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#161816]">
              ৳{totalSpent.toLocaleString('en-US')}
            </div>
            <div className="text-xs sm:text-sm text-[#5E635E] mt-1">{t.dashboard.kpis.spent}</div>
          </div>
          <div className="p-5 rounded-xl border border-[#E4E2DC] bg-white">
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#161816]">
              {profile.loyaltyPoints}
            </div>
            <div className="text-xs sm:text-sm text-[#5E635E] mt-1">{t.dashboard.kpis.points}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Customer Profile Card */}
          <form
            onSubmit={handleProfileSave}
            className="lg:col-span-4 rounded-xl border border-[#E4E2DC] bg-white p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#161816]">
                {t.dashboard.profileTitle}
              </h3>
              {isAuthenticated && (
                <span className="text-xs font-medium text-[#166534]">
                  {t.dashboard.syncedAccount}
                </span>
              )}
            </div>

            {!isAuthenticated && (
              <p className="text-xs text-[#5E635E] leading-relaxed">{t.dashboard.guestModeHint}</p>
            )}

            <div>
              <label className="block text-xs text-[#5E635E] mb-1">{t.cart.nameLabel}</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#5E635E] mb-1">{t.cart.emailLabel}</label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-lg border border-[#E4E2DC] bg-[#F2F1ED] text-[#5E635E]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#5E635E] mb-1">{t.cart.phoneLabel}</label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] text-sm font-mono rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 min-h-[42px] rounded-lg bg-[#166534] text-white text-sm font-medium hover:bg-[#143326] transition-colors cursor-pointer"
            >
              {savedNotice ? t.dashboard.savedSuccess : t.dashboard.switchProfileBtn}
            </button>
          </form>

          {/* Right Column: Tabs for Orders, Addresses, Preferences */}
          <div className="lg:col-span-8 space-y-5">
            <div
              role="tablist"
              className="flex items-center gap-1.5 p-1.5 bg-[#F2F1ED] rounded-xl border border-[#E4E2DC] overflow-x-auto"
            >
              {(['orders', 'addresses', 'preferences'] as const).map((tabKey) => {
                const active = activeTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setActiveTab(tabKey)}
                    className={`px-4 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#161816] shadow-xs border border-[#E4E2DC]'
                        : 'text-[#5E635E] hover:text-[#161816]'
                    }`}
                  >
                    {t.dashboard.tabs[tabKey]}
                  </button>
                );
              })}
            </div>

            {activeTab === 'orders' && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="p-8 rounded-xl border border-[#E4E2DC] bg-white text-center text-sm text-[#5E635E]">
                    {t.dashboard.noOrders}
                  </div>
                ) : (
                  orders.map((ord) => (
                    <div
                      key={ord.orderId}
                      className="rounded-xl border border-[#E4E2DC] bg-white p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F2F1ED]">
                        <div className="flex items-center gap-2 text-xs sm:text-sm">
                          <Package className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                          <span className="font-mono font-semibold text-[#161816]">
                            #{ord.orderId}
                          </span>
                          <span className="text-[#868A84]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#5E635E] font-mono tabular-nums">
                            {new Date(ord.createdAt).toLocaleDateString(
                              lang === 'bn' ? 'bn-BD' : 'en-US',
                              { dateStyle: 'medium' },
                            )}
                          </span>
                        </div>

                        <div className="text-xs sm:text-sm font-medium text-[#166534]">
                          {t.tracking.stages[ord.currentStage].title}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="text-sm text-[#5E635E] space-y-1">
                          <div className="text-[#161816] font-medium">
                            {ord.items
                              .map(
                                (i) =>
                                  `${lang === 'bn' ? i.nameBn : i.nameEn} (${i.variantLabel} × ${i.quantity})`,
                              )
                              .join(', ')}
                          </div>
                          <div className="text-xs font-mono tabular-nums">
                            {t.cart.methods[ord.paymentMethod]} · ৳{ord.totalBdt.toLocaleString('en-US')}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onTrackOrder(ord.orderId)}
                            className="px-3.5 py-2 min-h-[38px] rounded-lg border border-[#E4E2DC] text-xs font-medium text-[#161816] hover:bg-[#F2F1ED] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t.dashboard.trackThisOrder}
                          </button>
                          <button
                            type="button"
                            onClick={() => onReorder(ord)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#166534] text-white text-xs font-medium hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.dashboard.reorderBtn}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'addresses' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {profile.addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-xl border border-[#E4E2DC] bg-white p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#161816]">
                            <MapPin className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                            <span>{addr.label}</span>
                          </div>
                          {addr.isDefault && (
                            <span className="text-xs font-medium text-[#166534]">
                              {t.dashboard.defaultBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[#5E635E]">
                          {addr.street}, {addr.city} {addr.postalCode}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 pt-3 border-t border-[#F2F1ED] text-xs">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefaultAddress(addr.id)}
                            className="text-[#166534] font-medium hover:underline cursor-pointer"
                          >
                            {t.dashboard.setDefaultBtn}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="inline-flex items-center gap-1 text-[#868A84] hover:text-red-700 cursor-pointer ml-auto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.dashboard.deleteBtn}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddAddress}
                  className="rounded-xl border border-[#E4E2DC] bg-white p-5 space-y-3"
                >
                  <h4 className="text-sm font-semibold text-[#161816]">
                    {t.dashboard.addAddressTitle}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder={t.dashboard.addressLabelInput}
                      className="px-3 py-2 min-h-[40px] text-sm rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
                    />
                    <input
                      type="text"
                      required
                      value={addrStreet}
                      onChange={(e) => setAddrStreet(e.target.value)}
                      placeholder={t.cart.addressLabel}
                      className="px-3 py-2 min-h-[40px] text-sm rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
                    />
                    <input
                      type="text"
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      placeholder={t.cart.cityLabel}
                      className="px-3 py-2 min-h-[40px] text-sm rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
                    />
                    <input
                      type="text"
                      value={addrPostal}
                      onChange={(e) => setAddrPostal(e.target.value)}
                      placeholder={t.cart.postalLabel}
                      className="px-3 py-2 min-h-[40px] text-sm font-mono rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] focus:outline-none focus:border-[#166534]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#166534] text-white text-xs sm:text-sm font-medium hover:bg-[#143326] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.dashboard.saveAddressBtn}</span>
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'preferences' && (
              <div className="rounded-xl border border-[#E4E2DC] bg-white p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-[#161816]">
                      {t.dashboard.expressAlertsLabel}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#5E635E] mt-1">
                      {t.dashboard.expressAlertsDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={profile.expressAlertsEnabled}
                    onClick={handleToggleAlerts}
                    className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 cursor-pointer ${
                      profile.expressAlertsEnabled ? 'bg-[#166534]' : 'bg-[#D4D1C7]'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        profile.expressAlertsEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="pt-4 border-t border-[#E4E2DC] flex items-center gap-2.5 text-xs sm:text-sm text-[#5E635E]">
                  <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0" />
                  <span>{t.cart.securityNote}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
