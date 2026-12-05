import { NextResponse } from 'next/server';
import { searchWikidataFilms } from '@/lib/wikidata';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') ?? '').trim();
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }
  try {
    const results = await searchWikidataFilms(q);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: 'Could not reach Wikidata right now. Enter details manually below.', results: [] }, { status: 502 });
  }
}
