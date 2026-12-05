import { NextResponse } from 'next/server';
import { createReport } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import type { ReportReason, ReportTargetType } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const viewer = await getCurrentUser();
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const res = createReport({
    targetType: String(body.targetType ?? '') as ReportTargetType,
    targetId: String(body.targetId ?? ''),
    reason: String(body.reason ?? '') as ReportReason,
    details: String(body.details ?? ''),
    reporterUserId: viewer?.id ?? null,
  });

  if (res.error || !res.id) {
    return NextResponse.json({ error: res.error ?? 'Could not record report.' }, { status: 400 });
  }
  return NextResponse.json({ ok: true, reportId: res.id }, { status: 201 });
}
