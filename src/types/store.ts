import { Timestamp } from 'firebase/firestore';

export type Language = 'en' | 'ur';

export type ProductCategory =
  | 'juicers_blenders'
  | 'kitchen_cooking'
  | 'hot_beverages'
  | 'food_prep'
  | 'home_care';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'jazzcash' | 'easypaisa' | 'bank_transfer';

export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'refunded';

export interface Product {
  id: string;
  sku: string;
  nameEn: string;
  nameUr: string;
  brand: string;
  category: ProductCategory;
  pricePkr: number;
  compareAtPkr: number;
  stock: number;
  lowStockThreshold: number;
  warranty: string;
  descriptionEn: string;
  descriptionUr: string;
  specs: string[];
  variants: string[];
  imageKey: string;
  featured: boolean;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProductFormInput {
  sku: string;
  nameEn: string;
  nameUr: string;
  brand: string;
  category: ProductCategory;
  pricePkr: number;
  compareAtPkr: number;
  stock: number;
  lowStockThreshold: number;
  warranty: string;
  descriptionEn: string;
  descriptionUr: string;
  specs: string[];
  variants: string[];
  imageKey: string;
  featured: boolean;
  active: boolean;
}

export interface CartItem {
  productId: string;
  sku: string;
  nameEn: string;
  nameUr: string;
  variant: string;
  unitPricePkr: number;
  quantity: number;
  imageKey: string;
  maxStock: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryZone: string;
  deliveryAddress: string;
  deliveryCity: string;
  notes: string;
  itemSummary: string;
  totalItems: number;
  subtotalPkr: number;
  deliveryFeePkr: number;
  discountPkr: number;
  totalPkr: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  status: OrderStatus;
  assignedRider: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  productId: string;
  sku: string;
  title: string;
  variant: string;
  unitPricePkr: number;
  quantity: number;
  lineTotalPkr: number;
}

export interface StoreSettings {
  freeDeliveryThresholdPkr: number;
  quettaDeliveryFeePkr: number;
  balochistanDeliveryFeePkr: number;
  jazzCashAccount: string;
  easyPaisaAccount: string;
  bankAccount: string;
  deliveryZones: string[];
  updatedAt?: Timestamp;
}

export interface AdminRoleRecord {
  uid: string;
  email: string;
  name: string;
  addedBy: string;
  createdAt?: Timestamp;
}

export interface UserProfilePrivate {
  uid: string;
  email: string;
  phone: string;
  defaultZone: string;
  defaultAddress: string;
  updatedAt?: Timestamp;
}
