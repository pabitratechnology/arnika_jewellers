import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { eq, and, gt } from 'drizzle-orm';
import { getDb, withTransaction } from '../database/connection';
import {
  addresses,
  users,
  roles,
  userRoles,
  userSessions,
  otpVerifications,
  customerProfiles,
  employeeProfiles,
} from '../database/schema';
import { env } from '../config/env';
import { AppError, asyncHandler } from '../utils/errors';
import { authenticate, loadUserAuthContext } from '../middleware/auth';
import { recordAuditLog } from '../utils/audit';
import { sendNotification } from '../notifications/notificationService';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: { success: false, code: 'RATE_LIMITED', message: 'Too many authentication attempts, please try again later.' },
});

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function issueTokens(userId: string, tokenFamily?: string, deviceInfo?: string, ipAddress?: string) {
  const db = getDb();
  const family = tokenFamily || uuid();
  const accessToken = jwt.sign({ sub: userId, type: 'access' }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRY as jwt.SignOptions['expiresIn'],
  });
  const refreshToken = jwt.sign({ sub: userId, type: 'refresh', family }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRY as jwt.SignOptions['expiresIn'],
  });

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.insert(userSessions)
    .values({
      id: uuid(),
      userId,
      refreshTokenHash: hashToken(refreshToken),
      tokenFamily: family,
      deviceInfo: deviceInfo || 'web',
      ipAddress: ipAddress || '',
      expiresAt,
    })
    .run();

  return { accessToken, refreshToken };
}

const registerSchema = z.object({
  firstName: z.string().min(1).max(60).optional(),
  lastName: z.string().max(60).optional(),
  fullName: z.string().min(2).max(100).optional(),
  email: z.string().email(),
  phone: z.string().min(10).max(20),
  password: z.string().min(8).max(100),
  confirmPassword: z.string(),
  isOver18: z.literal(true),
  acceptTerms: z.literal(true),
  emailOtp: z.string().length(6).optional(),
  address: z.object({
    addressLine1: z.string().min(3),
    city: z.string().min(2),
    state: z.string().min(2),
    postalCode: z.string().min(5).max(10),
  }).optional(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
}).refine((d) => Boolean(d.fullName || d.firstName), {
  message: 'First name or full name is required',
  path: ['firstName'],
});

router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const db = getDb();
    const normEmail = data.email.toLowerCase().trim();

    const existing = db.select().from(users).where(eq(users.email, normEmail)).get();
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    const customerRole = db.select().from(roles).where(eq(roles.slug, 'customer')).get();
    if (!customerRole) throw new AppError('Customer role not configured', 500);

    let emailVerified = false;
    if (data.emailOtp) {
      const otpRecord = db
        .select()
        .from(otpVerifications)
        .where(
          and(
            eq(otpVerifications.target, normEmail),
            eq(otpVerifications.purpose, 'register'),
            eq(otpVerifications.isUsed, false),
            gt(otpVerifications.expiresAt, new Date().toISOString())
          )
        )
        .all()
        .pop();

      if (!otpRecord || otpRecord.otpHash !== hashToken(data.emailOtp)) {
        throw new AppError('Invalid or expired Email OTP', 400, 'INVALID_OTP');
      }
      db.update(otpVerifications).set({ isUsed: true }).where(eq(otpVerifications.id, otpRecord.id)).run();
      emailVerified = true;
    }

    const resolvedFullName = (data.fullName || `${data.firstName || ''} ${data.lastName || ''}`).trim();
    const userId = uuid();
    const passwordHash = await bcrypt.hash(data.password, env.BCRYPT_ROUNDS);

    withTransaction((tx) => {
      tx.insert(users)
        .values({
          id: userId,
          fullName: resolvedFullName,
          email: normEmail,
          phone: data.phone.trim(),
          passwordHash,
          isEmailVerified: emailVerified,
          isPhoneVerified: false,
        })
        .run();

      tx.insert(userRoles).values({ id: uuid(), userId, roleId: customerRole.id }).run();
      tx.insert(customerProfiles).values({ id: uuid(), userId, notes: 'Age 18+ declared at registration' }).run();

      if (data.address) {
        tx.insert(addresses)
          .values({
            id: uuid(),
            userId,
            label: 'Home',
            recipientName: resolvedFullName,
            phone: data.phone.trim(),
            addressLine1: data.address.addressLine1.trim(),
            city: data.address.city.trim(),
            state: data.address.state.trim(),
            postalCode: data.address.postalCode.trim(),
            country: 'India',
            isDefault: true,
          })
          .run();
      }
    });

    let devOtpPreview: string | undefined;
    if (!emailVerified) {
      const otpCode = String(Math.floor(100000 + Math.random() * 900000));
      db.insert(otpVerifications)
        .values({
          id: uuid(),
          userId,
          target: normEmail,
          channel: 'email',
          purpose: 'register',
          otpHash: hashToken(otpCode),
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        })
        .run();
      devOtpPreview = env.NODE_ENV !== 'production' ? otpCode : undefined;

      await sendNotification({
        userId,
        email: normEmail,
        event: 'registration',
        title: 'Welcome to Arnika Fine Jewellery',
        message: `Your email verification OTP is ${otpCode}. It expires in 10 minutes.`,
      });
    }

    const tokens = issueTokens(userId, undefined, req.headers['user-agent'], req.ip);
    const ctx = loadUserAuthContext(userId);

    res.status(201).json({
      success: true,
      data: {
        user: ctx,
        ...tokens,
        isEmailVerified: emailVerified,
        devOtpPreview,
      },
    });
  })
);

