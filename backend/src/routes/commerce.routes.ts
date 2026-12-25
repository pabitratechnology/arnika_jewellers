import { Router } from 'express';
import crypto from 'crypto';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { and, desc, eq, sql } from 'drizzle-orm';
import { getDb, withTransaction } from '../database/connection';
import {
  addresses,
  cartItems,
  carts,
  coupons,
  inventory,
  inventoryMovements,
  invoices,
  orderItems,
  orders,
  orderStatusHistory,
  payments,
  paymentTransactions,
  products,
  productVariants,
  wishlistItems,
  wishlists,
} from '../database/schema';
import { authenticate } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { calculateJewelleryPrice } from '../utils/pricing';
import { env } from '../config/env';
import { sendNotification } from '../notifications/notificationService';

const router = Router();

function getOrCreateCart(userId: string) {
  const db = getDb();
  let cart = db.select().from(carts).where(eq(carts.userId, userId)).get();
  if (!cart) {
    const id = uuid();
    db.insert(carts).values({ id, userId }).run();
    cart = db.select().from(carts).where(eq(carts.id, id)).get()!;
  }
  return cart;
}

function buildCartSummary(cartId: string, couponCode?: string | null) {
  const db = getDb();
  const rows = db
    .select({
      id: cartItems.id,
      productId: cartItems.productId,
      variantId: cartItems.variantId,
      quantity: cartItems.quantity,
      product: products,
      variant: productVariants,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(eq(cartItems.cartId, cartId))
    .all();

  let subtotal = 0;
  let taxAmount = 0;

  const items = rows.map((r) => {
    const bd = calculateJewelleryPrice(
      r.product,
      r.variant?.weightAdjustmentGrams ?? 0,
      r.variant?.priceAdjustment ?? 0
    );
    subtotal += bd.subtotal * r.quantity;
    taxAmount += bd.taxAmount * r.quantity;
    return {
      id: r.id,
      productId: r.productId,
      variantId: r.variantId,
      quantity: r.quantity,
      name: r.product.name,
      slug: r.product.slug,
      sku: r.variant?.sku || r.product.sku,
      sizeLabel: r.variant?.sizeLabel || null,
      mainImageUrl: r.product.mainImageUrl,
      purity: r.product.purity,
      metalType: r.product.metalType,
      unitSubtotal: bd.subtotal,
      unitTax: bd.taxAmount,
      unitTotal: bd.totalPrice,
      lineTotal: bd.totalPrice * r.quantity,
      priceBreakdown: bd,
    };
  });

  let discountAmount = 0;
  let appliedCoupon: string | null = null;
  if (couponCode) {
    const coupon = db.select().from(coupons).where(and(eq(coupons.code, couponCode), eq(coupons.isActive, true))).get();
    if (coupon && subtotal >= coupon.minOrderAmount) {
      appliedCoupon = coupon.code;
      discountAmount =
        coupon.discountType === 'percent'
          ? Math.round((subtotal * coupon.discountValue) / 100)
          : coupon.discountValue;
      if (coupon.maxDiscountAmount) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
      }
    }
  }

  const shippingCharge = subtotal === 0 || subtotal >= 25000 ? 0 : 499;
  const totalAmount = Math.max(0, subtotal - discountAmount + taxAmount + shippingCharge);

  return { items, subtotal, discountAmount, appliedCoupon, taxAmount, shippingCharge, totalAmount };
}

// Cart endpoints
router.get(
  '/cart',
  authenticate,
  asyncHandler(async (req, res) => {
    const cart = getOrCreateCart(req.user!.id);
    const summary = buildCartSummary(cart.id, cart.couponCode);
    res.json({ success: true, data: { id: cart.id, ...summary } });
  })
);

router.post(
  '/cart/items',
  authenticate,
  asyncHandler(async (req, res) => {
    const { productId, variantId, quantity } = z.object({
      productId: z.string().min(1),
      variantId: z.string().optional(),
      quantity: z.number().int().min(1).max(10).default(1),
    }).parse(req.body);

    const db = getDb();
    const cart = getOrCreateCart(req.user!.id);
    const existing = db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, productId)))
      .get();

    if (existing) {
      db.update(cartItems).set({ quantity: existing.quantity + quantity }).where(eq(cartItems.id, existing.id)).run();
    } else {
      db.insert(cartItems).values({ id: uuid(), cartId: cart.id, productId, variantId: variantId || null, quantity }).run();
    }

    res.json({ success: true, data: buildCartSummary(cart.id, cart.couponCode) });
  })
);

