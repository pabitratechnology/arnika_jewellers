import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { desc, eq, lte } from 'drizzle-orm';
import { getDb, withTransaction } from '../database/connection';
import {
  inventory,
  inventoryMovements,
  products,
  purchaseOrderItems,
  purchaseOrders,
  stores,
  suppliers,
  warehouses,
} from '../database/schema';
import { authenticate, requirePermissions } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { recordAuditLog } from '../utils/audit';

const router = Router();

router.get(
  '/inventory',
  authenticate,
  requirePermissions('inventory.view'),
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { lowStock } = req.query;
    const rows = db
      .select({
        id: inventory.id,
        productId: inventory.productId,
        productName: products.name,
        sku: inventory.sku,
        locationType: inventory.locationType,
        warehouseId: inventory.warehouseId,
        storeId: inventory.storeId,
        batchNumber: inventory.batchNumber,
        serialNumber: inventory.serialNumber,
        quantityAvailable: inventory.quantityAvailable,
        quantityReserved: inventory.quantityReserved,
        quantityDamaged: inventory.quantityDamaged,
        reorderLevel: inventory.reorderLevel,
        unitCost: inventory.unitCost,
        updatedAt: inventory.updatedAt,
      })
      .from(inventory)
      .innerJoin(products, eq(inventory.productId, products.id))
      .all();

    let filtered = rows;
    if (req.user!.roles.includes('store_manager') && !req.user!.roles.includes('super_admin') && !req.user!.roles.includes('admin')) {
      filtered = filtered.filter((r) => r.storeId && req.user!.storeIds.includes(r.storeId));
    }
    if (lowStock === 'true') {
      filtered = filtered.filter((r) => r.quantityAvailable <= r.reorderLevel);
    }

    res.json({ success: true, data: filtered });
  })
);

router.post(
  '/inventory/adjust',
  authenticate,
  requirePermissions('inventory.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      inventoryId: z.string().min(1),
      movementType: z.enum(['inward', 'outward', 'adjustment', 'damaged', 'transfer']),
      quantity: z.number().int().positive(),
      notes: z.string().optional(),
      targetStoreId: z.string().optional(),
    }).parse(req.body);

    const db = getDb();
    const inv = db.select().from(inventory).where(eq(inventory.id, data.inventoryId)).get();
    if (!inv) throw new AppError('Inventory record not found', 404);

    withTransaction((tx) => {
      let newAvail = inv.quantityAvailable;
      let newDamaged = inv.quantityDamaged;

      if (data.movementType === 'inward') {
        newAvail += data.quantity;
      } else if (data.movementType === 'outward' || data.movementType === 'transfer') {
        if (inv.quantityAvailable < data.quantity) throw new AppError('Insufficient available stock', 400);
        newAvail -= data.quantity;
      } else if (data.movementType === 'damaged') {
        if (inv.quantityAvailable < data.quantity) throw new AppError('Insufficient available stock', 400);
        newAvail -= data.quantity;
        newDamaged += data.quantity;
      } else if (data.movementType === 'adjustment') {
        newAvail = data.quantity;
      }

      tx.update(inventory)
        .set({ quantityAvailable: newAvail, quantityDamaged: newDamaged, updatedAt: new Date().toISOString() })
        .where(eq(inventory.id, inv.id))
        .run();

      tx.insert(inventoryMovements)
        .values({
          id: uuid(),
          inventoryId: inv.id,
          productId: inv.productId,
          movementType: data.movementType,
          quantity: data.quantity,
          fromLocation: inv.warehouseId || inv.storeId || 'central',
          toLocation: data.targetStoreId || undefined,
          referenceType: 'manual_audit',
          notes: data.notes || null,
          performedBy: req.user!.id,
        })
        .run();

      if (data.movementType === 'transfer' && data.targetStoreId) {
        const dest = tx
          .select()
          .from(inventory)
          .where(eq(inventory.storeId, data.targetStoreId))
          .all()
          .find((d) => d.productId === inv.productId);

        if (dest) {
          tx.update(inventory).set({ quantityAvailable: dest.quantityAvailable + data.quantity }).where(eq(inventory.id, dest.id)).run();
        } else {
          tx.insert(inventory)
            .values({
              id: uuid(),
              productId: inv.productId,
              variantId: inv.variantId,
              locationType: 'store',
              storeId: data.targetStoreId,
              sku: inv.sku,
              quantityAvailable: data.quantity,
              reorderLevel: 1,
              unitCost: inv.unitCost,
            })
            .run();
        }
      }
    });

    recordAuditLog({ userId: req.user!.id, action: 'INVENTORY_ADJUST', entityType: 'inventory', entityId: inv.id, newValues: data });
    res.json({ success: true, message: 'Inventory updated' });
  })
);

router.get(
  '/inventory/movements',
  authenticate,
  requirePermissions('inventory.view'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const list = db.select().from(inventoryMovements).orderBy(desc(inventoryMovements.createdAt)).limit(100).all();
    res.json({ success: true, data: list });
  })
);

// Warehouses & Suppliers & Purchase Orders
router.get(
  '/warehouses',
  authenticate,
  requirePermissions('inventory.view'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    res.json({ success: true, data: db.select().from(warehouses).all() });
  })
);

router.get(
  '/suppliers',
  authenticate,
  requirePermissions('suppliers.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    res.json({ success: true, data: db.select().from(suppliers).all() });
  })
);

router.post(
  '/suppliers',
  authenticate,
  requirePermissions('suppliers.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      name: z.string().min(2),
      code: z.string().min(2),
      contactPerson: z.string().optional(),
      email: z.string().email().optional(),
      phone: z.string().min(10),
      gstNumber: z.string().optional(),
      city: z.string().optional(),
    }).parse(req.body);
    const db = getDb();
    const id = uuid();
    db.insert(suppliers).values({ id, ...data }).run();
    res.status(201).json({ success: true, data: { id, ...data } });
  })
);

router.get(
  '/purchase-orders',
  authenticate,
  requirePermissions('suppliers.manage'),
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const list = db.select().from(purchaseOrders).orderBy(desc(purchaseOrders.createdAt)).all();
    res.json({ success: true, data: list });
  })
);

router.post(
  '/purchase-orders',
  authenticate,
  requirePermissions('suppliers.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      supplierId: z.string().min(1),
      warehouseId: z.string().min(1),
      expectedDate: z.string().optional(),
      notes: z.string().optional(),
      items: z.array(z.object({
        productId: z.string().min(1),
        quantityOrdered: z.number().int().positive(),
        unitCost: z.number().positive(),
      })).min(1),
    }).parse(req.body);

    const poId = uuid();
    const poNumber = `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const totalAmount = data.items.reduce((acc, i) => acc + i.quantityOrdered * i.unitCost, 0);

    withTransaction((tx) => {
      tx.insert(purchaseOrders)
        .values({
          id: poId,
          poNumber,
          supplierId: data.supplierId,
          warehouseId: data.warehouseId,
          status: 'ordered',
          totalAmount,
          expectedDate: data.expectedDate || null,
          notes: data.notes || null,
          createdBy: req.user!.id,
        })
        .run();

      for (const item of data.items) {
        tx.insert(purchaseOrderItems)
          .values({ id: uuid(), purchaseOrderId: poId, productId: item.productId, quantityOrdered: item.quantityOrdered, unitCost: item.unitCost })
          .run();
      }
    });

    res.status(201).json({ success: true, data: { id: poId, poNumber, totalAmount } });
  })
);

export default router;
