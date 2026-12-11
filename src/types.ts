export type Language = 'bn' | 'en';

export type CategoryId = 'all' | 'nuts' | 'dates' | 'dry_fruits' | 'organic_oils' | 'honey';

export interface WeightVariant {
  label: string;
  grams: number;
  priceBdt: number;
  compareAtBdt?: number;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  category: Exclude<CategoryId, 'all'>;
  image: string;
  badge?: 'bestseller' | 'popular' | 'pure';
  unitType: 'weight' | 'volume';
  origin: {
    bn: string;
    en: string;
  };
  grade: {
    bn: string;
    en: string;
  };
  name: {
    bn: string;
    en: string;
  };
  shortDesc: {
    bn: string;
    en: string;
  };
  description: {
    bn: string;
    en: string;
  };
  nutritionPer100g: {
    calories: number;
    protein: string;
    fiber: string;
    highlights: {
      bn: string[];
      en: string[];
    };
  };
  moistureSealed: boolean;
  featured?: boolean;
  variants: WeightVariant[];
}

export interface CartItem {
  productId: string;
  variantGrams: number;
  quantity: number;
}

export type PaymentMethod = 'bkash' | 'nagad' | 'card' | 'cod';

export type OrderStageKey =
  | 'confirmed'
  | 'quality_check'
  | 'dispatched'
  | 'out_for_delivery'
  | 'delivered';

export interface OrderTimelineEvent {
  stage: OrderStageKey;
  timestamp: string;
  hub: {
    bn: string;
    en: string;
  };
  note: {
    bn: string;
    en: string;
  };
}

export interface OrderItemSnapshot {
  productId: string;
  nameBn: string;
  nameEn: string;
  variantLabel: string;
  variantGrams: number;
  unitPriceBdt: number;
  quantity: number;
  image: string;
}

export interface Order {
  orderId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  postalCode: string;
  items: OrderItemSnapshot[];
  subtotalBdt: number;
  deliveryFeeBdt: number;
  totalBdt: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'cod_pending';
  transactionId: string;
  paymentMaskedRef?: string;
  currentStage: OrderStageKey;
  estimatedDelivery: string;
  courierPartner: string;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryNotification {
  id: string;
  orderId: string;
  customerEmail: string;
  stage: OrderStageKey;
  title: {
    bn: string;
    en: string;
  };
  message: {
    bn: string;
    en: string;
  };
  read: boolean;
  createdAt: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export interface CustomerProfile {
  name: string;
  email: string;
  phone: string;
  loyaltyPoints: number;
  expressAlertsEnabled: boolean;
  preferredLanguage: Language;
  addresses: SavedAddress[];
}

export type ActivePage = 'home' | 'orders' | 'track' | 'dashboard' | 'contact';
