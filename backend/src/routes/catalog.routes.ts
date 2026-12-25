import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { and, asc, desc, eq, gte, isNull, like, lte, or, sql } from 'drizzle-orm';
import { getDb, withTransaction } from '../database/connection';
import {
  categories,
  collections,
  goldRates,
  inventory,
  pricingRules,
  productCertifications,
  productImages,
  productVariants,
  products,
  reviews,
  users,
} from '../database/schema';
import { authenticate, requirePermissions } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { calculateJewelleryPrice } from '../utils/pricing';
import { recordAuditLog } from '../utils/audit';
import { saveOptimizedImage, upload } from '../middleware/upload';

const router = Router();

// Public: Categories
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const list = db.select().from(categories).where(eq(categories.isActive, true)).orderBy(asc(categories.displayOrder)).all();
    res.json({ success: true, data: list });
  })
);

router.post(
  '/categories',
  authenticate,
  requirePermissions('categories.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      name: z.string().min(2),
      slug: z.string().min(2),
      parentId: z.string().optional(),
      description: z.string().optional(),
      imageUrl: z.string().optional(),
      displayOrder: z.number().int().default(0),
      seoTitle: z.string().optional(),
      seoDescription: z.string().optional(),
    }).parse(req.body);
    const db = getDb();
    const id = uuid();
    db.insert(categories).values({ id, ...data }).run();
    res.status(201).json({ success: true, data: { id, ...data } });
  })
);

// Public: Collections
router.get(
  '/collections',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const list = db.select().from(collections).where(eq(collections.isActive, true)).orderBy(asc(collections.displayOrder)).all();
    res.json({ success: true, data: list });
  })
);

router.post(
  '/collections',
  authenticate,
  requirePermissions('categories.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      name: z.string().min(2),
      slug: z.string().min(2),
      tagline: z.string().optional(),
      description: z.string().optional(),
      heroImageUrl: z.string().optional(),
      occasion: z.string().optional(),
      isFeatured: z.boolean().default(false),
    }).parse(req.body);
    const db = getDb();
    const id = uuid();
    db.insert(collections).values({ id, ...data }).run();
    res.status(201).json({ success: true, data: { id, ...data } });
  })
);

// Public: Daily Gold Rates
router.get(
  '/gold-rates',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rates = db.select().from(goldRates).where(eq(goldRates.isActive, true)).orderBy(desc(goldRates.createdAt)).all();
    res.json({ success: true, data: rates });
  })
);

router.post(
  '/gold-rates',
  authenticate,
  requirePermissions('gold_rates.manage'),
  asyncHandler(async (req, res) => {
    const data = z.object({
      metalType: z.string().min(2),
      purity: z.string().min(2),
      ratePerGram: z.number().positive(),
    }).parse(req.body);
    const db = getDb();

    withTransaction((tx) => {
      tx.update(goldRates)
        .set({ isActive: false })
        .where(and(eq(goldRates.metalType, data.metalType), eq(goldRates.purity, data.purity)))
        .run();

      tx.insert(goldRates)
        .values({
          id: uuid(),
          metalType: data.metalType,
          purity: data.purity,
          ratePerGram: data.ratePerGram,
          effectiveDate: new Date().toISOString().slice(0, 10),
          updatedBy: req.user!.id,
          isActive: true,
        })
        .run();
    });

    recordAuditLog({
      userId: req.user!.id,
      action: 'UPDATE_GOLD_RATE',
      entityType: 'gold_rate',
      newValues: data,
    });

    res.status(201).json({ success: true, message: 'Gold rate updated' });
  })
);

// Search suggestions
router.get(
  '/products/suggestions',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ success: true, data: [] });
    const db = getDb();
    const pattern = `%${q}%`;
    const list = db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        sku: products.sku,
        sellingPrice: products.sellingPrice,
        mainImageUrl: products.mainImageUrl,
        purity: products.purity,
      })
      .from(products)
      .where(
        and(
          isNull(products.deletedAt),
          eq(products.isActive, true),
          or(like(products.name, pattern), like(products.sku, pattern), like(products.occasion, pattern))
        )
      )
      .limit(8)
      .all();
    res.json({ success: true, data: list });
  })
);

