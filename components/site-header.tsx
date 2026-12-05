'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { EyeOffIcon } from '@/components/icons';
import { DISCREET_COOKIE } from '@/lib/cookies';
import type { UserPublic } from '@/lib/types';
import { site } from '@/site.config';

export function SiteHeader({
  user,
  initialDiscreet,
}: {
  user: UserPublic | null;
  initialDiscreet: boolean;
}) {
  const pathname = usePathname();
  const [discreet, setDiscreet] = useState(initialDiscreet);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.discreet = discreet ? '1' : '0';
    if (discreet) {
      document.title = site.discreetName;
    }
  }, [discreet]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        toggleDiscreet();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function toggleDiscreet() {
    setDiscreet((prev) => {
      const next = !prev;
      document.cookie = `${DISCREET_COOKIE}=${next ? '1' : '0'}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`;
      document.documentElement.dataset.discreet = next ? '1' : '0';
      if (next) {
        document.title = site.discreetName;
      } else {
        document.title = `${site.name}: Letterboxd for the Incognito Tab`;
      }
      return next;
    });
  }

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link className="wordmark" href="/" aria-label={`${site.name} home`}>
          {discreet ? site.discreetName : site.name}
        </Link>

        <nav className="primary-nav" aria-label="Main navigation">
          {site.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href || pathname.startsWith(`${item.href}/`) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className={`btn btn--quiet${discreet ? ' btn--active' : ''}`}
            onClick={toggleDiscreet}
            aria-pressed={discreet}
            aria-label={discreet ? 'Boss key on' : 'Toggle boss key'}
            title="Boss key: disguise tab title and dim cards (Shift+D)"
          >
            <EyeOffIcon />
            <span className="discreet-label">{discreet ? 'Stealth on' : 'Boss key'}</span>
          </button>

          {user ? (
            <Link className="btn btn--quiet header-account-desktop" href={`/u/${user.handle}`}>
              @{user.handle}
            </Link>
          ) : (
            <Link className="btn btn--quiet header-account-desktop" href="/account">
              Burner login
            </Link>
          )}

          <button
            type="button"
            className="btn btn--quiet menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-nav" className="mobile-drawer">
          <nav className="container mobile-drawer__links" aria-label="Mobile navigation">
            {site.nav.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
                {item.label}
              </Link>
            ))}
            <Link href={user ? `/u/${user.handle}` : '/account'} onClick={() => setMenuOpen(false)}>
              {user ? `Profile (@${user.handle})` : 'Sign in or make a burner'}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
