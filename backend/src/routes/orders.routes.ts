import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { getDb, withTransaction } from '../database/connection';
import {
  cancellationRequests,
  exchangeRequests,
  inventory,
  inventoryMovements,
  invoices,
  orderItems,
  orders,
  orderStatusHistory,
  products,
  refunds,
  returnItems,
  returnRequests,
  shipments,
  users,
} from '../database/schema';
import { authenticate, requirePermissions } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { recordAuditLog } from '../utils/audit';
import { sendNotification } from '../notifications/notificationService';
import { saveOptimizedImage, upload } from '../middleware/upload';

const router = Router();

export const ORDER_STATUSES = [
  'pending',
  'payment_pending',
  'payment_confirmed',
  'confirmed',
  'processing',
  'awaiting_stock',
  'ready_for_packing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancellation_requested',
  'cancelled',
  'return_requested',
  'return_approved',
  'return_picked_up',
  'returned',
  'refund_processing',
  'refunded',
  'exchange_requested',
  'exchange_completed',
] as const;

// Customer: My Orders
router.get(
  '/my-orders',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const list = db.select().from(orders).where(eq(orders.userId, req.user!.id)).orderBy(desc(orders.createdAt)).all();
    const enriched = list.map((o) => ({
      ...o,
      items: db.select().from(orderItems).where(eq(orderItems.orderId, o.id)).all(),
    }));
    res.json({ success: true, data: enriched });
  })
);

// Order detail (customer own order OR staff with orders.view)
router.get(
  '/orders/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const order = db.select().from(orders).where(eq(orders.id, String(req.params.id))).get();
    if (!order) throw new AppError('Order not found', 404);

    const isStaff = req.user!.roles.some((r) =>
      ['super_admin', 'admin', 'store_manager', 'employee', 'warehouse_manager', 'delivery'].includes(r)
    );
    if (!isStaff && order.userId !== req.user!.id) {
      throw new AppError('Access denied', 403, 'FORBIDDEN');
    }

    if (req.user!.roles.includes('store_manager') && !req.user!.roles.includes('super_admin') && !req.user!.roles.includes('admin')) {
      if (order.storeId && req.user!.storeIds.length > 0 && !req.user!.storeIds.includes(order.storeId)) {
        throw new AppError('Order belongs to another store', 403, 'FORBIDDEN');
      }
    }

    const items = db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).all();
    const history = db.select().from(orderStatusHistory).where(eq(orderStatusHistory.orderId, order.id)).all();
    const invoice = db.select().from(invoices).where(eq(invoices.orderId, order.id)).get();
    const shipment = db.select().from(shipments).where(eq(shipments.orderId, order.id)).get();
    const customer = db
      .select({ id: users.id, fullName: users.fullName, email: users.email, phone: users.phone })
      .from(users)
      .where(eq(users.id, order.userId))
      .get();

    res.json({ success: true, data: { ...order, items, history, invoice, shipment, customer } });
  })
);

// Staff: List all orders (store_manager scoped to their stores)
router.get(
  '/orders',
  authenticate,
  requirePermissions('orders.view'),
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { status, storeId } = req.query as Record<string, string>;
    let list = db.select().from(orders).orderBy(desc(orders.createdAt)).all();

    if (req.user!.roles.includes('store_manager') && !req.user!.roles.includes('super_admin') && !req.user!.roles.includes('admin')) {
      list = list.filter((o) => !o.storeId || req.user!.storeIds.includes(o.storeId));
    } else if (storeId) {
      list = list.filter((o) => o.storeId === storeId);
    }

    if (status) list = list.filter((o) => o.status === status);

    const enriched = list.map((o) => {
      const cust = db.select({ fullName: users.fullName, email: users.email }).from(users).where(eq(users.id, o.userId)).get();
      const items = db.select().from(orderItems).where(eq(orderItems.orderId, o.id)).all();
      return { ...o, customerName: cust?.fullName || 'Guest', customerEmail: cust?.email, items };
    });

    res.json({ success: true, data: enriched });
  })
);

