import { sqliteTable, text, integer, real, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './auth';

export const stores = sqliteTable(
  'stores',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    code: text('code').notNull(),
    addressLine1: text('address_line1').notNull(),
    addressLine2: text('address_line2'),
    city: text('city').notNull(),
    state: text('state').notNull(),
    postalCode: text('postal_code').notNull(),
    country: text('country').notNull().default('India'),
    phone: text('phone').notNull(),
    email: text('email'),
    openingHours: text('opening_hours').default('10:30 AM - 8:30 PM'),
    latitude: real('latitude'),
    longitude: real('longitude'),
    managerId: text('manager_id').references(() => users.id),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_stores_code').on(t.code)]
);

export const storeEmployees = sqliteTable(
  'store_employees',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    roleInStore: text('role_in_store').notNull().default('sales_associate'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    assignedAt: text('assigned_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_store_emp_unique').on(t.storeId, t.userId)]
);

export const warehouses = sqliteTable(
  'warehouses',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    code: text('code').notNull(),
    address: text('address').notNull(),
    city: text('city').notNull(),
    state: text('state').notNull(),
    postalCode: text('postal_code').notNull(),
    managerId: text('manager_id').references(() => users.id),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_warehouses_code').on(t.code)]
);

export const suppliers = sqliteTable(
  'suppliers',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    code: text('code').notNull(),
    contactPerson: text('contact_person'),
    email: text('email'),
    phone: text('phone').notNull(),
    gstNumber: text('gst_number'),
    address: text('address'),
    city: text('city'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_suppliers_code').on(t.code)]
);

export const attendance = sqliteTable(
  'attendance',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    storeId: text('store_id').references(() => stores.id),
    date: text('date').notNull(), // YYYY-MM-DD
    checkInAt: text('check_in_at'),
    checkOutAt: text('check_out_at'),
    status: text('status').notNull().default('present'), // present, absent, half_day, leave
    notes: text('notes'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_attendance_user_date').on(t.userId, t.date)]
);

export const employeeTasks = sqliteTable(
  'employee_tasks',
  {
    id: text('id').primaryKey(),
    assignedTo: text('assigned_to')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    assignedBy: text('assigned_by').references(() => users.id),
    storeId: text('store_id').references(() => stores.id),
    title: text('title').notNull(),
    description: text('description'),
    priority: text('priority').notNull().default('medium'), // low, medium, high, urgent
    status: text('status').notNull().default('pending'), // pending, in_progress, completed
    dueDate: text('due_date'),
    completedAt: text('completed_at'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_emp_tasks_assignee').on(t.assignedTo)]
);

export const storeExpenses = sqliteTable(
  'store_expenses',
  {
    id: text('id').primaryKey(),
    storeId: text('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    recordedBy: text('recorded_by')
      .notNull()
      .references(() => users.id),
    category: text('category').notNull(), // utilities, maintenance, hospitality, security, packaging, other
    amount: real('amount').notNull(),
    description: text('description'),
    expenseDate: text('expense_date').notNull(),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_store_expenses_store').on(t.storeId)]
);
