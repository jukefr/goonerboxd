import Link from 'next/link';

import { FilmPlate } from '@/components/film-plate';
import { RatingStars } from '@/components/rating-stars';
import { getUserWatchlist, listLogs } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Watch diary',
  description: 'Chronological watch diary logs, half-star ratings, and personal watchlist entries across the catalog.',
  path: '/diary',
});

export default async function DiaryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const viewRaw = typeof sp.view === 'string' ? sp.view : 'community';
  const view = viewRaw === 'mine' || viewRaw === 'watchlist' ? viewRaw : 'community';
  const viewer = await getCurrentUser();

  const logs =
    view === 'mine'
      ? viewer
        ? listLogs({ userId: viewer.id, viewerId: viewer.id, includePrivate: true, limit: 100 })
        : []
      : listLogs({ viewerId: viewer?.id, limit: 80 });

  const watchlist = view === 'watchlist' && viewer ? getUserWatchlist(viewer.id) : [];

  return (
    <>
      <section className="page-header">
        <div className="container page-header__row">
          <div>
            <h1>Watch diary</h1>
            <p className="lead">
              Chronological screenings, rewatches, and half-star logs.
            </p>
          </div>
          <div className="inline-row">
            <Link className={`btn btn--quiet${view === 'community' ? ' btn--active' : ''}`} href="/diary">
              Community feed
            </Link>
            <Link className={`btn btn--quiet${view === 'mine' ? ' btn--active' : ''}`} href="/diary?view=mine">
              My diary
            </Link>
            <Link
              className={`btn btn--quiet${view === 'watchlist' ? ' btn--active' : ''}`}
              href="/diary?view=watchlist"
            >
              My watchlist
            </Link>
          </div>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          {view !== 'community' && !viewer ? (
            <div className="panel">
              <h2>Sign in to view your personal diary</h2>
              <p className="muted">
                Create a pseudonymous handle with no email required to log watch dates and maintain a watchlist.
              </p>
              <div className="inline-row">
                <Link className="btn btn--primary" href="/account">
                  Sign in or create account
                </Link>
              </div>
            </div>
          ) : view === 'watchlist' ? (
            watchlist.length === 0 ? (
              <div className="panel">
                <h2>Your watchlist is empty</h2>
                <p className="muted">
                  Open any title in the catalog and click Watchlist to queue it here.
                </p>
                <div className="inline-row">
                  <Link className="btn btn--primary" href="/films">
                    Browse catalog
                  </Link>
                </div>
              </div>
            ) : (
              <div className="plate-grid">
                {watchlist.map((t) => (
                  <FilmPlate key={t.id} title={t} />
                ))}
              </div>
            )
          ) : logs.length === 0 ? (
            <div className="panel">
              <h2>No diary entries yet</h2>
              <p className="muted">Pick a title from the catalog and save your first dated screening or rating.</p>
              <div className="inline-row">
                <Link className="btn btn--primary" href="/films">
                  Browse catalog
                </Link>
              </div>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Rating</th>
                  <th>Member</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="num muted">{log.watchedOn ?? log.createdAt.slice(0, 10)}</td>
                    <td>
                      <Link className="data-table__title" href={`/films/${log.titleSlug}`}>
                        {log.titleName}
                      </Link>
                      <p className="muted num">
                        {log.titleYear} ({log.titleStudio})
                      </p>
                    </td>
                    <td>
                      <RatingStars halfStars={log.rating} />
                    </td>
                    <td>
                      <Link href={`/u/${log.userHandle}`}>@{log.userHandle}</Link>
                    </td>
                    <td className="muted">
                      {log.hasSpoilers
                        ? 'Spoiler-flagged review (open film page to read)'
                        : log.reviewText
                          ? log.reviewText.slice(0, 140)
                          : log.rewatch
                            ? 'Rewatch'
                            : 'Logged'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