// Staff: Update Order Status
router.patch(
  '/orders/:id/status',
  authenticate,
  requirePermissions('orders.manage'),
  asyncHandler(async (req, res) => {
    const { status, comment, trackingNumber, carrierName, assignedEmployeeId } = z.object({
      status: z.enum(ORDER_STATUSES),
      comment: z.string().optional(),
      trackingNumber: z.string().optional(),
      carrierName: z.string().optional(),
      assignedEmployeeId: z.string().optional(),
    }).parse(req.body);

    const db = getDb();
    const order = db.select().from(orders).where(eq(orders.id, String(req.params.id))).get();
    if (!order) throw new AppError('Order not found', 404);

    withTransaction((tx) => {
      tx.update(orders)
        .set({
          status,
          ...(trackingNumber ? { trackingNumber } : {}),
          ...(carrierName ? { carrierName } : {}),
          ...(assignedEmployeeId ? { assignedEmployeeId } : {}),
          ...(status === 'delivered' ? { deliveredAt: new Date().toISOString() } : {}),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(orders.id, order.id))
        .run();

      tx.insert(orderStatusHistory)
        .values({
          id: uuid(),
          orderId: order.id,
          fromStatus: order.status,
          toStatus: status,
          comment: comment || `Status updated to ${status}`,
          changedBy: req.user!.id,
        })
        .run();

      if (status === 'shipped' && trackingNumber) {
        tx.insert(shipments)
          .values({
            id: uuid(),
            orderId: order.id,
            trackingNumber,
            carrier: carrierName || 'Arnika Insured Express',
            status: 'in_transit',
            shippedAt: new Date().toISOString(),
          })
          .run();
      }
    });

    const customer = db.select().from(users).where(eq(users.id, order.userId)).get();
    if (customer) {
      await sendNotification({
        userId: customer.id,
        email: customer.email,
        event: `order_${status}`,
        title: `Order ${order.orderNumber} Update`,
        message: `Your order ${order.orderNumber} status is now: ${status.replace(/_/g, ' ')}.`,
      });
    }

    recordAuditLog({
      userId: req.user!.id,
      action: 'UPDATE_ORDER_STATUS',
      entityType: 'order',
      entityId: order.id,
      oldValues: { status: order.status },
      newValues: { status },
    });

    res.json({ success: true, message: 'Order status updated' });
  })
);

// Customer: Request Cancellation (NEVER auto-refunds)
router.post(
  '/orders/:id/cancel-request',
  authenticate,
  asyncHandler(async (req, res) => {
    const { reason, comments } = z.object({
      reason: z.string().min(3),
      comments: z.string().optional(),
    }).parse(req.body);

    const db = getDb();
    const order = db.select().from(orders).where(and(eq(orders.id, String(req.params.id)), eq(orders.userId, req.user!.id))).get();
    if (!order) throw new AppError('Order not found', 404);

    const nonCancellable = ['shipped', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'];
    if (nonCancellable.includes(order.status)) {
      throw new AppError(`Order cannot be cancelled once ${order.status.replace(/_/g, ' ')}`, 400, 'CANCELLATION_NOT_ALLOWED');
    }

    const reqId = uuid();
    withTransaction((tx) => {
      tx.insert(cancellationRequests)
        .values({ id: reqId, orderId: order.id, userId: req.user!.id, reason, comments, status: 'requested' })
        .run();

      tx.update(orders).set({ status: 'cancellation_requested', updatedAt: new Date().toISOString() }).where(eq(orders.id, order.id)).run();
      tx.insert(orderStatusHistory)
        .values({
          id: uuid(),
          orderId: order.id,
          fromStatus: order.status,
          toStatus: 'cancellation_requested',
          comment: `Cancellation requested: ${reason}`,
          changedBy: req.user!.id,
        })
        .run();
    });

    res.status(201).json({ success: true, data: { id: reqId, status: 'requested' } });
  })
);

// Admin: List & Review Cancellation Requests
router.get(
  '/cancellations',
  authenticate,
  requirePermissions('cancellations.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const list = db.select().from(cancellationRequests).orderBy(desc(cancellationRequests.createdAt)).all();
    res.json({ success: true, data: list });
  })
);

router.patch(
  '/cancellations/:id/review',
  authenticate,
  requirePermissions('cancellations.manage'),
  asyncHandler(async (req, res) => {
    const { decision, reviewNotes } = z.object({
      decision: z.enum(['approved', 'rejected']),
      reviewNotes: z.string().optional(),
    }).parse(req.body);

    const db = getDb();
    const cancelReq = db.select().from(cancellationRequests).where(eq(cancellationRequests.id, String(req.params.id))).get();
    if (!cancelReq) throw new AppError('Cancellation request not found', 404);

    const order = db.select().from(orders).where(eq(orders.id, cancelReq.orderId)).get()!;

    withTransaction((tx) => {
      tx.update(cancellationRequests)
        .set({ status: decision, reviewedBy: req.user!.id, reviewNotes, reviewedAt: new Date().toISOString() })
        .where(eq(cancellationRequests.id, cancelReq.id))
        .run();

      if (decision === 'approved') {
        tx.update(orders).set({ status: 'cancelled', updatedAt: new Date().toISOString() }).where(eq(orders.id, order.id)).run();
        tx.insert(orderStatusHistory)
          .values({ id: uuid(), orderId: order.id, fromStatus: order.status, toStatus: 'cancelled', comment: reviewNotes || 'Cancellation approved', changedBy: req.user!.id })
          .run();

        // Release reserved inventory
        const items = tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).all();
        for (const item of items) {
          const inv = tx.select().from(inventory).where(eq(inventory.productId, item.productId)).get();
          if (inv) {
            tx.update(inventory)
              .set({
                quantityAvailable: inv.quantityAvailable + item.quantity,
                quantityReserved: Math.max(0, inv.quantityReserved - item.quantity),
              })
              .where(eq(inventory.id, inv.id))
              .run();
            tx.insert(inventoryMovements)
              .values({ id: uuid(), inventoryId: inv.id, productId: item.productId, movementType: 'release', quantity: item.quantity, referenceType: 'cancellation', referenceId: cancelReq.id, performedBy: req.user!.id })
              .run();
          }
        }

        // Create refund request if payment was captured (Admin still processes/approves refund)
        if (order.paymentStatus === 'captured') {
          tx.insert(refunds)
            .values({
              id: uuid(),
              orderId: order.id,
              cancellationRequestId: cancelReq.id,
              userId: order.userId,
              amount: order.totalAmount,
              status: 'under_review',
            })
            .run();
        }
      } else {
        tx.update(orders).set({ status: 'confirmed', updatedAt: new Date().toISOString() }).where(eq(orders.id, order.id)).run();
      }
    });

    res.json({ success: true, message: `Cancellation ${decision}` });
  })
);