const loginSchema = z.object({
  identifier: z.string().min(3), // email or phone
  password: z.string().min(1),
});

router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { identifier, password } = loginSchema.parse(req.body);
    const db = getDb();
    const norm = identifier.trim().toLowerCase();

    const user =
      db.select().from(users).where(eq(users.email, norm)).get() ||
      db.select().from(users).where(eq(users.phone, identifier.trim())).get();

    if (!user || !user.isActive || user.deletedAt) {
      throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    db.update(users).set({ lastLoginAt: new Date().toISOString() }).where(eq(users.id, user.id)).run();
    const tokens = issueTokens(user.id, undefined, req.headers['user-agent'], req.ip);
    const ctx = loadUserAuthContext(user.id);

    recordAuditLog({
      userId: user.id,
      action: 'LOGIN',
      entityType: 'user',
      entityId: user.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({ success: true, data: { user: ctx, ...tokens } });
  })
);

router.post(
  '/otp/send',
  authLimiter,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      target: z.string().min(3),
      channel: z.enum(['email', 'sms']).default('email'),
      purpose: z.enum(['register', 'login', 'reset_password']).default('login'),
    });
    const { target, channel, purpose } = schema.parse(req.body);
    const db = getDb();
    const normTarget = target.trim().toLowerCase();

    const user =
      db.select().from(users).where(eq(users.email, normTarget)).get() ||
      db.select().from(users).where(eq(users.phone, target.trim())).get();

    if ((purpose === 'login' || purpose === 'reset_password') && !user) {
      throw new AppError('No account found with this email or mobile number', 404, 'ACCOUNT_NOT_FOUND');
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    db.insert(otpVerifications)
      .values({
        id: uuid(),
        userId: user?.id || null,
        target: normTarget,
        channel,
        purpose,
        otpHash: hashToken(otpCode),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      })
      .run();

    if (user) {
      await sendNotification({
        userId: user.id,
        email: channel === 'email' ? user.email : undefined,
        event: 'otp_verification',
        title: 'Your Arnika Verification Code',
        message: `Your one-time verification code is ${otpCode}. Valid for 10 minutes.`,
      });
    }

    res.json({
      success: true,
      message: 'OTP sent if account exists',
      devOtpPreview: env.NODE_ENV !== 'production' ? otpCode : undefined,
    });
  })
);

