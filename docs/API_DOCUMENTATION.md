# API Documentation (`/api/v1`)

Base URL: `http://localhost:5000/api/v1`

## Authentication (`/auth`)
- `POST /auth/register` — Register customer account & issue email verification OTP.
- `POST /auth/login` — Login with email/phone and password; returns `accessToken`, `refreshToken`, and `user`.
- `POST /auth/otp/send` & `POST /auth/otp/verify` — Send and verify 6-digit OTPs (`register`, `login`, `reset_password`).
- `POST /auth/reset-password` — Reset password using OTP and revoke active sessions.
- `POST /auth/refresh` — Rotate refresh token (detects reuse and revokes token family).
- `POST /auth/logout` & `POST /auth/logout-all` — Revoke current or all device sessions.
- `GET /auth/me` & `PATCH /auth/me` — Fetch/update authenticated user profile.

## Catalog & Pricing
- `GET /categories`, `POST /categories`
- `GET /collections`, `POST /collections`
- `GET /gold-rates`, `POST /gold-rates` — Live metal rates per gram (`24K`, `22K`, `18K`, `14K`, `925`).
- `GET /products` — Filter by `category`, `collection`, `metal`, `purity`, `occasion`, `minPrice`, `maxPrice`, `q`, `sort`, `page`, `limit`.
- `GET /products/suggestions?q=...` — Typeahead search by name, SKU, or occasion.
- `GET /products/:slugOrId` — Full product details, live price breakdown, variants, images, certifications, reviews, related products.
- `POST /products`, `PATCH /products/:id`, `DELETE /products/:id`, `POST /products/upload-image`

## Cart, Wishlist & Checkout
- `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:itemId`, `DELETE /cart/items/:itemId`, `POST /cart/apply-coupon`
- `GET /wishlist`, `POST /wishlist/toggle`
- `GET /addresses`, `POST /addresses`
- `GET /shipping/check-pincode/:pincode`
- `POST /checkout/orders` — Transactional order creation with atomic stock reservation & rate snapshot.
- `POST /payments/verify` & `POST /payments/webhook/:gateway` — Idempotent payment verification & HMAC-SHA256 webhook handler.

## Orders, Cancellations, Returns & Refunds
- `GET /my-orders`, `GET /orders/:id`, `GET /orders` (staff), `PATCH /orders/:id/status`
- `POST /orders/:id/cancel-request`, `GET /cancellations`, `PATCH /cancellations/:id/review`
- `POST /orders/:id/return-request`, `POST /returns/upload-evidence`, `GET /my-returns`, `GET /returns`, `PATCH /returns/:id/inspect`
- `GET /refunds`, `PATCH /refunds/:id/process`
- `POST /orders/:id/exchange-request`

## Inventory, Operations, CMS & Analytics
- `GET /inventory`, `POST /inventory/adjust`, `GET /inventory/movements`, `GET /warehouses`, `GET /suppliers`, `POST /suppliers`, `GET /purchase-orders`, `POST /purchase-orders`
- `GET /stores`, `GET /store-expenses`, `POST /store-expenses`
- `GET /employee/attendance`, `POST /employee/attendance/check-in`, `POST /employee/attendance/check-out`, `GET /employee/tasks`, `POST /employee/tasks`, `PATCH /employee/tasks/:id`
- `GET /delivery/assignments`, `POST /delivery/assign`, `PATCH /delivery/assignments/:id/status`
- `GET /customers`, `GET /support/tickets`, `POST /support/tickets`
- `GET /cms/homepage`, `PATCH /cms/homepage/:id`, `GET /cms/pages/:slug`
- `GET /seo/metadata`, `PUT /seo/metadata`, `GET /seo/sitemap.xml`, `GET /robots.txt`
- `GET /analytics/overview`, `GET /analytics/export/orders.csv`, `GET /audit-logs`, `POST /system/backup`