// Customer: Request Return
router.post(
  '/orders/:id/return-request',
  authenticate,
  asyncHandler(async (req, res) => {
    const { reason, comments, evidenceImages, itemIds } = z.object({
      reason: z.string().min(3),
      comments: z.string().optional(),
      evidenceImages: z.array(z.string()).optional(),
      itemIds: z.array(z.string()).optional(),
    }).parse(req.body);

    const db = getDb();
    const order = db.select().from(orders).where(and(eq(orders.id, String(req.params.id)), eq(orders.userId, req.user!.id))).get();
    if (!order) throw new AppError('Order not found', 404);
    if (order.status !== 'delivered') {
      throw new AppError('Returns can only be requested for delivered orders', 400);
    }

    const items = db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).all();
    const targetItems = itemIds?.length ? items.filter((i) => itemIds.includes(i.id)) : items;

    // Check product return eligibility
    const prodIds = targetItems.map((i) => i.productId);
    const prods = db.select().from(products).where(inArray(products.id, prodIds)).all();
    const nonReturnable = prods.find((p) => !p.isReturnable);
    if (nonReturnable) {
      throw new AppError(`${nonReturnable.name} is marked non-returnable per jewellery policy`, 400, 'NON_RETURNABLE');
    }

    const retId = uuid();
    withTransaction((tx) => {
      tx.insert(returnRequests)
        .values({
          id: retId,
          orderId: order.id,
          userId: req.user!.id,
          reason,
          comments,
          evidenceImages: evidenceImages ? JSON.stringify(evidenceImages) : '[]',
          status: 'requested',
        })
        .run();

      for (const it of targetItems) {
        tx.insert(returnItems).values({ id: uuid(), returnRequestId: retId, orderItemId: it.id, quantity: it.quantity }).run();
      }

      tx.update(orders).set({ status: 'return_requested', updatedAt: new Date().toISOString() }).where(eq(orders.id, order.id)).run();
      tx.insert(orderStatusHistory)
        .values({ id: uuid(), orderId: order.id, fromStatus: order.status, toStatus: 'return_requested', comment: `Return requested: ${reason}`, changedBy: req.user!.id })
        .run();
    });

    res.status(201).json({ success: true, data: { id: retId, status: 'requested' } });
  })
);

router.post(
  '/returns/upload-evidence',
  authenticate,
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError('Image is required', 400);
    const url = await saveOptimizedImage(req.file.buffer, 'returns', 1000);
    res.json({ success: true, data: { url } });
  })
);

// Customer: My Returns & Cancellations & Refunds
router.get(
  '/my-returns',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const returnsList = db.select().from(returnRequests).where(eq(returnRequests.userId, req.user!.id)).orderBy(desc(returnRequests.createdAt)).all();
    const cancelsList = db.select().from(cancellationRequests).where(eq(cancellationRequests.userId, req.user!.id)).orderBy(desc(cancellationRequests.createdAt)).all();
    const refundsList = db.select().from(refunds).where(eq(refunds.userId, req.user!.id)).orderBy(desc(refunds.createdAt)).all();
    res.json({ success: true, data: { returns: returnsList, cancellations: cancelsList, refunds: refundsList } });
  })
);

