import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth';
import { deleteUserAccount, updateUserProfile } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const updated = updateUserProfile(user.id, {
    displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
    bio: typeof body.bio === 'string' ? body.bio : undefined,
    isPrivate: typeof body.isPrivate === 'boolean' ? body.isPrivate : undefined,
    favorites: Array.isArray(body.favorites) ? body.favorites.map(String) : undefined,
  });

  return NextResponse.json({ user: updated });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  deleteUserAccount(user.id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
