import Link from 'next/link';

import { FilmPlate } from '@/components/film-plate';
import { RatingStars } from '@/components/rating-stars';
import { getUserWatchlist, listLogs } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'The logbook',
  description: 'Dated watch history, rewatches, half-star verdicts, and your saved-for-later queue.',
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
            <h1>The logbook</h1>
            <p className="lead">
              Every dated watch, rewatch, and half-star verdict in order.
            </p>
          </div>
          <div className="inline-row">
            <Link className={`btn btn--quiet${view === 'community' ? ' btn--active' : ''}`} href="/diary">
              Everyone
            </Link>
            <Link className={`btn btn--quiet${view === 'mine' ? ' btn--active' : ''}`} href="/diary?view=mine">
              My logs
            </Link>
            <Link
              className={`btn btn--quiet${view === 'watchlist' ? ' btn--active' : ''}`}
              href="/diary?view=watchlist"
            >
              Saved for later
            </Link>
          </div>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          {view !== 'community' && !viewer ? (
            <div className="panel">
              <h2>Sign in to see your own logbook</h2>
              <p className="muted">
                Spin up a zero-email burner handle to track dates, ratings, and your saved-for-later queue.
              </p>
              <div className="inline-row">
                <Link className="btn btn--primary" href="/account">
                  Make a burner or sign in
                </Link>
              </div>
            </div>
          ) : view === 'watchlist' ? (
            watchlist.length === 0 ? (
              <div className="panel">
                <h2>Nothing saved for later</h2>
                <p className="muted">
                  Open any entry in the stash and hit Save for later to queue it here.
                </p>
                <div className="inline-row">
                  <Link className="btn btn--primary" href="/films">
                    Browse the stash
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
              <h2>Logbook is completely clean</h2>
              <p className="muted">Drop a title into the stash and post the first dated verdict.</p>
              <div className="inline-row">
                <Link className="btn btn--primary" href="/submit">
                  Drop a title
                </Link>
              </div>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Verdict</th>
                  <th>Member</th>
                  <th>Take</th>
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
                        {log.titleYear} ({log.titleStudio || log.titleFormat})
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
                        ? 'Spoiler-tagged take (open page to read)'
                        : log.reviewText
                          ? log.reviewText.slice(0, 140)
                          : log.rewatch
                            ? 'Ran it back'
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
