# Architecture and data model

Goonerboxd is a server-rendered Next.js 16 web application running on Bun with an embedded `node:sqlite` database in WAL mode.

## Runtime layout

- `app/`: App Router pages, `sitemap.ts`, `robots.ts`, `opengraph-image.tsx`, and JSON API routes under `app/api/`.
- `components/`: Shared UI primitives, 35mm typographic archive plates, half-star rating picker, review cards with spoiler curtains, and account/list/submission desks.
- `lib/db.ts`: SQLite connection manager, schema initialization, versioned `runOnce()` migrations, and all parameterized queries (zero pre-seeded dummy rows).
- `lib/url-normalize.ts`: Canonical URL normalizer and per-platform video ID extractor (Pornhub, XVideos, XNXX, xHamster, SpankBang, Eporner, RedTube, YouPorn, ManyVids, Clips4Sale, generic HTTPS) plus SSRF-hardened HTML/JSON-LD metadata extractor (`POST /api/lookup-url`).
- `lib/wikidata.ts`: Optional Wikidata search and entity claim parser (`GET /api/import/wikidata`) for classic feature films without a tube URL.
- `lib/auth.ts` and `lib/session.ts`: Salted `scrypt` passphrase hashing, constant-time comparison, SHA-256 hashed server-side session tokens, and `HttpOnly` cookies.
- `lib/cookies.ts`: Client-safe cookie name constants separated from `next/headers`.

## Database tables

| Table | Purpose |
| --- | --- |
| `users` | Pseudonymous accounts (`handle`, `display_name`, `bio`, `password_hash`, `is_private`, `favorites_json`). No email column exists. |
| `sessions` | Server-side session token hashes with 30-day expiration, cascading delete on account removal. |
| `titles` | Adult feature films, studio scenes, anthologies, and indie works with catalog codes and non-explicit synopses. |
| `people` and `title_credits` | Normalized directors and performers linked to catalog entries for filmography pages. |
| `logs` | Watch diary entries storing optional watch dates, half-star ratings (`1..10`), likes, rewatches, spoiler flags, tags, and reviews. |
| `review_likes` | Unique `(user_id, log_id)` likes on written reviews. |
| `watchlist` | Queued titles per user; automatically cleared when a user logs that title. |
| `lists` and `list_items` | Ranked or unranked public/private curated lists with per-title curator notes. |
| `reports` | Moderation queue entries for NCII, illegal content, DMCA, spam, or metadata corrections. |
| `schema_migrations` | Tracks applied idempotent migrations and the initial catalog seed. |

## Rating aggregation

Each title's average rating and 10-bucket half-star histogram use the latest rated log per unique user so repeated rewatches do not skew the film average.

## Privacy and safety boundaries

- No video, audio, or external image hotlinks are hosted or accepted.
- Every route emits `meta name="rating" content="adult"` and the RTA self-labeling meta tag (`RTA-5042-1996-1400-1577-RTA`).
- Discreet Mode (`Shift+D` or header button) sets a first-party cookie (`goonerboxd_discreet=1`) that masks the page title and dims archive plate titles until hovered.
- Authenticated members can download full JSON or Letterboxd-compatible CSV exports from `/api/export` or permanently delete their account via `DELETE /api/auth/me`.
