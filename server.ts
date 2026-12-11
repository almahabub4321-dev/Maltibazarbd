import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { BRAND_ASSETS, CATALOG_PRODUCTS } from './src/data/catalog.ts';
import type {
  CustomerProfile,
  DeliveryNotification,
  Order,
  OrderStageKey,
  OrderTimelineEvent,
  PaymentMethod,
  SavedAddress,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'maltibazar-store.json');

interface StoreState {
  profiles: Record<string, CustomerProfile>;
  orders: Record<string, Order>;
  notifications: DeliveryNotification[];
}

const STAGE_SEQUENCE: OrderStageKey[] = [
  'confirmed',
  'quality_check',
  'dispatched',
  'out_for_delivery',
  'delivered',
];

const STAGE_MESSAGES: Record<
  OrderStageKey,
  {
    hub: { bn: string; en: string };
    note: { bn: string; en: string };
    notifTitle: { bn: string; en: string };
    notifMsg: { bn: string; en: string };
  }
> = {
  confirmed: {
    hub: { bn: 'মাল্টিবাজার অর্ডার ডেস্ক, বনানী, ঢাকা', en: 'Maltibazar Order Desk, Banani, Dhaka' },
    note: { bn: 'পেমেন্ট ও স্টক সফলভাবে যাচাই হয়েছে।', en: 'Payment and stock verified.' },
    notifTitle: { bn: 'অর্ডার নিশ্চিত হয়েছে', en: 'Order Confirmed' },
    notifMsg: {
      bn: 'আপনার অর্ডারটি নিশ্চিত হয়েছে এবং এক্সপ্রেস প্যাকিংয়ে পাঠানো হয়েছে।',
      en: 'Your order is confirmed and queued for express packing.',
    },
  },
  quality_check: {
    hub: { bn: 'ফ্রেশ প্যাকিং সেন্টার, তেজগাঁও', en: 'Fresh Packing Hub, Tejgaon' },
    note: {
      bn: 'আর্দ্রতা পরীক্ষা ও এয়ারটাইট প্যাকিং সম্পন্ন।',
      en: 'Moisture check passed and airtight pouch packed.',
    },
    notifTitle: { bn: 'গুণমান যাচাই ও প্যাকিং সম্পন্ন', en: 'Quality Checked & Sealed' },
    notifMsg: {
      bn: 'আপনার পণ্য আর্দ্রতা-নিরোধক প্যাকিং সম্পন্ন হয়ে ডিসপ্যাচের জন্য প্রস্তুত।',
      en: 'Your items passed freshness inspection and are sealed for dispatch.',
    },
  },
  dispatched: {
    hub: { bn: 'এক্সপ্রেস লাইনহল হাব, ঢাকা', en: 'Express Linehaul Hub, Dhaka' },
    note: {
      bn: 'কুরিয়ার পার্টনারের কাছে হস্তান্তর করা হয়েছে।',
      en: 'Handed over to express courier fleet.',
    },
    notifTitle: { bn: 'কুরিয়ারে প্রেরণ করা হয়েছে', en: 'Dispatched via Express Courier' },
    notifMsg: {
      bn: 'আপনার অর্ডারটি কুরিয়ার হাব থেকে রওনা হয়েছে এবং দ্রুত এগিয়ে আসছে।',
      en: 'Your parcel has departed our dispatch hub via express courier.',
    },
  },
  out_for_delivery: {
    hub: { bn: 'লোকাল ডেলিভারি জোন · রাইডার এন-রুট', en: 'Local Delivery Zone · Rider En Route' },
    note: {
      bn: 'ডেলিভারি রাইডার আপনার ঠিকানার উদ্দেশ্যে রওনা হয়েছেন।',
      en: 'Delivery rider is on the way to your doorstep.',
    },
    notifTitle: { bn: 'রাইডার ডেলিভারির পথে!', en: 'Out for Delivery Now' },
    notifMsg: {
      bn: 'রাইডার আপনার এলাকার পথে রয়েছেন—দয়া করে ফোনটি সচল রাখুন।',
      en: 'Your rider is nearby for doorstep delivery. Please keep your phone reachable.',
    },
  },
  delivered: {
    hub: { bn: 'গ্রাহকের ঠিকানা · ডেলিভারি সম্পন্ন', en: 'Customer Doorstep · Completed' },
    note: { bn: 'সফলভাবে গ্রাহকের হাতে পৌঁছে দেওয়া হয়েছে।', en: 'Delivered safely to recipient.' },
    notifTitle: { bn: 'ডেলিভারি সম্পন্ন হয়েছে', en: 'Order Delivered' },
    notifMsg: {
      bn: 'আপনার Maltibazar অর্ডারটি সফলভাবে পৌঁছে দেওয়া হয়েছে।',
      en: 'Your Maltibazar order has been delivered. Enjoy!',
    },
  },
};

