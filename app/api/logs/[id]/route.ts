import { NextResponse } from 'next/server';
import { deleteLog } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const { id } = await context.params;
  const removed = deleteLog(id, user.id);
  if (!removed) return NextResponse.json({ error: 'Log entry not found.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
