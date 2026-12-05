import { NextResponse } from 'next/server';
import { toggleReviewLike } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST(_req: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to like reviews.' }, { status: 401 });
  const { id } = await context.params;
  const result = toggleReviewLike(id, user.id);
  if (!result) return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
  return NextResponse.json(result);
}
