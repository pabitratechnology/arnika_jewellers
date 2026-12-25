# Arnika Fine Jewellery — Enterprise E-Commerce Ecosystem

A full-stack luxury jewellery e-commerce platform inspired by contemporary Indian fine jewellery aesthetics, built with **React + TypeScript + Three.js**, **Node.js + Express + SQLite (Drizzle ORM)**, and **React Native (Expo)**.

## Architecture
- `frontend/` — Customer-facing storefront, 3D atelier viewer, and 6 role-based operational dashboards (`Super Admin`, `Admin`, `Store Manager`, `Employee`, `Warehouse Manager`, `Delivery`, `Customer`).
- `backend/` — Modular REST API (`/api/v1`), JWT + refresh token rotation, RBAC permissions, SQLite WAL database, Multer + Sharp WebP image pipeline, transactional inventory & order lifecycle, and payment webhook verification.
- `mobile/` — React Native Expo Router app for Android & iOS sharing the same REST APIs.
- `docs/` — Complete API, database schema, installation, user roles, and production deployment documentation.

## Quick Start
```bash
# 1. Backend
cd backend
npm install
npm run migrate
npm run seed
npm run dev

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

See [docs/INSTALLATION.md](./docs/INSTALLATION.md) and [docs/USER_ROLES.md](./docs/USER_ROLES.md) for demo credentials and setup details.
