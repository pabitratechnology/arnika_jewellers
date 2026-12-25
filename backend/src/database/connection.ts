import Database from 'better-sqlite3';
import { drizzle, BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env';
import * as schema from './schema';

let sqliteInstance: Database.Database | null = null;
let dbInstance: BetterSQLite3Database<typeof schema> | null = null;

export function createDatabase(dbPath?: string): {
  sqlite: Database.Database;
  db: BetterSQLite3Database<typeof schema>;
} {
  const targetPath = dbPath || env.DATABASE_PATH;
  if (targetPath !== ':memory:') {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const sqlite = new Database(targetPath);
  // Enable WAL mode for high concurrency, foreign keys for referential integrity
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('synchronous = NORMAL');
  sqlite.pragma('busy_timeout = 5000');

  const db = drizzle(sqlite, { schema });
  return { sqlite, db };
}

export function getDb(): BetterSQLite3Database<typeof schema> {
  if (!dbInstance) {
    const created = createDatabase();
    sqliteInstance = created.sqlite;
    dbInstance = created.db;
  }
  return dbInstance;
}

export function getSqlite(): Database.Database {
  if (!sqliteInstance) {
    getDb();
  }
  return sqliteInstance!;
}

export function setTestDatabase(dbPath = ':memory:') {
  if (sqliteInstance) {
    try {
      sqliteInstance.close();
    } catch {
      // ignore
    }
  }
  const created = createDatabase(dbPath);
  sqliteInstance = created.sqlite;
  dbInstance = created.db;
  return created;
}

export function closeDatabase() {
  if (sqliteInstance) {
    sqliteInstance.close();
    sqliteInstance = null;
    dbInstance = null;
  }
}

export function withTransaction<T>(fn: (tx: BetterSQLite3Database<typeof schema>) => T): T {
  const db = getDb();
  return db.transaction((tx) => fn(tx as unknown as BetterSQLite3Database<typeof schema>));
}
