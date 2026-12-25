import fs from 'fs';
import path from 'path';
import { getSqlite } from '../database/connection';

export async function createDatabaseBackup(): Promise<string> {
  const backupDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `arnika-backup-${timestamp}.db`);
  const sqlite = getSqlite();
  await sqlite.backup(backupPath);
  return backupPath;
}

if (require.main === module) {
  createDatabaseBackup()
    .then((p) => {
      console.log(`Database backup created at: ${p}`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Backup failed:', err);
      process.exit(1);
    });
}
