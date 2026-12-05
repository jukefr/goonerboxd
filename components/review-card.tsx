'use client';

import Link from 'next/link';
import { useState } from 'react';

import { HeartIcon } from '@/components/icons';
import { RatingStars } from '@/components/rating-stars';
import type { LogRecord } from '@/lib/types';

export function ReviewCard({
  log,
  showTitle = true,
  canLike = false,
  canDelete = false,
  onDeleted,
}: {
  log: LogRecord;
  showTitle?: boolean;
  canLike?: boolean;
  canDelete?: boolean;
  onDeleted?: (id: string) => void;
}) {
  const [revealed, setRevealed] = useState(!log.hasSpoilers);
  const [liked, setLiked] = useState(log.viewerLiked);
  const [likeCount, setLikeCount] = useState(log.likeCount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleLike() {
    if (!canLike) {
      setError('Sign in to like a review.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/logs/${log.id}/like`, { method: 'POST' });
      const data = (await res.json()) as { liked?: boolean; likeCount?: number; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not update like.');
      } else {
        setLiked(Boolean(data.liked));
        setLikeCount(Number(data.likeCount ?? likeCount));
      }
    } catch {
      setError('Network error while updating like.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/logs/${log.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? 'Could not delete entry.');
      } else {
        onDeleted?.(log.id);
      }
    } catch {
      setError('Network error while deleting entry.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="review-row">
      <div className="review-row__meta">
        {showTitle && (
          <Link className="review-row__film" href={`/films/${log.titleSlug}`}>
            {log.titleName}
          </Link>
        )}
        <span className="muted num">
          {showTitle ? `${log.titleYear} (${log.titleStudio})` : log.watchedOn ?? log.createdAt.slice(0, 10)}
        </span>
        <Link href={`/u/${log.userHandle}`}>@{log.userHandle}</Link>
        {showTitle && (
          <time className="muted num" dateTime={log.watchedOn ?? log.createdAt.slice(0, 10)}>
            Logged {log.watchedOn ?? log.createdAt.slice(0, 10)}
          </time>
        )}
      </div>

      <div className="review-row__body">
        <div className="review-row__topline">
          <RatingStars halfStars={log.rating} />
          {log.liked && <span className="muted">Liked film</span>}
          {log.rewatch && <span className="muted">Rewatch</span>}
        </div>

        {log.reviewText ? (
          revealed ? (
            <p className="review-row__text">{log.reviewText}</p>
          ) : (
            <div className="spoiler-curtain">
              <span>This review contains plot or ending spoilers.</span>
              <button type="button" className="btn btn--quiet" onClick={() => setRevealed(true)}>
                Reveal review
              </button>
            </div>
          )
        ) : (
          <p className="muted">Rated without written review.</p>
        )}

        <div className="review-row__actions">
          <button
            type="button"
            className={`btn btn--quiet${liked ? ' btn--active' : ''}`}
            onClick={handleLike}
            disabled={busy}
            aria-pressed={liked}
          >
            <HeartIcon filled={liked} />
            <span className="num">
              {liked ? 'Liked' : 'Like'} ({likeCount})
            </span>
          </button>

          {log.tags.map((tag) => (
            <Link key={tag} className="tag-link" href={`/films?tag=${encodeURIComponent(tag)}`}>
              {tag}
            </Link>
          ))}

          {canDelete && (
            <button type="button" className="btn btn--quiet btn--danger" onClick={handleDelete} disabled={busy}>
              Delete entry
            </button>
          )}
        </div>
        {error && (
          <p className="field-error" role="status">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
