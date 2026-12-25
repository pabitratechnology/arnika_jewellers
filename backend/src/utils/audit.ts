import { v4 as uuid } from 'uuid';
import { getDb } from '../database/connection';
import { auditLogs } from '../database/schema';

export function recordAuditLog(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: unknown;
  newValues?: unknown;
  ipAddress?: string;
  userAgent?: string;
}) {
  try {
    const db = getDb();
    db.insert(auditLogs)
      .values({
        id: uuid(),
        userId: params.userId || null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId || null,
        oldValuesJson: params.oldValues ? JSON.stringify(params.oldValues) : null,
        newValuesJson: params.newValues ? JSON.stringify(params.newValues) : null,
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent || null,
      })
      .run();
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}
