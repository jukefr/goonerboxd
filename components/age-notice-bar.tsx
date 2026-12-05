'use client';

import { useState } from 'react';
import { AGE_COOKIE } from '@/lib/cookies';

export function AgeNoticeBar({ initialConfirmed }: { initialConfirmed: boolean }) {
  const [confirmed, setConfirmed] = useState(initialConfirmed);

  if (confirmed) return null;

  function confirmAdult() {
    document.cookie = `${AGE_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`;
    setConfirmed(true);
  }

  return (
    <aside className="age-bar" aria-label="18+ notice">
      <div className="container age-bar__inner">
        <p>
          18+ only. Strictly titles, half-star ratings, and takes. Zero videos or explicit pics are hosted here.
        </p>
        <div className="inline-row">
          <button type="button" className="btn btn--quiet" onClick={confirmAdult}>
            Yeah I am 18+
          </button>
          <a className="btn btn--quiet" href="https://www.wikipedia.org">
            Get me out
          </a>
        </div>
      </div>
    </aside>
  );
}
