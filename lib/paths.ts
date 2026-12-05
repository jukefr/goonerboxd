import fs from 'node:fs';
import path from 'node:path';

export function appDataDir(): string {
  const configured = process.env.APP_DATA_DIR?.trim();
  const dir = configured ? path.resolve(configured) : path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function dbFilePath(): string {
  return path.join(appDataDir(), 'goonerboxd.db');
}
