import { NextResponse } from 'next/server';
import { createTitle, listTitles } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import type { TitleFormat } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sortRaw = searchParams.get('sort') ?? 'rated';
  const sort = ['rated', 'popular', 'newest', 'oldest', 'title'].includes(sortRaw)
    ? (sortRaw as 'rated' | 'popular' | 'newest' | 'oldest' | 'title')
    : 'rated';
  const titles = listTitles({
    q: searchParams.get('q') ?? undefined,
    format: searchParams.get('format') ?? undefined,
    decade: searchParams.get('decade') ?? undefined,
    studio: searchParams.get('studio') ?? undefined,
    tag: searchParams.get('tag') ?? undefined,
    sort,
    limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : undefined,
  });
  return NextResponse.json({ titles });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to submit a catalog entry.' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (body.confirmAdultConsenting !== true) {
    return NextResponse.json(
      { error: 'Confirm this entry documents a legal, consenting adult production.' },
      { status: 400 },
    );
  }

  const tagsRaw = Array.isArray(body.tags)
    ? body.tags.map(String)
    : String(body.tags ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const perfRaw = Array.isArray(body.performers)
    ? body.performers.map(String)
    : String(body.performers ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const result = createTitle({
    title: String(body.title ?? ''),
    year: Number(body.year ?? 0),
    format: String(body.format ?? 'feature') as TitleFormat,
    runtimeMin: Number(body.runtimeMin ?? 0),
    studio: String(body.studio ?? ''),
    director: String(body.director ?? ''),
    country: String(body.country ?? 'United States'),
    language: String(body.language ?? 'English'),
    synopsis: String(body.synopsis ?? ''),
    awards: String(body.awards ?? ''),
    tags: tagsRaw,
    performers: perfRaw,
    userId: user.id,
  });

  if (result.error || !result.title) {
    return NextResponse.json({ error: result.error ?? 'Could not save title.' }, { status: 400 });
  }
  return NextResponse.json({ title: result.title }, { status: 201 });
}
