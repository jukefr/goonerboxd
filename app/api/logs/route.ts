import { NextResponse } from 'next/server';
import { createLog, listLogs } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const viewer = await getCurrentUser();
  const mine = searchParams.get('mine') === '1';
  if (mine && !viewer) {
    return NextResponse.json({ logs: [] });
  }
  const logs = listLogs({
    titleId: searchParams.get('titleId') ?? undefined,
    userId: mine && viewer ? viewer.id : undefined,
    viewerId: viewer?.id,
    includePrivate: mine,
    onlyReviews: searchParams.get('reviews') === '1',
    limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : 50,
  });
  return NextResponse.json({ logs });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to log or rate a title.' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const tags = Array.isArray(body.tags)
    ? body.tags.map(String)
    : String(body.tags ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const result = createLog({
    userId: user.id,
    titleId: String(body.titleId ?? ''),
    watchedOn: typeof body.watchedOn === 'string' && body.watchedOn.trim() ? body.watchedOn.trim() : null,
    rating: body.rating === null || body.rating === undefined || body.rating === '' ? null : Number(body.rating),
    liked: Boolean(body.liked),
    rewatch: Boolean(body.rewatch),
    reviewText: typeof body.reviewText === 'string' ? body.reviewText : '',
    hasSpoilers: Boolean(body.hasSpoilers),
    tags,
  });

  if (result.error || !result.log) {
    return NextResponse.json({ error: result.error ?? 'Could not save diary entry.' }, { status: 400 });
  }
  return NextResponse.json({ log: result.log }, { status: 201 });
}