function sanitizeText(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function createInitialStore(): StoreState {
  const defaultEmail = 'rahim.ahmed@maltibazar-customer.com';
  const now = Date.now();
  const hour = 3600 * 1000;

  const sampleProfile: CustomerProfile = {
    name: 'Rahim Ahmed',
    email: defaultEmail,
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
      {
        id: 'addr-office-1',
        label: 'Office',
        recipientName: 'Rahim Ahmed',
        phone: '01711-004582',
        street: 'Level 8, Gulshan Avenue',
        city: 'Dhaka',
        postalCode: '1212',
        isDefault: false,
      },
    ],
  };

  const order1: Order = {
    orderId: 'MB-2611-8421',
    customerEmail: defaultEmail,
    customerName: 'Rahim Ahmed',
    customerPhone: '01711-004582',
    deliveryAddress: 'House 24, Road 7, Dhanmondi',
    city: 'Dhaka',
    postalCode: '1209',
    items: [
      {
        productId: 'mb-pestabadam-pistachio',
        nameBn: 'পেস্তাবাদাম',
        nameEn: 'Iranian Pistachio (Pesta)',
        variantLabel: '500g',
        variantGrams: 500,
        unitPriceBdt: 1250,
        quantity: 1,
        image: BRAND_ASSETS.itemPestabadam,
      },
      {
        productId: 'mb-ajwa-dates',
        nameBn: 'আজোয়া খেজুর',
        nameEn: 'Madinah Ajwa Dates',
        variantLabel: '500g',
        variantGrams: 500,
        unitPriceBdt: 900,
        quantity: 1,
        image: BRAND_ASSETS.itemAjwaDates,
      },
    ],
    subtotalBdt: 2150,
    deliveryFeeBdt: 0,
    totalBdt: 2150,
    paymentMethod: 'bkash',
    paymentStatus: 'paid',
    transactionId: 'TXN-BK-884129',
    paymentMaskedRef: '017••••582',
    currentStage: 'dispatched',
    estimatedDelivery: new Date(now + 4 * hour).toISOString(),
    courierPartner: 'Maltibazar Express Fleet',
    timeline: [
      {
        stage: 'confirmed',
        timestamp: new Date(now - 5 * hour).toISOString(),
        hub: STAGE_MESSAGES.confirmed.hub,
        note: STAGE_MESSAGES.confirmed.note,
      },
      {
        stage: 'quality_check',
        timestamp: new Date(now - 3.5 * hour).toISOString(),
        hub: STAGE_MESSAGES.quality_check.hub,
        note: STAGE_MESSAGES.quality_check.note,
      },
      {
        stage: 'dispatched',
        timestamp: new Date(now - 1.2 * hour).toISOString(),
        hub: STAGE_MESSAGES.dispatched.hub,
        note: STAGE_MESSAGES.dispatched.note,
      },
    ],
    createdAt: new Date(now - 5 * hour).toISOString(),
    updatedAt: new Date(now - 1.2 * hour).toISOString(),
  };

  const order2: Order = {
    orderId: 'MB-2611-7190',
    customerEmail: defaultEmail,
    customerName: 'Rahim Ahmed',
    customerPhone: '01711-004582',
    deliveryAddress: 'Level 8, Gulshan Avenue',
    city: 'Dhaka',
    postalCode: '1212',
    items: [
      {
        productId: 'mb-honey-sundarbans',
        nameBn: 'সুন্দর বনের মধু',
        nameEn: 'Sundarbans Wild Forest Honey',
        variantLabel: '1kg',
        variantGrams: 1000,
        unitPriceBdt: 1580,
        quantity: 1,
        image: BRAND_ASSETS.itemSundarbansHoney,
      },
      {
        productId: 'mb-oil-mustard',
        nameBn: 'খাঁটি সরিষার তেল',
        nameEn: 'Pure Cold-Pressed Mustard Oil',
        variantLabel: '1 Litre',
        variantGrams: 1000,
        unitPriceBdt: 420,
        quantity: 1,
        image: BRAND_ASSETS.itemMustardOil,
      },
    ],
    subtotalBdt: 2000,
    deliveryFeeBdt: 0,
    totalBdt: 2000,
    paymentMethod: 'card',
    paymentStatus: 'paid',
    transactionId: 'TXN-CD-509312',
    paymentMaskedRef: '•••• 4242',
    currentStage: 'delivered',
    estimatedDelivery: new Date(now - 24 * hour).toISOString(),
    courierPartner: 'Maltibazar Express Fleet',
    timeline: STAGE_SEQUENCE.map((stage, idx) => ({
      stage,
      timestamp: new Date(now - (48 - idx * 6) * hour).toISOString(),
      hub: STAGE_MESSAGES[stage].hub,
      note: STAGE_MESSAGES[stage].note,
    })),
    createdAt: new Date(now - 48 * hour).toISOString(),
    updatedAt: new Date(now - 24 * hour).toISOString(),
  };

  const notifications: DeliveryNotification[] = [
    {
      id: 'notif-seed-1',
      orderId: 'MB-2611-8421',
      customerEmail: defaultEmail,
      stage: 'dispatched',
      title: {
        bn: 'অর্ডার #MB-2611-8421 কুরিয়ারে প্রেরণ হয়েছে',
        en: 'Order #MB-2611-8421 Dispatched',
      },
      message: STAGE_MESSAGES.dispatched.notifMsg,
      read: false,
      createdAt: new Date(now - 1.2 * hour).toISOString(),
    },
    {
      id: 'notif-seed-2',
      orderId: 'MB-2611-7190',
      customerEmail: defaultEmail,
      stage: 'delivered',
      title: {
        bn: 'অর্ডার #MB-2611-7190 ডেলিভারি সম্পন্ন',
        en: 'Order #MB-2611-7190 Delivered',
      },
      message: STAGE_MESSAGES.delivered.notifMsg,
      read: true,
      createdAt: new Date(now - 24 * hour).toISOString(),
    },
  ];

  return {
    profiles: { [defaultEmail]: sampleProfile },
    orders: {
      [order1.orderId]: order1,
      [order2.orderId]: order2,
    },
    notifications,
  };
}

