import { AccountDesk } from '@/components/account-desk';
import { sanitizeNextPath } from '@/lib/bookmarklet';
import { listTitles } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Burner account & export',
  description: 'Spin up a zero-email burner handle, pick your top 4, lock your profile private, or export your logbook to CSV or JSON.',
  path: '/account',
  noIndex: true,
});

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const nextPath = sanitizeNextPath(typeof sp.next === 'string' ? sp.next : '');
  const viewer = await getCurrentUser();
  const titles = listTitles({ sort: 'rated', limit: 28 });

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>{viewer ? 'Account & export' : 'Make a burner'}</h1>
          <p className="lead">
            {viewer
              ? 'Update your burner profile, top 4 picks, privacy lock, or pull a full CSV/JSON backup.'
              : 'Pick a handle and passphrase. Zero email, zero real name, zero snitching.'}
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container">
          <AccountDesk initialUser={viewer} catalogTitles={titles} nextPath={nextPath} />
        </div>
      </section>
    </>
  );
}
