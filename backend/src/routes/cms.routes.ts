import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { getDb, withTransaction } from '../database/connection';
import {
  auditLogs,
  banners,
  cmsPages,
  coupons,
  homepageSections,
  inventory,
  notifications,
  orders,
  permissions,
  products,
  redirects,
  rolePermissions,
  roles,
  seoMetadata,
  settings,
  userRoles,
  users,
} from '../database/schema';
import { authenticate, requirePermissions } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { createDatabaseBackup } from '../jobs/backupJob';
import { env } from '../config/env';
import { recordAuditLog } from '../utils/audit';

const router = Router();

// Public: Homepage sections, banners, CMS pages, public settings
router.get(
  '/cms/homepage',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const sections = db.select().from(homepageSections).orderBy(asc(homepageSections.displayOrder)).all();
    const bannerList = db.select().from(banners).where(eq(banners.isActive, true)).orderBy(asc(banners.displayOrder)).all();
    res.json({ success: true, data: { sections, banners: bannerList } });
  })
);

router.patch(
  '/cms/homepage/:id',
  authenticate,
  requirePermissions('cms.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      title: z.string().optional(),
      subtitle: z.string().optional(),
      displayOrder: z.number().int().optional(),
      isActive: z.boolean().optional(),
      configJson: z.string().optional(),
    }).parse(req.body);
    const db = getDb();
    db.update(homepageSections).set({ ...data, updatedAt: new Date().toISOString() }).where(eq(homepageSections.id, String(req.params.id))).run();
    res.json({ success: true, message: 'Homepage section updated' });
  })
);

router.get(
  '/cms/pages/:slug',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const page = db.select().from(cmsPages).where(eq(cmsPages.slug, String(req.params.slug))).get();
    if (!page) throw new AppError('Page not found', 404);
    res.json({ success: true, data: page });
  })
);

router.get(
  '/settings/public',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const list = db.select().from(settings).where(eq(settings.isPublic, true)).all();
    const map = Object.fromEntries(list.map((s) => [s.key, s.value]));
    res.json({ success: true, data: map });
  })
);

router.get(
  '/settings',
  authenticate,
  requirePermissions('settings.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    res.json({ success: true, data: db.select().from(settings).all() });
  })
);

router.put(
  '/settings',
  authenticate,
  requirePermissions('settings.manage'),
  asyncHandler(async (req, res) => {
    const items = z.array(z.object({ key: z.string(), value: z.string(), group: z.string().default('general'), isPublic: z.boolean().default(false) })).parse(req.body);
    const db = getDb();
    for (const item of items) {
      const existing = db.select().from(settings).where(eq(settings.key, item.key)).get();
      if (existing) {
        db.update(settings).set({ value: item.value, updatedAt: new Date().toISOString() }).where(eq(settings.id, existing.id)).run();
      } else {
        db.insert(settings).values({ id: uuid(), ...item }).run();
      }
    }
    res.json({ success: true, message: 'Settings saved' });
  })
);

// SEO & Sitemap
router.get(
  '/seo/metadata',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const pathParam = req.query.path ? String(req.query.path) : null;
    if (pathParam) {
      return res.json({ success: true, data: db.select().from(seoMetadata).where(eq(seoMetadata.path, pathParam)).get() || null });
    }
    res.json({ success: true, data: db.select().from(seoMetadata).all() });
  })
);

router.put(
  '/seo/metadata',
  authenticate,
  requirePermissions('seo.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      path: z.string().min(1),
      title: z.string().min(1),
      description: z.string().min(1),
      focusKeyword: z.string().optional(),
      secondaryKeywords: z.string().optional(),
      canonicalUrl: z.string().optional(),
      noIndex: z.boolean().default(false),
    }).parse(req.body);
    const db = getDb();
    const existing = db.select().from(seoMetadata).where(eq(seoMetadata.path, data.path)).get();
    if (existing) {
      db.update(seoMetadata).set({ ...data, updatedAt: new Date().toISOString() }).where(eq(seoMetadata.id, existing.id)).run();
    } else {
      db.insert(seoMetadata).values({ id: uuid(), ...data }).run();
    }
    res.json({ success: true, message: 'SEO metadata saved' });
  })
);

router.get(
  '/seo/sitemap.xml',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const prods = db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.isActive, true)).all();
    const base = 'https://arnika-jewels.example';
    const urls = [
      `<url><loc>${base}/</loc><priority>1.0</priority></url>`,
      `<url><loc>${base}/shop</loc><priority>0.9</priority></url>`,
      ...prods.map((p) => `<url><loc>${base}/product/${p.slug}</loc><lastmod>${p.updatedAt.slice(0, 10)}</lastmod><priority>0.8</priority></url>`),
    ].join('');
    res.header('Content-Type', 'application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  })
);

