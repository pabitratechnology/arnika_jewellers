# Database Schema (SQLite + Drizzle ORM)

The SQLite database uses **WAL mode** (`journal_mode = WAL`), **Foreign Keys** (`foreign_keys = ON`), and **5,000 ms busy timeout** for safe concurrent transactions.

## Core Table Groups (`backend/src/database/schema/`)
- **Auth & RBAC (`auth.ts`)**: `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_sessions`, `otp_verifications`, `customer_profiles`, `employee_profiles`.
- **Organization (`org.ts`)**: `stores`, `store_employees`, `warehouses`, `suppliers`, `attendance`, `employee_tasks`, `store_expenses`.
- **Catalog & Pricing (`catalog.ts`)**: `categories`, `brands`, `collections`, `products`, `product_variants`, `product_images`, `product_certifications`, `gold_rates`, `pricing_rules`.
- **Inventory (`inventory.ts`)**: `inventory`, `inventory_movements`, `purchase_orders`, `purchase_order_items`.
- **Commerce & Fulfilment (`commerce.ts`)**: `carts`, `cart_items`, `wishlists`, `wishlist_items`, `addresses`, `orders`, `order_items`, `order_status_history`, `payments`, `payment_transactions`, `invoices`, `shipments`, `delivery_assignments`, `cancellation_requests`, `return_requests`, `return_items`, `refunds`, `exchange_requests`, `coupons`, `promotions`, `reviews`, `support_tickets`.
- **CMS, SEO & System (`cms.ts`)**: `notifications`, `notification_templates`, `cms_pages`, `homepage_sections`, `banners`, `seo_metadata`, `redirects`, `audit_logs`, `settings`.

## PostgreSQL Migration Readiness
All business logic accesses the database via Drizzle ORM schema definitions, making future migration to `drizzle-orm/node-postgres` straightforward without rewriting application controllers.
