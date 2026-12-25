import { sqliteTable, text, integer, real, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { products, productVariants } from './catalog';
import { stores, warehouses, suppliers } from './org';
import { users } from './auth';

export const inventory = sqliteTable(
  'inventory',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: text('variant_id').references(() => productVariants.id, { onDelete: 'cascade' }),
    locationType: text('location_type').notNull().default('warehouse'), // warehouse | store | central
    warehouseId: text('warehouse_id').references(() => warehouses.id),
    storeId: text('store_id').references(() => stores.id),
    sku: text('sku').notNull(),
    batchNumber: text('batch_number'),
    serialNumber: text('serial_number'),
    quantityAvailable: integer('quantity_available').notNull().default(0),
    quantityReserved: integer('quantity_reserved').notNull().default(0),
    quantityDamaged: integer('quantity_damaged').notNull().default(0),
    reorderLevel: integer('reorder_level').notNull().default(3),
    unitCost: real('unit_cost').notNull().default(0),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    index('idx_inventory_product').on(t.productId),
    index('idx_inventory_sku').on(t.sku),
    index('idx_inventory_warehouse').on(t.warehouseId),
    index('idx_inventory_store').on(t.storeId),
  ]
);

export const inventoryMovements = sqliteTable(
  'inventory_movements',
  {
    id: text('id').primaryKey(),
    inventoryId: text('inventory_id')
      .notNull()
      .references(() => inventory.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id),
    movementType: text('movement_type').notNull(), // inward, outward, reserve, release, transfer, adjustment, damaged, return_restock
    quantity: integer('quantity').notNull(),
    fromLocation: text('from_location'),
    toLocation: text('to_location'),
    referenceType: text('reference_type'), // order, purchase_order, transfer, manual_audit
    referenceId: text('reference_id'),
    notes: text('notes'),
    performedBy: text('performed_by').references(() => users.id),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    index('idx_inv_mov_inv').on(t.inventoryId),
    index('idx_inv_mov_prod').on(t.productId),
  ]
);

export const purchaseOrders = sqliteTable(
  'purchase_orders',
  {
    id: text('id').primaryKey(),
    poNumber: text('po_number').notNull(),
    supplierId: text('supplier_id')
      .notNull()
      .references(() => suppliers.id),
    warehouseId: text('warehouse_id')
      .notNull()
      .references(() => warehouses.id),
    status: text('status').notNull().default('draft'), // draft, ordered, partially_received, received, cancelled
    totalAmount: real('total_amount').notNull().default(0),
    expectedDate: text('expected_date'),
    receivedDate: text('received_date'),
    notes: text('notes'),
    createdBy: text('created_by').references(() => users.id),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_po_number').on(t.poNumber)]
);

export const purchaseOrderItems = sqliteTable(
  'purchase_order_items',
  {
    id: text('id').primaryKey(),
    purchaseOrderId: text('purchase_order_id')
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id),
    variantId: text('variant_id').references(() => productVariants.id),
    quantityOrdered: integer('quantity_ordered').notNull(),
    quantityReceived: integer('quantity_received').notNull().default(0),
    unitCost: real('unit_cost').notNull(),
  },
  (t) => [index('idx_po_items_po').on(t.purchaseOrderId)]
);
