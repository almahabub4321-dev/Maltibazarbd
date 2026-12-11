import { type User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { BellRing, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer.tsx';
import { CompanyContactAndFooter } from './components/CompanyContactAndFooter.tsx';
import { CustomerDashboard } from './components/CustomerDashboard.tsx';
import { HeroBanner } from './components/HeroBanner.tsx';
import { Navbar } from './components/Navbar.tsx';
import { NotificationDrawer } from './components/NotificationDrawer.tsx';
import { OrderTrackingSection } from './components/OrderTrackingSection.tsx';
import { OrdersPage } from './components/OrdersPage.tsx';
import { SeoManager } from './components/SeoManager.tsx';
import { StorefrontCatalog } from './components/StorefrontCatalog.tsx';
import { CATALOG_PRODUCTS } from './data/catalog.ts';
import { auth, googleProvider } from './firebase.ts';
import {
  advanceFirestoreOrderStage,
  ensureUserBootstrap,
  markFirestoreNotificationsRead,
  persistOrderToFirestore,
  saveProfileToFirestore,
  subscribeCustomerNotifications,
  subscribeCustomerOrders,
  subscribeCustomerProfile,
} from './services/firestoreService.ts';
import type {
  ActivePage,
  CartItem,
  CategoryId,
  CustomerProfile,
  DeliveryNotification,
  Language,
  Order,
} from './types.ts';

const DEFAULT_PROFILE: CustomerProfile = {
  name: 'Rahim Ahmed',
  email: 'rahim.ahmed@maltibazar-customer.com',
  phone: '01711-004582',
  loyaltyPoints: 420,
  expressAlertsEnabled: true,
  preferredLanguage: 'bn',
  addresses: [
    {
      id: 'addr-home-1',
      label: 'Home (Dhaka)',
      recipientName: 'Rahim Ahmed',
      phone: '01711-004582',
      street: 'House 24, Road 7, Dhanmondi',
      city: 'Dhaka',
      postalCode: '1209',
      isDefault: true,
    },
  ],
};

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('maltibazar_lang');
    return saved === 'en' ? 'en' : 'bn';
  });

  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('maltibazar_cart');
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [drawerStep, setDrawerStep] = useState<'bag' | 'checkout'>('bag');
  const [notifOpen, setNotifOpen] = useState(false);
  const [trackedOrderId, setTrackedOrderId] = useState('MB-2611-8421');

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [profile, setProfile] = useState<CustomerProfile>(DEFAULT_PROFILE);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<DeliveryNotification[]>([]);
  const [liveToast, setLiveToast] = useState<DeliveryNotification | null>(null);
  const prevNotifCountRef = useRef<number>(0);

  useEffect(() => {
    localStorage.setItem('maltibazar_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('maltibazar_cart', JSON.stringify(cart));
  }, [cart]);

  // Listen to Firebase Auth readiness & user state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        await ensureUserBootstrap(user);
      }
    });
    return () => unsub();
  }, []);

  // Attach Firestore real-time listeners when signed in; otherwise hydrate from Express API
  useEffect(() => {
    if (!authReady) return;

    if (firebaseUser) {
      prevNotifCountRef.current = 0;
      const unsubProfile = subscribeCustomerProfile(
        firebaseUser.uid,
        firebaseUser.email || '',
        (nextProfile) => setProfile(nextProfile),
      );
      const unsubOrders = subscribeCustomerOrders(firebaseUser.uid, (nextOrders) => {
        setOrders(nextOrders);
        if (nextOrders.length > 0) {
          setTrackedOrderId((prev) =>
            nextOrders.some((o) => o.orderId === prev) ? prev : nextOrders[0].orderId,
          );
        }
      });
      const unsubNotifs = subscribeCustomerNotifications(
        firebaseUser.uid,
        firebaseUser.email || '',
        (nextNotifs) => {
          if (
            prevNotifCountRef.current > 0 &&
            nextNotifs.length > prevNotifCountRef.current &&
            !nextNotifs[0].read
          ) {
            const newest = nextNotifs[0];
            setLiveToast(newest);
            setTimeout(() => {
              setLiveToast((current) => (current?.id === newest.id ? null : current));
            }, 6000);
          }
          prevNotifCountRef.current = nextNotifs.length;
          setNotifications(nextNotifs);
        },
      );

      return () => {
        unsubProfile();
        unsubOrders();
        unsubNotifs();
      };
    }

    // Guest mode via Express API
    let active = true;
    const loadGuestData = async () => {
      try {
        const [profileRes, ordersRes, notifRes] = await Promise.all([
          fetch(`/api/customer/profile?email=${encodeURIComponent(DEFAULT_PROFILE.email)}`),
          fetch('/api/orders'),
          fetch(`/api/notifications?email=${encodeURIComponent(DEFAULT_PROFILE.email)}`),
        ]);
        if (active && profileRes.ok) {
          const pData = await profileRes.json();
          if (pData.profile) setProfile(pData.profile);
          if (Array.isArray(pData.orders)) setOrders(pData.orders);
        }
        if (active && ordersRes.ok) {
          const oData = await ordersRes.json();
          if (Array.isArray(oData.orders)) setOrders(oData.orders);
        }
        if (active && notifRes.ok) {
          const nData = await notifRes.json();
          if (Array.isArray(nData.notifications)) setNotifications(nData.notifications);
        }
      } catch {
        // Storefront stays responsive
      }
    };
    void loadGuestData();

    const source = new EventSource('/api/notifications/stream');
    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === 'notification' && parsed.notification) {
          const incoming = parsed.notification as DeliveryNotification;
          setNotifications((prev) =>
            prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev],
          );
          setLiveToast(incoming);
          setTimeout(() => {
            setLiveToast((current) => (current?.id === incoming.id ? null : current));
          }, 6000);
        } else if (parsed.type === 'order_update' && parsed.order) {
          const updatedOrder = parsed.order as Order;
          setOrders((prev) =>
            prev.some((o) => o.orderId === updatedOrder.orderId)
              ? prev.map((o) => (o.orderId === updatedOrder.orderId ? updatedOrder : o))
              : [updatedOrder, ...prev],
          );
        }
      } catch {
        // Ignore keepalive frames
      }
    };

    return () => {
      active = false;
      source.close();
    };
  }, [authReady, firebaseUser]);

  const handleSignInGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in failed:', err);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setOrders([]);
    setNotifications([]);
    setProfile(DEFAULT_PROFILE);
    setTrackedOrderId('MB-2611-8421');
  }, []);

  const handleNavigate = useCallback((page: ActivePage) => {
    setActivePage(page);
    if (page === 'orders' || page === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const idMap: Record<Exclude<ActivePage, 'orders' | 'home'>, string> = {
      track: 'tracking',
      dashboard: 'dashboard',
      contact: 'contact',
    };
    const targetId = idMap[page];
    setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  }, []);

  const handleAddToCart = useCallback((productId: string, variantGrams: number, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === productId && item.variantGrams === variantGrams,
      );
      if (idx === -1) {
        return [...prev, { productId, variantGrams, quantity: qty }];
      }
      return prev.map((item, i) =>
        i === idx ? { ...item, quantity: Math.min(20, item.quantity + qty) } : item,
      );
    });
  }, []);

  const handleOrderNow = useCallback((productId: string, variantGrams: number) => {
    setCart((prev) => {
      const exists = prev.some(
        (item) => item.productId === productId && item.variantGrams === variantGrams,
      );
      if (exists) return prev;
      return [...prev, { productId, variantGrams, quantity: 1 }];
    });
    setDrawerStep('checkout');
    setCartOpen(true);
  }, []);

  const handleUpdateQty = useCallback((productId: string, variantGrams: number, qty: number) => {
    if (qty <= 0) {
      setCart((prev) =>
        prev.filter((i) => !(i.productId === productId && i.variantGrams === variantGrams)),
      );
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId && i.variantGrams === variantGrams
          ? { ...i, quantity: Math.min(20, qty) }
          : i,
      ),
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string, variantGrams: number) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantGrams === variantGrams)),
    );
  }, []);

  const handleOrderCreated = useCallback(
    async (order: Order, updatedProfile?: CustomerProfile) => {
      setCart([]);
      setTrackedOrderId(order.orderId);
      if (firebaseUser) {
        await persistOrderToFirestore(firebaseUser.uid, order, profile.loyaltyPoints);
      } else {
        setOrders((prev) => [order, ...prev.filter((o) => o.orderId !== order.orderId)]);
        if (updatedProfile) {
          setProfile(updatedProfile);
        }
      }
    },
    [firebaseUser, profile.loyaltyPoints],
  );

  const handleAdvanceOrder = useCallback(
    async (order: Order): Promise<Order | null> => {
      const isUserFirestoreOrder =
        Boolean(firebaseUser) && orders.some((o) => o.orderId === order.orderId);

      if (firebaseUser && isUserFirestoreOrder) {
        return advanceFirestoreOrderStage(firebaseUser.uid, order);
      }

      const res = await fetch(`/api/orders/${encodeURIComponent(order.orderId)}/advance`, {
        method: 'POST',
      });
      if (!res.ok) return null;
      const data = await res.json();
      setOrders((prev) => prev.map((o) => (o.orderId === data.order.orderId ? data.order : o)));
      return data.order as Order;
    },
    [firebaseUser, orders],
  );

  const handleSaveProfile = useCallback(
    async (next: CustomerProfile) => {
      const previousAddresses = profile.addresses;
      setProfile(next);
      if (firebaseUser) {
        await saveProfileToFirestore(firebaseUser.uid, next, previousAddresses);
      } else {
        await fetch('/api/customer/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next),
        });
      }
    },
    [firebaseUser, profile.addresses],
  );

  const handleMarkAllRead = useCallback(async () => {
    if (firebaseUser) {
      await markFirestoreNotificationsRead(notifications);
    } else {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: profile.email }),
      });
    }
  }, [firebaseUser, notifications, profile.email]);

  const handleTrackJump = useCallback(
    (orderId: string) => {
      setTrackedOrderId(orderId);
      handleNavigate('track');
    },
    [handleNavigate],
  );

  const handleReorder = useCallback((order: Order) => {
    const itemsToAdd: CartItem[] = order.items.map((item) => ({
      productId: item.productId,
      variantGrams: item.variantGrams,
      quantity: item.quantity,
    }));
    setCart(itemsToAdd);
    setDrawerStep('bag');
    setCartOpen(true);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#161816]">
      <SeoManager lang={lang} products={CATALOG_PRODUCTS} />

      <Navbar
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
        activePage={activePage}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        ordersCount={orders.length}
        onOpenCart={() => {
          setDrawerStep('bag');
          setCartOpen(true);
        }}
        unreadNotifications={unreadNotifications}
        onOpenNotifications={() => setNotifOpen(true)}
      />

      <main className="flex-1">
        {activePage === 'orders' ? (
          <OrdersPage
            lang={lang}
            orders={orders}
            onBackToShop={() => handleNavigate('home')}
            onTrackOrder={handleTrackJump}
            onAdvanceOrder={handleAdvanceOrder}
          />
        ) : (
          <>
            <HeroBanner
              lang={lang}
              onShopNow={() => {
                const el = document.getElementById('shop');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onOpenOrders={() => handleNavigate('orders')}
            />

            <StorefrontCatalog
              lang={lang}
              products={CATALOG_PRODUCTS}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              promoApplied={promoApplied}
              onApplyPromo={() => setPromoApplied(true)}
              onAddToCart={handleAddToCart}
              onOrderNow={handleOrderNow}
            />

            <OrderTrackingSection
              lang={lang}
              trackedOrderId={trackedOrderId}
              userOrders={orders}
              onAdvanceOrder={handleAdvanceOrder}
            />

            <CustomerDashboard
              lang={lang}
              profile={profile}
              orders={orders}
              isAuthenticated={Boolean(firebaseUser)}
              onSignInGoogle={handleSignInGoogle}
              onSignOut={handleSignOut}
              onSaveProfile={handleSaveProfile}
              onTrackOrder={handleTrackJump}
              onReorder={handleReorder}
            />
          </>
        )}

        <CompanyContactAndFooter lang={lang} onNavigate={handleNavigate} />
      </main>

      <CartCheckoutDrawer
        open={cartOpen}
        initialStep={drawerStep}
        onClose={() => setCartOpen(false)}
        lang={lang}
        products={CATALOG_PRODUCTS}
        cart={cart}
        profile={profile}
        isAuthenticated={Boolean(firebaseUser)}
        promoApplied={promoApplied}
        onApplyPromoCode={setPromoApplied}
        onSignInGoogle={handleSignInGoogle}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderCreated={handleOrderCreated}
        onTrackOrder={handleTrackJump}
        onOpenOrdersPage={() => handleNavigate('orders')}
      />

      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        lang={lang}
        notifications={notifications}
        onMarkAllRead={handleMarkAllRead}
        onSelectOrder={handleTrackJump}
      />

      {/* Real-time Express Delivery Toast */}
      {liveToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] rounded-xl border border-[#166534]/30 bg-white p-4 shadow-lg flex items-start gap-3"
        >
          <div className="w-8 h-8 rounded-lg bg-[#166534] text-white flex items-center justify-center shrink-0 mt-0.5">
            <BellRing className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#14532D]">{liveToast.title[lang]}</p>
            <p className="text-xs text-[#4B5563] mt-0.5 line-clamp-2">{liveToast.message[lang]}</p>
            <button
              type="button"
              onClick={() => {
                const targetId = liveToast.orderId;
                setLiveToast(null);
                handleTrackJump(targetId);
              }}
              className="mt-1.5 text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
            >
              #{liveToast.orderId} →
            </button>
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            aria-label="Dismiss notification"
            className="text-[#6B7280] hover:text-[#14532D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
