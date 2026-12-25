import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './auth';

export const notifications = sqliteTable(
  'notifications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    channel: text('channel').notNull().default('in_app'), // in_app, email, sms, push, whatsapp
    event: text('event').notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    dataJson: text('data_json'),
    isRead: integer('is_read', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_notifications_user').on(t.userId)]
);

export const notificationTemplates = sqliteTable(
  'notification_templates',
  {
    id: text('id').primaryKey(),
    event: text('event').notNull(),
    channel: text('channel').notNull(),
    subject: text('subject'),
    bodyTemplate: text('body_template').notNull(),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_notif_tpl_event_chan').on(t.event, t.channel)]
);

export const cmsPages = sqliteTable(
  'cms_pages',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    content: text('content').notNull(),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    isPublished: integer('is_published', { mode: 'boolean' }).notNull().default(true),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_cms_pages_slug').on(t.slug)]
);

export const homepageSections = sqliteTable(
  'homepage_sections',
  {
    id: text('id').primaryKey(),
    sectionKey: text('section_key').notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle'),
    configJson: text('config_json').notNull().default('{}'),
    displayOrder: integer('display_order').notNull().default(0),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_homepage_section_key').on(t.sectionKey)]
);

export const banners = sqliteTable('banners', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  imageUrl: text('image_url').notNull(),
  mobileImageUrl: text('mobile_image_url'),
  ctaText: text('cta_text'),
  ctaLink: text('cta_link'),
  placement: text('placement').notNull().default('hero'), // hero, promo, announcement
  displayOrder: integer('display_order').notNull().default(0),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

export const seoMetadata = sqliteTable(
  'seo_metadata',
  {
    id: text('id').primaryKey(),
    path: text('path').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    focusKeyword: text('focus_keyword'),
    secondaryKeywords: text('secondary_keywords'),
    canonicalUrl: text('canonical_url'),
    ogImageUrl: text('og_image_url'),
    noIndex: integer('no_index', { mode: 'boolean' }).notNull().default(false),
    schemaJson: text('schema_json'),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_seo_path').on(t.path)]
);

export const redirects = sqliteTable(
  'redirects',
  {
    id: text('id').primaryKey(),
    fromPath: text('from_path').notNull(),
    toPath: text('to_path').notNull(),
    statusCode: integer('status_code').notNull().default(301),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_redirects_from').on(t.fromPath)]
);

export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    oldValuesJson: text('old_values_json'),
    newValuesJson: text('new_values_json'),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    index('idx_audit_user').on(t.userId),
    index('idx_audit_entity').on(t.entityType, t.entityId),
  ]
);

export const settings = sqliteTable(
  'settings',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    value: text('value').notNull(),
    group: text('group').notNull().default('general'), // general, seo, analytics, payment, shipping, policy
    isPublic: integer('is_public', { mode: 'boolean' }).notNull().default(false),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_settings_key').on(t.key)]
);