// Public: Product listing with filters, sorting, pagination
router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const {
      category,
      collection,
      metal,
      purity,
      occasion,
      minPrice,
      maxPrice,
      minWeight,
      maxWeight,
      featured,
      bestseller,
      newArrival,
      inStock,
      q,
      sort = 'featured',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string>;

    const conditions = [isNull(products.deletedAt), eq(products.isActive, true)];

    if (category) {
      const cat = db.select().from(categories).where(or(eq(categories.slug, category), eq(categories.id, category))).get();
      if (cat) conditions.push(eq(products.categoryId, cat.id));
    }
    if (collection) {
      const col = db.select().from(collections).where(or(eq(collections.slug, collection), eq(collections.id, collection))).get();
      if (col) conditions.push(eq(products.collectionId, col.id));
    }
    if (metal) conditions.push(eq(products.metalType, metal));
    if (purity) conditions.push(eq(products.purity, purity));
    if (occasion) conditions.push(eq(products.occasion, occasion));
    if (minPrice) conditions.push(gte(products.sellingPrice, Number(minPrice)));
    if (maxPrice) conditions.push(lte(products.sellingPrice, Number(maxPrice)));
    if (minWeight) conditions.push(gte(products.goldWeightGrams, Number(minWeight)));
    if (maxWeight) conditions.push(lte(products.goldWeightGrams, Number(maxWeight)));
    if (featured === 'true') conditions.push(eq(products.isFeatured, true));
    if (bestseller === 'true') conditions.push(eq(products.isBestseller, true));
    if (newArrival === 'true') conditions.push(eq(products.isNewArrival, true));
    if (q) {
      const pattern = `%${q.trim()}%`;
      conditions.push(or(like(products.name, pattern), like(products.sku, pattern), like(products.shortDescription, pattern))!);
    }

    const orderBy =
      sort === 'price_asc'
        ? asc(products.sellingPrice)
        : sort === 'price_desc'
          ? desc(products.sellingPrice)
          : sort === 'newest'
            ? desc(products.createdAt)
            : desc(products.isFeatured);

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
    const offset = (pageNum - 1) * limitNum;

    const allMatches = db
      .select()
      .from(products)
      .where(and(...conditions))
      .orderBy(orderBy)
      .all();

    const enriched = allMatches.map((p) => {
      const stockRow = db
        .select({ total: sql<number>`coalesce(sum(${inventory.quantityAvailable}), 0)` })
        .from(inventory)
        .where(eq(inventory.productId, p.id))
        .get();
      const stockQuantity = stockRow?.total ?? 0;
      return {
        ...p,
        stockQuantity,
        priceBreakdown: calculateJewelleryPrice(p),
      };
    });

    const filtered = inStock === 'true' ? enriched.filter((p) => p.stockQuantity > 0) : enriched;
    const paginated = filtered.slice(offset, offset + limitNum);

    res.json({
      success: true,
      data: paginated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / limitNum),
      },
    });
  })
);

// Public: Product Detail by slug or ID
router.get(
  '/products/:slugOrId',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const slugOrId = String(req.params.slugOrId);
    const product = db
      .select()
      .from(products)
      .where(and(isNull(products.deletedAt), or(eq(products.slug, slugOrId), eq(products.id, slugOrId))))
      .get();

    if (!product) throw new AppError('Product not found', 404, 'NOT_FOUND');

    const variants = db.select().from(productVariants).where(eq(productVariants.productId, product.id)).all();
    const images = db.select().from(productImages).where(eq(productImages.productId, product.id)).orderBy(asc(productImages.displayOrder)).all();
    const certifications = db.select().from(productCertifications).where(eq(productCertifications.productId, product.id)).all();
    const prodReviews = db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        title: reviews.title,
        comment: reviews.comment,
        isVerifiedPurchase: reviews.isVerifiedPurchase,
        createdAt: reviews.createdAt,
        authorName: users.fullName,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .where(and(eq(reviews.productId, product.id), eq(reviews.isApproved, true)))
      .orderBy(desc(reviews.createdAt))
      .all();

    const stockRow = db
      .select({ total: sql<number>`coalesce(sum(${inventory.quantityAvailable}), 0)` })
      .from(inventory)
      .where(eq(inventory.productId, product.id))
      .get();

    const related = db
      .select()
      .from(products)
      .where(and(isNull(products.deletedAt), eq(products.categoryId, product.categoryId), eq(products.isActive, true)))
      .limit(5)
      .all()
      .filter((r) => r.id !== product.id)
      .slice(0, 4);

    res.json({
      success: true,
      data: {
        ...product,
        stockQuantity: stockRow?.total ?? 0,
        priceBreakdown: calculateJewelleryPrice(product),
        variants,
        images,
        certifications,
        reviews: prodReviews,
        relatedProducts: related,
      },
    });
  })
);

