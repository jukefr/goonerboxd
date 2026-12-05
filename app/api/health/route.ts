import { NextResponse } from 'next/server';
import { getCatalogStats } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const stats = getCatalogStats();
  return NextResponse.json({ ok: true, ...stats });
}
