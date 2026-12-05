'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { BookmarkIcon, FlagIcon, HeartIcon } from '@/components/icons';
import { RatingPicker } from '@/components/rating-stars';
import { ReviewCard } from '@/components/review-card';
import type { ListSummary, LogRecord, ReportReason, UserPublic } from '@/lib/types';

export function FilmActionsPanel({
  titleId,
  titleName,
  user,
  initialInWatchlist,
  initialWatchlistCount,
  initialLogs,
  userLists,
}: {
  titleId: string;
  titleName: string;
  user: UserPublic | null;
  initialInWatchlist: boolean;
  initialWatchlistCount: number;
  initialLogs: LogRecord[];
  userLists: ListSummary[];
}) {
  const router = useRouter();
  const [inWatchlist, setInWatchlist] = useState(initialInWatchlist);
  const [watchlistCount, setWatchlistCount] = useState(initialWatchlistCount);
  const [logs, setLogs] = useState<LogRecord[]>(initialLogs);

  const [rating, setRating] = useState<number | null>(null);
  const [liked, setLiked] = useState(false);
  const [rewatch, setRewatch] = useState(false);
  const [watchedOn, setWatchedOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [reviewText, setReviewText] = useState('');
  const [hasSpoilers, setHasSpoilers] = useState(false);
  const [tagsText, setTagsText] = useState('');
  const [logStatus, setLogStatus] = useState<{ kind: 'idle' | 'ok' | 'err'; msg: string }>({
    kind: 'idle',
    msg: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [selectedListSlug, setSelectedListSlug] = useState(userLists[0]?.slug ?? '');
  const [listNote, setListNote] = useState('');
  const [listMsg, setListMsg] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('metadata');
  const [reportDetails, setReportDetails] = useState('');
  const [reportMsg, setReportMsg] = useState('');

  async function handleToggleWatchlist() {
    if (!user) {
      setLogStatus({ kind: 'err', msg: 'Sign in first to save titles to your watchlist.' });
      return;
    }
    const res = await fetch('/api/watchlist', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ titleId }),
    });
    const data = (await res.json()) as { inWatchlist?: boolean; count?: number; error?: string };
    if (res.ok) {
      setInWatchlist(Boolean(data.inWatchlist));
      setWatchlistCount(Number(data.count ?? watchlistCount));
      router.refresh();
    } else {
      setLogStatus({ kind: 'err', msg: data.error ?? 'Could not update watchlist.' });
    }
  }

  async function handleSubmitLog(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setLogStatus({ kind: 'err', msg: 'Sign in to log or review this title.' });
      return;
    }
    setSubmitting(true);
    setLogStatus({ kind: 'idle', msg: '' });
    try {
      const res = await fetch('/api/logs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          titleId,
          watchedOn,
          rating,
          liked,
          rewatch,
          reviewText,
          hasSpoilers,
          tags: tagsText,
        }),
      });
      const data = (await res.json()) as { log?: LogRecord; error?: string };
      if (!res.ok || !data.log) {
        setLogStatus({ kind: 'err', msg: data.error ?? 'Could not save diary entry.' });
      } else {
        setLogs((prev) => [data.log!, ...prev]);
        setReviewText('');
        setTagsText('');
        setHasSpoilers(false);
        setInWatchlist(false);
        setLogStatus({ kind: 'ok', msg: `Logged ${titleName} to your watch diary.` });
        router.refresh();
      }
    } catch {
      setLogStatus({ kind: 'err', msg: 'Network error while saving diary entry.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddToList(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedListSlug) return;
    setListMsg('');
    const res = await fetch(`/api/lists/${selectedListSlug}/items`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ titleId, note: listNote }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok) {
      setListNote('');
      setListMsg('Added to list.');
      router.refresh();
    } else {
      setListMsg(data.error ?? 'Could not add to list.');
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    setReportMsg('');
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        targetType: 'title',
        targetId: titleId,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; reportId?: string; error?: string };
    if (res.ok) {
      setReportDetails('');
      setReportMsg(`Report recorded (${data.reportId}). Our policy requires reviewing safety and takedown reports promptly.`);
    } else {
      setReportMsg(data.error ?? 'Could not submit report.');
    }
  }

  return (
    <div className="stack-lg">
      <div className="two-col">
        <div className="panel">
          <div className="inline-row" style={{ justifyContent: 'space-between' }}>
            <h2>Log, rate, or review</h2>
            <button
              type="button"
              className={`btn btn--quiet${inWatchlist ? ' btn--active' : ''}`}
              onClick={handleToggleWatchlist}
              aria-pressed={inWatchlist}
            >
              <BookmarkIcon filled={inWatchlist} />
              <span className="num">
                {inWatchlist ? 'In watchlist' : 'Watchlist'} ({watchlistCount})
              </span>
            </button>
          </div>

          {!user ? (
            <div className="stack-sm">
              <p className="muted">
                Create a pseudonymous handle (no email required) to rate {titleName}, keep a dated watch diary, and
                build custom lists.
              </p>
              <div className="inline-row">
                <Link className="btn btn--primary" href="/account">
                  Sign in or join
                </Link>
              </div>
            </div>
          ) : (
            <form className="stack-md" onSubmit={handleSubmitLog}>
              <RatingPicker value={rating} onChange={setRating} />

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="watched-on">Watched date</label>
                  <input
                    id="watched-on"
                    name="watchedOn"
                    type="date"
                    className="input"
                    value={watchedOn}
                    onChange={(e) => setWatchedOn(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="log-tags">Tags (comma separated)</label>
                  <input
                    id="log-tags"
                    name="tags"
                    type="text"
                    className="input"
                    placeholder="35mm, restoration, late-night"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                  />
                </div>
              </div>

              <div className="inline-row">
                <label className="checkbox-row">
                  <input type="checkbox" checked={liked} onChange={(e) => setLiked(e.target.checked)} />
                  <HeartIcon filled={liked} />
                  <span>Like this title</span>
                </label>

                <label className="checkbox-row">
                  <input type="checkbox" checked={rewatch} onChange={(e) => setRewatch(e.target.checked)} />
                  <span>I have watched this before</span>
                </label>

                <label className="checkbox-row">
                  <input type="checkbox" checked={hasSpoilers} onChange={(e) => setHasSpoilers(e.target.checked)} />
                  <span>Contains spoilers</span>
                </label>
              </div>

              <div className="field">
                <label htmlFor="review-text">Review (optional, non-explicit editorial notes)</label>
                <textarea
                  id="review-text"
                  name="reviewText"
                  className="textarea"
                  placeholder="Notes on cinematography, pacing, score, performances, or restoration quality..."
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                />
              </div>

              <div className="inline-row">
                <button type="submit" className="btn btn--primary" disabled={submitting} aria-busy={submitting}>
                  {submitting ? 'Saving...' : 'Save diary entry'}
                </button>
              </div>

              {logStatus.msg && (
                <p className={logStatus.kind === 'err' ? 'field-error' : 'field-success'} role="status">
                  {logStatus.msg}
                </p>
              )}
            </form>
          )}
        </div>

        <div className="stack-md">
          <div className="panel">
            <h3>Add to a list</h3>
            {!user ? (
              <p className="muted">Sign in to curate public or private lists.</p>
            ) : userLists.length === 0 ? (
              <div className="stack-sm">
                <p className="muted">You have not created a list yet.</p>
                <Link className="btn btn--quiet" href="/lists">
                  Create your first list
                </Link>
              </div>
            ) : (
              <form className="stack-sm" onSubmit={handleAddToList}>
                <div className="field">
                  <label htmlFor="list-select">Choose list</label>
                  <select
                    id="list-select"
                    className="select"
                    value={selectedListSlug}
                    onChange={(e) => setSelectedListSlug(e.target.value)}
                  >
                    {userLists.map((l) => (
                      <option key={l.id} value={l.slug}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="list-note">Curator note (optional)</label>
                  <input
                    id="list-note"
                    type="text"
                    className="input"
                    placeholder="Why this entry belongs in the list"
                    value={listNote}
                    onChange={(e) => setListNote(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn--quiet">
                  Add to selected list
                </button>
                {listMsg && (
                  <p className="field-help" role="status">
                    {listMsg}
                  </p>
                )}
              </form>
            )}
          </div>

          <div className="panel">
            <div className="inline-row" style={{ justifyContent: 'space-between' }}>
              <h3>Metadata or safety report</h3>
              <button
                type="button"
                className="btn btn--quiet"
                aria-expanded={reportOpen}
                onClick={() => setReportOpen((o) => !o)}
              >
                <FlagIcon />
                <span>{reportOpen ? 'Close' : 'Report entry'}</span>
              </button>
            </div>
            <p className="muted">
              Flag non-consensual material, underage concerns, copyright notices, or factual credit errors.
            </p>
            {reportOpen && (
              <form className="stack-sm" onSubmit={handleReport}>
                <div className="field">
                  <label htmlFor="report-reason">Reason</label>
                  <select
                    id="report-reason"
                    className="select"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  >
                    <option value="ncii">Non-consensual intimate content (NCII)</option>
                    <option value="illegal">Illegal or underage concern</option>
                    <option value="dmca">Copyright or DMCA notice</option>
                    <option value="metadata">Credit or metadata correction</option>
                    <option value="spam">Spam or duplicate entry</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="report-details">Details</label>
                  <textarea
                    id="report-details"
                    className="textarea"
                    required
                    minLength={10}
                    placeholder="Describe the issue or correction clearly."
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn--quiet btn--danger">
                  Submit report
                </button>
                {reportMsg && (
                  <p className="field-help" role="status">
                    {reportMsg}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>

      <section className="section--tight">
        <div className="section-head">
          <h2>Reviews &amp; diary logs</h2>
          <p className="num">{logs.length} recorded entries</p>
        </div>

        {logs.length === 0 ? (
          <p className="muted">No reviews logged for this title yet. Add the first entry above.</p>
        ) : (
          <div className="rows-list">
            {logs.map((log) => (
              <ReviewCard
                key={log.id}
                log={log}
                showTitle={false}
                canLike={Boolean(user)}
                canDelete={Boolean(user && user.id === log.userId)}
                onDeleted={(id) => {
                  setLogs((prev) => prev.filter((item) => item.id !== id));
                  router.refresh();
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
