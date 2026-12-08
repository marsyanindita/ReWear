import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface ProductAttributes {
  size?: string;
  material?: string;
  color?: string;
  capacity?: string;
  finishing?: string;
  conditionSummary?: string;
}

export interface ConditionAspectResult {
  aspect: string;
  severity: string;
  score: number;
  note: string;
}

export interface ShippingTimelineEntry {
  step: string;
  label: string;
  timestamp: string;
  note: string;
}

export interface ProductSnapshot {
  id: number;
  name: string;
  brand: string;
  category: string;
  subCategory: string;
  photo: string;
  sellingPrice: number;
  conditionGrade: string;
  conditionScore: number;
  attributes: ProductAttributes;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  role: text('role').notNull().default('keduanya'),
  phone: text('phone').notNull().default(''),
  province: text('province').notNull().default(''),
  city: text('city').notNull().default(''),
  district: text('district').notNull().default(''),
  postalCode: text('postal_code').notNull().default(''),
  address: text('address').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  sellerUid: text('seller_uid').notNull(),
  sellerName: text('seller_name').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  subCategory: text('sub_category').notNull(),
  brand: text('brand').notNull().default('Tanpa Merek'),
  photos: jsonb('photos').$type<string[]>().notNull().default([]),
  videoUrl: text('video_url').notNull().default(''),
  illustrationPreset: text('illustration_preset').notNull().default(''),
  initialPrice: integer('initial_price').notNull(),
  usageMonths: integer('usage_months').notNull().default(6),
  usageLabel: text('usage_label').notNull().default('6 bulan'),
  description: text('description').notNull().default(''),
  attributes: jsonb('attributes').$type<ProductAttributes>().notNull().default({}),
  conditionScore: integer('condition_score').notNull(),
  conditionGrade: text('condition_grade').notNull(),
  conditionDetails: jsonb('condition_details')
    .$type<ConditionAspectResult[]>()
    .notNull()
    .default([]),
  conditionNotes: text('condition_notes').notNull().default(''),
  analysisMode: text('analysis_mode').notNull().default('rule_simulation'),
  priceMin: integer('price_min').notNull(),
  priceMax: integer('price_max').notNull(),
  priceSuggested: integer('price_suggested').notNull(),
  sellingPrice: integer('selling_price').notNull(),
  priceExplanation: text('price_explanation').notNull().default(''),
  status: text('status').notNull().default('published'),
  stock: integer('stock').notNull().default(1),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const favorites = pgTable('favorites', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cartItems = pgTable('cart_items', {
  id: serial('id').primaryKey(),
  buyerUid: text('buyer_uid').notNull(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  quantity: integer('quantity').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  buyerUid: text('buyer_uid').notNull(),
  buyerName: text('buyer_name').notNull(),
  sellerUid: text('seller_uid').notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  productSnapshot: jsonb('product_snapshot').$type<ProductSnapshot>().notNull(),
  recipientName: text('recipient_name').notNull(),
  recipientPhone: text('recipient_phone').notNull(),
  province: text('province').notNull(),
  city: text('city').notNull(),
  district: text('district').notNull(),
  postalCode: text('postal_code').notNull(),
  fullAddress: text('full_address').notNull(),
  buyerNote: text('buyer_note').notNull().default(''),
  shippingService: text('shipping_service').notNull(),
  shippingEta: text('shipping_eta').notNull(),
  shippingCost: integer('shipping_cost').notNull(),
  productSubtotal: integer('product_subtotal').notNull(),
  totalPayment: integer('total_payment').notNull(),
  paymentMethod: text('payment_method').notNull(),
  paymentStatus: text('payment_status').notNull(),
  orderStatus: text('order_status').notNull().default('Menunggu Konfirmasi'),
  isSimulated: boolean('is_simulated').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const shippings = pgTable('shippings', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  courierName: text('courier_name').notNull().default('Belum ditentukan'),
  trackingNumber: text('tracking_number').notNull().default(''),
  estimatedDelivery: text('estimated_delivery').notNull(),
  shippingStatus: text('shipping_status').notNull().default('Pesanan dibuat'),
  timeline: jsonb('timeline')
    .$type<ShippingTimelineEntry[]>()
    .notNull()
    .default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  transactionNumber: text('transaction_number').notNull().unique(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  buyerUid: text('buyer_uid').notNull(),
  sellerUid: text('seller_uid').notNull(),
  totalAmount: integer('total_amount').notNull(),
  paymentMethod: text('payment_method').notNull(),
  status: text('status').notNull().default('Diproses'),
  buyerRating: integer('buyer_rating'),
  buyerReview: text('buyer_review').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

export const productMessages = pgTable('product_messages', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  sellerUid: text('seller_uid').notNull(),
  buyerUid: text('buyer_uid').notNull(),
  buyerName: text('buyer_name').notNull(),
  senderRole: text('sender_role').notNull(), // 'buyer' | 'seller'
  message: text('message').notNull(),
  isReadBySeller: boolean('is_read_by_seller').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const ordersRelations = relations(orders, ({ one }) => ({
  product: one(products, {
    fields: [orders.productId],
    references: [products.id],
  }),
  shipping: one(shippings, {
    fields: [orders.id],
    references: [shippings.orderId],
  }),
  transaction: one(transactions, {
    fields: [orders.id],
    references: [transactions.orderId],
  }),
}));
