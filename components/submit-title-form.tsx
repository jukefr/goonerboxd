'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { formatAvgRating } from '@/lib/metadata';
import type { TitleFormat, TitleWithStats, UserPublic } from '@/lib/types';
import type { ExtractedUrlMetadata, NormalizedSourceUrl } from '@/lib/url-normalize';
import type { WikidataFilmCandidate } from '@/lib/wikidata';

export function SubmitTitleForm({
  user,
  initialUrl = '',
}: {
  user: UserPublic | null;
  initialUrl?: string;
}) {
  const router = useRouter();
  const didAutoLookup = useRef(false);

  // Link-first lookup state
  const [sourceUrl, setSourceUrl] = useState(initialUrl);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupMsg, setLookupMsg] = useState('');
  const [lookupNorm, setLookupNorm] = useState<NormalizedSourceUrl | null>(null);
  const [duplicate, setDuplicate] = useState<TitleWithStats | null>(null);

  // Entry fields
  const [title, setTitle] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [format, setFormat] = useState<TitleFormat>('scene');
  const [runtimeMin, setRuntimeMin] = useState('');
  const [studio, setStudio] = useState('');
  const [director, setDirector] = useState('');
  const [performers, setPerformers] = useState('');
  const [tags, setTags] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [confirmAdultConsenting, setConfirmAdultConsenting] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Secondary Wikidata fallback for classic features
  const [wdOpen, setWdOpen] = useState(false);
  const [wdQuery, setWdQuery] = useState('');
  const [wdResults, setWdResults] = useState<WikidataFilmCandidate[]>([]);
  const [wdBusy, setWdBusy] = useState(false);
  const [wdMsg, setWdMsg] = useState('');

  async function runLinkLookup(raw: string) {
    const clean = raw.trim();
    if (!clean) return;
    setLookupBusy(true);
    setLookupMsg('');
    setDuplicate(null);
    setError('');
    try {
      const res = await fetch('/api/lookup-url', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      });
      const data = (await res.json()) as {
        status?: 'duplicate' | 'new';
        normalized?: NormalizedSourceUrl;
        existing?: TitleWithStats;
        metadata?: ExtractedUrlMetadata;
        error?: string;
      };
      if (!res.ok) {
        setLookupMsg(data.error ?? 'Could not parse that link.');
        return;
      }
      if (data.normalized) {
        setLookupNorm(data.normalized);
        setSourceUrl(data.normalized.canonicalUrl);
      }
      if (data.status === 'duplicate' && data.existing) {
        setDuplicate(data.existing);
        setLookupMsg('Duplicate caught by canonical video ID. Rate or review the existing page instead.');
        return;
      }
      if (data.metadata) {
        if (data.metadata.title) setTitle(data.metadata.title);
        if (data.metadata.studio) setStudio(data.metadata.studio);
        if (data.metadata.creator) setDirector(data.metadata.creator);
        if (data.metadata.performers.length > 0) setPerformers(data.metadata.performers.join(', '));
        if (data.metadata.runtimeMin > 0) setRuntimeMin(String(data.metadata.runtimeMin));
        if (data.metadata.year) setYear(String(data.metadata.year));
        if (data.metadata.tags.length > 0) setTags(data.metadata.tags.join(', '));
        if (data.metadata.description) setSynopsis(data.metadata.description);
        setLookupMsg(
          data.metadata.fetched
            ? `Clean link (${data.normalized?.canonicalKey}). Metadata autofilled from ${data.normalized?.sourceHost}.`
            : `Clean link (${data.normalized?.canonicalKey}). Site blocked auto-scrape, so fill the title below and drop it.`,
        );
      }
    } catch {
      setLookupMsg('Network error checking link. You can still paste the link and fill the title below.');
    } finally {
      setLookupBusy(false);
    }
  }

  useEffect(() => {
    if (initialUrl && !didAutoLookup.current) {
      didAutoLookup.current = true;
      void runLinkLookup(initialUrl);
    }
  }, [initialUrl]);

  async function handleWikidataSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = wdQuery.trim();
    if (q.length < 2) return;
    setWdBusy(true);
    setWdMsg('');
    try {
      const res = await fetch(`/api/import/wikidata?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results?: WikidataFilmCandidate[]; error?: string };
      const list = data.results ?? [];
      setWdResults(list);
      setWdMsg(
        data.error ||
          (list.length === 0
            ? 'No matching Wikidata film records found.'
            : `Found ${list.length} Wikidata film ${list.length === 1 ? 'record' : 'records'}.`),
      );
    } catch {
      setWdMsg('Could not reach Wikidata right now.');
    } finally {
      setWdBusy(false);
    }
  }

  function applyWikidata(item: WikidataFilmCandidate) {
    setTitle(item.title);
    setFormat('feature');
    if (item.year) setYear(String(item.year));
    if (item.runtimeMin > 0) setRuntimeMin(String(item.runtimeMin));
    if (item.studio) setStudio(item.studio);
    if (item.director) setDirector(item.director);
    if (item.performers.length > 0) setPerformers(item.performers.join(', '));
    setSynopsis(
      item.description
        ? `${item.title} (${item.year ?? 'n.d.'}): ${item.description}.`
        : `${item.title} (${item.year ?? 'n.d.'}).`,
    );
    setWdMsg(`Loaded metadata from Wikidata ${item.qid}.`);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setDuplicate(null);
    try {
      const res = await fetch('/api/titles', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sourceUrl,
          title,
          year: year ? Number(year) : undefined,
          format,
          runtimeMin: runtimeMin ? Number(runtimeMin) : 0,
          studio,
          director,
          performers,
          tags,
          synopsis,
          confirmAdultConsenting,
        }),
      });
      const data = (await res.json()) as { title?: TitleWithStats; duplicate?: TitleWithStats; error?: string };
      if (res.status === 409 && data.duplicate) {
        setDuplicate(data.duplicate);
        setError(data.error ?? 'That link is already logged.');
      } else if (!res.ok || !data.title) {
        setError(data.error ?? 'Could not add entry.');
      } else {
        router.push(`/films/${data.title.slug}`);
        router.refresh();
      }
    } catch {
      setError('Network error while saving entry.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <div className="panel">
        <h2>1. Paste a link (dedup + autofill)</h2>
        <p className="muted">
          Works with Pornhub, XVideos, xHamster, SpankBang, Eporner, RedTube, YouPorn, ManyVids, Clips4Sale, or any
          direct HTTPS creator link. Mobile URLs and tracking params get stripped to the canonical video ID so nobody
          creates duplicates.
        </p>

        <form
          className="inline-row"
          onSubmit={(e) => {
            e.preventDefault();
            void runLinkLookup(sourceUrl);
          }}
        >
          <label htmlFor="lookup-url" className="visually-hidden">
            Video or creator URL
          </label>
          <input
            id="lookup-url"
            type="url"
            className="input"
            style={{ flex: '1 1 18rem' }}
            placeholder="https://www.pornhub.com/view_video.php?viewkey=..."
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
          />
          <button type="submit" className="btn" disabled={lookupBusy} aria-busy={lookupBusy}>
            {lookupBusy ? 'Checking...' : 'Check & autofill'}
          </button>
        </form>

        {lookupMsg && (
          <p className="field-help" role="status">
            {lookupMsg}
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
              Open existing page
            </Link>
          </div>
        )}
      </div>

      {!user ? (
        <div className="panel">
          <h2>2. Sign in to drop it</h2>
          <p className="muted">
            Spin up a zero-email burner handle in five seconds to add this link to the stash and post your rating.
          </p>
          <div className="inline-row">
            <Link className="btn btn--primary" href="/account">
              Make a burner or sign in
            </Link>
          </div>
        </div>
      ) : (
        <form className="panel" onSubmit={handleSubmit}>
          <h2>2. Confirm details &amp; drop</h2>
          <div className="form-grid">
            <div className="field form-grid__full">
              <label htmlFor="sub-url">Direct link (recommended for duplicate check)</label>
              <input
                id="sub-url"
                name="sourceUrl"
                type="url"
                className="input"
                placeholder="https://www.pornhub.com/view_video.php?viewkey=..."
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
              />
              {lookupNorm && (
                <p className="field-help num">
                  Dedup key: {lookupNorm.canonicalKey} ({lookupNorm.sourceHost})
                </p>
              )}
            </div>

            <div className="field form-grid__full">
              <label htmlFor="sub-title">Title</label>
              <input
                id="sub-title"
                name="title"
                required
                className="input"
                placeholder="Video, scene, or release title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="sub-format">Format</label>
              <select
                id="sub-format"
                name="format"
                className="select"
                value={format}
                onChange={(e) => setFormat(e.target.value as TitleFormat)}
              >
                <option value="scene">Online clip / video</option>
                <option value="indie">Indie / creator drop</option>
                <option value="feature">Full feature</option>
                <option value="anthology">Compilation / series</option>
                <option value="documentary">Behind the scenes / doc</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="sub-studio">Site or studio</label>
              <input
                id="sub-studio"
                name="studio"
                className="input"
                placeholder="Pornhub, XVideos, Vixen, ManyVids..."
                value={studio}
                onChange={(e) => setStudio(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="sub-director">Channel, uploader, or director (optional)</label>
              <input
                id="sub-director"
                name="director"
                className="input"
                placeholder="Channel handle or director"
                value={director}
                onChange={(e) => setDirector(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="sub-runtime">Length in minutes (optional)</label>
              <input
                id="sub-runtime"
                name="runtimeMin"
                type="number"
                min={1}
                max={600}
                className="input"
                placeholder="18"
                value={runtimeMin}
                onChange={(e) => setRuntimeMin(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="sub-year">Year (optional)</label>
              <input
                id="sub-year"
                name="year"
                type="number"
                min={1920}
                max={2027}
                className="input"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="sub-tags">Tags (comma separated)</label>
              <input
                id="sub-tags"
                name="tags"
                className="input"
                placeholder="pov, amateur, verified, cosplay, studio"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>

            <div className="field form-grid__full">
              <label htmlFor="sub-performers">Creators / cast (comma separated, optional)</label>
              <input
                id="sub-performers"
                name="performers"
                className="input"
                placeholder="Creator One, Creator Two"
                value={performers}
                onChange={(e) => setPerformers(e.target.value)}
              />
            </div>

            <div className="field form-grid__full">
              <label htmlFor="sub-synopsis">
                Short SFW rundown ({sourceUrl.trim() ? 'optional when link is attached' : 'required without a link'})
              </label>
              <textarea
                id="sub-synopsis"
                name="synopsis"
                required={!sourceUrl.trim()}
                className="textarea"
                placeholder="Quick context, vibe, or production note (keep it SFW)."
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
              />
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={confirmAdultConsenting}
              onChange={(e) => setConfirmAdultConsenting(e.target.checked)}
              required
            />
            <span>
              I confirm this links to legal, consenting 18+ content with zero non-consensual or illegal material.
            </span>
          </label>

          <div className="inline-row">
            <button type="submit" className="btn btn--primary" disabled={busy} aria-busy={busy}>
              {busy ? 'Dropping...' : 'Drop into stash'}
            </button>
          </div>

          {error && (
            <p className="field-error" role="status">
              {error}
            </p>
          )}
        </form>
      )}

      <div className="panel">
        <div className="inline-row" style={{ justifyContent: 'space-between' }}>
          <h3>Logging a full movie without a tube link?</h3>
          <button
            type="button"
            className="btn btn--quiet"
            aria-expanded={wdOpen}
            onClick={() => setWdOpen((o) => !o)}
          >
            {wdOpen ? 'Hide Wikidata' : 'Search Wikidata'}
          </button>
        </div>

        {wdOpen && (
          <div className="stack-sm">
            <form className="inline-row" onSubmit={handleWikidataSearch}>
              <label htmlFor="wd-search" className="visually-hidden">
                Search Wikidata film records
              </label>
              <input
                id="wd-search"
                type="search"
                className="input"
                style={{ flex: '1 1 16rem' }}
                placeholder="Search Wikidata for a feature film..."
                value={wdQuery}
                onChange={(e) => setWdQuery(e.target.value)}
              />
              <button type="submit" className="btn btn--quiet" disabled={wdBusy}>
                {wdBusy ? 'Searching...' : 'Search'}
              </button>
            </form>
            {wdMsg && (
              <p className="field-help" role="status">
                {wdMsg}
              </p>
            )}
            {wdResults.map((item) => (
              <div
                key={item.qid}
                className="inline-row"
                style={{
                  justifyContent: 'space-between',
                  padding: 'var(--space-xs) 0',
                  borderBottom: 'var(--rule-hair) solid var(--color-rule)',
                }}
              >
                <span>
                  {item.title} {item.year ? `(${item.year})` : ''}
                </span>
                <button type="button" className="btn btn--quiet" onClick={() => applyWikidata(item)}>
                  Fill form
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
