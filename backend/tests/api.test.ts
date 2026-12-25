import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { setTestDatabase, closeDatabase } from '../src/database/connection';
import { seedDatabase } from '../src/database/seed';
import { createApp } from '../src/app';

const app = createApp();

let customerToken = '';
let customerRefresh = '';
let adminToken = '';
let superAdminToken = '';
let productId = '';
let orderId = '';
let cancelReqId = '';

describe('Arnika E-Commerce REST API & RBAC Integration Tests', () => {
  beforeAll(async () => {
    setTestDatabase(':memory:');
    await seedDatabase();
  });

  afterAll(() => {
    closeDatabase();
  });

  it('authenticates customer and rotates refresh token', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'customer@arnika-demo.com', password: 'Customer@2026' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.accessToken).toBeTruthy();
    customerToken = loginRes.body.data.accessToken;
    customerRefresh = loginRes.body.data.refreshToken;

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: customerRefresh });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    customerToken = refreshRes.body.data.accessToken;

    // Reusing old refresh token must be rejected
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: customerRefresh });
    expect(reuseRes.status).toBe(401);
  });

  it('enforces RBAC: blocks customer from admin, warehouse, and audit endpoints', async () => {
    const r1 = await request(app).get('/api/v1/analytics/overview').set('Authorization', `Bearer ${customerToken}`);
    expect(r1.status).toBe(403);

    const r2 = await request(app).get('/api/v1/audit-logs').set('Authorization', `Bearer ${customerToken}`);
    expect(r2.status).toBe(403);

    const r3 = await request(app).get('/api/v1/inventory').set('Authorization', `Bearer ${customerToken}`);
    expect(r3.status).toBe(403);
  });

  it('allows admin & super_admin logins and authorized access', async () => {
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'admin@arnika-demo.com', password: 'Admin@2026' });
    expect(adminRes.status).toBe(200);
    adminToken = adminRes.body.data.accessToken;

    const saRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'superadmin@arnika-demo.com', password: 'SuperAdmin@2026' });
    expect(saRes.status).toBe(200);
    superAdminToken = saRes.body.data.accessToken;

    const auditRes = await request(app).get('/api/v1/audit-logs').set('Authorization', `Bearer ${superAdminToken}`);
    expect(auditRes.status).toBe(200);
  });

  it('lists products with price breakdown and supports cart -> checkout -> idempotent payment', async () => {
    const prodRes = await request(app).get('/api/v1/products');
    expect(prodRes.status).toBe(200);
    expect(prodRes.body.data.length).toBeGreaterThan(0);
    productId = prodRes.body.data[0].id;
    expect(prodRes.body.data[0].priceBreakdown.totalPrice).toBeGreaterThan(0);

    const addCartRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId, quantity: 1 });
    expect(addCartRes.status).toBe(200);
    expect(addCartRes.body.data.items.length).toBe(1);

    const checkoutRes = await request(app)
      .post('/api/v1/checkout/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        paymentMethod: 'razorpay',
        shippingAddress: {
          recipientName: 'Ananya Sharma',
          phone: '+919800000007',
          addressLine1: '402 Sea Breeze',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400018',
        },
      });
    expect(checkoutRes.status).toBe(201);
    orderId = checkoutRes.body.data.id;

    // Verify payment idempotently
    const pay1 = await request(app)
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId, gatewayTransactionId: 'tx_test_12345' });
    expect(pay1.status).toBe(200);

    const pay2 = await request(app)
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId, gatewayTransactionId: 'tx_test_12345' });
    expect(pay2.status).toBe(200);
    expect(pay2.body.message).toContain('idempotent');
  });

  it('handles cancellation request without auto-refunding until admin approves', async () => {
    const cancelRes = await request(app)
      .post(`/api/v1/orders/${orderId}/cancel-request`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Ordered wrong ring size' });
    expect(cancelRes.status).toBe(201);
    cancelReqId = cancelRes.body.data.id;

    // Order must be cancellation_requested, NOT refunded
    const orderRes = await request(app)
      .get(`/api/v1/orders/${orderId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(orderRes.body.data.status).toBe('cancellation_requested');

    // Admin approves cancellation
    const reviewRes = await request(app)
      .patch(`/api/v1/cancellations/${cancelReqId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approved', reviewNotes: 'Approved before dispatch' });
    expect(reviewRes.status).toBe(200);
  });
});
