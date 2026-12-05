'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { formatAvgRating } from '@/lib/metadata';
import type { TitleWithStats } from '@/lib/types';

export function QuickLinkBox() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [duplicate, setDuplicate] = useState<TitleWithStats | null>(null);

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    const clean = url.trim();
    if (!clean) return;
    setBusy(true);
    setError('');
    setDuplicate(null);
    try {
      const res = await fetch('/api/lookup-url', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: clean, skipFetch: true }),
      });
      const data = (await res.json()) as {
        status?: 'duplicate' | 'new';
        existing?: TitleWithStats;
        normalized?: { canonicalUrl: string };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? 'Could not check that link.');
        return;
      }
      if (data.status === 'duplicate' && data.existing) {
        setDuplicate(data.existing);
        return;
      }
      const target = data.normalized?.canonicalUrl || clean;
      router.push(`/submit?url=${encodeURIComponent(target)}`);
    } catch {
      setError('Network error while checking link.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <div className="stack-sm">
        <h2>Paste a link to log or check duplicates</h2>
        <p className="muted">
          Drop any Pornhub, XVideos, xHamster, SpankBang, Eporner, ManyVids, or creator URL. We normalize mobile and
          tracking links by video ID so everyone rates the same entry.
        </p>
      </div>

      <form className="inline-row" onSubmit={handleCheck}>
        <label htmlFor="quick-link-input" className="visually-hidden">
          Paste video or scene URL
        </label>
        <input
          id="quick-link-input"
          name="url"
          type="url"
          required
          className="input"
          style={{ flex: '1 1 20rem' }}
          placeholder="https://www.pornhub.com/view_video.php?viewkey=..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button type="submit" className="btn" disabled={busy} aria-busy={busy}>
          {busy ? 'Checking...' : 'Check link'}
        </button>
      </form>

      {error && (
        <p className="field-error" role="status">
          {error}
        </p>
      )}

      {duplicate && (
        <div
          className="inline-row"
          style={{
            justifyContent: 'space-between',
            paddingTop: 'var(--space-sm)',
            borderTop: 'var(--rule-hair) solid var(--color-rule)',
          }}
        >
          <div className="stack-sm">
            <strong>Already in the stash: {duplicate.title}</strong>
            <span className="muted num">
              {duplicate.sourceHost || duplicate.studio} ({formatAvgRating(duplicate.avgRating)} avg,{' '}
              {duplicate.logCount} logs)
            </span>
          </div>
          <Link className="btn btn--primary" href={`/films/${duplicate.slug}`}>
            Open &amp; rate it
          </Link>
        </div>
      )}
    </div>
  );
}