router.patch(
  '/cart/items/:itemId',
  authenticate,
  asyncHandler(async (req, res) => {
    const { quantity } = z.object({ quantity: z.number().int().min(1).max(10) }).parse(req.body);
    const db = getDb();
    const cart = getOrCreateCart(req.user!.id);
    db.update(cartItems).set({ quantity }).where(and(eq(cartItems.id, String(req.params.itemId)), eq(cartItems.cartId, cart.id))).run();
    res.json({ success: true, data: buildCartSummary(cart.id, cart.couponCode) });
  })
);

router.delete(
  '/cart/items/:itemId',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const cart = getOrCreateCart(req.user!.id);
    db.delete(cartItems).where(and(eq(cartItems.id, String(req.params.itemId)), eq(cartItems.cartId, cart.id))).run();
    res.json({ success: true, data: buildCartSummary(cart.id, cart.couponCode) });
  })
);

router.post(
  '/cart/apply-coupon',
  authenticate,
  asyncHandler(async (req, res) => {
    const { code } = z.object({ code: z.string().min(2) }).parse(req.body);
    const db = getDb();
    const coupon = db.select().from(coupons).where(and(eq(coupons.code, code.trim().toUpperCase()), eq(coupons.isActive, true))).get();
    if (!coupon) throw new AppError('Invalid or expired coupon code', 404, 'INVALID_COUPON');

    const cart = getOrCreateCart(req.user!.id);
    db.update(carts).set({ couponCode: coupon.code }).where(eq(carts.id, cart.id)).run();
    const summary = buildCartSummary(cart.id, coupon.code);
    if (!summary.appliedCoupon) {
      throw new AppError(`Minimum order amount ₹${coupon.minOrderAmount} required for this coupon`, 400, 'MIN_ORDER_NOT_MET');
    }
    res.json({ success: true, data: summary });
  })
);

// Wishlist
router.get(
  '/wishlist',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    let wl = db.select().from(wishlists).where(eq(wishlists.userId, req.user!.id)).get();
    if (!wl) {
      const id = uuid();
      db.insert(wishlists).values({ id, userId: req.user!.id }).run();
      wl = { id, userId: req.user!.id, createdAt: new Date().toISOString() };
    }
    const items = db
      .select({ id: wishlistItems.id, product: products })
      .from(wishlistItems)
      .innerJoin(products, eq(wishlistItems.productId, products.id))
      .where(eq(wishlistItems.wishlistId, wl.id))
      .all();

    res.json({ success: true, data: items });
  })
);

router.post(
  '/wishlist/toggle',
  authenticate,
  asyncHandler(async (req, res) => {
    const { productId } = z.object({ productId: z.string().min(1) }).parse(req.body);
    const db = getDb();
    let wl = db.select().from(wishlists).where(eq(wishlists.userId, req.user!.id)).get();
    if (!wl) {
      const id = uuid();
      db.insert(wishlists).values({ id, userId: req.user!.id }).run();
      wl = { id, userId: req.user!.id, createdAt: new Date().toISOString() };
    }
    const existing = db
      .select()
      .from(wishlistItems)
      .where(and(eq(wishlistItems.wishlistId, wl.id), eq(wishlistItems.productId, productId)))
      .get();

    if (existing) {
      db.delete(wishlistItems).where(eq(wishlistItems.id, existing.id)).run();
      return res.json({ success: true, data: { wished: false } });
    }
    db.insert(wishlistItems).values({ id: uuid(), wishlistId: wl.id, productId }).run();
    res.json({ success: true, data: { wished: true } });
  })
);

// Addresses
router.get(
  '/addresses',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const list = db.select().from(addresses).where(eq(addresses.userId, req.user!.id)).all();
    res.json({ success: true, data: list });
  })
);

