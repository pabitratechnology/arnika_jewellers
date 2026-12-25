import { Router } from 'express';
import crypto from 'crypto';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { and, desc, eq } from 'drizzle-orm';
import { getDb, withTransaction } from '../database/connection';
import {
  addresses,
  attendance,
  customerProfiles,
  deliveryAssignments,
  employeeTasks,
  orders,
  orderStatusHistory,
  storeEmployees,
  storeExpenses,
  stores,
  supportTickets,
  users,
} from '../database/schema';
import { authenticate, requirePermissions, requireRoles } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';

const router = Router();

// Stores (Public store locator)
router.get(
  '/stores',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    res.json({ success: true, data: db.select().from(stores).where(eq(stores.isActive, true)).all() });
  })
);

// Store Manager: Store Expenses & Daily Closing
router.get(
  '/store-expenses',
  authenticate,
  requireRoles('super_admin', 'admin', 'store_manager'),
  asyncHandler(async (req, res) => {
    const db = getDb();
    let list = db.select().from(storeExpenses).orderBy(desc(storeExpenses.expenseDate)).all();
    if (!req.user!.roles.includes('super_admin') && !req.user!.roles.includes('admin')) {
      list = list.filter((e) => req.user!.storeIds.includes(e.storeId));
    }
    res.json({ success: true, data: list });
  })
);

router.post(
  '/store-expenses',
  authenticate,
  requireRoles('super_admin', 'admin', 'store_manager'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      storeId: z.string().min(1),
      category: z.string().min(2),
      amount: z.number().positive(),
      description: z.string().optional(),
      expenseDate: z.string().default(() => new Date().toISOString().slice(0, 10)),
    }).parse(req.body);
    const db = getDb();
    const id = uuid();
    db.insert(storeExpenses).values({ id, ...data, recordedBy: req.user!.id }).run();
    res.status(201).json({ success: true, data: { id, ...data } });
  })
);

// Employee: Attendance & Tasks
router.get(
  '/employee/attendance',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const list = db.select().from(attendance).where(eq(attendance.userId, req.user!.id)).orderBy(desc(attendance.date)).limit(30).all();
    res.json({ success: true, data: list });
  })
);

router.post(
  '/employee/attendance/check-in',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    const existing = db.select().from(attendance).where(and(eq(attendance.userId, req.user!.id), eq(attendance.date, today))).get();
    if (existing) {
      return res.json({ success: true, data: existing, message: 'Already checked in today' });
    }
    const id = uuid();
    db.insert(attendance).values({
      id,
      userId: req.user!.id,
      storeId: req.user!.storeIds[0] || null,
      date: today,
      checkInAt: new Date().toISOString(),
      status: 'present',
    }).run();
    res.status(201).json({ success: true, message: 'Checked in for today' });
  })
);

router.post(
  '/employee/attendance/check-out',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    db.update(attendance)
      .set({ checkOutAt: new Date().toISOString() })
      .where(and(eq(attendance.userId, req.user!.id), eq(attendance.date, today)))
      .run();
    res.json({ success: true, message: 'Checked out' });
  })
);

router.get(
  '/employee/tasks',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const isManager = req.user!.roles.some((r) => ['super_admin', 'admin', 'store_manager'].includes(r));
    const list = isManager
      ? db.select().from(employeeTasks).orderBy(desc(employeeTasks.createdAt)).all()
      : db.select().from(employeeTasks).where(eq(employeeTasks.assignedTo, req.user!.id)).orderBy(desc(employeeTasks.createdAt)).all();
    res.json({ success: true, data: list });
  })
);

router.post(
  '/employee/tasks',
  authenticate,
  requirePermissions('employees.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      assignedTo: z.string().min(1),
      title: z.string().min(2),
      description: z.string().optional(),
      priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
      dueDate: z.string().optional(),
    }).parse(req.body);
    const db = getDb();
    const id = uuid();
    db.insert(employeeTasks).values({ id, ...data, assignedBy: req.user!.id }).run();
    res.status(201).json({ success: true, data: { id, ...data } });
  })
);

router.patch(
  '/employee/tasks/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const { status } = z.object({ status: z.enum(['pending', 'in_progress', 'completed']) }).parse(req.body);
    const db = getDb();
    db.update(employeeTasks)
      .set({ status, ...(status === 'completed' ? { completedAt: new Date().toISOString() } : {}) })
      .where(eq(employeeTasks.id, String(req.params.id)))
      .run();
    res.json({ success: true, message: 'Task updated' });
  })
);

