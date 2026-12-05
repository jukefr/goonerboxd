import Link from 'next/link';

import { HomeCatalogSwitcher } from '@/components/home-catalog-switcher';
import { QuickLinkBox } from '@/components/quick-link-box';
import { ReviewCard } from '@/components/review-card';
import { getCatalogStats, listCuratedLists, listLogs, listTitles } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Goonerboxd: Letterboxd for the Incognito Tab',
  description:
    'Paste links from Pornhub, XVideos, xHamster, SpankBang, or indie creators to deduplicate, rate in half stars, write takes, and build private lists.',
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
          <h1 className="hero-banner__head">Rate your watch history. Zero shame.</h1>

          <div className="hero-banner__side">
            <p className="lead">
              Letterboxd for the incognito tab. Paste a link, rate in half stars, drop takes.
            </p>
            <div className="hero-actions">
              <Link className="btn btn--primary" href="/submit">
                Drop a link
              </Link>
              <Link className="btn" href={viewer ? `/u/${viewer.handle}` : '/account'}>
                {viewer ? 'My logbook' : 'Make a burner'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section--tight">
        <div className="container">
          <QuickLinkBox />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>The stash</h2>
            <p>
              <Link href="/films">Open full stash ({stats.titles})</Link>
            </p>
          </div>

          {allRecent.length === 0 ? (
            <div className="panel">
              <p className="lead">Nothing in the stash yet.</p>
              <p className="muted">
                Zero fake seed entries here. Paste a link from Pornhub, XVideos, xHamster, SpankBang, or any creator
                above to log the first entry.
              </p>
            </div>
          ) : (
            <HomeCatalogSwitcher
              tabs={[
                { id: 'newest', label: 'Fresh drops', items: allRecent },
                { id: 'rated', label: 'Peak rated', items: topRated },
                { id: 'popular', label: 'Most logged', items: popular },
              ]}
            />
          )}
        </div>
      </section>

      <section className="section well grained">
        <div className="container">
          <div className="section-head">
            <h2>Latest takes</h2>
            <p>
              <Link href="/diary">Open live logbook</Link>
            </p>
          </div>

          {recentReviews.length === 0 ? (
            <div className="panel">
              <p className="lead">Nobody has confessed yet.</p>
              <p className="muted">
                Every rating and one-liner comes from real users. Drop a link and post the first verdict.
              </p>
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
            <h2>Lists &amp; canons</h2>
            <p>
              <Link href="/lists">All lists ({stats.lists})</Link>
            </p>
          </div>

          {curatedLists.length === 0 ? (
            <div className="panel">
              <p className="lead">No lists posted yet.</p>
              <p className="muted">
                Rank your hall of fame, late-night rotation, or hyper-specific niches under a burner handle.
              </p>
              <div className="inline-row">
                <Link className="btn btn--quiet" href="/lists">
                  Build the first list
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
            <h2>Live scoreboard</h2>
            <p>Real counts straight from SQLite</p>
          </div>

          <div className="edition-stats">
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.titles}</span>
              <span className="edition-stats__label">Links &amp; titles logged</span>
            </div>
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.people}</span>
              <span className="edition-stats__label">Creators &amp; channels</span>
            </div>
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.logs}</span>
              <span className="edition-stats__label">Ratings &amp; takes</span>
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
            <h2>Built so you never get caught</h2>
            <p className="lead">
              Keep your late-night taste completely separate from your real Letterboxd. No email, no trackers, instant
              nuke button.
            </p>
            <div className="hero-actions">
              <Link className="btn" href={viewer ? '/submit' : '/account'}>
                {viewer ? 'Drop a link' : 'Make a burner'}
              </Link>
              <Link className="btn btn--quiet" href="/privacy">
                How privacy works
              </Link>
            </div>
          </div>

          <dl className="collector-sheet">
            <div className="collector-sheet__row">
              <dt>Auto deduplication</dt>
              <dd>Mobile links, locale subdomains, and tracking params collapse to one canonical video ID per clip.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>No videos hosted</dt>
              <dd>Strictly links, credits, half-star scores, and reviews. Zero explicit images or video embeds.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Zero-email burner</dt>
              <dd>Just a handle and a scrypt-hashed passphrase. No email, no phone number, no OAuth snitching.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Boss key (Shift+D)</dt>
              <dd>Hit Shift+D or click Boss key to swap the browser tab title to Q4 Budget Sheet and dim cards.</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
