import type {
  ConditionAspectResult,
  ProductAttributes,
  ProductSnapshot,
  ShippingTimelineEntry,
} from './db/schema';

export type AppPage =
  | 'home'
  | 'marketplace'
  | 'detail'
  | 'sell'
  | 'cart'
  | 'checkout'
  | 'seller-dashboard'
  | 'buyer-dashboard'
  | 'about'
  | 'auth';

export interface ProductRecord {
  id: number;
  sellerUid: string;
  sellerName: string;
  name: string;
  category: string;
  subCategory: string;
  brand: string;
  photos: string[];
  videoUrl: string;
  illustrationPreset: string;
  initialPrice: number;
  usageMonths: number;
  usageLabel: string;
  description: string;
  attributes: ProductAttributes;
  conditionScore: number;
  conditionGrade: string;
  conditionDetails: ConditionAspectResult[];
  conditionNotes: string;
  analysisMode: string;
  priceMin: number;
  priceMax: number;
  priceSuggested: number;
  sellingPrice: number;
  priceExplanation: string;
  status: string;
  stock: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: 'pembeli' | 'penjual' | 'keduanya';
  phone: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  address: string;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  buyerUid: string;
  buyerName: string;
  sellerUid: string;
  productId: number;
  productSnapshot: ProductSnapshot;
  recipientName: string;
  recipientPhone: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  fullAddress: string;
  buyerNote: string;
  shippingService: string;
  shippingEta: string;
  shippingCost: number;
  productSubtotal: number;
  totalPayment: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
  shipping: {
    id: number;
    orderId: number;
    courierName: string;
    trackingNumber: string;
    estimatedDelivery: string;
    shippingStatus: string;
    timeline: ShippingTimelineEntry[];
    updatedAt: string;
  } | null;
  transaction: {
    id: number;
    transactionNumber: string;
    orderId: number;
    buyerUid: string;
    sellerUid: string;
    totalAmount: number;
    paymentMethod: string;
    status: string;
    buyerRating: number | null;
    buyerReview: string;
    createdAt: string;
    completedAt: string | null;
  } | null;
}

export interface CartEntry {
  product: ProductRecord;
  quantity: number;
}

export interface ProductMessageRecord {
  id: number;
  productId: number;
  sellerUid: string;
  buyerUid: string;
  buyerName: string;
  senderRole: 'buyer' | 'seller';
  message: string;
  isReadBySeller: boolean;
  createdAt: string;
}

export interface SellerInboxMessage extends ProductMessageRecord {
  productName: string;
  productPhoto: string;
  productPrice: number;
}
