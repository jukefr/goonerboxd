import { NextResponse } from 'next/server';
import { getTitleByCanonicalKey } from '@/lib/db';
import { buildStatusNote, fetchUrlMetadataSafe, normalizeSourceUrl } from '@/lib/url-normalize';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const rawUrl = String(body.url ?? '');
  const { normalized, error } = normalizeSourceUrl(rawUrl);
  if (error || !normalized) {
    return NextResponse.json({ error: error ?? 'Invalid URL.' }, { status: 400 });
  }

  const existing = getTitleByCanonicalKey(normalized.canonicalKey);
  if (existing) {
    return NextResponse.json({
      status: 'duplicate',
      normalized,
      existing,
    });
  }

  const skipFetch = body.skipFetch === true;
  const metadata = skipFetch
    ? {
        title: normalized.slugTitle,
        description: '',
        studio: normalized.platformName,
        creator: '',
        performers: [],
        runtimeMin: 0,
        year: new Date().getFullYear(),
        tags: [],
        fetched: false,
        fetchStatus: 'skipped' as const,
        note: buildStatusNote(normalized, 'skipped'),
      }
    : await fetchUrlMetadataSafe(normalized);

  return NextResponse.json({
    status: 'new',
    normalized,
    metadata,
  });
}
