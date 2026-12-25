import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/errors';
import { getDb } from '../database/connection';
import { permissions, rolePermissions, roles, storeEmployees, userRoles, users } from '../database/schema';
import { eq } from 'drizzle-orm';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  permissions: string[];
  storeIds: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function loadUserAuthContext(userId: string): AuthUser | null {
  const db = getDb();
  const user = db.select().from(users).where(eq(users.id, userId)).get();
  if (!user || !user.isActive || user.deletedAt) return null;

  const userRoleRows = db
    .select({ roleId: roles.id, slug: roles.slug })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, userId))
    .all();

  const roleSlugs = userRoleRows.map((r) => r.slug);
  const permSet = new Set<string>();

  for (const r of userRoleRows) {
    const rp = db
      .select({ code: permissions.code })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, r.roleId))
      .all();
    rp.forEach((p) => permSet.add(p.code));
  }

  const assignedStores = db
    .select({ storeId: storeEmployees.storeId })
    .from(storeEmployees)
    .where(eq(storeEmployees.userId, userId))
    .all();

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    roles: roleSlugs,
    permissions: Array.from(permSet),
    storeIds: assignedStores.map((s) => s.storeId),
  };
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : req.cookies?.accessToken;
  if (!token) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string; type?: string };
    if (payload.type && payload.type !== 'access') {
      return next(new AppError('Invalid token type', 401, 'INVALID_TOKEN'));
    }
    const ctx = loadUserAuthContext(payload.sub);
    if (!ctx) {
      return next(new AppError('Account is inactive or not found', 401, 'UNAUTHORIZED'));
    }
    req.user = ctx;
    next();
  } catch {
    return next(new AppError('Invalid or expired access token', 401, 'TOKEN_EXPIRED'));
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : req.cookies?.accessToken;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string };
    const ctx = loadUserAuthContext(payload.sub);
    if (ctx) req.user = ctx;
  } catch {
    // ignore invalid optional token
  }
  next();
}

export function requireRoles(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (req.user.roles.includes('super_admin')) {
      return next();
    }
    const hasRole = req.user.roles.some((r) => allowedRoles.includes(r));
    if (!hasRole) {
      return next(new AppError('Insufficient role privileges', 403, 'FORBIDDEN'));
    }
    next();
  };
}

export function requirePermissions(...requiredPerms: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (req.user.roles.includes('super_admin')) {
      return next();
    }
    const hasAll = requiredPerms.every((p) => req.user!.permissions.includes(p));
    if (!hasAll) {
      return next(new AppError('Missing required permission', 403, 'FORBIDDEN'));
    }
    next();
  };
}
