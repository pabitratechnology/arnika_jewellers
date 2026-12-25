# Installation Guide

## Prerequisites
- Node.js v20+ (tested on v22.17.0)
- npm v10+

## Setup Steps
1. Copy `.env.example` to `.env` at the project root (and/or inside `backend/.env`) and configure secrets.
2. **Backend**:
   ```bash
   cd backend
   npm install
   npm run migrate
   npm run seed
   npm run dev
   ```
3. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. **Mobile (Expo)**:
   ```bash
   cd mobile
   npm install
   npx expo start
   ```
   Set `EXPO_PUBLIC_API_URL` to your machine's LAN IP (e.g. `http://192.168.1.10:5000/api/v1`) when testing on a physical device.
