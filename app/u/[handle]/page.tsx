import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { FilmPlate } from '@/components/film-plate';
import { ReviewCard } from '@/components/review-card';
import { getUserProfileBundle } from '@/lib/db';
import { formatAvgRating, pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  return pageMetadata({
    title: `@${handle}`,
    description: `Watch diary, four favorites, ratings histogram, and curated lists for @${handle}.`,
    path: `/u/${handle}`,
    noIndex: true,
  });
}

export default async function UserProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const viewer = await getCurrentUser();
  const bundle = getUserProfileBundle(handle, viewer?.id);
  if (!bundle) notFound();

  if (bundle.isPrivateLocked) {
    return (
      <section className="section">
        <div className="container stack-md">
          <h1>@{bundle.user.handle}</h1>
          <p className="lead">This member set their watch diary and profile to private.</p>
          <Link className="btn btn--quiet" href="/films">
            Return to catalog
          </Link>
        </div>
      </section>
    );
  }

  const { user, isOwner, favoriteTitles, logs, watchlist, lists, histogram, stats } = bundle;
  const maxBucket = Math.max(1, ...histogram.map((b) => b.count));

  return (
    <>
      <section className="page-header">
        <div className="container page-header__row">
          <div className="stack-xs">
            <h1>{user.displayName}</h1>
            <p className="muted">
              @{user.handle} {user.isPrivate ? '(private profile)' : ''}
            </p>
            {user.bio && <p className="lead">{user.bio}</p>}
          </div>
          {isOwner && (
            <div className="inline-row">
              <Link className="btn btn--quiet" href="/account">
                Edit profile &amp; export
              </Link>
              <Link className="btn btn--primary" href="/films">
                Log a title
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          <div className="edition-stats">
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.uniqueTitles}</span>
              <span className="edition-stats__label">Titles logged</span>
            </div>
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.reviewsCount}</span>
              <span className="edition-stats__label">Reviews written</span>
            </div>
            <div className="edition-stats__cell">
              <span className="edition-stats__num">
                {stats.avgRating !== null ? formatAvgRating(stats.avgRating) : '0.00'}
              </span>
              <span className="edition-stats__label">Average rating</span>
            </div>
            <div className="edition-stats__cell">
              <span className="edition-stats__num">{stats.listsCount}</span>
              <span className="edition-stats__label">Curated lists</span>
            </div>
          </div>

          {favoriteTitles.length > 0 && (
            <div className="stack-md">
              <div className="section-head">
                <h2>Four favorites</h2>
              </div>
              <div className="plate-grid">
                {favoriteTitles.map((t) => (
                  <FilmPlate key={t.id} title={t} />
                ))}
              </div>
            </div>
          )}

          <div className="two-col--equal two-col">
            <div className="histogram" aria-label="Member rating distribution">
              <div className="histogram__head">
                <span>Rating curve</span>
                <span className="num muted">{stats.totalLogs} total logs</span>
              </div>
              <div className="histogram__bars">
                {histogram.map((b) => {
                  const pct = b.count === 0 ? 4 : Math.max(12, Math.round((b.count / maxBucket) * 100));
                  return (
                    <div key={b.halfStars} className="histogram__col" title={`${b.stars.toFixed(1)} stars: ${b.count}`}>
                      <div
                        className={`histogram__bar${b.count === 0 ? ' histogram__bar--empty' : ''}`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="histogram__axis">
                <span>0.5</span>
                <span>2.5</span>
                <span>5.0</span>
              </div>
            </div>

            <div className="panel">
              <h3>Top studios logged</h3>
              {stats.topStudios.length === 0 ? (
                <p className="muted">No studio stats yet.</p>
              ) : (
                <dl className="collector-sheet">
                  {stats.topStudios.map((s) => (
                    <div key={s.studio} className="collector-sheet__row">
                      <dt>{s.studio}</dt>
                      <dd className="num">
                        {s.count} {s.count === 1 ? 'title' : 'titles'}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>

          {lists.length > 0 && (
            <div className="stack-md">
              <div className="section-head">
                <h2>Lists</h2>
              </div>
              <div className="lists-grid">
                {lists.map((lst) => (
                  <article key={lst.id} className="list-entry">
                    <Link className="list-entry__title" href={`/lists/${lst.slug}`}>
                      {lst.title}
                    </Link>
                    <p className="muted">{lst.description}</p>
                    <span className="muted num">{lst.itemCount} titles</span>
                  </article>
                ))}
              </div>
            </div>
          )}

          {watchlist.length > 0 && (
            <div className="stack-md">
              <div className="section-head">
                <h2>Watchlist</h2>
                <p className="num">{watchlist.length} queued</p>
              </div>
              <div className="plate-grid">
                {watchlist.slice(0, 8).map((t) => (
                  <FilmPlate key={t.id} title={t} />
                ))}
              </div>
            </div>
          )}

          <div className="stack-md">
            <div className="section-head">
              <h2>Recent diary &amp; reviews</h2>
            </div>
            {logs.length === 0 ? (
              <p className="muted">No diary activity logged yet.</p>
            ) : (
              <div className="rows-list">
                {logs.map((log) => (
                  <ReviewCard key={log.id} log={log} showTitle canLike={Boolean(viewer)} canDelete={isOwner} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
