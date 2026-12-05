'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { TitleWithStats, UserPublic } from '@/lib/types';

export function AccountDesk({
  initialUser,
  catalogTitles,
  nextPath = '',
}: {
  initialUser: UserPublic | null;
  catalogTitles: TitleWithStats[];
  nextPath?: string;
}) {
  const router = useRouter();
  const [user, setUser] = useState<UserPublic | null>(initialUser);
  const [mode, setMode] = useState<'register' | 'login'>('register');

  // Auth inputs
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [confirmAdult, setConfirmAdult] = useState(false);
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);

  // Profile editor inputs
  const [editDisplayName, setEditDisplayName] = useState(initialUser?.displayName ?? '');
  const [editBio, setEditBio] = useState(initialUser?.bio ?? '');
  const [editPrivate, setEditPrivate] = useState(initialUser?.isPrivate ?? false);
  const [editFavorites, setEditFavorites] = useState<string[]>(initialUser?.favorites ?? []);
  const [profileMsg, setProfileMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setAuthError('');
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { handle, displayName, passphrase, confirmAdult }
          : { handle, passphrase };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: UserPublic; error?: string };
      if (!res.ok || !data.user) {
        setAuthError(data.error ?? 'Authentication failed.');
      } else {
        setUser(data.user);
        setEditDisplayName(data.user.displayName);
        setEditBio(data.user.bio);
        setEditPrivate(data.user.isPrivate);
        setEditFavorites(data.user.favorites);
        if (nextPath) {
          router.push(nextPath);
          router.refresh();
          return;
        }
        router.refresh();
      }
    } catch {
      setAuthError('Network error while contacting server.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setProfileMsg('');
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          displayName: editDisplayName,
          bio: editBio,
          isPrivate: editPrivate,
          favorites: editFavorites,
        }),
      });
      const data = (await res.json()) as { user?: UserPublic; error?: string };
      if (res.ok && data.user) {
        setUser(data.user);
        setProfileMsg('Profile preferences saved.');
        router.refresh();
      } else {
        setProfileMsg(data.error ?? 'Could not save profile.');
      }
    } finally {
      setBusy(false);
    }
  }

  function toggleFavorite(titleId: string) {
    setEditFavorites((prev) => {
      if (prev.includes(titleId)) return prev.filter((id) => id !== titleId);
      if (prev.length >= 4) return [...prev.slice(1), titleId];
      return [...prev, titleId];
    });
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.refresh();
  }

  async function handleDeleteAccount() {
    setBusy(true);
    try {
      const res = await fetch('/api/auth/me', { method: 'DELETE' });
      if (res.ok) {
        setUser(null);
        setConfirmDelete(false);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  if (!user) {
    return (
      <div className="two-col">
        <div className="panel">
          <div className="tablist" role="tablist" aria-label="Account action">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`btn btn--quiet${mode === 'register' ? ' btn--active' : ''}`}
              onClick={() => {
                setMode('register');
                setAuthError('');
              }}
            >
              Create account
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`btn btn--quiet${mode === 'login' ? ' btn--active' : ''}`}
              onClick={() => {
                setMode('login');
                setAuthError('');
              }}
            >
              Sign in
            </button>
          </div>

          <form className="stack-md" onSubmit={handleAuthSubmit}>
            <div className="field">
              <label htmlFor="auth-handle">Burner handle (no email asked)</label>
              <input
                id="auth-handle"
                name="handle"
                type="text"
                autoComplete="username"
                required
                className="input"
                placeholder="late_night_critic"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
              />
              <p className="field-help">3 to 24 lowercase letters, numbers, hyphens, or underscores.</p>
            </div>

            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-display">Display name (optional)</label>
                <input
                  id="auth-display"
                  name="displayName"
                  type="text"
                  className="input"
                  placeholder="3AM Critic"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-passphrase">Passphrase</label>
              <input
                id="auth-passphrase"
                name="passphrase"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                minLength={8}
                className="input"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
              />
              <p className="field-help">
                Hashed with salted scrypt. We do not collect an email, so stash your passphrase in a password manager.
              </p>
            </div>

            {mode === 'register' && (
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={confirmAdult}
                  onChange={(e) => setConfirmAdult(e.target.checked)}
                  required
                />
                <span>I am at least 18 and agree to the 18+ and anti-NCII rules.</span>
              </label>
            )}

            <div className="inline-row">
              <button type="submit" className="btn btn--primary" disabled={busy} aria-busy={busy}>
                {mode === 'register' ? 'Create burner account' : 'Sign in'}
              </button>
            </div>

            {authError && (
              <p className="field-error" role="status">
                {authError}
              </p>
            )}
          </form>
        </div>

        <dl className="collector-sheet">
          <div className="collector-sheet__row">
            <dt>Email required</dt>
            <dd>Zero. Handle and passphrase only.</dd>
          </div>
          <div className="collector-sheet__row">
            <dt>Trackers &amp; ads</dt>
            <dd>Zero third-party scripts, pixels, or ad networks.</dd>
          </div>
          <div className="collector-sheet__row">
            <dt>Stealth controls</dt>
            <dd>Lock your logbook private, or hit Shift+D for the Boss Key.</dd>
          </div>
          <div className="collector-sheet__row">
            <dt>Walk away anytime</dt>
            <dd>Pull a full JSON or CSV backup, or nuke your burner account permanently.</dd>
          </div>
        </dl>
      </div>
    );
  }

  return (
    <div className="two-col">
      <form className="panel" onSubmit={handleSaveProfile}>
        <div className="inline-row" style={{ justifyContent: 'space-between' }}>
          <h2>Profile settings (@{user.handle})</h2>
          <Link className="btn btn--quiet" href={`/u/${user.handle}`}>
            View public profile
          </Link>
        </div>

        <div className="field">
          <label htmlFor="profile-display">Display name</label>
          <input
            id="profile-display"
            type="text"
            className="input"
            value={editDisplayName}
            onChange={(e) => setEditDisplayName(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="profile-bio">Bio</label>
          <textarea
            id="profile-bio"
            className="textarea"
            maxLength={320}
            value={editBio}
            onChange={(e) => setEditBio(e.target.value)}
            placeholder="Eras, studios, or formats you track..."
          />
        </div>

        <label className="checkbox-row">
          <input type="checkbox" checked={editPrivate} onChange={(e) => setEditPrivate(e.target.checked)} />
          <span>Private profile (hide my diary, ratings, and lists from other visitors)</span>
        </label>

        <fieldset className="stack-sm" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="muted">Four favorites ({editFavorites.length} of 4 selected)</legend>
          <div className="tag-row">
            {catalogTitles.slice(0, 20).map((t) => {
              const selected = editFavorites.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`btn btn--quiet${selected ? ' btn--active' : ''}`}
                  aria-pressed={selected}
                  onClick={() => toggleFavorite(t.id)}
                >
                  {t.title} ({t.year})
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="inline-row">
          <button type="submit" className="btn btn--primary" disabled={busy}>
            Save settings
          </button>
          <button type="button" className="btn btn--quiet" onClick={handleLogout}>
            Sign out
          </button>
        </div>

        {profileMsg && (
          <p className="field-success" role="status">
            {profileMsg}
          </p>
        )}
      </form>

      <div className="stack-md">
        <div className="panel">
          <h3>Export your logbook</h3>
          <p className="muted">
            Download your watch logs, half-star ratings, saved queue, and lists as JSON or CSV.
          </p>
          <div className="inline-row">
            <a className="btn btn--quiet" href="/api/export?format=csv">
              Download CSV logbook
            </a>
            <a className="btn btn--quiet" href="/api/export?format=json">
              Download full JSON
            </a>
          </div>
        </div>

        <div className="panel">
          <h3>Nuke account</h3>
          <p className="muted">
            Wipes your handle, sessions, logs, saved list, and custom lists straight out of SQLite.
          </p>
          {!confirmDelete ? (
            <button type="button" className="btn btn--quiet btn--danger" onClick={() => setConfirmDelete(true)}>
              Delete my account
            </button>
          ) : (
            <div className="inline-row">
              <button
                type="button"
                className="btn btn--quiet btn--danger"
                onClick={handleDeleteAccount}
                disabled={busy}
              >
                Confirm permanent deletion
              </button>
              <button type="button" className="btn btn--quiet" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
