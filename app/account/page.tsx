import { AccountDesk } from '@/components/account-desk';
import { listTitles } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Account & privacy',
  description: 'Sign in, create a pseudonymous no-email account, manage four favorites, or export your diary to CSV or JSON.',
  path: '/account',
  noIndex: true,
});

export default async function AccountPage() {
  const viewer = await getCurrentUser();
  const titles = listTitles({ sort: 'rated', limit: 28 });

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>{viewer ? 'Account & export' : 'Pseudonymous account'}</h1>
          <p className="lead">
            {viewer
              ? 'Manage your handle preferences, four favorites, privacy lock, and portable exports.'
              : 'Join with a handle and passphrase only. No email address is ever requested or stored.'}
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container">
          <AccountDesk initialUser={viewer} catalogTitles={titles} />
        </div>
      </section>
    </>
  );
}
