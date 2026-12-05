import { NextResponse } from 'next/server';
import { SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { registerUser } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (body.confirmAdult !== true) {
    return NextResponse.json({ error: 'Confirm you are at least 18 years old to register.' }, { status: 400 });
  }

  const result = registerUser({
    handle: String(body.handle ?? ''),
    passphrase: String(body.passphrase ?? ''),
    displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
  });

  if (result.error || !result.user || !result.token || !result.expiresAt) {
    return NextResponse.json({ error: result.error ?? 'Could not create account.' }, { status: 400 });
  }

  const res = NextResponse.json({ user: result.user }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions(result.expiresAt));
  return res;
}
