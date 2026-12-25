import { sqliteTable, text, integer, real, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './auth';
import { products, productVariants } from './catalog';
import { stores } from './org';

export const carts = sqliteTable(
  'carts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
    sessionId: text('session_id'),
    couponCode: text('coupon_code'),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_carts_user').on(t.userId)]
);

export const cartItems = sqliteTable(
  'cart_items',
  {
    id: text('id').primaryKey(),
    cartId: text('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: text('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
    quantity: integer('quantity').notNull().default(1),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_cart_items_cart').on(t.cartId)]
);

export const wishlists = sqliteTable(
  'wishlists',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_wishlists_user').on(t.userId)]
);

export const wishlistItems = sqliteTable(
  'wishlist_items',
  {
    id: text('id').primaryKey(),
    wishlistId: text('wishlist_id')
      .notNull()
      .references(() => wishlists.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_wishlist_item_unique').on(t.wishlistId, t.productId)]
);

export const addresses = sqliteTable(
  'addresses',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull().default('Home'),
    recipientName: text('recipient_name').notNull(),
    phone: text('phone').notNull(),
    addressLine1: text('address_line1').notNull(),
    addressLine2: text('address_line2'),
    landmark: text('landmark'),
    city: text('city').notNull(),
    state: text('state').notNull(),
    postalCode: text('postal_code').notNull(),
    country: text('country').notNull().default('India'),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_addresses_user').on(t.userId)]
);

export const orders = sqliteTable(
  'orders',
  {
    id: text('id').primaryKey(),
    orderNumber: text('order_number').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    storeId: text('store_id').references(() => stores.id),
    assignedEmployeeId: text('assigned_employee_id').references(() => users.id),
    fulfillmentType: text('fulfillment_type').notNull().default('delivery'), // delivery | click_and_collect | in_store
    status: text('status').notNull().default('pending'),
    paymentStatus: text('payment_status').notNull().default('pending'),
    paymentMethod: text('payment_method').notNull().default('razorpay'), // razorpay, cashfree, upi, card, netbanking, cod
    subtotal: real('subtotal').notNull(),
    discountAmount: real('discount_amount').notNull().default(0),
    couponCode: text('coupon_code'),
    taxAmount: real('tax_amount').notNull().default(0),
    shippingCharge: real('shipping_charge').notNull().default(0),
    totalAmount: real('total_amount').notNull(),
    shippingAddressSnapshot: text('shipping_address_snapshot').notNull(), // JSON
    billingAddressSnapshot: text('billing_address_snapshot'), // JSON
    gstin: text('gstin'),
    internalNotes: text('internal_notes'),
    customerNotes: text('customer_notes'),
    trackingNumber: text('tracking_number'),
    carrierName: text('carrier_name'),
    estimatedDeliveryDate: text('estimated_delivery_date'),
    deliveredAt: text('delivered_at'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    uniqueIndex('idx_orders_number').on(t.orderNumber),
    index('idx_orders_user').on(t.userId),
    index('idx_orders_status').on(t.status),
    index('idx_orders_store').on(t.storeId),
  ]
);

export const orderItems = sqliteTable(
  'order_items',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id),
    variantId: text('variant_id').references(() => productVariants.id),
    productName: text('product_name').notNull(),
    sku: text('sku').notNull(),
    quantity: integer('quantity').notNull(),
    unitPrice: real('unit_price').notNull(),
    taxAmount: real('tax_amount').notNull().default(0),
    totalPrice: real('total_price').notNull(),
    appliedRateSnapshot: text('applied_rate_snapshot').notNull(), // JSON breakdown of gold rate, weight, making, stones, GST
  },
  (t) => [index('idx_order_items_order').on(t.orderId)]
);

export const orderStatusHistory = sqliteTable(
  'order_status_history',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    fromStatus: text('from_status'),
    toStatus: text('to_status').notNull(),
    comment: text('comment'),
    changedBy: text('changed_by').references(() => users.id),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_order_hist_order').on(t.orderId)]
);

export const payments = sqliteTable(
  'payments',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    gateway: text('gateway').notNull(), // razorpay, cashfree, cod
    gatewayOrderId: text('gateway_order_id'),
    amount: real('amount').notNull(),
    currency: text('currency').notNull().default('INR'),
    status: text('status').notNull().default('pending'), // pending, authorized, captured, failed, refunded
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_payments_order').on(t.orderId)]
);

export const paymentTransactions = sqliteTable(
  'payment_transactions',
  {
    id: text('id').primaryKey(),
    paymentId: text('payment_id')
      .notNull()
      .references(() => payments.id, { onDelete: 'cascade' }),
    gatewayTransactionId: text('gateway_transaction_id').notNull(),
    eventType: text('event_type').notNull(),
    amount: real('amount').notNull(),
    status: text('status').notNull(),
    rawPayload: text('raw_payload'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_pay_tx_gateway_event').on(t.gatewayTransactionId, t.eventType)]
);

export const invoices = sqliteTable(
  'invoices',
  {
    id: text('id').primaryKey(),
    invoiceNumber: text('invoice_number').notNull(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    subtotal: real('subtotal').notNull(),
    cgst: real('cgst').notNull().default(0),
    sgst: real('sgst').notNull().default(0),
    igst: real('igst').notNull().default(0),
    totalAmount: real('total_amount').notNull(),
    issuedAt: text('issued_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_invoices_number').on(t.invoiceNumber)]
);

export const shipments = sqliteTable(
  'shipments',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    trackingNumber: text('tracking_number').notNull(),
    carrier: text('carrier').notNull().default('Arnika Insured Express'),
    status: text('status').notNull().default('label_created'),
    shippedAt: text('shipped_at'),
    deliveredAt: text('delivered_at'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_shipments_order').on(t.orderId)]
);

export const deliveryAssignments = sqliteTable(
  'delivery_assignments',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    deliveryUserId: text('delivery_user_id')
      .notNull()
      .references(() => users.id),
    status: text('status').notNull().default('assigned'), // assigned, picked_up, out_for_delivery, delivered, failed, rto
    deliveryOtpHash: text('delivery_otp_hash'),
    proofOfDeliveryUrl: text('proof_of_delivery_url'),
    failureReason: text('failure_reason'),
    notes: text('notes'),
    pickedUpAt: text('picked_up_at'),
    deliveredAt: text('delivered_at'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    index('idx_deliv_assign_order').on(t.orderId),
    index('idx_deliv_assign_user').on(t.deliveryUserId),
  ]
);

export const cancellationRequests = sqliteTable(
  'cancellation_requests',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    reason: text('reason').notNull(),
    comments: text('comments'),
    status: text('status').notNull().default('requested'), // requested, approved, rejected
    reviewedBy: text('reviewed_by').references(() => users.id),
    reviewNotes: text('review_notes'),
    reviewedAt: text('reviewed_at'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_cancel_req_order').on(t.orderId)]
);

export const returnRequests = sqliteTable(
  'return_requests',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    reason: text('reason').notNull(),
    comments: text('comments'),
    evidenceImages: text('evidence_images'), // JSON array
    status: text('status').notNull().default('requested'), // requested, approved, rejected, pickup_scheduled, picked_up, inspected, completed
    inspectionNotes: text('inspection_notes'),
    inspectionPassed: integer('inspection_passed', { mode: 'boolean' }),
    reviewedBy: text('reviewed_by').references(() => users.id),
    reviewedAt: text('reviewed_at'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_return_req_order').on(t.orderId)]
);

export const returnItems = sqliteTable(
  'return_items',
  {
    id: text('id').primaryKey(),
    returnRequestId: text('return_request_id')
      .notNull()
      .references(() => returnRequests.id, { onDelete: 'cascade' }),
    orderItemId: text('order_item_id')
      .notNull()
      .references(() => orderItems.id),
    quantity: integer('quantity').notNull().default(1),
    conditionNote: text('condition_note'),
  },
  (t) => [index('idx_return_items_req').on(t.returnRequestId)]
);

export const refunds = sqliteTable(
  'refunds',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id),
    returnRequestId: text('return_request_id').references(() => returnRequests.id),
    cancellationRequestId: text('cancellation_request_id').references(() => cancellationRequests.id),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    amount: real('amount').notNull(),
    method: text('method').notNull().default('original_payment'),
    status: text('status').notNull().default('requested'), // requested, under_review, approved, processing, completed, failed, rejected
    gatewayRefundId: text('gateway_refund_id'),
    processedBy: text('processed_by').references(() => users.id),
    notes: text('notes'),
    processedAt: text('processed_at'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_refunds_order').on(t.orderId)]
);

export const exchangeRequests = sqliteTable(
  'exchange_requests',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    originalOrderItemId: text('original_order_item_id')
      .notNull()
      .references(() => orderItems.id),
    requestedProductId: text('requested_product_id')
      .notNull()
      .references(() => products.id),
    requestedVariantId: text('requested_variant_id').references(() => productVariants.id),
    reason: text('reason').notNull(),
    status: text('status').notNull().default('requested'), // requested, approved, rejected, completed
    priceDifference: real('price_difference').notNull().default(0),
    reviewedBy: text('reviewed_by').references(() => users.id),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_exchange_req_order').on(t.orderId)]
);

export const coupons = sqliteTable(
  'coupons',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull(),
    description: text('description'),
    discountType: text('discount_type').notNull().default('percent'), // percent | flat
    discountValue: real('discount_value').notNull(),
    minOrderAmount: real('min_order_amount').notNull().default(0),
    maxDiscountAmount: real('max_discount_amount'),
    usageLimit: integer('usage_limit'),
    usedCount: integer('used_count').notNull().default(0),
    startsAt: text('starts_at'),
    expiresAt: text('expires_at'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_coupons_code').on(t.code)]
);

export const promotions = sqliteTable('promotions', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  badgeText: text('badge_text'),
  discountPercent: real('discount_percent').default(0),
  targetType: text('target_type').default('all'), // all | category | collection
  targetId: text('target_id'),
  startsAt: text('starts_at'),
  expiresAt: text('expires_at'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

export const reviews = sqliteTable(
  'reviews',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    title: text('title'),
    comment: text('comment').notNull(),
    isVerifiedPurchase: integer('is_verified_purchase', { mode: 'boolean' }).notNull().default(false),
    isApproved: integer('is_approved', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_reviews_product').on(t.productId)]
);

export const supportTickets = sqliteTable(
  'support_tickets',
  {
    id: text('id').primaryKey(),
    ticketNumber: text('ticket_number').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    orderId: text('order_id').references(() => orders.id),
    assignedTo: text('assigned_to').references(() => users.id),
    subject: text('subject').notNull(),
    description: text('description').notNull(),
    priority: text('priority').notNull().default('medium'), // low, medium, high, urgent
    status: text('status').notNull().default('open'), // open, in_progress, resolved, closed
    messagesJson: text('messages_json').default('[]'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    uniqueIndex('idx_tickets_number').on(t.ticketNumber),
    index('idx_tickets_user').on(t.userId),
  ]
);
