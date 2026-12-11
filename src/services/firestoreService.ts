import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase.ts';
import type {
  CustomerProfile,
  DeliveryNotification,
  Order,
  OrderItemSnapshot,
  OrderStageKey,
  OrderTimelineEvent,
  SavedAddress,
} from '../types.ts';

function clip(value: string, maxLen: number): string {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

const STAGE_META: Record<
  OrderStageKey,
  {
    hubBn: string;
    hubEn: string;
    noteBn: string;
    noteEn: string;
    titleBn: string;
    titleEn: string;
    msgBn: string;
    msgEn: string;
  }
> = {
  confirmed: {
    hubBn: 'মাল্টিবাজার অর্ডার ডেস্ক, ঢাকা',
    hubEn: 'Maltibazar Order Desk, Dhaka',
    noteBn: 'পেমেন্ট ও স্টক সফলভাবে যাচাই হয়েছে।',
    noteEn: 'Payment and stock verified.',
    titleBn: 'অর্ডার নিশ্চিত হয়েছে',
    titleEn: 'Order Confirmed',
    msgBn: 'আপনার অর্ডারটি নিশ্চিত হয়েছে এবং এক্সপ্রেস প্যাকিংয়ে পাঠানো হয়েছে।',
    msgEn: 'Your order is confirmed and queued for express packing.',
  },
  quality_check: {
    hubBn: 'কোল্ড-চেইন প্যাকিং সেন্টার, তেজগাঁও',
    hubEn: 'Cold-Chain Packing Hub, Tejgaon',
    noteBn: 'আর্দ্রতা পরীক্ষা ও নাইট্রোজেন-সিলড প্যাকিং সম্পন্ন।',
    noteEn: 'Moisture check passed and nitrogen-sealed pouch packed.',
    titleBn: 'গুণমান যাচাই ও প্যাকিং সম্পন্ন',
    titleEn: 'Quality Checked & Sealed',
    msgBn: 'আপনার ড্রাই ফুডস আর্দ্রতা-নিরোধক প্যাকিং সম্পন্ন হয়ে ডিসপ্যাচের জন্য প্রস্তুত।',
    msgEn: 'Your dry foods passed moisture inspection and are sealed for dispatch.',
  },
  dispatched: {
    hubBn: 'এক্সপ্রেস লাইনহল হাব, ঢাকা',
    hubEn: 'Express Linehaul Hub, Dhaka',
    noteBn: 'কুরিয়ার পার্টনারের কাছে হস্তান্তর করা হয়েছে।',
    noteEn: 'Handed over to express courier fleet.',
    titleBn: 'কুরিয়ারে প্রেরণ করা হয়েছে',
    titleEn: 'Dispatched via Express Courier',
    msgBn: 'আপনার অর্ডারটি কুরিয়ার হাব থেকে রওনা হয়েছে এবং দ্রুত এগিয়ে আসছে।',
    msgEn: 'Your parcel has departed our dispatch hub via express courier.',
  },
  out_for_delivery: {
    hubBn: 'লোকাল ডেলিভারি জোন · রাইডার এন-রুট',
    hubEn: 'Local Delivery Zone · Rider En Route',
    noteBn: 'ডেলিভারি রাইডার আপনার ঠিকানার উদ্দেশ্যে রওনা হয়েছেন।',
    noteEn: 'Delivery rider is on the way to your doorstep.',
    titleBn: 'রাইডার ডেলিভারির পথে!',
    titleEn: 'Out for Delivery Now',
    msgBn: 'রাইডার আপনার এলাকার পথে রয়েছেন—দয়া করে ফোনটি সচল রাখুন।',
    msgEn: 'Your rider is nearby for doorstep delivery. Please keep your phone reachable.',
  },
  delivered: {
    hubBn: 'গ্রাহকের ঠিকানা · ডেলিভারি সম্পন্ন',
    hubEn: 'Customer Doorstep · Completed',
    noteBn: 'সফলভাবে গ্রাহকের হাতে পৌঁছে দেওয়া হয়েছে।',
    noteEn: 'Delivered safely to recipient.',
    titleBn: 'ডেলিভারি সম্পন্ন হয়েছে',
    titleEn: 'Order Delivered',
    msgBn: 'আপনার Maltibazar অর্ডারটি সফলভাবে পৌঁছে দেওয়া হয়েছে।',
    msgEn: 'Your Maltibazar dry foods order has been delivered. Enjoy!',
  },
};

export async function ensureUserBootstrap(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const contactPath = `users/${user.uid}/private/contact`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const batch = writeBatch(db);
      batch.set(userRef, {
        uid: user.uid,
        displayName: clip(user.displayName || 'Maltibazar Customer', 80),
        loyaltyPoints: 50,
        expressAlertsEnabled: true,
        preferredLanguage: 'bn',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', user.uid, 'private', 'contact'), {
        uid: user.uid,
        email: clip(user.email || '', 120),
        phone: clip(user.phoneNumber || '', 30),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      const contactRef = doc(db, 'users', user.uid, 'private', 'contact');
      const contactSnap = await getDoc(contactRef);
      if (!contactSnap.exists()) {
        const batch = writeBatch(db);
        batch.set(contactRef, {
          uid: user.uid,
          email: clip(user.email || '', 120),
          phone: clip(user.phoneNumber || '', 30),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} | ${contactPath}`);
  }
}

export function subscribeCustomerProfile(
  uid: string,
  fallbackEmail: string,
  onProfile: (profile: CustomerProfile) => void,
): () => void {
  let profileFields = {
    displayName: 'Maltibazar Customer',
    loyaltyPoints: 50,
    expressAlertsEnabled: true,
    preferredLanguage: 'bn' as 'bn' | 'en',
  };
  let contactFields = {
    email: fallbackEmail,
    phone: '',
  };
  let addresses: SavedAddress[] = [];

  const emit = () => {
    onProfile({
      name: profileFields.displayName,
      email: contactFields.email,
      phone: contactFields.phone,
      loyaltyPoints: profileFields.loyaltyPoints,
      expressAlertsEnabled: profileFields.expressAlertsEnabled,
      preferredLanguage: profileFields.preferredLanguage,
      addresses,
    });
  };

  const unsubUser = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        profileFields = {
          displayName: String(d.displayName || 'Maltibazar Customer'),
          loyaltyPoints: Number(d.loyaltyPoints ?? 0),
          expressAlertsEnabled: Boolean(d.expressAlertsEnabled ?? true),
          preferredLanguage: d.preferredLanguage === 'en' ? 'en' : 'bn',
        };
        emit();
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`),
  );

  const unsubContact = onSnapshot(
    doc(db, 'users', uid, 'private', 'contact'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        contactFields = {
          email: String(d.email || fallbackEmail),
          phone: String(d.phone || ''),
        };
        emit();
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}/private/contact`),
  );

  const addrQuery = query(collection(db, 'users', uid, 'addresses'), where('uid', '==', uid));
  const unsubAddresses = onSnapshot(
    addrQuery,
    (snap) => {
      addresses = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          label: String(data.label || 'Address'),
          recipientName: String(data.recipientName || ''),
          phone: String(data.phone || ''),
          street: String(data.street || ''),
          city: String(data.city || ''),
          postalCode: String(data.postalCode || ''),
          isDefault: Boolean(data.isDefault),
        };
      });
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/addresses`),
  );

  return () => {
    unsubUser();
    unsubContact();
    unsubAddresses();
  };
}

export function subscribeCustomerOrders(
  uid: string,
  onOrders: (orders: Order[]) => void,
): () => void {
  const q = query(
    collection(db, 'orders'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(25),
  );

  return onSnapshot(
    q,
    async (snap) => {
      try {
        const loaded = await Promise.all(
          snap.docs.map(async (orderDoc) => {
            const d = orderDoc.data();
            const orderId = orderDoc.id;

            const [itemsSnap, timelineSnap] = await Promise.all([
              getDocs(
                query(collection(db, 'orders', orderId, 'items'), where('userId', '==', uid)),
              ),
              getDocs(
                query(collection(db, 'orders', orderId, 'timeline'), where('userId', '==', uid)),
              ),
            ]);

            const items: OrderItemSnapshot[] = itemsSnap.docs.map((itemDoc) => {
              const idata = itemDoc.data();
              return {
                productId: String(idata.productId),
                nameBn: String(idata.nameBn),
                nameEn: String(idata.nameEn),
                variantLabel: String(idata.variantLabel),
                variantGrams: Number(idata.variantGrams),
                unitPriceBdt: Number(idata.unitPriceBdt),
                quantity: Number(idata.quantity),
                image: String(idata.image),
              };
            });

            const timeline: OrderTimelineEvent[] = timelineSnap.docs
              .map((evDoc) => {
                const edata = evDoc.data();
                return {
                  stage: edata.stage as OrderStageKey,
                  timestamp: toIsoString(edata.createdAt),
                  hub: { bn: String(edata.hubBn), en: String(edata.hubEn) },
                  note: { bn: String(edata.noteBn), en: String(edata.noteEn) },
                };
              })
              .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

            return {
              orderId,
              customerEmail: String(d.customerEmail || ''),
              customerName: String(d.customerName || ''),
              customerPhone: String(d.customerPhone || ''),
              deliveryAddress: String(d.deliveryAddress || ''),
              city: String(d.city || ''),
              postalCode: String(d.postalCode || ''),
              items,
              subtotalBdt: Number(d.subtotalBdt || 0),
              deliveryFeeBdt: Number(d.deliveryFeeBdt || 0),
              totalBdt: Number(d.totalBdt || 0),
              paymentMethod: d.paymentMethod,
              paymentStatus: d.paymentStatus,
              transactionId: String(d.transactionId || ''),
              paymentMaskedRef: d.paymentMaskedRef ? String(d.paymentMaskedRef) : undefined,
              currentStage: d.currentStage as OrderStageKey,
              estimatedDelivery: String(d.estimatedDelivery || ''),
              courierPartner: String(d.courierPartner || 'Maltibazar Express Fleet'),
              timeline,
              createdAt: toIsoString(d.createdAt),
              updatedAt: toIsoString(d.updatedAt),
            } satisfies Order;
          }),
        );
        onOrders(loaded);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'orders');
      }
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'orders'),
  );
}

export function subscribeCustomerNotifications(
  uid: string,
  customerEmail: string,
  onNotifications: (list: DeliveryNotification[]) => void,
): () => void {
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(30),
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: DeliveryNotification[] = snap.docs.map((nDoc) => {
        const d = nDoc.data();
        return {
          id: nDoc.id,
          orderId: String(d.orderId || ''),
          customerEmail,
          stage: d.stage as OrderStageKey,
          title: { bn: String(d.titleBn || ''), en: String(d.titleEn || '') },
          message: { bn: String(d.messageBn || ''), en: String(d.messageEn || '') },
          read: Boolean(d.read),
          createdAt: toIsoString(d.createdAt),
        };
      });
      onNotifications(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'notifications'),
  );
}

export async function saveProfileToFirestore(
  uid: string,
  next: CustomerProfile,
  previousAddresses: SavedAddress[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      displayName: clip(next.name, 80) || 'Customer',
      loyaltyPoints: Math.max(0, Math.floor(next.loyaltyPoints)),
      expressAlertsEnabled: Boolean(next.expressAlertsEnabled),
      preferredLanguage: next.preferredLanguage === 'en' ? 'en' : 'bn',
      updatedAt: serverTimestamp(),
    });

    batch.set(
      doc(db, 'users', uid, 'private', 'contact'),
      {
        uid,
        email: clip(next.email, 120) || 'customer@maltibazar.com',
        phone: clip(next.phone, 30),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    // Sync address additions, updates, or removals
    const nextIds = new Set(next.addresses.map((a) => a.id));
    for (const oldAddr of previousAddresses) {
      if (!nextIds.has(oldAddr.id)) {
        await deleteDoc(doc(db, 'users', uid, 'addresses', oldAddr.id));
      }
    }

    for (const addr of next.addresses) {
      const existed = previousAddresses.some((a) => a.id === addr.id);
      const addrRef = doc(db, 'users', uid, 'addresses', addr.id);
      if (existed) {
        batch.update(addrRef, {
          label: clip(addr.label, 40) || 'Address',
          recipientName: clip(addr.recipientName || next.name, 80) || 'Customer',
          phone: clip(addr.phone || next.phone || '01700000000', 30),
          street: clip(addr.street, 200),
          city: clip(addr.city, 60) || 'Dhaka',
          postalCode: clip(addr.postalCode, 20) || '1200',
          isDefault: Boolean(addr.isDefault),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(addrRef, {
          uid,
          label: clip(addr.label, 40) || 'Address',
          recipientName: clip(addr.recipientName || next.name, 80) || 'Customer',
          phone: clip(addr.phone || next.phone || '01700000000', 30),
          street: clip(addr.street, 200),
          city: clip(addr.city, 60) || 'Dhaka',
          postalCode: clip(addr.postalCode, 20) || '1200',
          isDefault: Boolean(addr.isDefault),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function persistOrderToFirestore(
  uid: string,
  order: Order,
  currentPoints: number,
): Promise<void> {
  const orderPath = `orders/${order.orderId}`;
  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', order.orderId);

    const payload: Record<string, unknown> = {
      orderId: clip(order.orderId, 32),
      userId: uid,
      customerName: clip(order.customerName, 80),
      customerEmail: clip(order.customerEmail, 120),
      customerPhone: clip(order.customerPhone, 30),
      deliveryAddress: clip(order.deliveryAddress, 240),
      city: clip(order.city, 60),
      postalCode: clip(order.postalCode, 20),
      subtotalBdt: order.subtotalBdt,
      deliveryFeeBdt: order.deliveryFeeBdt,
      totalBdt: order.totalBdt,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      transactionId: clip(order.transactionId, 40),
      currentStage: 'confirmed',
      estimatedDelivery: clip(order.estimatedDelivery, 40),
      courierPartner: clip(order.courierPartner, 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (order.paymentMaskedRef) {
      payload.paymentMaskedRef = clip(order.paymentMaskedRef, 30);
    }
    batch.set(orderRef, payload);

    order.items.forEach((item, idx) => {
      batch.set(doc(db, 'orders', order.orderId, 'items', `item-${idx + 1}`), {
        orderId: clip(order.orderId, 32),
        userId: uid,
        productId: clip(item.productId, 64),
        nameBn: clip(item.nameBn, 120),
        nameEn: clip(item.nameEn, 120),
        variantLabel: clip(item.variantLabel, 20),
        variantGrams: item.variantGrams,
        unitPriceBdt: item.unitPriceBdt,
        quantity: item.quantity,
        image: clip(item.image, 240),
      });
    });

    const stageInfo = STAGE_META.confirmed;
    batch.set(doc(db, 'orders', order.orderId, 'timeline', 'step-confirmed'), {
      orderId: clip(order.orderId, 32),
      userId: uid,
      stage: 'confirmed',
      hubBn: stageInfo.hubBn,
      hubEn: stageInfo.hubEn,
      noteBn: stageInfo.noteBn,
      noteEn: stageInfo.noteEn,
      createdAt: serverTimestamp(),
    });

    const notifId = `notif-${order.orderId}-confirmed`;
    batch.set(doc(db, 'notifications', notifId), {
      userId: uid,
      orderId: clip(order.orderId, 32),
      stage: 'confirmed',
      titleBn: clip(`অর্ডার #${order.orderId} নিশ্চিত হয়েছে`, 120),
      titleEn: clip(`Order #${order.orderId} Confirmed`, 120),
      messageBn: stageInfo.msgBn,
      messageEn: stageInfo.msgEn,
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', uid), {
      loyaltyPoints: currentPoints + Math.floor(order.totalBdt / 25),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }
}

export async function advanceFirestoreOrderStage(
  uid: string,
  order: Order,
): Promise<Order | null> {
  const sequence: OrderStageKey[] = [
    'confirmed',
    'quality_check',
    'dispatched',
    'out_for_delivery',
    'delivered',
  ];
  const idx = sequence.indexOf(order.currentStage);
  if (idx === -1 || idx >= sequence.length - 1) return null;

  const nextStage = sequence[idx + 1];
  const stageInfo = STAGE_META[nextStage];
  const nextPaymentStatus =
    nextStage === 'delivered' && order.paymentMethod === 'cod' ? 'paid' : order.paymentStatus;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.orderId), {
      currentStage: nextStage,
      paymentStatus: nextPaymentStatus,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'orders', order.orderId, 'timeline', `step-${nextStage}`), {
      orderId: order.orderId,
      userId: uid,
      stage: nextStage,
      hubBn: stageInfo.hubBn,
      hubEn: stageInfo.hubEn,
      noteBn: stageInfo.noteBn,
      noteEn: stageInfo.noteEn,
      createdAt: serverTimestamp(),
    });

    const notifId = `notif-${order.orderId}-${nextStage}`;
    batch.set(doc(db, 'notifications', notifId), {
      userId: uid,
      orderId: order.orderId,
      stage: nextStage,
      titleBn: clip(`#${order.orderId} · ${stageInfo.titleBn}`, 120),
      titleEn: clip(`#${order.orderId} · ${stageInfo.titleEn}`, 120),
      messageBn: stageInfo.msgBn,
      messageEn: stageInfo.msgEn,
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    const nowIso = new Date().toISOString();
    return {
      ...order,
      currentStage: nextStage,
      paymentStatus: nextPaymentStatus,
      updatedAt: nowIso,
      timeline: [
        ...order.timeline,
        {
          stage: nextStage,
          timestamp: nowIso,
          hub: { bn: stageInfo.hubBn, en: stageInfo.hubEn },
          note: { bn: stageInfo.noteBn, en: stageInfo.noteEn },
        },
      ],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.orderId}`);
  }
}

export async function markFirestoreNotificationsRead(
  notifications: DeliveryNotification[],
): Promise<void> {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const notif of unread) {
      batch.update(doc(db, 'notifications', notif.id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}
