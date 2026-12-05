import { NextResponse } from 'next/server';
import { getCreditsForTitle, getRatingHistogram, getTitleBySlug, listLogs, updateTitleBySlug } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import type { TitleFormat } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const title = getTitleBySlug(slug);
  if (!title) return NextResponse.json({ error: 'Title not found.' }, { status: 404 });
  const viewer = await getCurrentUser();
  return NextResponse.json({
    title,
    histogram: getRatingHistogram(title.id),
    credits: getCreditsForTitle(title.id),
    logs: listLogs({ titleId: title.id, viewerId: viewer?.id, limit: 50 }),
  });
}

export async function PATCH(req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in with your burner handle first.' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { slug } = await context.params;
  const tags =
    body.tags === undefined
      ? undefined
      : Array.isArray(body.tags)
        ? body.tags.map(String)
        : String(body.tags ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

  const performers =
    body.performers === undefined
      ? undefined
      : Array.isArray(body.performers)
        ? body.performers.map(String)
        : String(body.performers ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

  const res = updateTitleBySlug(slug, user.id, {
    title: body.title !== undefined ? String(body.title) : undefined,
    year: body.year !== undefined && body.year !== '' ? Number(body.year) : undefined,
    format: body.format !== undefined ? (String(body.format) as TitleFormat) : undefined,
    runtimeMin: body.runtimeMin !== undefined ? Number(body.runtimeMin) : undefined,
    studio: body.studio !== undefined ? String(body.studio) : undefined,
    director: body.director !== undefined ? String(body.director) : undefined,
    synopsis: body.synopsis !== undefined ? String(body.synopsis) : undefined,
    tags,
    performers,
  });

  if (res.error || !res.title) {
    return NextResponse.json({ error: res.error ?? 'Could not update entry.' }, { status: res.status ?? 400 });
  }
  return NextResponse.json({ title: res.title });
}
