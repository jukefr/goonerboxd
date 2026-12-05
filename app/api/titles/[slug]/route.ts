import { NextResponse } from 'next/server';
import { getCreditsForTitle, getRatingHistogram, getTitleBySlug, listLogs } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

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