// Admin: Manage Returns & Inspection
router.get(
  '/returns',
  authenticate,
  requirePermissions('returns.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const list = db.select().from(returnRequests).orderBy(desc(returnRequests.createdAt)).all();
    res.json({ success: true, data: list });
  })
);

router.patch(
  '/returns/:id/inspect',
  authenticate,
  requirePermissions('returns.manage'),
  asyncHandler(async (req, res) => {
    const { status, inspectionPassed, inspectionNotes } = z.object({
      status: z.enum(['approved', 'rejected', 'pickup_scheduled', 'picked_up', 'inspected', 'completed']),
      inspectionPassed: z.boolean().optional(),
      inspectionNotes: z.string().optional(),
    }).parse(req.body);

    const db = getDb();
    const ret = db.select().from(returnRequests).where(eq(returnRequests.id, String(req.params.id))).get();
    if (!ret) throw new AppError('Return request not found', 404);
    const order = db.select().from(orders).where(eq(orders.id, ret.orderId)).get()!;

    withTransaction((tx) => {
      tx.update(returnRequests)
        .set({
          status,
          ...(inspectionPassed !== undefined ? { inspectionPassed } : {}),
          ...(inspectionNotes ? { inspectionNotes } : {}),
          reviewedBy: req.user!.id,
          reviewedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(returnRequests.id, ret.id))
        .run();

      if (status === 'inspected' && inspectionPassed) {
        // Restock returned items
        const rItems = tx.select().from(returnItems).where(eq(returnItems.returnRequestId, ret.id)).all();
        for (const ri of rItems) {
          const oi = tx.select().from(orderItems).where(eq(orderItems.id, ri.orderItemId)).get();
          if (oi) {
            const inv = tx.select().from(inventory).where(eq(inventory.productId, oi.productId)).get();
            if (inv) {
              tx.update(inventory).set({ quantityAvailable: inv.quantityAvailable + ri.quantity }).where(eq(inventory.id, inv.id)).run();
              tx.insert(inventoryMovements)
                .values({ id: uuid(), inventoryId: inv.id, productId: oi.productId, movementType: 'return_restock', quantity: ri.quantity, referenceType: 'return', referenceId: ret.id, performedBy: req.user!.id })
                .run();
            }
          }
        }
        tx.insert(refunds)
          .values({ id: uuid(), orderId: order.id, returnRequestId: ret.id, userId: order.userId, amount: order.totalAmount, status: 'approved' })
          .run();
        tx.update(orders).set({ status: 'returned' }).where(eq(orders.id, order.id)).run();
      }
    });

    res.json({ success: true, message: 'Return updated' });
  })
);

// Refunds Management
router.get(
  '/refunds',
  authenticate,
  requirePermissions('refunds.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const list = db.select().from(refunds).orderBy(desc(refunds.createdAt)).all();
    res.json({ success: true, data: list });
  })
);

router.patch(
  '/refunds/:id/process',
  authenticate,
  requirePermissions('refunds.manage'),
  asyncHandler(async (req, res) => {
    const { status, notes } = z.object({
      status: z.enum(['under_review', 'approved', 'processing', 'completed', 'failed', 'rejected']),
      notes: z.string().optional(),
    }).parse(req.body);

    const db = getDb();
    const refund = db.select().from(refunds).where(eq(refunds.id, String(req.params.id))).get();
    if (!refund) throw new AppError('Refund not found', 404);

    withTransaction((tx) => {
      tx.update(refunds)
        .set({
          status,
          notes,
          processedBy: req.user!.id,
          ...(status === 'completed' ? { processedAt: new Date().toISOString(), gatewayRefundId: `rfnd_${Date.now()}` } : {}),
        })
        .where(eq(refunds.id, refund.id))
        .run();

      if (status === 'completed') {
        tx.update(orders).set({ status: 'refunded', paymentStatus: 'refunded' }).where(eq(orders.id, refund.orderId)).run();
      }
    });

    res.json({ success: true, message: `Refund marked as ${status}` });
  })
);

// Exchange Request
router.post(
  '/orders/:id/exchange-request',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = z.object({
      originalOrderItemId: z.string().min(1),
      requestedProductId: z.string().min(1),
      requestedVariantId: z.string().optional(),
      reason: z.string().min(3),
    }).parse(req.body);

    const db = getDb();
    const order = db.select().from(orders).where(and(eq(orders.id, String(req.params.id)), eq(orders.userId, req.user!.id))).get();
    if (!order) throw new AppError('Order not found', 404);

    const id = uuid();
    db.insert(exchangeRequests).values({ id, orderId: order.id, userId: req.user!.id, ...data }).run();
    db.update(orders).set({ status: 'exchange_requested' }).where(eq(orders.id, order.id)).run();
    res.status(201).json({ success: true, data: { id } });
  })
);

export default router;
