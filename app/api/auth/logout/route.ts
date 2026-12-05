import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/cookies';
import { deleteSession } from '@/lib/db';
import { readSessionCookieToken } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST() {
  const token = await readSessionCookieToken();
  deleteSession(token);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