// Delivery Panel
router.get(
  '/delivery/assignments',
  authenticate,
  requirePermissions('delivery.manage'),
  asyncHandler(async (req, res) => {
    const db = getDb();
    const isAdmin = req.user!.roles.some((r) => ['super_admin', 'admin'].includes(r));
    const list = isAdmin
      ? db.select().from(deliveryAssignments).orderBy(desc(deliveryAssignments.createdAt)).all()
      : db.select().from(deliveryAssignments).where(eq(deliveryAssignments.deliveryUserId, req.user!.id)).orderBy(desc(deliveryAssignments.createdAt)).all();

    const enriched = list.map((d) => {
      const order = db.select().from(orders).where(eq(orders.id, d.orderId)).get();
      return { ...d, order };
    });
    res.json({ success: true, data: enriched });
  })
);

router.post(
  '/delivery/assign',
  authenticate,
  requirePermissions('orders.manage'),
  asyncHandler(async (req, res) => {
    const { orderId, deliveryUserId } = z.object({ orderId: z.string(), deliveryUserId: z.string() }).parse(req.body);
    const db = getDb();
    const otp = String(Math.floor(1000 + Math.random() * 9000));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const id = uuid();
    db.insert(deliveryAssignments).values({ id, orderId, deliveryUserId, deliveryOtpHash: otpHash, status: 'assigned' }).run();
    res.status(201).json({ success: true, data: { id, devDeliveryOtp: otp } });
  })
);

router.patch(
  '/delivery/assignments/:id/status',
  authenticate,
  requirePermissions('delivery.manage'),
  asyncHandler(async (req, res) => {
    const { status, otp, failureReason, notes } = z.object({
      status: z.enum(['picked_up', 'out_for_delivery', 'delivered', 'failed', 'rto']),
      otp: z.string().optional(),
      failureReason: z.string().optional(),
      notes: z.string().optional(),
    }).parse(req.body);

    const db = getDb();
    const assignment = db.select().from(deliveryAssignments).where(eq(deliveryAssignments.id, String(req.params.id))).get();
    if (!assignment) throw new AppError('Delivery assignment not found', 404);

    if (status === 'delivered' && assignment.deliveryOtpHash && otp) {
      const hash = crypto.createHash('sha256').update(otp).digest('hex');
      if (hash !== assignment.deliveryOtpHash) {
        throw new AppError('Invalid delivery OTP', 400, 'INVALID_OTP');
      }
    }

    withTransaction((tx) => {
      tx.update(deliveryAssignments)
        .set({
          status,
          failureReason: failureReason || null,
          notes: notes || null,
          ...(status === 'picked_up' ? { pickedUpAt: new Date().toISOString() } : {}),
          ...(status === 'delivered' ? { deliveredAt: new Date().toISOString() } : {}),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(deliveryAssignments.id, assignment.id))
        .run();

      const orderStatus = status === 'out_for_delivery' ? 'out_for_delivery' : status === 'delivered' ? 'delivered' : null;
      if (orderStatus) {
        tx.update(orders).set({ status: orderStatus }).where(eq(orders.id, assignment.orderId)).run();
        tx.insert(orderStatusHistory)
          .values({ id: uuid(), orderId: assignment.orderId, toStatus: orderStatus, comment: `Delivery update: ${status}`, changedBy: req.user!.id })
          .run();
      }
    });

    res.json({ success: true, message: 'Delivery status updated' });
  })
);

// CRM & Support Tickets
router.get(
  '/customers',
  authenticate,
  requirePermissions('customers.view'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        isEmailVerified: users.isEmailVerified,
        createdAt: users.createdAt,
        segment: customerProfiles.segment,
        lifetimeValue: customerProfiles.lifetimeValue,
        loyaltyPoints: customerProfiles.loyaltyPoints,
      })
      .from(customerProfiles)
      .innerJoin(users, eq(customerProfiles.userId, users.id))
      .orderBy(desc(users.createdAt))
      .all();

    const enriched = rows.map((c) => {
      const addr = db.select().from(addresses).where(eq(addresses.userId, c.id)).get();
      const custOrders = db.select({ id: orders.id }).from(orders).where(eq(orders.userId, c.id)).all();
      return {
        ...c,
        city: addr ? `${addr.city}, ${addr.state} (${addr.postalCode})` : '—',
        orderCount: custOrders.length,
      };
    });

    res.json({ success: true, data: enriched });
  })
);

router.get(
  '/support/tickets',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const isStaff = req.user!.roles.some((r) => ['super_admin', 'admin', 'employee'].includes(r));
    const list = isStaff
      ? db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt)).all()
      : db.select().from(supportTickets).where(eq(supportTickets.userId, req.user!.id)).orderBy(desc(supportTickets.createdAt)).all();
    res.json({ success: true, data: list });
  })
);

router.post(
  '/support/tickets',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = z.object({
      subject: z.string().min(3),
      description: z.string().min(5),
      orderId: z.string().optional(),
      priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
    }).parse(req.body);
    const db = getDb();
    const id = uuid();
    const ticketNumber = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;
    db.insert(supportTickets).values({ id, ticketNumber, userId: req.user!.id, ...data }).run();
    res.status(201).json({ success: true, data: { id, ticketNumber } });
  })
);

export default router;