function loadStore(): StoreState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && parsed.orders && parsed.profiles) {
        // Ensure existing orders sync product images to current single-item assets
        let dirty = false;
        for (const ord of Object.values(parsed.orders)) {
          for (const item of ord.items) {
            const match = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
            if (!match) {
              const fresh = createInitialStore();
              saveStore(fresh);
              return fresh;
            }
            if (item.image !== match.image) {
              item.image = match.image;
              dirty = true;
            }
          }
        }
        if (dirty) {
          saveStore(parsed);
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read store, initializing fresh data:', err);
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(state: StoreState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

const store = loadStore();
const sseClients = new Set<express.Response>();

function broadcastNotification(notification: DeliveryNotification): void {
  const payload = `data: ${JSON.stringify({ type: 'notification', notification })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function broadcastOrderUpdate(order: Order): void {
  const payload = `data: ${JSON.stringify({ type: 'order_update', order })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Security headers (iframe-compatible for AI Studio preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'Maltibazar Storefront' });
  });

  app.get('/api/products', (_req, res) => {
    res.json({ products: CATALOG_PRODUCTS });
  });

  // List all submitted orders for the dedicated Orders Page
  app.get('/api/orders', (_req, res) => {
    const list = Object.values(store.orders).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    res.json({ orders: list });
  });

  // Real-time Fast-Delivery Notification Stream (SSE)
  app.get('/api/notifications/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  app.get('/api/notifications', (req, res) => {
    const email = sanitizeText(req.query.email, 120).toLowerCase();
    const list = email
      ? store.notifications.filter((n) => n.customerEmail.toLowerCase() === email)
      : store.notifications;
    res.json({ notifications: list.slice(0, 30) });
  });

  app.post('/api/notifications/read-all', (req, res) => {
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    store.notifications = store.notifications.map((n) =>
      !email || n.customerEmail.toLowerCase() === email ? { ...n, read: true } : n,
    );
    saveStore(store);
    res.json({ ok: true });
  });

  // Customer Profile & Addresses
  app.get('/api/customer/profile', (req, res) => {
    const email =
      sanitizeText(req.query.email, 120).toLowerCase() || 'rahim.ahmed@maltibazar-customer.com';
    let profile = store.profiles[email];
    if (!profile) {
      profile = {
        name: email.split('@')[0] || 'Valued Customer',
        email,
        phone: '',
        loyaltyPoints: 50,
        expressAlertsEnabled: true,
        preferredLanguage: 'bn',
        addresses: [],
      };
      store.profiles[email] = profile;
      saveStore(store);
    }
    const orders = Object.values(store.orders).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    res.json({ profile, orders });
  });

  app.put('/api/customer/profile', (req, res) => {
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }
    const existing = store.profiles[email] || {
      name: 'Customer',
      email,
      phone: '',
      loyaltyPoints: 50,
      expressAlertsEnabled: true,
      preferredLanguage: 'bn' as const,
      addresses: [],
    };

    const updated: CustomerProfile = {
      ...existing,
      name: sanitizeText(req.body?.name, 80) || existing.name,
      phone: sanitizeText(req.body?.phone, 30),
      expressAlertsEnabled:
        typeof req.body?.expressAlertsEnabled === 'boolean'
          ? req.body.expressAlertsEnabled
          : existing.expressAlertsEnabled,
      preferredLanguage:
        req.body?.preferredLanguage === 'en' ? 'en' : existing.preferredLanguage || 'bn',
      addresses: Array.isArray(req.body?.addresses)
        ? (req.body.addresses as SavedAddress[]).slice(0, 6).map((addr) => ({
            id: sanitizeText(addr.id, 40) || `addr-${crypto.randomUUID().slice(0, 8)}`,
            label: sanitizeText(addr.label, 40) || 'Address',
            recipientName: sanitizeText(addr.recipientName, 80),
            phone: sanitizeText(addr.phone, 30),
            street: sanitizeText(addr.street, 200),
            city: sanitizeText(addr.city, 60),
            postalCode: sanitizeText(addr.postalCode, 20),
            isDefault: Boolean(addr.isDefault),
          }))
        : existing.addresses,
    };

    store.profiles[email] = updated;
    saveStore(store);
    res.json({ profile: updated });
  });

  // Authoritative Server-Side Checkout & Payment Gateway Verification
  app.post('/api/checkout', (req, res) => {
    const body = req.body ?? {};
    const customerName = sanitizeText(body.customerName, 80);
    const customerEmail = sanitizeText(body.customerEmail, 120).toLowerCase();
    const customerPhone = sanitizeText(body.customerPhone, 30);
    const deliveryAddress = sanitizeText(body.deliveryAddress, 240);
    const city = sanitizeText(body.city, 60) || 'Dhaka';
    const postalCode = sanitizeText(body.postalCode, 20) || '1200';
    const paymentMethod = body.paymentMethod as PaymentMethod;
    const promoCode = sanitizeText(body.promoCode, 20).toUpperCase();

    if (
      !customerName ||
      !customerEmail.includes('@') ||
      !customerPhone ||
      !deliveryAddress ||
      !['bkash', 'nagad', 'card', 'cod'].includes(paymentMethod)
    ) {
      res.status(400).json({ error: 'Invalid delivery or payment details.' });
      return;
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 30) {
      res.status(400).json({ error: 'Cart is empty or exceeds maximum items.' });
      return;
    }

    const verifiedItems: Order['items'] = [];
    let rawSubtotalBdt = 0;

    for (const rawItem of rawItems) {
      const product = CATALOG_PRODUCTS.find((p) => p.id === rawItem?.productId);
      const variant = product?.variants.find((v) => v.grams === Number(rawItem?.variantGrams));
      const qty = Math.max(1, Math.min(20, Math.floor(Number(rawItem?.quantity) || 0)));

      if (!product || !variant || qty <= 0) {
        res.status(400).json({ error: 'Invalid product or weight variant in cart.' });
        return;
      }

      rawSubtotalBdt += variant.priceBdt * qty;
      verifiedItems.push({
        productId: product.id,
        nameBn: product.name.bn,
        nameEn: product.name.en,
        variantLabel: variant.label,
        variantGrams: variant.grams,
        unitPriceBdt: variant.priceBdt,
        quantity: qty,
        image: product.image,
      });
    }

    // Apply server-verified 10% MALTI10 promo discount if supplied
    const discountBdt = promoCode === 'MALTI10' ? Math.round(rawSubtotalBdt * 0.1) : 0;
    const subtotalBdt = Math.max(1, rawSubtotalBdt - discountBdt);

    // Payment gateway validation (never store raw CVV/PIN)
    let paymentMaskedRef = '';
    if (paymentMethod === 'bkash' || paymentMethod === 'nagad') {
      const walletNumber = sanitizeText(body.walletNumber, 20).replace(/\s+/g, '');
      const pinOrOtp = sanitizeText(body.walletPin, 10);
      if (walletNumber.length < 10 || pinOrOtp.length < 4) {
        res.status(400).json({ error: 'Valid mobile wallet number and OTP/PIN required.' });
        return;
      }
      paymentMaskedRef = `${walletNumber.slice(0, 3)}••••${walletNumber.slice(-3)}`;
    } else if (paymentMethod === 'card') {
      const cardDigits = sanitizeText(body.cardNumber, 25).replace(/\D/g, '');
      const expiry = sanitizeText(body.cardExpiry, 10);
      const cvv = sanitizeText(body.cardCvv, 5).replace(/\D/g, '');
      if (cardDigits.length < 13 || cardDigits.length > 19 || !expiry.includes('/') || cvv.length < 3) {
        res.status(400).json({ error: 'Valid card number, expiry, and CVV required.' });
        return;
      }
      paymentMaskedRef = `•••• ${cardDigits.slice(-4)}`;
    }

    const deliveryFeeBdt = subtotalBdt >= 1500 ? 0 : city.toLowerCase().includes('dhaka') ? 60 : 120;
    const totalBdt = subtotalBdt + deliveryFeeBdt;

    const orderSuffix = crypto.randomInt(1000, 9999);
    const orderId = `MB-2611-${orderSuffix}`;
    const txnPrefix =
      paymentMethod === 'bkash'
        ? 'TXN-BK'
        : paymentMethod === 'nagad'
          ? 'TXN-NG'
          : paymentMethod === 'card'
            ? 'TXN-CD'
            : 'COD-REF';
    const transactionId = `${txnPrefix}-${crypto.randomInt(100000, 999999)}`;
    const nowIso = new Date().toISOString();
    const etaIso = new Date(Date.now() + 18 * 3600 * 1000).toISOString();

    const newOrder: Order = {
      orderId,
      customerEmail,
      customerName,
      customerPhone,
      deliveryAddress,
      city,
      postalCode,
      items: verifiedItems,
      subtotalBdt,
      deliveryFeeBdt,
      totalBdt,
      paymentMethod,
      paymentStatus: paymentMethod === 'cod' ? 'cod_pending' : 'paid',
      transactionId,
      paymentMaskedRef: paymentMaskedRef || undefined,
      currentStage: 'confirmed',
      estimatedDelivery: etaIso,
      courierPartner: 'Maltibazar Express Fleet',
      timeline: [
        {
          stage: 'confirmed',
          timestamp: nowIso,
          hub: STAGE_MESSAGES.confirmed.hub,
          note: STAGE_MESSAGES.confirmed.note,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.orders[orderId] = newOrder;

    // Ensure customer profile exists & credit loyalty points
    const existingProfile = store.profiles[customerEmail] || {
      name: customerName,
      email: customerEmail,
      phone: customerPhone,
      loyaltyPoints: 0,
      expressAlertsEnabled: true,
      preferredLanguage: 'bn' as const,
      addresses: [],
    };
    existingProfile.loyaltyPoints += Math.floor(totalBdt / 25);
    if (existingProfile.addresses.length === 0) {
      existingProfile.addresses.push({
        id: `addr-${crypto.randomUUID().slice(0, 8)}`,
        label: 'Primary',
        recipientName: customerName,
        phone: customerPhone,
        street: deliveryAddress,
        city,
        postalCode,
        isDefault: true,
      });
    }
    store.profiles[customerEmail] = existingProfile;

    // Create fast-delivery notification
    const notification: DeliveryNotification = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      orderId,
      customerEmail,
      stage: 'confirmed',
      title: {
        bn: `অর্ডার #${orderId} নিশ্চিত হয়েছে`,
        en: `Order #${orderId} Confirmed`,
      },
      message: STAGE_MESSAGES.confirmed.notifMsg,
      read: false,
      createdAt: nowIso,
    };
    store.notifications.unshift(notification);
    saveStore(store);

    broadcastNotification(notification);
    broadcastOrderUpdate(newOrder);

    res.status(201).json({ order: newOrder, notification, profile: existingProfile });
  });

  // Order Tracking Lookup
  app.get('/api/orders/:orderId', (req, res) => {
    const orderId = sanitizeText(req.params.orderId, 40).toUpperCase();
    const order = store.orders[orderId];
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    res.json({ order });
  });

  // Advance Order Stage (Express Dispatch Simulation + Real-time Delivery Notification)
  app.post('/api/orders/:orderId/advance', (req, res) => {
    const orderId = sanitizeText(req.params.orderId, 40).toUpperCase();
    const order = store.orders[orderId];
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    const currentIdx = STAGE_SEQUENCE.indexOf(order.currentStage);
    if (currentIdx === -1 || currentIdx >= STAGE_SEQUENCE.length - 1) {
      res.json({ order, alreadyDelivered: true });
      return;
    }

    const nextStage = STAGE_SEQUENCE[currentIdx + 1];
    const nowIso = new Date().toISOString();
    const event: OrderTimelineEvent = {
      stage: nextStage,
      timestamp: nowIso,
      hub: STAGE_MESSAGES[nextStage].hub,
      note: STAGE_MESSAGES[nextStage].note,
    };

    order.currentStage = nextStage;
    order.updatedAt = nowIso;
    order.timeline = [...order.timeline, event];
    if (nextStage === 'delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
    }

    const notification: DeliveryNotification = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      orderId: order.orderId,
      customerEmail: order.customerEmail,
      stage: nextStage,
      title: {
        bn: `#${order.orderId} · ${STAGE_MESSAGES[nextStage].notifTitle.bn}`,
        en: `#${order.orderId} · ${STAGE_MESSAGES[nextStage].notifTitle.en}`,
      },
      message: STAGE_MESSAGES[nextStage].notifMsg,
      read: false,
      createdAt: nowIso,
    };

    store.orders[orderId] = order;
    store.notifications.unshift(notification);
    saveStore(store);

    broadcastNotification(notification);
    broadcastOrderUpdate(order);

    res.json({ order, notification });
  });

  // Mount Vite middleware in development or serve dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maltibazar server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Maltibazar server:', err);
  process.exit(1);
});