// Coupons
router.get(
  '/coupons',
  authenticate,
  requirePermissions('coupons.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    res.json({ success: true, data: db.select().from(coupons).orderBy(desc(coupons.createdAt)).all() });
  })
);

router.post(
  '/coupons',
  authenticate,
  requirePermissions('coupons.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      code: z.string().min(3),
      description: z.string().optional(),
      discountType: z.enum(['percent', 'flat']),
      discountValue: z.number().positive(),
      minOrderAmount: z.number().nonnegative().default(0),
      maxDiscountAmount: z.number().positive().optional(),
      usageLimit: z.number().int().positive().optional(),
    }).parse(req.body);
    const db = getDb();
    const id = uuid();
    db.insert(coupons).values({ id, ...data, code: data.code.toUpperCase() }).run();
    res.status(201).json({ success: true, data: { id, ...data } });
  })
);

// Notifications for logged-in user
router.get(
  '/notifications',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const list = db.select().from(notifications).where(eq(notifications.userId, req.user!.id)).orderBy(desc(notifications.createdAt)).limit(30).all();
    res.json({ success: true, data: list });
  })
);

// Analytics & Reports (Real DB aggregations)
router.get(
  '/analytics/overview',
  authenticate,
  requirePermissions('dashboard.view'),
  asyncHandler(async (req, res) => {
    const db = getDb();
    let allOrders = db.select().from(orders).all();

    if (req.user!.roles.includes('store_manager') && !req.user!.roles.includes('super_admin') && !req.user!.roles.includes('admin')) {
      allOrders = allOrders.filter((o) => !o.storeId || req.user!.storeIds.includes(o.storeId));
    }

    const validOrders = allOrders.filter((o) => !['cancelled', 'refunded'].includes(o.status));
    const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const todaySales = validOrders.filter((o) => o.createdAt.startsWith(todayPrefix)).reduce((s, o) => s + o.totalAmount, 0);
    const monthPrefix = new Date().toISOString().slice(0, 7);
    const monthlySales = validOrders.filter((o) => o.createdAt.startsWith(monthPrefix)).reduce((s, o) => s + o.totalAmount, 0);

    const activeProducts = db.select({ c: sql<number>`count(*)` }).from(products).where(eq(products.isActive, true)).get()?.c ?? 0;
    const totalCustomers = db.select({ c: sql<number>`count(*)` }).from(users).get()?.c ?? 0;
    const invList = db.select().from(inventory).all();
    const lowStockCount = invList.filter((i) => i.quantityAvailable > 0 && i.quantityAvailable <= i.reorderLevel).length;
    const outOfStockCount = invList.filter((i) => i.quantityAvailable === 0).length;

    const statusCounts = allOrders.reduce<Record<string, number>>((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        totalRevenue,
        todaySales,
        monthlySales,
        totalOrders: allOrders.length,
        pendingOrders: allOrders.filter((o) => ['pending', 'payment_pending', 'confirmed', 'processing'].includes(o.status)).length,
        cancelledOrders: allOrders.filter((o) => o.status === 'cancelled').length,
        returnedOrders: allOrders.filter((o) => ['returned', 'refunded'].includes(o.status)).length,
        totalCustomers,
        activeProducts,
        lowStockCount,
        outOfStockCount,
        statusCounts,
        recentOrders: allOrders.slice(0, 10),
      },
    });
  })
);

router.get(
  '/analytics/export/orders.csv',
  authenticate,
  requirePermissions('analytics.export'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const allOrders = db.select().from(orders).orderBy(desc(orders.createdAt)).all();
    const header = 'OrderNumber,Status,PaymentStatus,PaymentMethod,Subtotal,Discount,Tax,Total,CreatedAt\n';
    const rows = allOrders
      .map((o) => `${o.orderNumber},${o.status},${o.paymentStatus},${o.paymentMethod},${o.subtotal},${o.discountAmount},${o.taxAmount},${o.totalAmount},${o.createdAt}`)
      .join('\n');
    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', 'attachment; filename="arnika-orders-report.csv"');
    res.send(header + rows);
  })
);

// Audit Logs & Roles & Backup
router.get(
  '/audit-logs',
  authenticate,
  requirePermissions('audit.view'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    res.json({ success: true, data: db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100).all() });
  })
);

router.get(
  '/roles',
  authenticate,
  requirePermissions('roles.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const allRoles = db.select().from(roles).all();
    const allPerms = db.select().from(permissions).all();
    const mappings = db.select().from(rolePermissions).all();

    const enrichedRoles = allRoles.map((r) => ({
      ...r,
      permissionIds: mappings.filter((m) => m.roleId === r.id).map((m) => m.permissionId),
    }));

    res.json({ success: true, data: { roles: enrichedRoles, permissions: allPerms } });
  })
);

