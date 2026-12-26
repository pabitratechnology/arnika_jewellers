import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { getDb } from './connection';
import { runMigrations } from './migrate';
import * as s from './schema';
import { eq } from 'drizzle-orm';

export async function seedDatabase() {
  runMigrations();
  const db = getDb();

  // Skip if already seeded
  const existingUsers = db.select().from(s.users).limit(1).all();
  if (existingUsers.length > 0) {
    console.log('Database already seeded. Skipping.');
    return;
  }

  console.log('Seeding Arnika Jewels database...');
  const pwHash = (pw: string) => bcrypt.hashSync(pw, 10);

  // 1. Roles
  const roleDefs = [
    { id: uuid(), name: 'Super Admin', slug: 'super_admin', description: 'Full platform control across all modules, stores, and settings', isSystem: true },
    { id: uuid(), name: 'Admin', slug: 'admin', description: 'Daily business operations, catalog, orders, returns, and marketing', isSystem: true },
    { id: uuid(), name: 'Store Manager', slug: 'store_manager', description: 'Assigned store operations, staff, inventory, and daily closing', isSystem: true },
    { id: uuid(), name: 'Employee', slug: 'employee', description: 'Store & fulfilment associate: packing, customer assistance, attendance', isSystem: true },
    { id: uuid(), name: 'Warehouse Manager', slug: 'warehouse_manager', description: 'Warehouse stock, POs, transfers, barcodes, and reconciliation', isSystem: true },
    { id: uuid(), name: 'Delivery Partner', slug: 'delivery', description: 'Assigned deliveries, OTP verification, and proof of delivery', isSystem: true },
    { id: uuid(), name: 'Customer', slug: 'customer', description: 'Shopper account with orders, wishlist, returns, and profile', isSystem: true },
  ];
  db.insert(s.roles).values(roleDefs).run();
  const roleBySlug = Object.fromEntries(roleDefs.map((r) => [r.slug, r.id]));

  // 2. Permissions
  const permCodes: [string, string, string][] = [
    ['dashboard.view', 'dashboard', 'View operational dashboard'],
    ['analytics.view', 'analytics', 'View sales and financial analytics'],
    ['analytics.export', 'analytics', 'Export reports in CSV/PDF'],
    ['products.view', 'products', 'View products'],
    ['products.manage', 'products', 'Create, edit, delete products and pricing'],
    ['categories.manage', 'categories', 'Manage categories and collections'],
    ['gold_rates.manage', 'pricing', 'Update daily gold rates and pricing rules'],
    ['inventory.view', 'inventory', 'View inventory levels'],
    ['inventory.manage', 'inventory', 'Adjust, transfer, and receive stock'],
    ['suppliers.manage', 'suppliers', 'Manage suppliers and purchase orders'],
    ['orders.view', 'orders', 'View orders'],
    ['orders.manage', 'orders', 'Update order statuses and assign staff'],
    ['cancellations.manage', 'orders', 'Approve or reject cancellation requests'],
    ['returns.manage', 'returns', 'Approve, inspect, and process returns and exchanges'],
    ['refunds.manage', 'refunds', 'Approve and process refunds'],
    ['customers.view', 'customers', 'View customer profiles and CRM'],
    ['customers.manage', 'customers', 'Manage customer segments and notes'],
    ['stores.manage', 'stores', 'Manage stores and store-level operations'],
    ['employees.manage', 'employees', 'Manage employees, shifts, and tasks'],
    ['delivery.manage', 'delivery', 'Manage delivery assignments and POD'],
    ['cms.manage', 'cms', 'Manage homepage sections, banners, and CMS pages'],
    ['seo.manage', 'seo', 'Manage SEO metadata and redirects'],
    ['coupons.manage', 'marketing', 'Manage coupons and promotions'],
    ['settings.manage', 'settings', 'Manage platform settings and backups'],
    ['roles.manage', 'security', 'Manage roles and permissions'],
    ['audit.view', 'security', 'View audit logs'],
  ];

  const permRows = permCodes.map(([code, module, description]) => ({ id: uuid(), code, module, description }));
  db.insert(s.permissions).values(permRows).run();
  const permByCode = Object.fromEntries(permRows.map((p) => [p.code, p.id]));

  const grant = (slug: string, codes: string[]) => {
    db.insert(s.rolePermissions)
      .values(codes.map((c) => ({ id: uuid(), roleId: roleBySlug[slug], permissionId: permByCode[c] })))
      .run();
  };

  grant('super_admin', permCodes.map((p) => p[0]));
  grant('admin', [
    'dashboard.view', 'analytics.view', 'analytics.export', 'products.view', 'products.manage',
    'categories.manage', 'gold_rates.manage', 'inventory.view', 'inventory.manage', 'orders.view',
    'orders.manage', 'cancellations.manage', 'returns.manage', 'refunds.manage', 'customers.view',
    'customers.manage', 'coupons.manage', 'cms.manage', 'seo.manage',
  ]);
  grant('store_manager', [
    'dashboard.view', 'analytics.view', 'products.view', 'inventory.view', 'inventory.manage',
    'orders.view', 'orders.manage', 'employees.manage', 'customers.view',
  ]);
  grant('employee', ['dashboard.view', 'products.view', 'inventory.view', 'orders.view', 'orders.manage', 'returns.manage']);
  grant('warehouse_manager', ['dashboard.view', 'products.view', 'inventory.view', 'inventory.manage', 'suppliers.manage', 'orders.view']);
  grant('delivery', ['dashboard.view', 'delivery.manage', 'orders.view']);

  // 3. Demo Users (Documented in docs/USER_ROLES.md)
  const demoUsers = [
    { id: uuid(), fullName: 'Aarav Mehta', email: 'superadmin@arnika-demo.com', phone: '+919800000001', passwordHash: pwHash('SuperAdmin@2026'), role: 'super_admin' },
    { id: uuid(), fullName: 'Nandini Kapoor', email: 'admin@arnika-demo.com', phone: '+919800000002', passwordHash: pwHash('Admin@2026'), role: 'admin' },
    { id: uuid(), fullName: 'Rohan Malhotra', email: 'boutique.head@example.com', phone: '+919800000003', passwordHash: pwHash(process.env.DEMO_MANAGER_PASSWORD || 'Manager@2026'), role: 'store_manager' },
    { id: uuid(), fullName: 'Priya Nair', email: 'employee@arnika-demo.com', phone: '+919800000004', passwordHash: pwHash('Employee@2026'), role: 'employee' },
    { id: uuid(), fullName: 'Vikram Singhania', email: 'warehouse@arnika-demo.com', phone: '+919800000005', passwordHash: pwHash('Warehouse@2026'), role: 'warehouse_manager' },
    { id: uuid(), fullName: 'Karan Verma', email: 'delivery@arnika-demo.com', phone: '+919800000006', passwordHash: pwHash('Delivery@2026'), role: 'delivery' },
    { id: uuid(), fullName: 'Ananya Sharma', email: 'customer@arnika-demo.com', phone: '+919800000007', passwordHash: pwHash('Customer@2026'), role: 'customer' },
  ];

  db.insert(s.users)
    .values(
      demoUsers.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        passwordHash: u.passwordHash,
        isEmailVerified: true,
        isPhoneVerified: true,
        isActive: true,
      }))
    )
    .run();

  db.insert(s.userRoles)
    .values(demoUsers.map((u) => ({ id: uuid(), userId: u.id, roleId: roleBySlug[u.role] })))
    .run();

  const userByRole = Object.fromEntries(demoUsers.map((u) => [u.role, u.id]));

  // Customer profile & address
  db.insert(s.customerProfiles).values({
    id: uuid(),
    userId: userByRole['customer'],
    preferredMetal: '22K Yellow Gold',
    ringSize: '14',
    bangleSize: '2.4',
    loyaltyPoints: 1250,
    lifetimeValue: 184500,
    segment: 'vip',
  }).run();

  db.insert(s.addresses).values({
    id: uuid(),
    userId: userByRole['customer'],
    label: 'Home',
    recipientName: 'Ananya Sharma',
    phone: '+919800000007',
    addressLine1: '402, Sea Breeze Residences, Worli Sea Face',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400018',
    country: 'India',
    isDefault: true,
  }).run();

  // Employee profiles
  db.insert(s.employeeProfiles).values([
    { id: uuid(), userId: userByRole['store_manager'], employeeCode: 'EMP-MGR-001', designation: 'Boutique Director', department: 'Retail Operations', joiningDate: '2024-01-15', salary: 95000 },
    { id: uuid(), userId: userByRole['employee'], employeeCode: 'EMP-SLS-002', designation: 'Senior Jewellery Stylist', department: 'Client Concierge', joiningDate: '2024-06-01', salary: 48000 },
    { id: uuid(), userId: userByRole['warehouse_manager'], employeeCode: 'EMP-WH-003', designation: 'Vault & Inventory Head', department: 'Logistics', joiningDate: '2023-11-10', salary: 72000 },
    { id: uuid(), userId: userByRole['delivery'], employeeCode: 'EMP-DLV-004', designation: 'Insured Courier Specialist', department: 'Fulfilment', joiningDate: '2025-02-01', salary: 35000 },
  ]).run();

  // 4. Stores & Warehouses & Suppliers
  const storeMumbaiId = uuid();
  const storeDelhiId = uuid();
  const storeBlrId = uuid();
  db.insert(s.stores).values([
    { id: storeMumbaiId, name: 'Arnika Kala Ghoda Flagship', code: 'STR-MUM-01', addressLine1: '18 Rope Walk Lane, Kala Ghoda', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001', phone: '+912240012200', email: 'mumbai@arnika-jewels.example', managerId: userByRole['store_manager'] },
    { id: storeDelhiId, name: 'Arnika Mehrauli Atelier', code: 'STR-DEL-02', addressLine1: 'One Style Mile, Kalka Das Marg', city: 'New Delhi', state: 'Delhi', postalCode: '110030', phone: '+911140012200', email: 'delhi@arnika-jewels.example' },
    { id: storeBlrId, name: 'Arnika Lavelle Salon', code: 'STR-BLR-03', addressLine1: '44 Lavelle Road, Shanthala Nagar', city: 'Bengaluru', state: 'Karnataka', postalCode: '560001', phone: '+918040012200', email: 'bengaluru@arnika-jewels.example' },
  ]).run();

  db.insert(s.storeEmployees).values([
    { id: uuid(), storeId: storeMumbaiId, userId: userByRole['store_manager'], roleInStore: 'store_manager' },
    { id: uuid(), storeId: storeMumbaiId, userId: userByRole['employee'], roleInStore: 'jewellery_stylist' },
  ]).run();

  const whCentralId = uuid();
  db.insert(s.warehouses).values([
    { id: whCentralId, name: 'Arnika Central Vault & Fulfilment Hub', code: 'WH-MUM-CENTRAL', address: 'Bharat Diamond Bourse, Bandra Kurla Complex', city: 'Mumbai', state: 'Maharashtra', postalCode: '400051', managerId: userByRole['warehouse_manager'] },
  ]).run();

  const supplier1Id = uuid();
  db.insert(s.suppliers).values([
    { id: supplier1Id, name: 'Zaveri Heritage Bullion & Karigari', code: 'SUP-ZAV-01', contactPerson: 'Mahesh Zaveri', email: 'bullion@zaveri.example', phone: '+919820011223', gstNumber: '27AAACZ1234F1Z5', city: 'Mumbai' },
  ]).run();

  // 5. Categories, Brands, Collections
  const brandId = uuid();
  db.insert(s.brands).values({ id: brandId, name: 'Arnika Fine Jewellery', slug: 'arnika', description: 'Contemporary Indian fine jewellery crafted in 22K & 18K hallmarked gold and natural diamonds.' }).run();

  const catData = [
    { id: uuid(), name: 'Necklaces', slug: 'necklaces', displayOrder: 1, imageUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85' },
    { id: uuid(), name: 'Earrings', slug: 'earrings', displayOrder: 2, imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85' },
    { id: uuid(), name: 'Rings', slug: 'rings', displayOrder: 3, imageUrl: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85' },
    { id: uuid(), name: 'Bangles', slug: 'bangles', displayOrder: 4, imageUrl: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85' },
    { id: uuid(), name: 'Bracelets', slug: 'bracelets', displayOrder: 5, imageUrl: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=900&q=85' },
    { id: uuid(), name: 'Mangalsutra', slug: 'mangalsutra', displayOrder: 6, imageUrl: 'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=900&q=85' },
    { id: uuid(), name: 'Pendants', slug: 'pendants', displayOrder: 7, imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=85' },
    { id: uuid(), name: 'Bridal Jewellery', slug: 'bridal-jewellery', displayOrder: 8, imageUrl: 'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?auto=format&fit=crop&w=900&q=85' },
    { id: uuid(), name: 'Gold Coins & Bars', slug: 'gold-coins-bars', displayOrder: 9, imageUrl: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=900&q=85' },
  ];
  db.insert(s.categories).values(catData).run();
  const catBySlug = Object.fromEntries(catData.map((c) => [c.slug, c.id]));

  const colData = [
    { id: uuid(), name: 'Aurelia Bridal', slug: 'aurelia-bridal', tagline: 'Heirloom Polki & Jadau', occasion: 'Bridal', isFeatured: true, displayOrder: 1, heroImageUrl: 'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?auto=format&fit=crop&w=1200&q=85', description: 'Handcrafted bridal masterpieces inspired by royal Indian ateliers.' },
    { id: uuid(), name: 'Lumina Everyday', slug: 'lumina-everyday', tagline: 'Weightless 18K Gold & Solitaires', occasion: 'Everyday', isFeatured: true, displayOrder: 2, heroImageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=85', description: 'Minimalist fine jewellery designed for effortless daily elegance.' },
    { id: uuid(), name: 'Sovereign Heritage', slug: 'sovereign-heritage', tagline: '22K Temple & Nakshi Craft', occasion: 'Festive', isFeatured: true, displayOrder: 3, heroImageUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1200&q=85', description: 'Timeless 22K gold artistry celebrating centuries of karigari.' },
    { id: uuid(), name: 'Atelier Workwear', slug: 'atelier-workwear', tagline: 'Sculpted Modern Silhouettes', occasion: 'Office', isFeatured: true, displayOrder: 4, heroImageUrl: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=85', description: 'Refined geometric pieces tailored for contemporary workspaces.' },
  ];
  db.insert(s.collections).values(colData).run();
  const colBySlug = Object.fromEntries(colData.map((c) => [c.slug, c.id]));

  // 6. Gold Rates & Pricing Rules
  const today = new Date().toISOString().slice(0, 10);
  db.insert(s.goldRates).values([
    { id: uuid(), metalType: 'Gold', purity: '24K', ratePerGram: 7850, effectiveDate: today },
    { id: uuid(), metalType: 'Gold', purity: '22K', ratePerGram: 7195, effectiveDate: today },
    { id: uuid(), metalType: 'Gold', purity: '18K', ratePerGram: 5890, effectiveDate: today },
    { id: uuid(), metalType: 'Gold', purity: '14K', ratePerGram: 4580, effectiveDate: today },
    { id: uuid(), metalType: 'Silver', purity: '925', ratePerGram: 98, effectiveDate: today },
    { id: uuid(), metalType: 'Platinum', purity: '950', ratePerGram: 3450, effectiveDate: today },
  ]).run();

  db.insert(s.pricingRules).values([
    { id: uuid(), name: '22K Gold Standard Rule', metalType: 'Gold', purity: '22K', defaultMakingChargePercent: 12, diamondRatePerCarat: 68000, gstPercent: 3 },
    { id: uuid(), name: '18K Diamond Rule', metalType: 'Gold', purity: '18K', defaultMakingChargePercent: 14, diamondRatePerCarat: 72000, gstPercent: 3 },
  ]).run();

  // 7. Products (12 curated luxury items)
  const productSeeds = [
    {
      name: 'Noor Solitaire Diamond Ring',
      slug: 'noor-solitaire-diamond-ring',
      sku: 'ARN-RNG-101',
      cat: 'rings',
      col: 'lumina-everyday',
      metal: 'Gold',
      purity: '18K',
      goldWeight: 3.4,
      diamondWeight: 0.45,
      making: 8500,
      mrp: 72500,
      price: 68900,
      occasion: 'Everyday',
      featured: true,
      bestseller: true,
      isNew: false,
      img: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1589674781759-c21c37956a44?auto=format&fit=crop&w=900&q=85',
      short: '0.45ct IGI-certified solitaire set in 18K warm champagne gold.',
      desc: 'Crafted in luminous 18K hallmarked gold, the Noor Solitaire Ring features a hand-selected VVS-EF natural diamond in a sculpted cathedral gallery that maximizes brilliance from every angle.',
      huid: 'HUID-9A82K1',
      sizes: ['10', '12', '14', '16'],
    },
    {
      name: 'Maharani Kundan Bridal Choker',
      slug: 'maharani-kundan-bridal-choker',
      sku: 'ARN-NCK-201',
      cat: 'bridal-jewellery',
      col: 'aurelia-bridal',
      metal: 'Gold',
      purity: '22K',
      goldWeight: 42.5,
      diamondWeight: 1.8,
      making: 48000,
      mrp: 425000,
      price: 398500,
      occasion: 'Bridal',
      featured: true,
      bestseller: true,
      isNew: true,
      img: 'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85',
      short: 'Hand-set uncut polki & South Sea pearls in 22K antique gold.',
      desc: 'An heirloom-grade bridal choker taking over 240 artisan hours to complete. Features 22K BIS-hallmarked gold, uncut syndicate polki diamonds, and hand-strung pearl drops.',
      huid: 'HUID-4B19M7',
      sizes: ['Adjustable'],
    },
    {
      name: 'Zara Sculpted Gold Hoop Earrings',
      slug: 'zara-sculpted-gold-hoop-earrings',
      sku: 'ARN-EAR-301',
      cat: 'earrings',
      col: 'atelier-workwear',
      metal: 'Gold',
      purity: '18K',
      goldWeight: 5.2,
      diamondWeight: 0,
      making: 6200,
      mrp: 41000,
      price: 37900,
      occasion: 'Office',
      featured: true,
      bestseller: true,
      isNew: true,
      img: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=900&q=85',
      short: 'Featherlight hollow-form 18K gold hoops with mirror polish.',
      desc: 'Designed for all-day comfort, the Zara Sculpted Hoops balance bold architectural volume with featherlight wearability in 18K hallmarked gold.',
      huid: 'HUID-7C33P2',
      sizes: ['Medium (22mm)'],
    },
    {
      name: 'Surya 22K Heritage Kada Bangle',
      slug: 'surya-22k-heritage-kada-bangle',
      sku: 'ARN-BNG-401',
      cat: 'bangles',
      col: 'sovereign-heritage',
      metal: 'Gold',
      purity: '22K',
      goldWeight: 24.8,
      diamondWeight: 0,
      making: 26500,
      mrp: 224000,
      price: 211500,
      occasion: 'Festive',
      featured: true,
      bestseller: false,
      isNew: false,
      img: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=900&q=85',
      short: 'Intricate Nakshi filigree kada in 22K BIS-hallmarked gold.',
      desc: 'Celebrated for its hand-chiseled sunburst motifs, the Surya Kada features a concealed screw clasp for effortless wearing.',
      huid: 'HUID-2D88L9',
      sizes: ['2.4', '2.6', '2.8'],
    },
    {
      name: 'Ira Delicate Diamond Mangalsutra',
      slug: 'ira-delicate-diamond-mangalsutra',
      sku: 'ARN-MNG-501',
      cat: 'mangalsutra',
      col: 'lumina-everyday',
      metal: 'Gold',
      purity: '18K',
      goldWeight: 6.8,
      diamondWeight: 0.32,
      making: 9200,
      mrp: 76000,
      price: 71900,
      occasion: 'Everyday',
      featured: false,
      bestseller: true,
      isNew: true,
      img: 'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=85',
      short: 'Contemporary 18K gold mangalsutra with 0.32ct pavé diamonds.',
      desc: 'A modern reinterpretation of tradition featuring fine black onyx beads, 18K gold chain, and a luminous pavé diamond centerpiece.',
      huid: 'HUID-8E41Q5',
      sizes: ['16 inches', '18 inches'],
    },
    {
      name: 'Celeste Tennis Diamond Bracelet',
      slug: 'celeste-tennis-diamond-bracelet',
      sku: 'ARN-BRC-601',
      cat: 'bracelets',
      col: 'atelier-workwear',
      metal: 'Gold',
      purity: '18K',
      goldWeight: 9.4,
      diamondWeight: 2.1,
      making: 18500,
      mrp: 215000,
      price: 198000,
      occasion: 'Office',
      featured: true,
      bestseller: true,
      isNew: false,
      img: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85',
      short: '2.10ct natural VVS diamonds in a fluid 18K white-gold line.',
      desc: 'Fluid articulation meets timeless sparkle. Each diamond is individually matched for colour and clarity and secured with a double-safety box clasp.',
      huid: 'HUID-5F72R3',
      sizes: ['6.5 inches', '7.0 inches'],
    },
    {
      name: 'Aanya Layered Gold Pendant Necklace',
      slug: 'aanya-layered-gold-pendant-necklace',
      sku: 'ARN-PND-701',
      cat: 'pendants',
      col: 'lumina-everyday',
      metal: 'Gold',
      purity: '18K',
      goldWeight: 4.9,
      diamondWeight: 0.15,
      making: 6800,
      mrp: 48500,
      price: 44900,
      occasion: 'Everyday',
      featured: false,
      bestseller: false,
      isNew: true,
      img: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85',
      short: 'Twin-tier 18K gold chain with bezel-set solitaire drop.',
      desc: 'Pre-layered for effortless styling, featuring two delicate cable chains and a floating bezel-set diamond drop.',
      huid: 'HUID-1G64T8',
      sizes: ['16-18 inches'],
    },
    {
      name: 'Veda Temple Lakshmi Long Haram',
      slug: 'veda-temple-lakshmi-long-haram',
      sku: 'ARN-NCK-801',
      cat: 'necklaces',
      col: 'sovereign-heritage',
      metal: 'Gold',
      purity: '22K',
      goldWeight: 58.0,
      diamondWeight: 0,
      making: 54000,
      mrp: 495000,
      price: 472000,
      occasion: 'Bridal',
      featured: true,
      bestseller: false,
      isNew: false,
      img: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?auto=format&fit=crop&w=900&q=85',
      short: 'Grand 22K South Indian temple haram with Kemp ruby accents.',
      desc: 'Hand-embossed by master temple goldsmiths in 22K antique-finish gold, adorned with traditional Kemp cabochons and gold ghungroo drops.',
      huid: 'HUID-6H95W1',
      sizes: ['24 inches'],
    },
    {
      name: 'Arnika 10g 24K Sovereign Gold Coin',
      slug: 'arnika-10g-24k-sovereign-gold-coin',
      sku: 'ARN-COIN-901',
      cat: 'gold-coins-bars',
      col: 'sovereign-heritage',
      metal: 'Gold',
      purity: '24K',
      goldWeight: 10.0,
      diamondWeight: 0,
      making: 2200,
      mrp: 83500,
      price: 83120,
      occasion: 'Festive',
      featured: false,
      bestseller: true,
      isNew: false,
      img: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=900&q=85',
      short: '999.9 pure 24K minted gold coin in tamper-proof CertiCard.',
      desc: 'Struck in 999.9 fineness 24K gold with precision laser engraving and sealed in an assayed tamper-proof presentation card.',
      huid: 'HUID-0J12Z4',
      sizes: ['10 Grams'],
    },
    {
      name: 'Rhea Emerald & Diamond Drop Earrings',
      slug: 'rhea-emerald-diamond-drop-earrings',
      sku: 'ARN-EAR-302',
      cat: 'earrings',
      col: 'aurelia-bridal',
      metal: 'Gold',
      purity: '18K',
      goldWeight: 8.6,
      diamondWeight: 0.95,
      making: 14500,
      mrp: 148000,
      price: 136500,
      occasion: 'Bridal',
      featured: true,
      bestseller: false,
      isNew: true,
      img: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=900&q=85',
      img2: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85',
      short: 'Zambian emerald drops framed by 0.95ct natural diamonds.',
      desc: 'Pear-cut natural Zambian emeralds suspended from an articulated halo of brilliant-cut diamonds in 18K gold.',
      huid: 'HUID-3K55N6',
      sizes: ['One Size'],
    },
  ];

  for (const p of productSeeds) {
    const prodId = uuid();
    db.insert(s.products).values({
      id: prodId,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      barcode: `890${Math.floor(100000000 + Math.random() * 900000000)}`,
      categoryId: catBySlug[p.cat],
      collectionId: colBySlug[p.col],
      brandId,
      shortDescription: p.short,
      description: p.desc,
      highlights: JSON.stringify([`BIS Hallmarked ${p.purity} ${p.metal}`, 'Lifetime Buyback Guarantee', 'Insured Express Delivery', 'IGI / BIS Certified']),
      mainImageUrl: p.img,
      images360: JSON.stringify([p.img, p.img2, p.img, p.img2]),
      metalType: p.metal,
      purity: p.purity,
      goldWeightGrams: p.goldWeight,
      diamondWeightCarats: p.diamondWeight,
      makingCharges: p.making,
      mrp: p.mrp,
      sellingPrice: p.price,
      discountPercent: Math.round(((p.mrp - p.price) / p.mrp) * 100),
      occasion: p.occasion,
      bisHallmarkNumber: `BIS-${p.purity}-2026`,
      huidCode: p.huid,
      isFeatured: p.featured,
      isBestseller: p.bestseller,
      isNewArrival: p.isNew,
      ratingAverage: 4.9,
      reviewCount: 12,
      seoTitle: `${p.name} | Arnika Fine Jewellery`,
      seoDescription: p.short,
    }).run();

    db.insert(s.productImages).values([
      { id: uuid(), productId: prodId, imageUrl: p.img, altText: p.name, displayOrder: 0, isPrimary: true },
      { id: uuid(), productId: prodId, imageUrl: p.img2, altText: `${p.name} alternate view`, displayOrder: 1, isPrimary: false },
    ]).run();

    db.insert(s.productCertifications).values({
      id: uuid(),
      productId: prodId,
      authority: p.diamondWeight > 0 ? 'IGI & BIS' : 'BIS',
      certificateNumber: `CERT-${p.sku}`,
      issuedDate: today,
      details: `Verified ${p.purity} ${p.metal} purity & hallmarking`,
    }).run();

    // Variants & Inventory
    p.sizes.forEach((sz, idx) => {
      const varId = uuid();
      const varSku = `${p.sku}-${sz.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()}`;
      db.insert(s.productVariants).values({
        id: varId,
        productId: prodId,
        sku: varSku,
        sizeLabel: sz,
        metalColor: 'Yellow Gold',
        purity: p.purity,
        isDefault: idx === 0,
      }).run();

      const invWhId = uuid();
      db.insert(s.inventory).values({
        id: invWhId,
        productId: prodId,
        variantId: varId,
        locationType: 'warehouse',
        warehouseId: whCentralId,
        sku: varSku,
        batchNumber: 'BATCH-2026-Q1',
        quantityAvailable: 12,
        quantityReserved: 0,
        reorderLevel: 3,
        unitCost: Math.round(p.price * 0.72),
      }).run();

      db.insert(s.inventory).values({
        id: uuid(),
        productId: prodId,
        variantId: varId,
        locationType: 'store',
        storeId: storeMumbaiId,
        sku: varSku,
        batchNumber: 'BATCH-2026-STR1',
        quantityAvailable: 4,
        quantityReserved: 0,
        reorderLevel: 1,
        unitCost: Math.round(p.price * 0.72),
      }).run();
    });

    // Seed a sample verified review
    db.insert(s.reviews).values({
      id: uuid(),
      productId: prodId,
      userId: userByRole['customer'],
      rating: 5,
      title: 'Exquisite craftsmanship & finish',
      comment: 'The detailing and hallmark certification gave us complete confidence. Packaging felt truly couture.',
      isVerifiedPurchase: true,
    }).run();
  }

  // 8. Coupons & Promotions
  db.insert(s.coupons).values([
    { id: uuid(), code: 'ARNIKA10', description: '10% off making charges & select fine jewellery', discountType: 'percent', discountValue: 10, minOrderAmount: 25000, maxDiscountAmount: 15000, usageLimit: 500 },
    { id: uuid(), code: 'BRIDAL5000', description: 'Flat ₹5,000 privilege on Bridal Collection', discountType: 'flat', discountValue: 5000, minOrderAmount: 100000, usageLimit: 200 },
    { id: uuid(), code: 'WELCOME500', description: '₹500 welcome gift on first order', discountType: 'flat', discountValue: 500, minOrderAmount: 10000, usageLimit: 1000 },
  ]).run();

  // 9. Homepage Sections (21 configurable sections) & Banners
  const sections = [
    ['announcement_bar', 'Announcement Bar', 'Complimentary Insured Express Delivery & Lifetime Buyback Guarantee', 1],
    ['hero', 'Hero Campaign', 'Timeless Gold, Sculpted for Today', 2],
    ['shop_by_category', 'Shop by Category', 'Explore our signature fine jewellery silhouettes', 3],
    ['new_arrivals', 'New Arrivals', 'Freshly crafted from our Mumbai atelier', 4],
    ['bestsellers', 'Bestselling Creations', 'Most loved pieces by Arnika patrons', 5],
    ['everyday_collection', 'Everyday Jewellery', 'Weightless 18K gold designed for daily radiance', 6],
    ['work_occasion', 'Work & Occasion', 'Refined geometric elegance for modern spaces', 7],
    ['bridal_collection', 'Wedding & Bridal', 'Heirloom Polki, Kundan & Jadau masterpieces', 8],
    ['gold_diamond_edit', 'Gold & Diamond Edit', 'Certified natural diamonds in 18K & 22K gold', 9],
    ['interactive_3d', '3D Atelier Showcase', 'Inspect every facet in real-time 3D', 10],
    ['brand_story', 'Editorial Brand Story', 'Where heritage karigari meets contemporary minimalism', 11],
    ['craftsmanship', 'Heritage & Craftsmanship', '240+ hours of hand-setting and finishing', 12],
    ['hallmark_assurance', 'BIS Hallmark & Quality Assurance', '100% HUID verified purity & IGI certified diamonds', 13],
    ['featured_collections', 'Curated Collections', 'Signature worlds of Arnika', 14],
    ['customer_reviews', 'Patron Stories', 'Words from our discerning collectors', 15],
    ['social_gallery', 'As Seen On You', '@arnikafinejewels on Instagram', 16],
    ['newsletter', 'Private Atelier Invitations', 'Receive early access to limited editions and gold rate alerts', 17],
    ['store_locator', 'Visit Our Boutiques', 'Mumbai • New Delhi • Bengaluru', 18],
  ] as const;

  db.insert(s.homepageSections)
    .values(
      sections.map(([key, title, subtitle, order]) => ({
        id: uuid(),
        sectionKey: key,
        title,
        subtitle,
        displayOrder: order,
        isActive: true,
        configJson: JSON.stringify({ limit: 8 }),
      }))
    )
    .run();

  db.insert(s.banners).values([
    {
      id: uuid(),
      title: 'The Aurelia Bridal Edit',
      subtitle: 'Handcrafted 22K Polki & Natural Diamond Heirlooms',
      imageUrl: 'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?auto=format&fit=crop&w=1600&q=85',
      ctaText: 'Explore Bridal',
      ctaLink: '/shop?collection=aurelia-bridal',
      placement: 'hero',
      displayOrder: 1,
    },
    {
      id: uuid(),
      title: 'Lumina Everyday Solitaires',
      subtitle: 'Weightless 18K Gold Crafted for Effortless Radiance',
      imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=85',
      ctaText: 'Shop Everyday',
      ctaLink: '/shop?collection=lumina-everyday',
      placement: 'promo',
      displayOrder: 2,
    },
  ]).run();

  // 10. CMS Pages & Settings & Notification Templates
  db.insert(s.cmsPages).values([
    { id: uuid(), title: 'About Arnika', slug: 'about-us', content: 'Founded on the ethos of sculptural Indian luxury, Arnika pairs centuries-old karigari with contemporary architectural minimalism. Every piece is BIS HUID hallmarked and crafted in conflict-free diamonds.' },
    { id: uuid(), title: 'Privacy Policy', slug: 'privacy-policy', content: 'Arnika Fine Jewellery respects your privacy and protects personal and transaction data with enterprise encryption.' },
    { id: uuid(), title: 'Terms & Conditions', slug: 'terms-and-conditions', content: 'All prices are inclusive of applicable GST. Dynamic gold rates apply at checkout and are locked upon order confirmation.' },
    { id: uuid(), title: 'Return & Exchange Policy', slug: 'return-policy', content: '15-day return and lifetime exchange policy applies to unworn pieces with intact security tags and original BIS/IGI certificates. Custom engraved pieces and gold coins are non-returnable.' },
    { id: uuid(), title: 'Shipping Policy', slug: 'shipping-policy', content: 'All orders are 100% transit-insured and dispatched via armoured/insured courier with OTP-verified handover.' },
  ]).run();

  db.insert(s.settings).values([
    { id: uuid(), key: 'site_name', value: 'Arnika Fine Jewellery', group: 'general', isPublic: true },
    { id: uuid(), key: 'support_email', value: 'concierge@arnika-jewels.example', group: 'general', isPublic: true },
    { id: uuid(), key: 'support_phone', value: '+91 22 4001 2200', group: 'general', isPublic: true },
    { id: uuid(), key: 'return_window_days', value: '15', group: 'policy', isPublic: true },
    { id: uuid(), key: 'free_shipping_threshold', value: '25000', group: 'shipping', isPublic: true },
    { id: uuid(), key: 'cod_enabled', value: 'true', group: 'payment', isPublic: true },
    { id: uuid(), key: 'cod_max_amount', value: '50000', group: 'payment', isPublic: true },
    { id: uuid(), key: 'ga4_measurement_id', value: '', group: 'analytics', isPublic: true },
    { id: uuid(), key: 'gtm_id', value: '', group: 'analytics', isPublic: true },
    { id: uuid(), key: 'gsc_verification', value: '', group: 'seo', isPublic: true },
  ]).run();

  db.insert(s.notificationTemplates).values([
    { id: uuid(), event: 'order_placed', channel: 'email', subject: 'Your Arnika Order {{orderNumber}} is Confirmed', bodyTemplate: 'Dear {{customerName}}, thank you for your order {{orderNumber}} totalling ₹{{totalAmount}}.' },
    { id: uuid(), event: 'order_shipped', channel: 'email', subject: 'Your Arnika Creation Has Shipped ({{trackingNumber}})', bodyTemplate: 'Your insured parcel is on its way. Tracking: {{trackingNumber}}.' },
    { id: uuid(), event: 'refund_processed', channel: 'email', subject: 'Refund Processed for Order {{orderNumber}}', bodyTemplate: 'A refund of ₹{{amount}} has been initiated to your original payment method.' },
  ]).run();

  // 11. Sample Order for Customer so dashboards have real data immediately
  const firstProd = db.select().from(s.products).where(eq(s.products.sku, 'ARN-RNG-101')).get();
  if (firstProd) {
    const orderId = uuid();
    db.insert(s.orders).values({
      id: orderId,
      orderNumber: 'ARN-2026-10001',
      userId: userByRole['customer'],
      storeId: storeMumbaiId,
      assignedEmployeeId: userByRole['employee'],
      status: 'delivered',
      paymentStatus: 'captured',
      paymentMethod: 'razorpay',
      subtotal: 68900,
      discountAmount: 0,
      taxAmount: 2067,
      shippingCharge: 0,
      totalAmount: 70967,
      shippingAddressSnapshot: JSON.stringify({ recipientName: 'Ananya Sharma', phone: '+919800000007', addressLine1: '402, Sea Breeze Residences', city: 'Mumbai', state: 'Maharashtra', postalCode: '400018' }),
      trackingNumber: 'ARN-EXP-99012',
      carrierName: 'Arnika Insured Express',
      deliveredAt: new Date().toISOString(),
    }).run();

    db.insert(s.orderItems).values({
      id: uuid(),
      orderId,
      productId: firstProd.id,
      productName: firstProd.name,
      sku: firstProd.sku,
      quantity: 1,
      unitPrice: 68900,
      taxAmount: 2067,
      totalPrice: 70967,
      appliedRateSnapshot: JSON.stringify({ metalType: 'Gold', purity: '18K', ratePerGram: 5890, goldWeightGrams: 3.4, diamondWeightCarats: 0.45, makingCharges: 8500, taxRatePercent: 3 }),
    }).run();

    db.insert(s.orderStatusHistory).values([
      { id: uuid(), orderId, fromStatus: null, toStatus: 'pending', comment: 'Order placed' },
      { id: uuid(), orderId, fromStatus: 'pending', toStatus: 'confirmed', comment: 'Payment verified' },
      { id: uuid(), orderId, fromStatus: 'confirmed', toStatus: 'delivered', comment: 'Delivered with OTP verification' },
    ]).run();

    db.insert(s.invoices).values({
      id: uuid(),
      invoiceNumber: 'INV-2026-10001',
      orderId,
      subtotal: 68900,
      cgst: 1033.5,
      sgst: 1033.5,
      igst: 0,
      totalAmount: 70967,
    }).run();
  }

  console.log('Arnika Jewels database seeded successfully.');
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
