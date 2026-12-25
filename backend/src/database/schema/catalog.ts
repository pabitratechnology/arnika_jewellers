import { sqliteTable, text, integer, real, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const categories = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    parentId: text('parent_id'),
    description: text('description'),
    imageUrl: text('image_url'),
    displayOrder: integer('display_order').notNull().default(0),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_categories_slug').on(t.slug)]
);

export const brands = sqliteTable(
  'brands',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    logoUrl: text('logo_url'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_brands_slug').on(t.slug)]
);

export const collections = sqliteTable(
  'collections',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    tagline: text('tagline'),
    description: text('description'),
    heroImageUrl: text('hero_image_url'),
    occasion: text('occasion'), // bridal, everyday, work, festive
    displayOrder: integer('display_order').notNull().default(0),
    isFeatured: integer('is_featured', { mode: 'boolean' }).notNull().default(false),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex('idx_collections_slug').on(t.slug)]
);

export const products = sqliteTable(
  'products',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    sku: text('sku').notNull(),
    barcode: text('barcode'),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    subcategoryId: text('subcategory_id').references(() => categories.id),
    collectionId: text('collection_id').references(() => collections.id),
    brandId: text('brand_id').references(() => brands.id),
    shortDescription: text('short_description'),
    description: text('description').notNull(),
    highlights: text('highlights'), // JSON array
    mainImageUrl: text('main_image_url').notNull(),
    images360: text('images_360'), // JSON array of URLs
    model3dUrl: text('model_3d_url'),
    metalType: text('metal_type').notNull(), // Gold, Diamond, Silver, Platinum, Rose Gold
    purity: text('purity').notNull(), // 22K, 18K, 14K, 24K, 925
    goldWeightGrams: real('gold_weight_grams').notNull().default(0),
    diamondWeightCarats: real('diamond_weight_carats').notNull().default(0),
    gemstoneDetails: text('gemstone_details'), // JSON
    makingCharges: real('making_charges').notNull().default(0),
    makingChargeType: text('making_charge_type').notNull().default('flat'), // flat, percent
    taxRatePercent: real('tax_rate_percent').notNull().default(3.0), // 3% GST for jewellery in India
    mrp: real('mrp').notNull(),
    sellingPrice: real('selling_price').notNull(),
    discountPercent: real('discount_percent').notNull().default(0),
    useDynamicPricing: integer('use_dynamic_pricing', { mode: 'boolean' }).notNull().default(true),
    dimensions: text('dimensions'),
    occasion: text('occasion'), // Everyday, Bridal, Festive, Office
    bisHallmarkNumber: text('bis_hallmark_number'),
    huidCode: text('huid_code'),
    warrantyInfo: text('warranty_info').default('Lifetime Buyback & Exchange Warranty'),
    isReturnable: integer('is_returnable', { mode: 'boolean' }).notNull().default(true),
    returnPolicyNote: text('return_policy_note').default('15-day hassle-free return & exchange with intact tag & certificate'),
    shippingInfo: text('shipping_info').default('Insured complimentary express delivery'),
    isFeatured: integer('is_featured', { mode: 'boolean' }).notNull().default(false),
    isBestseller: integer('is_bestseller', { mode: 'boolean' }).notNull().default(false),
    isNewArrival: integer('is_new_arrival', { mode: 'boolean' }).notNull().default(false),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    ratingAverage: real('rating_average').notNull().default(5.0),
    reviewCount: integer('review_count').notNull().default(0),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    seoKeywords: text('seo_keywords'),
    canonicalUrl: text('canonical_url'),
    deletedAt: text('deleted_at'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    uniqueIndex('idx_products_slug').on(t.slug),
    uniqueIndex('idx_products_sku').on(t.sku),
    index('idx_products_cat').on(t.categoryId),
    index('idx_products_col').on(t.collectionId),
    index('idx_products_metal').on(t.metalType, t.purity),
    index('idx_products_price').on(t.sellingPrice),
  ]
);

export const productVariants = sqliteTable(
  'product_variants',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sku: text('sku').notNull(),
    sizeLabel: text('size_label'), // e.g., "14", "2.4", "18 inches"
    metalColor: text('metal_color'), // Yellow Gold, Rose Gold, White Gold
    purity: text('purity'),
    weightAdjustmentGrams: real('weight_adjustment_grams').notNull().default(0),
    priceAdjustment: real('price_adjustment').notNull().default(0),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    uniqueIndex('idx_variants_sku').on(t.sku),
    index('idx_variants_product').on(t.productId),
  ]
);

export const productImages = sqliteTable(
  'product_images',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    imageUrl: text('image_url').notNull(),
    altText: text('alt_text'),
    displayOrder: integer('display_order').notNull().default(0),
    isPrimary: integer('is_primary', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('idx_prod_images_prod').on(t.productId)]
);

export const productCertifications = sqliteTable(
  'product_certifications',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    authority: text('authority').notNull(), // BIS, IGI, SGL, GIA
    certificateNumber: text('certificate_number').notNull(),
    issuedDate: text('issued_date'),
    verificationUrl: text('verification_url'),
    details: text('details'),
  },
  (t) => [index('idx_prod_certs_prod').on(t.productId)]
);

export const goldRates = sqliteTable(
  'gold_rates',
  {
    id: text('id').primaryKey(),
    metalType: text('metal_type').notNull(), // Gold, Silver, Platinum
    purity: text('purity').notNull(), // 24K, 22K, 18K, 14K, 925
    ratePerGram: real('rate_per_gram').notNull(),
    currency: text('currency').notNull().default('INR'),
    effectiveDate: text('effective_date').notNull(),
    updatedBy: text('updated_by'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('idx_gold_rates_metal_purity').on(t.metalType, t.purity)]
);

export const pricingRules = sqliteTable('pricing_rules', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  metalType: text('metal_type').notNull(),
  purity: text('purity').notNull(),
  defaultMakingChargePercent: real('default_making_charge_percent').notNull().default(12.0),
  diamondRatePerCarat: real('diamond_rate_per_carat').notNull().default(65000),
  gstPercent: real('gst_percent').notNull().default(3.0),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
});
