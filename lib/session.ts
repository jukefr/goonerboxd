import { cookies } from 'next/headers';
import { SESSION_COOKIE } from './cookies';
import { getUserBySessionToken } from './db';
import type { UserPublic } from './types';

export async function readSessionCookieToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export async function getCurrentUser(): Promise<UserPublic | null> {
  const token = await readSessionCookieToken();
  return getUserBySessionToken(token);
}
