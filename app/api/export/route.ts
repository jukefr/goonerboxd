import { NextResponse } from 'next/server';
import { exportUserData, exportUserDiaryCsv } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to export your data.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const format = searchParams.get('format') === 'csv' ? 'csv' : 'json';

  if (format === 'csv') {
    const csv = exportUserDiaryCsv(user.id);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="goonerboxd-${user.handle}-diary.csv"`,
      },
    });
  }

  const data = exportUserData(user.id);
  return new NextResponse(JSON.stringify(data, null, 2), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="goonerboxd-${user.handle}-export.json"`,
    },
  });
}