router.put(
  '/roles/:roleId/permissions',
  authenticate,
  requirePermissions('roles.manage'),
  asyncHandler(async (req, res) => {
    const { permissionIds } = z.object({ permissionIds: z.array(z.string()) }).parse(req.body);
    const db = getDb();
    const roleId = String(req.params.roleId);

    withTransaction((tx) => {
      tx.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId)).run();
      for (const pid of permissionIds) {
        tx.insert(rolePermissions).values({ id: uuid(), roleId, permissionId: pid }).run();
      }
    });
    recordAuditLog({ userId: req.user!.id, action: 'UPDATE_ROLE_PERMISSIONS', entityType: 'role', entityId: roleId });
    res.json({ success: true, message: 'Role permissions updated' });
  })
);

router.get(
  '/admin/users',
  authenticate,
  requirePermissions('roles.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const allUsers = db.select().from(users).orderBy(desc(users.createdAt)).all();
    const allRoles = db.select().from(roles).all();
    const ur = db.select().from(userRoles).all();
    const roleMap = Object.fromEntries(allRoles.map((r) => [r.id, r]));

    const list = allUsers.map((u) => {
      const assigned = ur.filter((x) => x.userId === u.id).map((x) => roleMap[x.roleId]).filter(Boolean);
      return {
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        isActive: u.isActive,
        isEmailVerified: u.isEmailVerified,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
        roles: assigned.map((r) => r.slug),
        roleNames: assigned.map((r) => r.name),
      };
    });

    res.json({ success: true, data: list });
  })
);

router.post(
  '/admin/users',
  authenticate,
  requirePermissions('roles.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      fullName: z.string().min(2),
      email: z.string().email(),
      phone: z.string().min(10).optional(),
      password: z.string().min(8),
      roleSlug: z.string().min(2),
    }).parse(req.body);

    const db = getDb();
    const normEmail = data.email.toLowerCase().trim();
    if (db.select().from(users).where(eq(users.email, normEmail)).get()) {
      throw new AppError('Email already exists', 409, 'EMAIL_EXISTS');
    }

    const role = db.select().from(roles).where(eq(roles.slug, data.roleSlug)).get();
    if (!role) throw new AppError('Role not found', 404);

    const userId = uuid();
    const passwordHash = await bcrypt.hash(data.password, env.BCRYPT_ROUNDS);

    withTransaction((tx) => {
      tx.insert(users).values({
        id: userId,
        fullName: data.fullName.trim(),
        email: normEmail,
        phone: data.phone?.trim() || null,
        passwordHash,
        isEmailVerified: true,
        isActive: true,
      }).run();
      tx.insert(userRoles).values({ id: uuid(), userId, roleId: role.id, assignedBy: req.user!.id }).run();
    });

    recordAuditLog({ userId: req.user!.id, action: 'CREATE_STAFF_USER', entityType: 'user', entityId: userId, newValues: { email: normEmail, role: data.roleSlug } });
    res.status(201).json({ success: true, data: { id: userId, email: normEmail } });
  })
);

router.patch(
  '/admin/users/:id',
  authenticate,
  requirePermissions('roles.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      isActive: z.boolean().optional(),
      roleSlug: z.string().optional(),
    }).parse(req.body);

    const db = getDb();
    const id = String(req.params.id);

    withTransaction((tx) => {
      if (data.isActive !== undefined) {
        tx.update(users).set({ isActive: data.isActive, updatedAt: new Date().toISOString() }).where(eq(users.id, id)).run();
      }
      if (data.roleSlug) {
        const role = tx.select().from(roles).where(eq(roles.slug, data.roleSlug)).get();
        if (role) {
          tx.delete(userRoles).where(eq(userRoles.userId, id)).run();
          tx.insert(userRoles).values({ id: uuid(), userId: id, roleId: role.id, assignedBy: req.user!.id }).run();
        }
      }
    });

    recordAuditLog({ userId: req.user!.id, action: 'UPDATE_USER_ACCESS', entityType: 'user', entityId: id, newValues: data });
    res.json({ success: true, message: 'User updated' });
  })
);

router.post(
  '/system/backup',
  authenticate,
  requirePermissions('settings.manage'),
  asyncHandler(async (_req, res) => {
    const path = await createDatabaseBackup();
    res.json({ success: true, data: { backupPath: path } });
  })
);

// Redirects
router.get(
  '/redirects',
  authenticate,
  requirePermissions('seo.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    res.json({ success: true, data: db.select().from(redirects).all() });
  })
);

export default router;