router.post(
  '/otp/verify',
  authLimiter,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      target: z.string().min(3),
      otp: z.string().trim().length(6),
      purpose: z.enum(['register', 'login', 'reset_password']).default('login'),
    });
    const { target, otp, purpose } = schema.parse(req.body);
    const db = getDb();
    const normTarget = target.trim().toLowerCase();

    const record = db
      .select()
      .from(otpVerifications)
      .where(
        and(
          eq(otpVerifications.target, normTarget),
          eq(otpVerifications.purpose, purpose),
          eq(otpVerifications.isUsed, false),
          gt(otpVerifications.expiresAt, new Date().toISOString())
        )
      )
      .all()
      .pop();

    if (!record || record.attempts >= 5) {
      throw new AppError('Invalid or expired OTP', 400, 'INVALID_OTP');
    }

    if (record.otpHash !== hashToken(otp)) {
      db.update(otpVerifications)
        .set({ attempts: record.attempts + 1 })
        .where(eq(otpVerifications.id, record.id))
        .run();
      throw new AppError('Incorrect OTP code', 400, 'INCORRECT_OTP');
    }

    db.update(otpVerifications).set({ isUsed: true }).where(eq(otpVerifications.id, record.id)).run();

    if (record.userId && purpose === 'register') {
      db.update(users)
        .set({ isEmailVerified: record.channel === 'email', isPhoneVerified: record.channel === 'sms' })
        .where(eq(users.id, record.userId))
        .run();
    }

    if (purpose === 'login' && record.userId) {
      const tokens = issueTokens(record.userId, undefined, req.headers['user-agent'], req.ip);
      const ctx = loadUserAuthContext(record.userId);
      return res.json({ success: true, data: { user: ctx, ...tokens } });
    }

    res.json({ success: true, message: 'OTP verified successfully' });
  })
);

router.post(
  '/reset-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      otp: z.string().length(6),
      newPassword: z.string().min(8),
    });
    const { email, otp, newPassword } = schema.parse(req.body);
    const db = getDb();
    const norm = email.toLowerCase();

    const record = db
      .select()
      .from(otpVerifications)
      .where(
        and(
          eq(otpVerifications.target, norm),
          eq(otpVerifications.purpose, 'reset_password'),
          eq(otpVerifications.isUsed, false),
          gt(otpVerifications.expiresAt, new Date().toISOString())
        )
      )
      .all()
      .pop();

    if (!record || record.otpHash !== hashToken(otp)) {
      throw new AppError('Invalid or expired reset OTP', 400, 'INVALID_OTP');
    }

    const user = db.select().from(users).where(eq(users.email, norm)).get();
    if (!user) throw new AppError('User not found', 404);

    const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
    withTransaction((tx) => {
      tx.update(otpVerifications).set({ isUsed: true }).where(eq(otpVerifications.id, record.id)).run();
      tx.update(users).set({ passwordHash, updatedAt: new Date().toISOString() }).where(eq(users.id, user.id)).run();
      tx.update(userSessions).set({ isRevoked: true }).where(eq(userSessions.userId, user.id)).run();
    });

    res.json({ success: true, message: 'Password reset successful. Please sign in.' });
  })
);

