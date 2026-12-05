import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { EditTitlePanel } from '@/components/edit-title-panel';
import { FilmActionsPanel } from '@/components/film-actions-panel';
import {
  getCreditsForTitle,
  getRatingHistogram,
  getTitleBySlug,
  isInWatchlist,
  listCuratedLists,
  listLogs,
} from '@/lib/db';
import { formatAvgRating, formatRuntime, pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const title = getTitleBySlug(slug);
  if (!title) {
    return pageMetadata({
      title: 'Entry not found',
      description: 'Requested catalog entry was not found.',
      path: `/films/${slug}`,
      noIndex: true,
    });
  }
  return pageMetadata({
    title: `${title.title} (${title.year})`,
    description:
      title.synopsis.trim() ||
      `${title.title} (${title.year}) on ${title.sourceHost || title.studio || 'Goonerboxd'}. Half-star ratings, watch logs, and takes.`,
    path: `/films/${title.slug}`,
  });
}

export default async function FilmDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const title = getTitleBySlug(slug);
  if (!title) notFound();

  const viewer = await getCurrentUser();
  const histogram = getRatingHistogram(title.id);
  const credits = getCreditsForTitle(title.id);
  const logs = listLogs({ titleId: title.id, viewerId: viewer?.id, limit: 50 });
  const inWatchlist = isInWatchlist(viewer?.id ?? null, title.id);
  const userLists = viewer ? listCuratedLists({ userId: viewer.id, viewerId: viewer.id, limit: 30 }) : [];

  const maxBucket = Math.max(1, ...histogram.map((b) => b.count));
  const directors = credits.filter((c) => c.role === 'director');
  const performers = credits.filter((c) => c.role === 'performer');
  const isLongTitle = title.title.length > 52;
  const canEdit = Boolean(viewer && title.createdBy === viewer.id);

  return (
    <div className="container">
      <section className="film-detail">
        <div className="stack-md">
          <div className="film-plate-large">
            <div className="plate-card__top">
              <span className="num">{title.sourceHost || title.catalogCode}</span>
              <span className="num">{title.year}</span>
            </div>
            <div className="stack-sm">
              <p className={`film-plate-large__title discreet-mask${isLongTitle ? ' film-plate-large__title--long' : ''}`}>
                {title.title}
              </p>
              <p className="muted">
                {title.studio || 'Independent'} ({title.format})
              </p>
            </div>
          </div>

          <div className="histogram" aria-label="Rating distribution chart">
            <div className="histogram__head">
              <span>Average rating</span>
              <span className="histogram__avg">
                {title.avgRating !== null ? formatAvgRating(title.avgRating) : 'N/A'}
              </span>
            </div>
            <div className="histogram__bars">
              {histogram.map((b) => {
                const heightPct = b.count === 0 ? 4 : Math.max(12, Math.round((b.count / maxBucket) * 100));
                return (
                  <div
                    key={b.halfStars}
                    className="histogram__col"
                    title={`${b.stars.toFixed(1)} stars: ${b.count}`}
                  >
                    <div
                      className={`histogram__bar${b.count === 0 ? ' histogram__bar--empty' : ''}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="histogram__axis">
              <span>0.5</span>
              <span className="num">
                {title.ratingCount} {title.ratingCount === 1 ? 'rating' : 'ratings'}
              </span>
              <span>5.0</span>
            </div>
          </div>
        </div>

        <div className="film-detail__main">
          <div className="film-detail__head">
            <h1 className={isLongTitle ? 'title--long' : undefined}>{title.title}</h1>
            <div className="film-detail__byline">
              <span className="num">{title.year}</span>
              <span>{title.sourceHost || title.studio || 'Online'}</span>
              {title.runtimeMin > 0 && <span className="num">{formatRuntime(title.runtimeMin)}</span>}
              <span>{title.format}</span>
            </div>
          </div>

          {title.sourceUrl && (
            <div className="inline-row">
              <a
                className="btn"
                href={title.sourceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                Open on {title.sourceHost || 'source site'}
              </a>
            </div>
          )}

          {canEdit && <EditTitlePanel title={title} />}

          {title.synopsis && <p className="lead">{title.synopsis}</p>}

          <dl className="collector-sheet">
            {title.sourceUrl && (
              <div className="collector-sheet__row">
                <dt>Source link &amp; dedup ID</dt>
                <dd className="num">
                  <a href={title.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">
                    {title.sourceUrl}
                  </a>
                  {title.canonicalKey ? ` (${title.canonicalKey})` : ''}
                </dd>
              </div>
            )}

            <div className="collector-sheet__row">
              <dt>Channel / director</dt>
              <dd>
                {directors.length > 0 ? (
                  <div className="tag-row">
                    {directors.map((d) => (
                      <Link key={d.person.id} href={`/people/${d.person.slug}`}>
                        {d.person.name}
                      </Link>
                    ))}
                  </div>
                ) : (
                  title.director || 'Uncredited'
                )}
              </dd>
            </div>

            <div className="collector-sheet__row">
              <dt>Creators &amp; cast</dt>
              <dd>
                {performers.length > 0 ? (
                  <div className="tag-row">
                    {performers.map((p) => (
                      <Link key={p.person.id} className="tag-link" href={`/people/${p.person.slug}`}>
                        {p.person.name}
                      </Link>
                    ))}
                  </div>
                ) : (
                  'No cast or creator credits listed'
                )}
              </dd>
            </div>

            <div className="collector-sheet__row">
              <dt>Origin &amp; language</dt>
              <dd>
                {title.country} ({title.language})
              </dd>
            </div>

            {title.awards && (
              <div className="collector-sheet__row">
                <dt>Honors</dt>
                <dd>{title.awards}</dd>
              </div>
            )}

            <div className="collector-sheet__row">
              <dt>Stash stats</dt>
              <dd className="num">
                {title.logCount} logs, {title.likeCount} likes, {title.watchlistCount} saved
              </dd>
            </div>

            <div className="collector-sheet__row">
              <dt>Tags</dt>
              <dd>
                <div className="tag-row">
                  {title.tags.map((t) => (
                    <Link key={t} className="tag-link" href={`/films?tag=${encodeURIComponent(t)}`}>
                      {t}
                    </Link>
                  ))}
                </div>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section--tight">
        <FilmActionsPanel
          titleId={title.id}
          titleName={title.title}
          user={viewer}
          initialInWatchlist={inWatchlist}
          initialWatchlistCount={title.watchlistCount}
          initialLogs={logs}
          userLists={userLists}
        />
      </section>
    </div>
  );
}
