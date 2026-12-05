'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { TitleFormat, TitleWithStats, UserPublic } from '@/lib/types';

export function SubmitTitleForm({ user }: { user: UserPublic | null }) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('2024');
  const [format, setFormat] = useState<TitleFormat>('feature');
  const [runtimeMin, setRuntimeMin] = useState('90');
  const [studio, setStudio] = useState('');
  const [director, setDirector] = useState('');
  const [country, setCountry] = useState('United States');
  const [language, setLanguage] = useState('English');
  const [performers, setPerformers] = useState('');
  const [tags, setTags] = useState('');
  const [awards, setAwards] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [confirmAdultConsenting, setConfirmAdultConsenting] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <div className="panel">
        <h2>Sign in to contribute</h2>
        <p className="muted">
          Creating a pseudonymous handle takes five seconds and requires no email address. Once signed in, you can add
          missing features, scenes, or anthology entries to the shared catalog.
        </p>
        <div className="inline-row">
          <Link className="btn btn--primary" href="/account">
            Sign in or create account
          </Link>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/titles', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title,
          year: Number(year),
          format,
          runtimeMin: Number(runtimeMin),
          studio,
          director,
          country,
          language,
          performers,
          tags,
          awards,
          synopsis,
          confirmAdultConsenting,
        }),
      });
      const data = (await res.json()) as { title?: TitleWithStats; error?: string };
      if (!res.ok || !data.title) {
        setError(data.error ?? 'Could not add title.');
      } else {
        router.push(`/films/${data.title.slug}`);
        router.refresh();
      }
    } catch {
      setError('Network error while saving title.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2>Catalog record details</h2>
      <div className="form-grid">
        <div className="field form-grid__full">
          <label htmlFor="sub-title">Title</label>
          <input
            id="sub-title"
            name="title"
            required
            className="input"
            placeholder="Release title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="sub-year">Release year</label>
          <input
            id="sub-year"
            name="year"
            type="number"
            min={1920}
            max={2027}
            required
            className="input"
            value={year}
            onChange={(e) => setYear(e.target.value)}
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
            <option value="feature">Feature film</option>
            <option value="scene">Studio scene / showcase</option>
            <option value="anthology">Anthology</option>
            <option value="indie">Indie / gonzo</option>
            <option value="documentary">Documentary</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="sub-studio">Studio or label</label>
          <input
            id="sub-studio"
            name="studio"
            className="input"
            placeholder="Wicked Pictures, Deeper, Lust Cinema..."
            value={studio}
            onChange={(e) => setStudio(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="sub-director">Director</label>
          <input
            id="sub-director"
            name="director"
            className="input"
            placeholder="Credited director"
            value={director}
            onChange={(e) => setDirector(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="sub-runtime">Runtime (minutes)</label>
          <input
            id="sub-runtime"
            name="runtimeMin"
            type="number"
            min={1}
            max={600}
            className="input"
            value={runtimeMin}
            onChange={(e) => setRuntimeMin(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="sub-country">Country</label>
          <input
            id="sub-country"
            name="country"
            className="input"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="sub-language">Language</label>
          <input
            id="sub-language"
            name="language"
            className="input"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="sub-awards">Awards or honors (optional)</label>
          <input
            id="sub-awards"
            name="awards"
            className="input"
            placeholder="AVN Movie of the Year, XRCO..."
            value={awards}
            onChange={(e) => setAwards(e.target.value)}
          />
        </div>

        <div className="field form-grid__full">
          <label htmlFor="sub-performers">Credited performers (comma separated)</label>
          <input
            id="sub-performers"
            name="performers"
            className="input"
            placeholder="Performer One, Performer Two"
            value={performers}
            onChange={(e) => setPerformers(e.target.value)}
          />
        </div>

        <div className="field form-grid__full">
          <label htmlFor="sub-tags">Tags (comma separated)</label>
          <input
            id="sub-tags"
            name="tags"
            className="input"
            placeholder="35mm, noir, indie, drama"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </div>

        <div className="field form-grid__full">
          <label htmlFor="sub-synopsis">Editorial synopsis (strictly non-explicit production/film notes)</label>
          <textarea
            id="sub-synopsis"
            name="synopsis"
            required
            minLength={20}
            className="textarea"
            placeholder="Describe the premise, era, cinematography, or production context without explicit prose."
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
          I confirm this title is a legal, consenting adult production and contains no non-consensual or illegal
          material.
        </span>
      </label>

      <div className="inline-row">
        <button type="submit" className="btn btn--primary" disabled={busy} aria-busy={busy}>
          {busy ? 'Publishing...' : 'Add to catalog'}
        </button>
      </div>

      {error && (
        <p className="field-error" role="status">
          {error}
        </p>
      )}
    </form>
  );
}