router.post(
  '/addresses',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = z.object({
      label: z.string().default('Home'),
      recipientName: z.string().min(2),
      phone: z.string().min(10),
      addressLine1: z.string().min(4),
      addressLine2: z.string().optional(),
      landmark: z.string().optional(),
      city: z.string().min(2),
      state: z.string().min(2),
      postalCode: z.string().min(5).max(10),
      country: z.string().default('India'),
      isDefault: z.boolean().default(false),
    }).parse(req.body);

    const db = getDb();
    const id = uuid();
    withTransaction((tx) => {
      if (data.isDefault) {
        tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, req.user!.id)).run();
      }
      tx.insert(addresses).values({ id, userId: req.user!.id, ...data }).run();
    });
    res.status(201).json({ success: true, data: { id, ...data } });
  })
);

router.patch(
  '/addresses/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = z.object({
      label: z.string().optional(),
      recipientName: z.string().min(2).optional(),
      phone: z.string().min(10).optional(),
      addressLine1: z.string().min(4).optional(),
      addressLine2: z.string().optional(),
      city: z.string().min(2).optional(),
      state: z.string().min(2).optional(),
      postalCode: z.string().min(5).max(10).optional(),
      isDefault: z.boolean().optional(),
    }).parse(req.body);

    const db = getDb();
    const id = String(req.params.id);
    const existing = db.select().from(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, req.user!.id))).get();
    if (!existing) throw new AppError('Address not found', 404);

    withTransaction((tx) => {
      if (data.isDefault) {
        tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, req.user!.id)).run();
      }
      tx.update(addresses).set(data).where(eq(addresses.id, id)).run();
    });
    res.json({ success: true, message: 'Address updated' });
  })
);

router.delete(
  '/addresses/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = String(req.params.id);
    db.delete(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, req.user!.id))).run();
    res.json({ success: true, message: 'Address deleted' });
  })
);

// PIN Code Delivery Checker
router.get(
  '/shipping/check-pincode/:pincode',
  asyncHandler(async (req, res) => {
    const pin = String(req.params.pincode).trim();
    if (!/^\d{6}$/.test(pin)) {
      throw new AppError('Please enter a valid 6-digit Indian PIN code', 400);
    }
    const metroPrefixes = ['400', '110', '560', '500', '600', '700', '411'];
    const isMetro = metroPrefixes.some((p) => pin.startsWith(p));
    res.json({
      success: true,
      data: {
        serviceable: true,
        insuredExpress: true,
        codEligible: true,
        estimatedDays: isMetro ? '2–3 Business Days' : '4–5 Business Days',
        message: isMetro
          ? 'Eligible for Complimentary Armoured Express Delivery'
          : 'Eligible for Insured Express Courier Delivery',
      },
    });
  })
);

