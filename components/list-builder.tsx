'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { ListDetail, TitleWithStats, UserPublic } from '@/lib/types';

export function CreateListForm({ user, titles }: { user: UserPublic | null; titles: TitleWithStats[] }) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isRanked, setIsRanked] = useState(true);
  const [isPublic, setIsPublic] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <div className="panel">
        <h2>Start a curated list</h2>
        <p className="muted">
          Sign in with a pseudonymous handle to publish ranked canons, studio guides, or private watch queues.
        </p>
        <Link className="btn btn--primary" href="/account">
          Sign in or join
        </Link>
      </div>
    );
  }

  function togglePick(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/lists', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          isRanked,
          isPublic,
          initialTitleIds: selectedIds,
        }),
      });
      const data = (await res.json()) as { list?: ListDetail; error?: string };
      if (!res.ok || !data.list) {
        setError(data.error ?? 'Could not create list.');
      } else {
        router.push(`/lists/${data.list.slug}`);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={handleCreate}>
      <h2>New list</h2>
      <div className="field">
        <label htmlFor="list-title">List title</label>
        <input
          id="list-title"
          required
          className="input"
          placeholder="Best 1980s Synth-Scored Features"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="list-desc">Description</label>
        <textarea
          id="list-desc"
          className="textarea"
          placeholder="Scope, curation criteria, or era notes..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="inline-row">
        <label className="checkbox-row">
          <input type="checkbox" checked={isRanked} onChange={(e) => setIsRanked(e.target.checked)} />
          <span>Numbered / ranked list</span>
        </label>
        <label className="checkbox-row">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
          <span>Publicly visible</span>
        </label>
      </div>

      <fieldset className="stack-sm" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="muted">Seed titles ({selectedIds.length} selected)</legend>
        <div className="tag-row">
          {titles.slice(0, 12).map((t) => {
            const on = selectedIds.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                className={`btn btn--quiet${on ? ' btn--active' : ''}`}
                aria-pressed={on}
                onClick={() => togglePick(t.id)}
              >
                {t.title} ({t.year})
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="inline-row">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Creating...' : 'Publish list'}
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

export function ListOwnerEditor({
  listSlug,
  allTitles,
  existingIds,
}: {
  listSlug: string;
  allTitles: TitleWithStats[];
  existingIds: string[];
}) {
  const router = useRouter();
  const available = allTitles.filter((t) => !existingIds.includes(t.id));
  const [titleId, setTitleId] = useState(available[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!titleId) return;
    setMsg('');
    const res = await fetch(`/api/lists/${listSlug}/items`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ titleId, note }),
    });
    if (res.ok) {
      setNote('');
      setMsg('Entry added.');
      router.refresh();
    } else {
      const data = (await res.json()) as { error?: string };
      setMsg(data.error ?? 'Could not add entry.');
    }
  }

  async function handleRemove(id: string) {
    await fetch(`/api/lists/${listSlug}/items`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ titleId: id }),
    });
    router.refresh();
  }

  return (
    <div className="panel">
      <h3>Manage list entries</h3>
      {available.length > 0 && (
        <form className="form-grid" onSubmit={handleAdd}>
          <div className="field">
            <label htmlFor="add-list-title">Add catalog title</label>
            <select
              id="add-list-title"
              className="select"
              value={titleId}
              onChange={(e) => setTitleId(e.target.value)}
            >
              {available.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.year})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="add-list-note">Note (optional)</label>
            <input
              id="add-list-note"
              type="text"
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="form-grid__full inline-row">
            <button type="submit" className="btn btn--primary">
              Add title to list
            </button>
            {msg && (
              <span className="field-help" role="status">
                {msg}
              </span>
            )}
          </div>
        </form>
      )}
      {existingIds.length > 0 && (
        <div className="tag-row">
          {allTitles
            .filter((t) => existingIds.includes(t.id))
            .map((t) => (
              <button
                key={t.id}
                type="button"
                className="btn btn--quiet btn--danger"
                onClick={() => handleRemove(t.id)}
              >
                Remove {t.title}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
