import { NextResponse } from 'next/server';
import { createList, listCuratedLists } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const viewer = await getCurrentUser();
  const lists = listCuratedLists({ viewerId: viewer?.id, limit: 60 });
  return NextResponse.json({ lists });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to create a list.' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const res = createList({
    userId: user.id,
    title: String(body.title ?? ''),
    description: typeof body.description === 'string' ? body.description : '',
    isRanked: Boolean(body.isRanked),
    isPublic: body.isPublic !== false,
    initialTitleIds: Array.isArray(body.initialTitleIds) ? body.initialTitleIds.map(String) : [],
  });

  if (res.error || !res.list) {
    return NextResponse.json({ error: res.error ?? 'Could not create list.' }, { status: 400 });
  }
  return NextResponse.json({ list: res.list }, { status: 201 });
}
