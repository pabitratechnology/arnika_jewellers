import { sqliteTable, text, integer, real, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone'),
    passwordHash: text('password_hash').notNull(),
    avatarUrl: text('avatar_url'),
    isEmailVerified: integer('is_email_verified', { mode: 'boolean' }).notNull().default(false),
    isPhoneVerified: integer('is_phone_verified', { mode: 'boolean' }).notNull().default(false),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    lastLoginAt: text('last_login_at'),
    deletedAt: text('deleted_at'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    uniqueIndex('idx_users_email').on(t.email),
    index('idx_users_phone').on(t.phone),
    index('idx_users_active').on(t.isActive),
  ]
);

export const roles = sqliteTable(
  'roles',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    isSystem: integer('is_system', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_roles_slug').on(t.slug)]
);

export const permissions = sqliteTable(
  'permissions',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull(),
    module: text('module').notNull(),
    description: text('description'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_permissions_code').on(t.code)]
);

export const rolePermissions = sqliteTable(
  'role_permissions',
  {
    id: text('id').primaryKey(),
    roleId: text('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    permissionId: text('permission_id')
      .notNull()
      .references(() => permissions.id, { onDelete: 'cascade' }),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_role_perm_unique').on(t.roleId, t.permissionId)]
);

export const userRoles = sqliteTable(
  'user_roles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    roleId: text('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    assignedBy: text('assigned_by'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_user_role_unique').on(t.userId, t.roleId)]
);

export const userSessions = sqliteTable(
  'user_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    refreshTokenHash: text('refresh_token_hash').notNull(),
    tokenFamily: text('token_family').notNull(),
    deviceInfo: text('device_info'),
    ipAddress: text('ip_address'),
    isRevoked: integer('is_revoked', { mode: 'boolean' }).notNull().default(false),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    index('idx_sessions_user').on(t.userId),
    index('idx_sessions_family').on(t.tokenFamily),
  ]
);

export const otpVerifications = sqliteTable(
  'otp_verifications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
    target: text('target').notNull(), // email or phone
    channel: text('channel').notNull(), // 'email' | 'sms'
    purpose: text('purpose').notNull(), // 'register' | 'login' | 'reset_password' | 'delivery'
    otpHash: text('otp_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    isUsed: integer('is_used', { mode: 'boolean' }).notNull().default(false),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_otp_target_purpose').on(t.target, t.purpose)]
);

export const customerProfiles = sqliteTable(
  'customer_profiles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    dateOfBirth: text('date_of_birth'),
    anniversaryDate: text('anniversary_date'),
    preferredMetal: text('preferred_metal'),
    ringSize: text('ring_size'),
    bangleSize: text('bangle_size'),
    loyaltyPoints: integer('loyalty_points').notNull().default(0),
    lifetimeValue: real('lifetime_value').notNull().default(0),
    segment: text('segment').notNull().default('standard'), // standard, vip, bridal, high_value
    notes: text('notes'),
    notificationPrefs: text('notification_prefs').default('{"email":true,"sms":true,"push":true,"whatsapp":false}'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_customer_profile_user').on(t.userId)]
);

export const employeeProfiles = sqliteTable(
  'employee_profiles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    employeeCode: text('employee_code').notNull(),
    designation: text('designation').notNull(),
    department: text('department').notNull(),
    joiningDate: text('joining_date').notNull(),
    shiftStart: text('shift_start').default('10:00'),
    shiftEnd: text('shift_end').default('19:00'),
    salary: real('salary').default(0),
    emergencyContact: text('emergency_contact'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    uniqueIndex('idx_emp_profile_user').on(t.userId),
    uniqueIndex('idx_emp_code').on(t.employeeCode),
  ]
);