// Transactional Checkout & Order Creation
router.post(
  '/checkout/orders',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = z.object({
      addressId: z.string().optional(),
      shippingAddress: z.object({
        recipientName: z.string().min(2),
        phone: z.string().min(10),
        addressLine1: z.string().min(4),
        city: z.string().min(2),
        state: z.string().min(2),
        postalCode: z.string().min(5),
      }).optional(),
      paymentMethod: z.enum(['razorpay', 'cashfree', 'upi', 'card', 'netbanking', 'cod']).default('razorpay'),
      fulfillmentType: z.enum(['delivery', 'click_and_collect']).default('delivery'),
      storeId: z.string().optional(),
      gstin: z.string().optional(),
      customerNotes: z.string().optional(),
    }).parse(req.body);

    const db = getDb();
    const cart = getOrCreateCart(req.user!.id);
    const summary = buildCartSummary(cart.id, cart.couponCode);

    if (summary.items.length === 0) {
      throw new AppError('Your shopping bag is empty', 400, 'EMPTY_CART');
    }

    let shippingAddress = data.shippingAddress;
    if (!shippingAddress && data.addressId) {
      const addr = db
        .select()
        .from(addresses)
        .where(and(eq(addresses.id, data.addressId), eq(addresses.userId, req.user!.id)))
        .get();
      if (!addr) throw new AppError('Selected address not found', 404);
      shippingAddress = {
        recipientName: addr.recipientName,
        phone: addr.phone,
        addressLine1: addr.addressLine1,
        city: addr.city,
        state: addr.state,
        postalCode: addr.postalCode,
      };
    }

    if (!shippingAddress && data.fulfillmentType === 'delivery') {
      throw new AppError('Shipping address is required', 400);
    }

    if (data.paymentMethod === 'cod' && summary.totalAmount > 50000) {
      throw new AppError('Cash on Delivery is available only for orders up to ₹50,000', 400, 'COD_LIMIT_EXCEEDED');
    }

    const orderId = uuid();
    const orderNumber = `ARN-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const isCod = data.paymentMethod === 'cod';
    const initialStatus = isCod ? 'confirmed' : 'payment_pending';

    withTransaction((tx) => {
      // Reserve stock atomically to prevent overselling
      for (const item of summary.items) {
        const invRows = tx
          .select()
          .from(inventory)
          .where(eq(inventory.productId, item.productId))
          .all();

        const targetInv = invRows.find((r) => r.quantityAvailable >= item.quantity);
        if (!targetInv) {
          throw new AppError(`Insufficient stock for ${item.name}`, 409, 'OUT_OF_STOCK');
        }

        tx.update(inventory)
          .set({
            quantityAvailable: targetInv.quantityAvailable - item.quantity,
            quantityReserved: targetInv.quantityReserved + item.quantity,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(inventory.id, targetInv.id))
          .run();

        tx.insert(inventoryMovements)
          .values({
            id: uuid(),
            inventoryId: targetInv.id,
            productId: item.productId,
            movementType: 'reserve',
            quantity: item.quantity,
            referenceType: 'order',
            referenceId: orderId,
            performedBy: req.user!.id,
            notes: `Reserved for order ${orderNumber}`,
          })
          .run();
      }

      tx.insert(orders)
        .values({
          id: orderId,
          orderNumber,
          userId: req.user!.id,
          storeId: data.storeId || null,
          fulfillmentType: data.fulfillmentType,
          status: initialStatus,
          paymentStatus: isCod ? 'pending' : 'pending',
          paymentMethod: data.paymentMethod,
          subtotal: summary.subtotal,
          discountAmount: summary.discountAmount,
          couponCode: summary.appliedCoupon,
          taxAmount: summary.taxAmount,
          shippingCharge: summary.shippingCharge,
          totalAmount: summary.totalAmount,
          shippingAddressSnapshot: JSON.stringify(shippingAddress || { pickupStoreId: data.storeId }),
          gstin: data.gstin || null,
          customerNotes: data.customerNotes || null,
        })
        .run();

      for (const item of summary.items) {
        tx.insert(orderItems)
          .values({
            id: uuid(),
            orderId,
            productId: item.productId,
            variantId: item.variantId,
            productName: item.name,
            sku: item.sku,
            quantity: item.quantity,
            unitPrice: item.unitSubtotal,
            taxAmount: item.unitTax * item.quantity,
            totalPrice: item.lineTotal,
            appliedRateSnapshot: JSON.stringify(item.priceBreakdown),
          })
          .run();
      }

      tx.insert(orderStatusHistory)
        .values({
          id: uuid(),
          orderId,
          fromStatus: null,
          toStatus: initialStatus,
          comment: isCod ? 'COD order confirmed' : 'Awaiting payment verification',
          changedBy: req.user!.id,
        })
        .run();

      tx.insert(payments)
        .values({
          id: uuid(),
          orderId,
          gateway: data.paymentMethod === 'cashfree' ? 'cashfree' : isCod ? 'cod' : 'razorpay',
          gatewayOrderId: `gw_ord_${orderNumber}`,
          amount: summary.totalAmount,
          status: 'pending',
        })
        .run();

      tx.insert(invoices)
        .values({
          id: uuid(),
          invoiceNumber: `INV-${orderNumber}`,
          orderId,
          subtotal: summary.subtotal - summary.discountAmount,
          cgst: Math.round((summary.taxAmount / 2) * 100) / 100,
          sgst: Math.round((summary.taxAmount / 2) * 100) / 100,
          igst: 0,
          totalAmount: summary.totalAmount,
        })
        .run();

      if (summary.appliedCoupon) {
        tx.update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(eq(coupons.code, summary.appliedCoupon))
          .run();
      }

      // Clear cart
      tx.delete(cartItems).where(eq(cartItems.cartId, cart.id)).run();
      tx.update(carts).set({ couponCode: null }).where(eq(carts.id, cart.id)).run();
    });

    await sendNotification({
      userId: req.user!.id,
      email: req.user!.email,
      event: 'order_placed',
      title: `Order ${orderNumber} Placed`,
      message: `Thank you for shopping with Arnika. Your order ${orderNumber} of ₹${summary.totalAmount.toLocaleString('en-IN')} has been received.`,
      variables: { orderNumber, customerName: req.user!.fullName, totalAmount: summary.totalAmount },
    });

    const createdOrder = db.select().from(orders).where(eq(orders.id, orderId)).get();
    res.status(201).json({ success: true, data: createdOrder });
  })
);

// Idempotent Payment Verification & Signed Webhook
router.post(
  '/payments/verify',
  authenticate,
  asyncHandler(async (req, res) => {
    const { orderId, gatewayTransactionId } = z.object({
      orderId: z.string().min(1),
      gatewayTransactionId: z.string().min(3),
    }).parse(req.body);

    const db = getDb();
    const order = db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, req.user!.id))).get();
    if (!order) throw new AppError('Order not found', 404);

    const payment = db.select().from(payments).where(eq(payments.orderId, order.id)).get();
    if (!payment) throw new AppError('Payment record not found', 404);

    // Idempotency check
    const existingTx = db
      .select()
      .from(paymentTransactions)
      .where(and(eq(paymentTransactions.gatewayTransactionId, gatewayTransactionId), eq(paymentTransactions.eventType, 'payment.captured')))
      .get();

    if (existingTx) {
      return res.json({ success: true, message: 'Payment already verified (idempotent)', data: order });
    }

    withTransaction((tx) => {
      tx.insert(paymentTransactions)
        .values({
          id: uuid(),
          paymentId: payment.id,
          gatewayTransactionId,
          eventType: 'payment.captured',
          amount: payment.amount,
          status: 'captured',
          rawPayload: JSON.stringify(req.body),
        })
        .run();

      tx.update(payments).set({ status: 'captured', updatedAt: new Date().toISOString() }).where(eq(payments.id, payment.id)).run();
      tx.update(orders).set({ paymentStatus: 'captured', status: 'confirmed', updatedAt: new Date().toISOString() }).where(eq(orders.id, order.id)).run();
      tx.insert(orderStatusHistory)
        .values({
          id: uuid(),
          orderId: order.id,
          fromStatus: order.status,
          toStatus: 'confirmed',
          comment: `Payment captured (${gatewayTransactionId})`,
          changedBy: req.user!.id,
        })
        .run();
    });

    res.json({ success: true, message: 'Payment verified and order confirmed', data: { orderId: order.id, status: 'confirmed' } });
  })
);

router.post(
  '/payments/webhook/:gateway',
  asyncHandler(async (req, res) => {
    const gateway = req.params.gateway;
    const signature = String(req.headers['x-razorpay-signature'] || req.headers['x-webhook-signature'] || '');
    const secret = gateway === 'cashfree' ? env.CASHFREE_WEBHOOK_SECRET : env.RAZORPAY_WEBHOOK_SECRET;

    const expected = crypto.createHmac('sha256', secret).update(JSON.stringify(req.body)).digest('hex');
    if (!signature || signature !== expected) {
      throw new AppError('Invalid webhook signature', 401, 'INVALID_SIGNATURE');
    }

    const { gatewayOrderId, gatewayTransactionId, eventType = 'payment.captured', amount } = req.body;
    const db = getDb();
    const payment = db.select().from(payments).where(eq(payments.gatewayOrderId, gatewayOrderId)).get();
    if (!payment) {
      return res.json({ success: true, message: 'Ignored unknown order' });
    }

    const existing = db
      .select()
      .from(paymentTransactions)
      .where(and(eq(paymentTransactions.gatewayTransactionId, gatewayTransactionId), eq(paymentTransactions.eventType, eventType)))
      .get();

    if (existing) {
      return res.json({ success: true, message: 'Duplicate webhook ignored' });
    }

    withTransaction((tx) => {
      tx.insert(paymentTransactions)
        .values({
          id: uuid(),
          paymentId: payment.id,
          gatewayTransactionId,
          eventType,
          amount: amount || payment.amount,
          status: 'captured',
          rawPayload: JSON.stringify(req.body),
        })
        .run();

      tx.update(payments).set({ status: 'captured' }).where(eq(payments.id, payment.id)).run();
      tx.update(orders).set({ paymentStatus: 'captured', status: 'confirmed' }).where(eq(orders.id, payment.orderId)).run();
    });

    res.json({ success: true });
  })
);

export default router;
