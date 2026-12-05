import crypto from 'node:crypto';
import { AGE_COOKIE, DISCREET_COOKIE, SESSION_COOKIE } from './cookies';

export { AGE_COOKIE, DISCREET_COOKIE, SESSION_COOKIE };
export const SESSION_TTL_DAYS = 30;

const HANDLE_RE = /^[a-z0-9][a-z0-9_-]{2,23}$/;

export function normalizeHandle(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateHandle(raw: string): string | null {
  const handle = normalizeHandle(raw);
  if (!HANDLE_RE.test(handle)) {
    return 'Handle must be 3 to 24 lowercase letters, digits, underscores, or hyphens.';
  }
  const reserved = new Set([
    'admin',
    'api',
    'about',
    'account',
    'diary',
    'films',
    'lists',
    'people',
    'policy',
    'privacy',
    'settings',
    'submit',
    'system',
  ]);
  if (reserved.has(handle)) {
    return 'That handle is reserved. Pick another handle.';
  }
  return null;
}

export function validatePassphrase(passphrase: string): string | null {
  if (passphrase.length < 8) {
    return 'Passphrase must be at least 8 characters.';
  }
  if (passphrase.length > 128) {
    return 'Passphrase must be 128 characters or fewer.';
  }
  return null;
}

export function hashPassphrase(passphrase: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passphrase, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassphrase(passphrase: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(passphrase, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function generateSessionToken(): { token: string; tokenHash: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000).toISOString();
  return { token, tokenHash, expiresAt };
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function sessionCookieOptions(expiresAt: string) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production' && !process.env.ALLOW_INSECURE_COOKIES,
    path: '/',
    expires: new Date(expiresAt),
  };
}


