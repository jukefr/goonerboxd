import { NextResponse } from 'next/server';
import { toggleWatchlist } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to update your watchlist.' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const res = toggleWatchlist(user.id, String(body.titleId ?? ''));
  if (!res) return NextResponse.json({ error: 'Title not found.' }, { status: 404 });
  return NextResponse.json(res);
}
