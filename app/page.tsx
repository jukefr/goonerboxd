import Link from 'next/link';

import { HomeCatalogSwitcher } from '@/components/home-catalog-switcher';
import { ReviewCard } from '@/components/review-card';
import { getCatalogStats, listCuratedLists, listLogs, listTitles } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Goonerboxd: Adult Cinema Watch Diary and Catalog',
  description:
    'Log, rate in half stars, review, and curate adult feature films and studio releases with no-email pseudonymous accounts and zero hosted explicit media.',
  path: '/',
});

export default async function HomePage() {
  const viewer = await getCurrentUser();
  const stats = getCatalogStats();
  const allRecent = listTitles({ sort: 'newest', limit: 8 });
  const topRated = listTitles({ sort: 'rated', limit: 8 });
  const popular = listTitles({ sort: 'popular', limit: 8 });
  const recentReviews = listLogs({ viewerId: viewer?.id, onlyReviews: true, limit: 5 });
  const curatedLists = listCuratedLists({ viewerId: viewer?.id, limit: 4 });

  return (
    <>
      <section className="hero-banner">
        <div className="container hero-banner__grid">
          <h1 className="hero-banner__head">Adult cinema, cataloged and logged.</h1>

          <div className="hero-banner__side">
            <p className="lead">
              Rate in half stars, keep a private watch diary, build lists.
            </p>
            <div className="hero-actions">
              <Link className="btn btn--primary" href={stats.titles > 0 ? '/films' : '/submit'}>
                {stats.titles > 0 ? 'Browse catalog' : 'Import or submit title'}
              </Link>
              <Link className="btn" href={viewer ? `/u/${viewer.handle}` : '/account'}>
                {viewer ? 'Open diary' : 'Create account'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>Catalog plates</h2>
            <p>
              <Link href="/films">Browse catalog ({stats.titles})</Link>
            </p>
          </div>

          {allRecent.length === 0 ? (
            <div className="panel">
              <p className="lead">No titles cataloged yet.</p>
              <p className="muted">
                Goonerboxd ships with zero pre-filled dummy entries. Import a real film directly from Wikidata or submit
                an entry manually to start the index.
              </p>
              <div className="inline-row">
                <Link className="btn btn--quiet" href="/submit">
                  Import from Wikidata or submit manually
                </Link>
              </div>
            </div>
          ) : (
            <HomeCatalogSwitcher
              tabs={[
                { id: 'newest', label: 'Recently added', items: allRecent },
                { id: 'rated', label: 'Highest rated', items: topRated },
                { id: 'popular', label: 'Most logged', items: popular },
              ]}
            />
          )}
        </div>
      </section>

      <section className="section well grained">
        <div className="container">
          <div className="section-head">
            <h2>Recent reviews</h2>
            <p>
              <Link href="/diary">Open community diary</Link>
            </p>
          </div>

          {recentReviews.length === 0 ? (
            <div className="panel">
              <p className="lead">No reviews logged yet.</p>
              <p className="muted">
                Every rating and review comes from real members. Add a title and save the first diary entry.
              </p>
              <div className="inline-row">
                <Link className="btn btn--quiet" href={stats.titles > 0 ? '/films' : '/submit'}>
                  {stats.titles > 0 ? 'Pick a title to review' : 'Add the first title'}
                </Link>
              </div>
            </div>
          ) : (
            <div className="rows-list">
              {recentReviews.map((log) => (
                <ReviewCard key={log.id} log={log} showTitle canLike={Boolean(viewer)} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>Curated lists</h2>
            <p>
              <Link href="/lists">All lists ({stats.lists})</Link>
            </p>
          </div>

          {curatedLists.length === 0 ? (
            <div className="panel">
              <p className="lead">No public lists published yet.</p>
              <p className="muted">
                Create a pseudonymous handle to publish ranked canons, studio guides, or private watch queues.
              </p>
              <div className="inline-row">
                <Link className="btn btn--quiet" href="/lists">
                  Create the first list
                </Link>
              </div>
            </div>
          ) : (
            <div className="lists-grid">
              {curatedLists.map((lst) => (
                <article key={lst.id} className="list-entry">
                  <div className="stack-sm">
                    <Link className="list-entry__title" href={`/lists/${lst.slug}`}>
                      {lst.title}
                    </Link>
                    <p className="muted">{lst.description}</p>
                  </div>

                  <div className="list-entry__strip">
                    {lst.previewTitles.map((p) => (
                      <div key={p.id} className="list-entry__mini">
                        <span className="muted num">{p.year}</span>
                        <span className="list-entry__mini-name">{p.title}</span>
                      </div>
                    ))}
                  </div>

                  <div className="list-entry__foot">
                    <Link href={`/u/${lst.userHandle}`}>@{lst.userHandle}</Link>
                    <span className="num">
                      {lst.itemCount} {lst.itemCount === 1 ? 'title' : 'titles'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section--tight">
        <div className="container">
          <div className="section-head">
            <h2>Archive edition</h2>
            <p>Live SQLite totals</p>
          </div>

          <div className="edition-stats">
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.titles}</span>
              <span className="edition-stats__label">Cataloged titles</span>
            </div>
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.people}</span>
              <span className="edition-stats__label">Credited directors and performers</span>
            </div>
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.logs}</span>
              <span className="edition-stats__label">Diary logs and ratings</span>
            </div>
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.lists}</span>
              <span className="edition-stats__label">Public lists</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section well grained">
        <div className="container two-col">
          <div className="stack-md">
            <h2>Built for privacy first</h2>
            <p className="lead">
              Keep your adult cinema diary separated from your mainstream profile, with no email address and instant
              CSV or JSON export.
            </p>
            <div className="hero-actions">
              <Link className="btn" href={viewer ? '/submit' : '/account'}>
                {viewer ? 'Submit a title' : 'Open a handle'}
              </Link>
              <Link className="btn btn--quiet" href="/privacy">
                Read privacy rules
              </Link>
            </div>
          </div>

          <dl className="collector-sheet">
            <div className="collector-sheet__row">
              <dt>Media policy</dt>
              <dd>Metadata, credits, and written criticism only. Zero hosted explicit imagery or video.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Sign-up data</dt>
              <dd>Handle and scrypt-hashed passphrase. No email, phone number, or social login.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Discreet mode</dt>
              <dd>Press Shift+D or use the header toggle to mask tab titles and archive plates.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Portability</dt>
              <dd>AGPL-3.0 source code, CSV and JSON exports, and single-click permanent account deletion.</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