router.post(
  '/change-password-with-previous',
  authLimiter,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      previousPassword: z.string().min(1),
      newPassword: z.string().min(8),
    });
    const { email, previousPassword, newPassword } = schema.parse(req.body);
    const db = getDb();
    const norm = email.toLowerCase().trim();

    const user = db.select().from(users).where(eq(users.email, norm)).get();
    if (!user || !user.isActive || user.deletedAt) {
      throw new AppError('Account not found', 404, 'NOT_FOUND');
    }

    const validPrev = await bcrypt.compare(previousPassword, user.passwordHash);
    if (!validPrev) {
      throw new AppError('Previous password is incorrect', 401, 'INVALID_PREVIOUS_PASSWORD');
    }

    const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
    withTransaction((tx) => {
      tx.update(users).set({ passwordHash, updatedAt: new Date().toISOString() }).where(eq(users.id, user.id)).run();
      tx.update(userSessions).set({ isRevoked: true }).where(eq(userSessions.userId, user.id)).run();
    });

    res.json({ success: true, message: 'Password updated successfully using previous password. Please sign in.' });
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const { refreshToken } = z.object({ refreshToken: z.string().min(10) }).parse(req.body);
    const db = getDb();

    let payload: { sub: string; family: string; type: string };
    try {
      payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { sub: string; family: string; type: string };
    } catch {
      throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH');
    }

    const tokenHash = hashToken(refreshToken);
    const session = db
      .select()
      .from(userSessions)
      .where(and(eq(userSessions.refreshTokenHash, tokenHash), eq(userSessions.userId, payload.sub)))
      .get();

    if (!session || session.isRevoked || session.expiresAt < new Date().toISOString()) {
      // Token reuse detected -> revoke entire token family
      if (session) {
        db.update(userSessions).set({ isRevoked: true }).where(eq(userSessions.tokenFamily, session.tokenFamily)).run();
      }
      throw new AppError('Session revoked or expired', 401, 'SESSION_REVOKED');
    }

    // Rotate refresh token
    db.update(userSessions).set({ isRevoked: true }).where(eq(userSessions.id, session.id)).run();
    const tokens = issueTokens(payload.sub, session.tokenFamily, req.headers['user-agent'], req.ip);

    res.json({ success: true, data: tokens });
  })
);

router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req, res) => {
    const { refreshToken } = req.body || {};
    const db = getDb();
    if (refreshToken) {
      db.update(userSessions)
        .set({ isRevoked: true })
        .where(eq(userSessions.refreshTokenHash, hashToken(refreshToken)))
        .run();
    }
    res.json({ success: true, message: 'Logged out' });
  })
);

router.post(
  '/logout-all',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    db.update(userSessions).set({ isRevoked: true }).where(eq(userSessions.userId, req.user!.id)).run();
    res.json({ success: true, message: 'Logged out from all devices' });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const user = db.select().from(users).where(eq(users.id, req.user!.id)).get();
    const customerProfile = db.select().from(customerProfiles).where(eq(customerProfiles.userId, req.user!.id)).get();
    const employeeProfile = db.select().from(employeeProfiles).where(eq(employeeProfiles.userId, req.user!.id)).get();

    res.json({
      success: true,
      data: {
        ...req.user,
        phone: user?.phone,
        avatarUrl: user?.avatarUrl,
        isEmailVerified: user?.isEmailVerified,
        isPhoneVerified: user?.isPhoneVerified,
        customerProfile: customerProfile || null,
        employeeProfile: employeeProfile || null,
      },
    });
  })
);

router.patch(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      fullName: z.string().min(2).optional(),
      phone: z.string().min(10).optional(),
      preferredMetal: z.string().optional(),
      ringSize: z.string().optional(),
      bangleSize: z.string().optional(),
      notificationPrefs: z.record(z.boolean()).optional(),
    });
    const data = schema.parse(req.body);
    const db = getDb();

    if (data.fullName || data.phone) {
      db.update(users)
        .set({
          ...(data.fullName ? { fullName: data.fullName } : {}),
          ...(data.phone ? { phone: data.phone } : {}),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(users.id, req.user!.id))
        .run();
    }

    const cp = db.select().from(customerProfiles).where(eq(customerProfiles.userId, req.user!.id)).get();
    if (cp && (data.preferredMetal || data.ringSize || data.bangleSize || data.notificationPrefs)) {
      db.update(customerProfiles)
        .set({
          ...(data.preferredMetal ? { preferredMetal: data.preferredMetal } : {}),
          ...(data.ringSize ? { ringSize: data.ringSize } : {}),
          ...(data.bangleSize ? { bangleSize: data.bangleSize } : {}),
          ...(data.notificationPrefs ? { notificationPrefs: JSON.stringify(data.notificationPrefs) } : {}),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(customerProfiles.id, cp.id))
        .run();
    }

    res.json({ success: true, message: 'Profile updated' });
  })
);

export default router;