// Admin: Create Product
const productSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  sku: z.string().min(2),
  categoryId: z.string().min(1),
  collectionId: z.string().optional(),
  shortDescription: z.string().optional(),
  description: z.string().min(5),
  mainImageUrl: z.string().min(1),
  metalType: z.string().default('Gold'),
  purity: z.string().default('22K'),
  goldWeightGrams: z.number().nonnegative().default(0),
  diamondWeightCarats: z.number().nonnegative().default(0),
  makingCharges: z.number().nonnegative().default(0),
  mrp: z.number().positive(),
  sellingPrice: z.number().positive(),
  occasion: z.string().optional(),
  bisHallmarkNumber: z.string().optional(),
  huidCode: z.string().optional(),
  isFeatured: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  initialStock: z.number().int().nonnegative().default(5),
});

router.post(
  '/products',
  authenticate,
  requirePermissions('products.manage'),
  asyncHandler(async (req, res) => {
    const data = productSchema.parse(req.body);
    const db = getDb();
    const id = uuid();
    const { initialStock, ...prodData } = data;

    withTransaction((tx) => {
      tx.insert(products)
        .values({
          id,
          ...prodData,
          discountPercent: Math.max(0, Math.round(((prodData.mrp - prodData.sellingPrice) / prodData.mrp) * 100)),
        })
        .run();

      const varId = uuid();
      tx.insert(productVariants)
        .values({
          id: varId,
          productId: id,
          sku: `${prodData.sku}-STD`,
          sizeLabel: 'Standard',
          metalColor: 'Yellow Gold',
          purity: prodData.purity,
          isDefault: true,
        })
        .run();

      tx.insert(inventory)
        .values({
          id: uuid(),
          productId: id,
          variantId: varId,
          locationType: 'central',
          sku: `${prodData.sku}-STD`,
          quantityAvailable: initialStock,
          reorderLevel: 3,
          unitCost: Math.round(prodData.sellingPrice * 0.72),
        })
        .run();
    });

    recordAuditLog({ userId: req.user!.id, action: 'CREATE_PRODUCT', entityType: 'product', entityId: id, newValues: data });
    res.status(201).json({ success: true, data: { id, ...prodData } });
  })
);

router.patch(
  '/products/:id',
  authenticate,
  requirePermissions('products.manage'),
  asyncHandler(async (req, res) => {
    const db = getDb();
    const existing = db.select().from(products).where(eq(products.id, String(req.params.id))).get();
    if (!existing) throw new AppError('Product not found', 404);

    const allowed = z.object({
      name: z.string().optional(),
      sellingPrice: z.number().positive().optional(),
      mrp: z.number().positive().optional(),
      isFeatured: z.boolean().optional(),
      isBestseller: z.boolean().optional(),
      isNewArrival: z.boolean().optional(),
      isActive: z.boolean().optional(),
      shortDescription: z.string().optional(),
      description: z.string().optional(),
      seoTitle: z.string().optional(),
      seoDescription: z.string().optional(),
    }).parse(req.body);

    db.update(products)
      .set({ ...allowed, updatedAt: new Date().toISOString() })
      .where(eq(products.id, String(req.params.id)))
      .run();

    recordAuditLog({ userId: req.user!.id, action: 'UPDATE_PRODUCT', entityType: 'product', entityId: String(req.params.id), oldValues: existing, newValues: allowed });
    res.json({ success: true, message: 'Product updated' });
  })
);

router.delete(
  '/products/:id',
  authenticate,
  requirePermissions('products.manage'),
  asyncHandler(async (req, res) => {
    const db = getDb();
    db.update(products)
      .set({ deletedAt: new Date().toISOString(), isActive: false })
      .where(eq(products.id, String(req.params.id)))
      .run();
    recordAuditLog({ userId: req.user!.id, action: 'DELETE_PRODUCT', entityType: 'product', entityId: String(req.params.id) });
    res.json({ success: true, message: 'Product deleted' });
  })
);

// Upload product image (Multer + Sharp WebP optimization)
router.post(
  '/products/upload-image',
  authenticate,
  requirePermissions('products.manage'),
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError('Image file is required', 400);
    const url = await saveOptimizedImage(req.file.buffer, 'products', 1200);
    res.json({ success: true, data: { url } });
  })
);

// Customer Review
router.post(
  '/products/:id/reviews',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = z.object({
      rating: z.number().int().min(1).max(5),
      title: z.string().max(120).optional(),
      comment: z.string().min(5).max(1000),
    }).parse(req.body);
    const db = getDb();
    const id = uuid();
    db.insert(reviews)
      .values({ id, productId: String(req.params.id), userId: req.user!.id, ...data, isVerifiedPurchase: true })
      .run();
    res.status(201).json({ success: true, data: { id } });
  })
);

export default router;
