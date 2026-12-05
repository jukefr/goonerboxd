'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { TitleFormat, TitleWithStats } from '@/lib/types';

export function EditTitlePanel({ title }: { title: TitleWithStats }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(title.title);
  const [studio, setStudio] = useState(title.studio);
  const [director, setDirector] = useState(title.director);
  const [performers, setPerformers] = useState(title.performers.join(', '));
  const [runtimeMin, setRuntimeMin] = useState(title.runtimeMin > 0 ? String(title.runtimeMin) : '');
  const [year, setYear] = useState(String(title.year));
  const [format, setFormat] = useState<TitleFormat>(title.format);
  const [tags, setTags] = useState(title.tags.join(', '));
  const [synopsis, setSynopsis] = useState(title.synopsis);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const res = await fetch(`/api/titles/${encodeURIComponent(title.slug)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: name,
          studio,
          director,
          performers,
          runtimeMin: runtimeMin ? Number(runtimeMin) : 0,
          year: year ? Number(year) : undefined,
          format,
          tags,
          synopsis,
        }),
      });
      const data = (await res.json()) as { title?: TitleWithStats; error?: string };
      if (!res.ok || !data.title) {
        setErr(data.error ?? 'Could not save changes.');
      } else {
        setMsg('Updated entry details.');
        setOpen(false);
        router.refresh();
      }
    } catch {
      setErr('Network error while saving changes.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-sm">
      <div className="inline-row">
        <button
          type="button"
          className="btn btn--quiet"
          aria-expanded={open}
          onClick={() => {
            setOpen((o) => !o);
            setErr('');
            setMsg('');
          }}
        >
          {open ? 'Close editor' : 'Edit details'}
        </button>
        {msg && (
          <span className="field-success" role="status">
            {msg}
          </span>
        )}
      </div>

      {open && (
        <form className="panel" onSubmit={handleSave}>
          <h2>Edit entry details</h2>
          <div className="form-grid">
            <div className="field form-grid__full">
              <label htmlFor="edit-title">Full title</label>
              <input
                id="edit-title"
                required
                maxLength={320}
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="edit-format">Format</label>
              <select
                id="edit-format"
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
              <label htmlFor="edit-studio">Site or studio</label>
              <input
                id="edit-studio"
                className="input"
                value={studio}
                onChange={(e) => setStudio(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="edit-director">Channel, uploader, or director</label>
              <input
                id="edit-director"
                className="input"
                value={director}
                onChange={(e) => setDirector(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="edit-runtime">Length in minutes</label>
              <input
                id="edit-runtime"
                type="number"
                min={0}
                max={600}
                className="input"
                value={runtimeMin}
                onChange={(e) => setRuntimeMin(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="edit-year">Year</label>
              <input
                id="edit-year"
                type="number"
                min={1920}
                max={2027}
                className="input"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="edit-tags">Tags (comma separated)</label>
              <input
                id="edit-tags"
                className="input"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>

            <div className="field form-grid__full">
              <label htmlFor="edit-performers">Creators / cast (comma separated)</label>
              <input
                id="edit-performers"
                className="input"
                value={performers}
                onChange={(e) => setPerformers(e.target.value)}
              />
            </div>

            <div className="field form-grid__full">
              <label htmlFor="edit-synopsis">Short SFW rundown</label>
              <textarea
                id="edit-synopsis"
                className="textarea"
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
              />
            </div>
          </div>

          <div className="inline-row">
            <button type="submit" className="btn btn--primary" disabled={busy} aria-busy={busy}>
              {busy ? 'Saving...' : 'Save changes'}
            </button>
            <button type="button" className="btn btn--quiet" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>

          {err && (
            <p className="field-error" role="status">
              {err}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
