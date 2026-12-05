import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

import {
  generateSessionToken,
  hashPassphrase,
  hashSessionToken,
  normalizeHandle,
  validateHandle,
  validatePassphrase,
  verifyPassphrase,
} from './auth';
import { slugify } from './metadata';
import { dbFilePath } from './paths';
import { normalizeSourceUrl } from './url-normalize';
import type {
  CatalogStats,
  ListDetail,
  ListSummary,
  LogRecord,
  PersonRole,
  PersonSummary,
  RatingBucket,
  ReportReason,
  ReportTargetType,
  TitleFormat,
  TitleRecord,
  TitleWithStats,
  UserPublic,
} from './types';

type GlobalWithDb = typeof globalThis & {
  __goonerboxdDb?: DatabaseSync;
  __goonerboxdDbPath?: string;
};

export function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function migrate(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      handle TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      is_private INTEGER NOT NULL DEFAULT 0,
      favorites_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS titles (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      year INTEGER NOT NULL,
      format TEXT NOT NULL DEFAULT 'feature',
      runtime_min INTEGER NOT NULL DEFAULT 0,
      studio TEXT NOT NULL DEFAULT '',
      director TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'English',
      synopsis TEXT NOT NULL DEFAULT '',
      awards TEXT NOT NULL DEFAULT '',
      catalog_code TEXT NOT NULL DEFAULT '',
      tags_json TEXT NOT NULL DEFAULT '[]',
      performers_json TEXT NOT NULL DEFAULT '[]',
      created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_titles_year ON titles(year DESC);
    CREATE INDEX IF NOT EXISTS idx_titles_format ON titles(format);

    CREATE TABLE IF NOT EXISTS people (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      primary_role TEXT NOT NULL DEFAULT 'performer',
      era TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS title_credits (
      title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
      person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      PRIMARY KEY (title_id, person_id, role)
    );
    CREATE INDEX IF NOT EXISTS idx_credits_person ON title_credits(person_id);

    CREATE TABLE IF NOT EXISTS logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
      watched_on TEXT,
      rating INTEGER,
      liked INTEGER NOT NULL DEFAULT 0,
      rewatch INTEGER NOT NULL DEFAULT 0,
      review_text TEXT NOT NULL DEFAULT '',
      has_spoilers INTEGER NOT NULL DEFAULT 0,
      tags_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_logs_title ON logs(title_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_logs_user ON logs(user_id, watched_on DESC, created_at DESC);

    CREATE TABLE IF NOT EXISTS review_likes (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      log_id TEXT NOT NULL REFERENCES logs(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, log_id)
    );

    CREATE TABLE IF NOT EXISTS watchlist (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
      added_at TEXT NOT NULL,
      PRIMARY KEY (user_id, title_id)
    );
    CREATE INDEX IF NOT EXISTS idx_watchlist_title ON watchlist(title_id);

    CREATE TABLE IF NOT EXISTS lists (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      is_ranked INTEGER NOT NULL DEFAULT 0,
      is_public INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_lists_user ON lists(user_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS list_items (
      list_id TEXT NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
      title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
      position INTEGER NOT NULL DEFAULT 1,
      note TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (list_id, title_id)
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      reporter_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const runOnce = (id: string, fn: () => void) => {
    const done = db.prepare('SELECT id FROM schema_migrations WHERE id = ?').get(id);
    if (done) return;
    db.exec('BEGIN IMMEDIATE');
    try {
      const doneAgain = db.prepare('SELECT id FROM schema_migrations WHERE id = ?').get(id);
      if (!doneAgain) {
        fn();
        db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)').run(id, nowIso());
      }
      db.exec('COMMIT');
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        /* ignore rollback failure */
      }
      throw err;
    }
  };

  // Safe additive column migrations for existing databases
  const addColumnIfMissing = (table: string, col: string, def: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    if (!cols.some((c) => c.name === col)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
    }
  };
  addColumnIfMissing('titles', 'source_url', "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing('titles', 'source_host', "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing('titles', 'canonical_key', "TEXT NOT NULL DEFAULT ''");
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_titles_canonical_key
      ON titles(canonical_key)
      WHERE canonical_key != '';
    CREATE INDEX IF NOT EXISTS idx_titles_source_host ON titles(source_host);
  `);

  // Remove any previously seeded placeholder curator accounts, reviews, and starter lists on live DBs
  runOnce('2026_12_05_purge_seed_fake_activity', () => {
    db.prepare(`UPDATE titles SET created_by = NULL WHERE created_by IN ('usr_archivist', 'usr_celluloid', 'usr_midnight')`).run();
    db.prepare(`DELETE FROM users WHERE id IN ('usr_archivist', 'usr_celluloid', 'usr_midnight')`).run();
  });

  // Remove any hardcoded pre-seeded catalog titles/people so the catalog contains only real user-imported or submitted entries
  runOnce('2026_12_05_purge_hardcoded_seed_catalog', () => {
    db.prepare(`DELETE FROM titles WHERE created_by IS NULL`).run();
    db.prepare(`DELETE FROM people WHERE id NOT IN (SELECT DISTINCT person_id FROM title_credits)`).run();
  });
}

export function getDb(): DatabaseSync {
  const g = globalThis as GlobalWithDb;
  const targetPath = dbFilePath();
  if (g.__goonerboxdDb && g.__goonerboxdDbPath === targetPath) {
    return g.__goonerboxdDb;
  }
  if (g.__goonerboxdDb) {
    try {
      g.__goonerboxdDb.close();
    } catch {
      /* ignore */
    }
  }
  const db = new DatabaseSync(targetPath);
  migrate(db);
  g.__goonerboxdDb = db;
  g.__goonerboxdDbPath = targetPath;
  return db;
}

function rowToTitle(row: Record<string, unknown>): TitleWithStats {
  const avgRaw = row.avg_rating;
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    year: Number(row.year),
    format: String(row.format) as TitleFormat,
    runtimeMin: Number(row.runtime_min ?? 0),
    studio: String(row.studio ?? ''),
    director: String(row.director ?? ''),
    country: String(row.country ?? ''),
    language: String(row.language ?? 'English'),
    synopsis: String(row.synopsis ?? ''),
    awards: String(row.awards ?? ''),
    catalogCode: String(row.catalog_code ?? ''),
    sourceUrl: String(row.source_url ?? ''),
    sourceHost: String(row.source_host ?? ''),
    canonicalKey: String(row.canonical_key ?? ''),
    tags: parseJson<string[]>(row.tags_json, []),
    performers: parseJson<string[]>(row.performers_json, []),
    createdBy: row.created_by ? String(row.created_by) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    avgRating: avgRaw === null || avgRaw === undefined ? null : Number(avgRaw) / 2,
    ratingCount: Number(row.rating_count ?? 0),
    logCount: Number(row.log_count ?? 0),
    likeCount: Number(row.like_count ?? 0),
    watchlistCount: Number(row.watchlist_count ?? 0),
  };
}

const TITLE_STATS_SELECT = `
  SELECT
    t.*,
    (
      SELECT AVG(latest.rating)
      FROM (
        SELECT l1.rating
        FROM logs l1
        WHERE l1.title_id = t.id
          AND l1.rating IS NOT NULL
          AND l1.rowid = (
            SELECT l2.rowid FROM logs l2
            WHERE l2.title_id = t.id AND l2.user_id = l1.user_id AND l2.rating IS NOT NULL
            ORDER BY l2.created_at DESC, l2.rowid DESC
            LIMIT 1
          )
      ) latest
    ) AS avg_rating,
    (
      SELECT COUNT(DISTINCT l.user_id) FROM logs l WHERE l.title_id = t.id AND l.rating IS NOT NULL
    ) AS rating_count,
    (SELECT COUNT(*) FROM logs l WHERE l.title_id = t.id) AS log_count,
    (SELECT COUNT(DISTINCT l.user_id) FROM logs l WHERE l.title_id = t.id AND l.liked = 1) AS like_count,
    (SELECT COUNT(*) FROM watchlist w WHERE w.title_id = t.id) AS watchlist_count
  FROM titles t
`;

export function getCatalogStats(): CatalogStats {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM titles) AS titles,
        (SELECT COUNT(*) FROM people) AS people,
        (SELECT COUNT(*) FROM logs) AS logs,
        (SELECT COUNT(*) FROM logs WHERE trim(review_text) != '') AS reviews,
        (SELECT COUNT(*) FROM lists WHERE is_public = 1) AS lists,
        (SELECT COUNT(*) FROM users) AS members`,
    )
    .get() as Record<string, unknown>;
  return {
    titles: Number(row.titles ?? 0),
    people: Number(row.people ?? 0),
    logs: Number(row.logs ?? 0),
    reviews: Number(row.reviews ?? 0),
    lists: Number(row.lists ?? 0),
    members: Number(row.members ?? 0),
  };
}

export interface ListTitlesFilter {
  q?: string;
  format?: string;
  decade?: string;
  studio?: string;
  site?: string;
  tag?: string;
  sort?: 'rated' | 'popular' | 'newest' | 'oldest' | 'title';
  limit?: number;
}

export function listTitles(filter: ListTitlesFilter = {}): TitleWithStats[] {
  const db = getDb();
  const where: string[] = [];
  const params: Array<string | number> = [];

  if (filter.q && filter.q.trim()) {
    const like = `%${filter.q.trim().toLowerCase()}%`;
    where.push(
      `(lower(t.title) LIKE ? OR lower(t.director) LIKE ? OR lower(t.studio) LIKE ? OR lower(t.source_host) LIKE ? OR lower(t.performers_json) LIKE ? OR lower(t.tags_json) LIKE ? OR lower(t.synopsis) LIKE ?)`,
    );
    params.push(like, like, like, like, like, like, like);
  }
  if (filter.format && ['feature', 'scene', 'anthology', 'indie', 'documentary'].includes(filter.format)) {
    where.push('t.format = ?');
    params.push(filter.format);
  }
  if (filter.decade && /^\d{4}$/.test(filter.decade)) {
    const start = Number(filter.decade);
    where.push('t.year >= ? AND t.year <= ?');
    params.push(start, start + 9);
  }
  if (filter.studio && filter.studio.trim()) {
    where.push('lower(t.studio) = ?');
    params.push(filter.studio.trim().toLowerCase());
  }
  if (filter.site && filter.site.trim()) {
    where.push('lower(t.source_host) = ?');
    params.push(filter.site.trim().toLowerCase());
  }
  if (filter.tag && filter.tag.trim()) {
    where.push('lower(t.tags_json) LIKE ?');
    params.push(`%"${filter.tag.trim().toLowerCase()}"%`);
  }

  const orderBy = (() => {
    switch (filter.sort) {
      case 'popular':
        return 'log_count DESC, like_count DESC, avg_rating DESC, t.year DESC';
      case 'newest':
        return 't.year DESC, t.created_at DESC';
      case 'oldest':
        return 't.year ASC, t.title ASC';
      case 'title':
        return 'lower(t.title) ASC';
      case 'rated':
      default:
        return 'COALESCE(avg_rating, 0) DESC, rating_count DESC, t.year DESC';
    }
  })();

  const limitClause = filter.limit && filter.limit > 0 ? `LIMIT ${Math.min(200, Math.floor(filter.limit))}` : '';
  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sql = `${TITLE_STATS_SELECT} ${whereClause} ORDER BY ${orderBy} ${limitClause}`;
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map(rowToTitle);
}

export function getTitleBySlug(slug: string): TitleWithStats | null {
  const db = getDb();
  const row = db
    .prepare(`${TITLE_STATS_SELECT} WHERE t.slug = ? LIMIT 1`)
    .get(slug) as Record<string, unknown> | undefined;
  return row ? rowToTitle(row) : null;
}

export function getTitleById(id: string): TitleWithStats | null {
  const db = getDb();
  const row = db
    .prepare(`${TITLE_STATS_SELECT} WHERE t.id = ? LIMIT 1`)
    .get(id) as Record<string, unknown> | undefined;
  return row ? rowToTitle(row) : null;
}

export function getTitleByCanonicalKey(canonicalKey: string): TitleWithStats | null {
  const clean = canonicalKey.trim().toLowerCase();
  if (!clean) return null;
  const db = getDb();
  const row = db
    .prepare(`${TITLE_STATS_SELECT} WHERE t.canonical_key = ? LIMIT 1`)
    .get(clean) as Record<string, unknown> | undefined;
  return row ? rowToTitle(row) : null;
}

export function getRatingHistogram(titleId: string): RatingBucket[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT latest.rating AS rating, COUNT(*) AS cnt
       FROM (
         SELECT l1.rating
         FROM logs l1
         WHERE l1.title_id = ?
           AND l1.rating IS NOT NULL
           AND l1.rowid = (
             SELECT l2.rowid FROM logs l2
             WHERE l2.title_id = ? AND l2.user_id = l1.user_id AND l2.rating IS NOT NULL
             ORDER BY l2.created_at DESC, l2.rowid DESC
             LIMIT 1
           )
       ) latest
       GROUP BY latest.rating`,
    )
    .all(titleId, titleId) as Array<{ rating: number; cnt: number }>;
  const byVal = new Map<number, number>();
  for (const r of rows) {
    byVal.set(Number(r.rating), Number(r.cnt));
  }
  const buckets: RatingBucket[] = [];
  for (let h = 1; h <= 10; h += 1) {
    buckets.push({ halfStars: h, stars: h / 2, count: byVal.get(h) ?? 0 });
  }
  return buckets;
}

export function getTitleFacets(): { studios: string[]; sites: string[]; tags: string[]; decades: number[] } {
  const db = getDb();
  const studioRows = db
    .prepare("SELECT DISTINCT studio FROM titles WHERE trim(studio) != '' ORDER BY lower(studio) ASC")
    .all() as Array<{ studio: string }>;
  const siteRows = db
    .prepare("SELECT DISTINCT source_host FROM titles WHERE trim(source_host) != '' ORDER BY lower(source_host) ASC")
    .all() as Array<{ source_host: string }>;
  const yearRows = db.prepare('SELECT DISTINCT (year / 10) * 10 AS decade FROM titles ORDER BY decade DESC').all() as Array<{
    decade: number;
  }>;
  const tagRows = db.prepare('SELECT tags_json FROM titles').all() as Array<{ tags_json: string }>;
  const tagCounts = new Map<string, number>();
  for (const r of tagRows) {
    for (const tag of parseJson<string[]>(r.tags_json, [])) {
      const clean = tag.trim().toLowerCase();
      if (!clean) continue;
      tagCounts.set(clean, (tagCounts.get(clean) ?? 0) + 1);
    }
  }
  const tags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([t]) => t);

  return {
    studios: studioRows.map((r) => r.studio),
    sites: siteRows.map((r) => r.source_host),
    decades: yearRows.map((r) => Number(r.decade)),
    tags,
  };
}

export function getCreditsForTitle(titleId: string): Array<{ person: PersonSummary; role: PersonRole }> {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*, tc.role AS credit_role,
              (SELECT COUNT(DISTINCT title_id) FROM title_credits tc2 WHERE tc2.person_id = p.id) AS credit_count
       FROM title_credits tc
       JOIN people p ON p.id = tc.person_id
       WHERE tc.title_id = ?
       ORDER BY CASE WHEN tc.role = 'director' THEN 0 ELSE 1 END, lower(p.name) ASC`,
    )
    .all(titleId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    role: String(r.credit_role) as PersonRole,
    person: {
      id: String(r.id),
      slug: String(r.slug),
      name: String(r.name),
      primaryRole: String(r.primary_role) as PersonRole,
      era: String(r.era ?? ''),
      bio: String(r.bio ?? ''),
      creditCount: Number(r.credit_count ?? 0),
      avgRating: null,
    },
  }));
}

export function listPeople(filter: { role?: string; q?: string } = {}): PersonSummary[] {
  const db = getDb();
  const where: string[] = [];
  const params: string[] = [];
  if (filter.role && (filter.role === 'director' || filter.role === 'performer')) {
    where.push('p.primary_role = ?');
    params.push(filter.role);
  }
  if (filter.q && filter.q.trim()) {
    where.push('(lower(p.name) LIKE ? OR lower(p.bio) LIKE ?)');
    const like = `%${filter.q.trim().toLowerCase()}%`;
    params.push(like, like);
  }
  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT p.*,
        (SELECT COUNT(DISTINCT tc.title_id) FROM title_credits tc WHERE tc.person_id = p.id) AS credit_count,
        (
          SELECT AVG(l.rating)
          FROM logs l
          WHERE l.rating IS NOT NULL
            AND l.title_id IN (SELECT tc.title_id FROM title_credits tc WHERE tc.person_id = p.id)
        ) AS avg_rating
       FROM people p
       ${whereClause}
       ORDER BY credit_count DESC, lower(p.name) ASC`,
    )
    .all(...params) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    primaryRole: String(r.primary_role) as PersonRole,
    era: String(r.era ?? ''),
    bio: String(r.bio ?? ''),
    creditCount: Number(r.credit_count ?? 0),
    avgRating: r.avg_rating === null || r.avg_rating === undefined ? null : Number(r.avg_rating) / 2,
  }));
}

export function getPersonBySlug(slug: string): { person: PersonSummary; credits: Array<{ role: PersonRole; title: TitleWithStats }> } | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*,
        (SELECT COUNT(DISTINCT tc.title_id) FROM title_credits tc WHERE tc.person_id = p.id) AS credit_count,
        (
          SELECT AVG(l.rating)
          FROM logs l
          WHERE l.rating IS NOT NULL
            AND l.title_id IN (SELECT tc.title_id FROM title_credits tc WHERE tc.person_id = p.id)
        ) AS avg_rating
       FROM people p
       WHERE p.slug = ?
       LIMIT 1`,
    )
    .get(slug) as Record<string, unknown> | undefined;
  if (!row) return null;

  const creditRows = db
    .prepare(
      `SELECT tc.role AS credit_role, sub.*
       FROM title_credits tc
       JOIN (${TITLE_STATS_SELECT}) sub ON sub.id = tc.title_id
       WHERE tc.person_id = ?
       ORDER BY sub.year DESC, lower(sub.title) ASC`,
    )
    .all(String(row.id)) as Array<Record<string, unknown>>;

  return {
    person: {
      id: String(row.id),
      slug: String(row.slug),
      name: String(row.name),
      primaryRole: String(row.primary_role) as PersonRole,
      era: String(row.era ?? ''),
      bio: String(row.bio ?? ''),
      creditCount: Number(row.credit_count ?? 0),
      avgRating: row.avg_rating === null || row.avg_rating === undefined ? null : Number(row.avg_rating) / 2,
    },
    credits: creditRows.map((c) => ({
      role: String(c.credit_role) as PersonRole,
      title: rowToTitle(c),
    })),
  };
}

export interface CreateTitleInput {
  title: string;
  year?: number;
  format?: TitleFormat;
  runtimeMin?: number;
  studio?: string;
  director?: string;
  country?: string;
  language?: string;
  synopsis?: string;
  awards?: string;
  sourceUrl?: string;
  tags?: string[];
  performers?: string[];
  userId: string;
}

export function createTitle(
  input: CreateTitleInput,
): { title?: TitleWithStats; duplicate?: TitleWithStats; error?: string } {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 320) {
    return { error: 'Title must be between 2 and 320 characters.' };
  }
  const currentYear = new Date().getFullYear();
  const yearRaw = input.year ? Math.floor(Number(input.year)) : currentYear;
  const year = Number.isFinite(yearRaw) && yearRaw >= 1920 && yearRaw <= currentYear + 1 ? yearRaw : currentYear;

  let sourceUrl = '';
  let sourceHost = '';
  let canonicalKey = '';
  let platformStudio = '';
  if (input.sourceUrl && input.sourceUrl.trim()) {
    const res = normalizeSourceUrl(input.sourceUrl);
    if (res.error || !res.normalized) {
      return { error: res.error ?? 'Invalid source URL.' };
    }
    sourceUrl = res.normalized.canonicalUrl;
    sourceHost = res.normalized.sourceHost;
    canonicalKey = res.normalized.canonicalKey;
    platformStudio = res.normalized.platformName;

    const existing = getTitleByCanonicalKey(canonicalKey);
    if (existing) {
      return {
        duplicate: existing,
        error: 'That link is already in the stash. Rate or review the existing entry instead.',
      };
    }
  }

  const validFormats: TitleFormat[] = ['feature', 'scene', 'anthology', 'indie', 'documentary'];
  const format: TitleFormat = input.format && validFormats.includes(input.format) ? input.format : 'scene';
  const runtimeMin = Math.max(0, Math.min(600, Math.floor(Number(input.runtimeMin) || 0)));
  const studio = (input.studio?.trim() || platformStudio).slice(0, 100);
  const director = (input.director ?? '').trim().slice(0, 100);
  const country = (input.country ?? '').trim().slice(0, 80);
  const language = (input.language ?? '').trim().slice(0, 60) || 'English';
  const synopsis = (input.synopsis ?? '').trim().slice(0, 1000);
  const awards = (input.awards ?? '').trim().slice(0, 200);
  if (!sourceUrl && synopsis.length < 10) {
    return { error: 'Add either a direct video URL or a short rundown (at least 10 characters).' };
  }

  const tags = [...new Set((input.tags ?? []).map((t) => slugify(t)).filter(Boolean))].slice(0, 10);
  const performers = [...new Set((input.performers ?? []).map((p) => p.trim()).filter((p) => p.length >= 2))].slice(
    0,
    15,
  );

  const db = getDb();
  const baseSlug = slugify(title).slice(0, 72).replace(/-+$/, '') || 'entry';
  let slug = `${baseSlug}-${year}`;
  if (db.prepare('SELECT 1 FROM titles WHERE slug = ?').get(slug)) {
    slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
  }
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM titles').get() as { cnt: number };
  const seq = String(Number(countRow.cnt) + 1).padStart(3, '0');
  const catalogCode = `GB-${year}-${seq}`;

  const id = makeId('ttl');
  const ts = nowIso();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `INSERT INTO titles (
        id, slug, title, year, format, runtime_min, studio, director, country, language,
        synopsis, awards, catalog_code, source_url, source_host, canonical_key, tags_json, performers_json, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      slug,
      title,
      year,
      format,
      runtimeMin,
      studio,
      director,
      country,
      language,
      synopsis,
      awards,
      catalogCode,
      sourceUrl,
      sourceHost,
      canonicalKey,
      JSON.stringify(tags),
      JSON.stringify(performers),
      input.userId,
      ts,
      ts,
    );

    const ensureAndLink = (personName: string, role: PersonRole) => {
      const pSlug = slugify(personName);
      let existing = db.prepare('SELECT id FROM people WHERE slug = ?').get(pSlug) as { id: string } | undefined;
      if (!existing) {
        const pid = makeId('per');
        const decade = `${Math.floor(year / 10) * 10}s`;
        db.prepare(
          `INSERT INTO people (id, slug, name, primary_role, era, bio, created_at) VALUES (?, ?, ?, ?, ?, '', ?)`,
        ).run(pid, pSlug, personName, role, decade, ts);
        existing = { id: pid };
      }
      db.prepare('INSERT OR IGNORE INTO title_credits (title_id, person_id, role) VALUES (?, ?, ?)').run(
        id,
        existing.id,
        role,
      );
    };

    if (director) ensureAndLink(director, 'director');
    for (const p of performers) ensureAndLink(p, 'performer');

    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* ignore */
    }
    throw err;
  }

  return { title: getTitleById(id) ?? undefined };
}

export interface UpdateTitleInput {
  title?: string;
  year?: number;
  format?: TitleFormat;
  runtimeMin?: number;
  studio?: string;
  director?: string;
  synopsis?: string;
  tags?: string[];
  performers?: string[];
}

export function updateTitleBySlug(
  slug: string,
  userId: string,
  input: UpdateTitleInput,
): { title?: TitleWithStats; error?: string; status?: number } {
  const existing = getTitleBySlug(slug);
  if (!existing) return { error: 'Title not found.', status: 404 };
  if (existing.createdBy !== userId) {
    return { error: 'Only the burner who dropped this entry can edit it.', status: 403 };
  }

  const title = input.title !== undefined ? input.title.trim() : existing.title;
  if (title.length < 2 || title.length > 320) {
    return { error: 'Title must be between 2 and 320 characters.', status: 400 };
  }

  const currentYear = new Date().getFullYear();
  const yearRaw = input.year !== undefined ? Math.floor(Number(input.year)) : existing.year;
  const year = Number.isFinite(yearRaw) && yearRaw >= 1920 && yearRaw <= currentYear + 1 ? yearRaw : existing.year;

  const validFormats: TitleFormat[] = ['feature', 'scene', 'anthology', 'indie', 'documentary'];
  const format: TitleFormat = input.format && validFormats.includes(input.format) ? input.format : existing.format;
  const runtimeMin =
    input.runtimeMin !== undefined
      ? Math.max(0, Math.min(600, Math.floor(Number(input.runtimeMin) || 0)))
      : existing.runtimeMin;
  const studio = (input.studio !== undefined ? input.studio.trim() : existing.studio).slice(0, 100);
  const director = (input.director !== undefined ? input.director.trim() : existing.director).slice(0, 100);
  const synopsis = (input.synopsis !== undefined ? input.synopsis.trim() : existing.synopsis).slice(0, 1000);
  if (!existing.sourceUrl && synopsis.length < 10) {
    return { error: 'Synopsis must be at least 10 characters when no direct link is attached.', status: 400 };
  }

  const tags =
    input.tags !== undefined
      ? [...new Set(input.tags.map((t) => slugify(t)).filter(Boolean))].slice(0, 10)
      : existing.tags;
  const performers =
    input.performers !== undefined
      ? [...new Set(input.performers.map((p) => p.trim()).filter((p) => p.length >= 2))].slice(0, 15)
      : existing.performers;

  const db = getDb();
  const ts = nowIso();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `UPDATE titles
       SET title = ?, year = ?, format = ?, runtime_min = ?, studio = ?, director = ?,
           synopsis = ?, tags_json = ?, performers_json = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      title,
      year,
      format,
      runtimeMin,
      studio,
      director,
      synopsis,
      JSON.stringify(tags),
      JSON.stringify(performers),
      ts,
      existing.id,
    );

    db.prepare('DELETE FROM title_credits WHERE title_id = ?').run(existing.id);

    const ensureAndLink = (personName: string, role: PersonRole) => {
      const pSlug = slugify(personName);
      let person = db.prepare('SELECT id FROM people WHERE slug = ?').get(pSlug) as { id: string } | undefined;
      if (!person) {
        const pid = makeId('per');
        const decade = `${Math.floor(year / 10) * 10}s`;
        db.prepare(
          `INSERT INTO people (id, slug, name, primary_role, era, bio, created_at) VALUES (?, ?, ?, ?, ?, '', ?)`,
        ).run(pid, pSlug, personName, role, decade, ts);
        person = { id: pid };
      }
      db.prepare('INSERT OR IGNORE INTO title_credits (title_id, person_id, role) VALUES (?, ?, ?)').run(
        existing.id,
        person.id,
        role,
      );
    };

    if (director) ensureAndLink(director, 'director');
    for (const p of performers) ensureAndLink(p, 'performer');

    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* ignore */
    }
    throw err;
  }

  return { title: getTitleById(existing.id) ?? undefined };
}

function rowToUser(row: Record<string, unknown>): UserPublic {
  return {
    id: String(row.id),
    handle: String(row.handle),
    displayName: String(row.display_name),
    bio: String(row.bio ?? ''),
    isPrivate: Number(row.is_private ?? 0) === 1,
    favorites: parseJson<string[]>(row.favorites_json, []),
    createdAt: String(row.created_at),
  };
}

export function registerUser(input: {
  handle: string;
  passphrase: string;
  displayName?: string;
}): { user?: UserPublic; token?: string; expiresAt?: string; error?: string } {
  const handleErr = validateHandle(input.handle);
  if (handleErr) return { error: handleErr };
  const passErr = validatePassphrase(input.passphrase);
  if (passErr) return { error: passErr };

  const handle = normalizeHandle(input.handle);
  const displayName = (input.displayName?.trim() || handle).slice(0, 48);
  const db = getDb();

  if (db.prepare('SELECT 1 FROM users WHERE handle = ?').get(handle)) {
    return { error: 'That handle is already taken. Choose a different one.' };
  }

  const id = makeId('usr');
  const ts = nowIso();
  const pwHash = hashPassphrase(input.passphrase);
  const { token, tokenHash, expiresAt } = generateSessionToken();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `INSERT INTO users (id, handle, display_name, bio, password_hash, is_private, favorites_json, created_at)
       VALUES (?, ?, ?, '', ?, 0, '[]', ?)`,
    ).run(id, handle, displayName, pwHash, ts);
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
      tokenHash,
      id,
      expiresAt,
      ts,
    );
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* ignore */
    }
    throw err;
  }

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
  return { user: rowToUser(row), token, expiresAt };
}

export function loginUser(input: {
  handle: string;
  passphrase: string;
}): { user?: UserPublic; token?: string; expiresAt?: string; error?: string } {
  const handle = normalizeHandle(input.handle);
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE handle = ?').get(handle) as Record<string, unknown> | undefined;
  if (!row || !verifyPassphrase(input.passphrase, String(row.password_hash))) {
    return { error: 'Handle or passphrase did not match.' };
  }
  const { token, tokenHash, expiresAt } = generateSessionToken();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    tokenHash,
    String(row.id),
    expiresAt,
    nowIso(),
  );
  return { user: rowToUser(row), token, expiresAt };
}

export function getUserBySessionToken(token: string | null | undefined): UserPublic | null {
  if (!token) return null;
  const db = getDb();
  const tokenHash = hashSessionToken(token);
  const row = db
    .prepare(
      `SELECT u.*, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?
       LIMIT 1`,
    )
    .get(tokenHash) as Record<string, unknown> | undefined;
  if (!row) return null;
  if (Date.parse(String(row.expires_at)) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return rowToUser(row);
}

export function deleteSession(token: string | null | undefined): void {
  if (!token) return;
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(token));
}

export function getUserByHandle(handle: string): UserPublic | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM users WHERE handle = ? LIMIT 1')
    .get(normalizeHandle(handle)) as Record<string, unknown> | undefined;
  return row ? rowToUser(row) : null;
}

export function updateUserProfile(
  userId: string,
  patch: { displayName?: string; bio?: string; isPrivate?: boolean; favorites?: string[] },
): UserPublic | null {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown> | undefined;
  if (!existing) return null;

  const displayName =
    patch.displayName !== undefined ? patch.displayName.trim().slice(0, 48) || String(existing.handle) : String(existing.display_name);
  const bio = patch.bio !== undefined ? patch.bio.trim().slice(0, 320) : String(existing.bio ?? '');
  const isPrivate = patch.isPrivate !== undefined ? (patch.isPrivate ? 1 : 0) : Number(existing.is_private ?? 0);
  let favoritesJson = String(existing.favorites_json ?? '[]');
  if (patch.favorites !== undefined) {
    const clean = [...new Set(patch.favorites.filter((id) => typeof id === 'string' && id.startsWith('ttl_')))].slice(0, 4);
    favoritesJson = JSON.stringify(clean);
  }

  db.prepare('UPDATE users SET display_name = ?, bio = ?, is_private = ?, favorites_json = ? WHERE id = ?').run(
    displayName,
    bio,
    isPrivate,
    favoritesJson,
    userId,
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
  return rowToUser(updated);
}

export function deleteUserAccount(userId: string): void {
  const db = getDb();
  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
}

function rowToLog(row: Record<string, unknown>): LogRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    userHandle: String(row.user_handle),
    userDisplayName: String(row.user_display_name),
    titleId: String(row.title_id),
    titleSlug: String(row.title_slug),
    titleName: String(row.title_name),
    titleYear: Number(row.title_year),
    titleStudio: String(row.title_studio ?? ''),
    titleFormat: String(row.title_format) as TitleFormat,
    titleCatalogCode: String(row.title_catalog_code ?? ''),
    watchedOn: row.watched_on ? String(row.watched_on) : null,
    rating: row.rating === null || row.rating === undefined ? null : Number(row.rating),
    liked: Number(row.liked ?? 0) === 1,
    rewatch: Number(row.rewatch ?? 0) === 1,
    reviewText: String(row.review_text ?? ''),
    hasSpoilers: Number(row.has_spoilers ?? 0) === 1,
    tags: parseJson<string[]>(row.tags_json, []),
    likeCount: Number(row.like_count ?? 0),
    viewerLiked: Number(row.viewer_liked ?? 0) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listLogs(opts: {
  titleId?: string;
  userId?: string;
  viewerId?: string | null;
  onlyReviews?: boolean;
  includePrivate?: boolean;
  limit?: number;
} = {}): LogRecord[] {
  const db = getDb();
  const where: string[] = [];
  const params: Array<string | number> = [];
  const viewerId = opts.viewerId ?? '';

  if (opts.titleId) {
    where.push('l.title_id = ?');
    params.push(opts.titleId);
  }
  if (opts.userId) {
    where.push('l.user_id = ?');
    params.push(opts.userId);
  }
  if (opts.onlyReviews) {
    where.push("trim(l.review_text) != ''");
  }
  if (!opts.includePrivate) {
    where.push('(u.is_private = 0 OR u.id = ?)');
    params.push(viewerId);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limit = Math.min(200, Math.max(1, opts.limit ?? 50));

  const rows = db
    .prepare(
      `SELECT l.*,
        u.handle AS user_handle,
        u.display_name AS user_display_name,
        t.slug AS title_slug,
        t.title AS title_name,
        t.year AS title_year,
        t.studio AS title_studio,
        t.format AS title_format,
        t.catalog_code AS title_catalog_code,
        (SELECT COUNT(*) FROM review_likes rl WHERE rl.log_id = l.id) AS like_count,
        EXISTS(SELECT 1 FROM review_likes rl WHERE rl.log_id = l.id AND rl.user_id = ?) AS viewer_liked
       FROM logs l
       JOIN users u ON u.id = l.user_id
       JOIN titles t ON t.id = l.title_id
       ${whereClause}
       ORDER BY COALESCE(l.watched_on, substr(l.created_at, 1, 10)) DESC, l.created_at DESC
       LIMIT ${limit}`,
    )
    .all(viewerId, ...params) as Array<Record<string, unknown>>;

  return rows.map(rowToLog);
}

export function createLog(input: {
  userId: string;
  titleId: string;
  watchedOn?: string | null;
  rating?: number | null;
  liked?: boolean;
  rewatch?: boolean;
  reviewText?: string;
  hasSpoilers?: boolean;
  tags?: string[];
}): { log?: LogRecord; error?: string } {
  const db = getDb();
  const titleRow = db.prepare('SELECT id FROM titles WHERE id = ?').get(input.titleId);
  if (!titleRow) return { error: 'Title not found.' };

  let rating: number | null = null;
  if (input.rating !== undefined && input.rating !== null) {
    const r = Math.round(Number(input.rating));
    if (!Number.isFinite(r) || r < 1 || r > 10) {
      return { error: 'Rating must be between 0.5 and 5.0 stars in half-star steps.' };
    }
    rating = r;
  }

  let watchedOn: string | null = null;
  if (input.watchedOn && input.watchedOn.trim()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.watchedOn.trim())) {
      return { error: 'Watched date must use YYYY-MM-DD format.' };
    }
    watchedOn = input.watchedOn.trim();
  }

  const reviewText = (input.reviewText ?? '').trim().slice(0, 4000);
  const tags = [...new Set((input.tags ?? []).map((t) => slugify(t)).filter(Boolean))].slice(0, 8);
  const id = makeId('log');
  const ts = nowIso();

  db.prepare(
    `INSERT INTO logs (
      id, user_id, title_id, watched_on, rating, liked, rewatch, review_text, has_spoilers, tags_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.userId,
    input.titleId,
    watchedOn,
    rating,
    input.liked ? 1 : 0,
    input.rewatch ? 1 : 0,
    reviewText,
    input.hasSpoilers ? 1 : 0,
    JSON.stringify(tags),
    ts,
    ts,
  );

  // Automatically remove from watchlist once logged
  db.prepare('DELETE FROM watchlist WHERE user_id = ? AND title_id = ?').run(input.userId, input.titleId);

  const created = listLogs({ userId: input.userId, viewerId: input.userId, includePrivate: true, limit: 1 }).find(
    (l) => l.id === id,
  );
  return { log: created };
}

export function deleteLog(logId: string, userId: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM logs WHERE id = ? AND user_id = ?').run(logId, userId);
  return Number(res.changes) > 0;
}

export function toggleReviewLike(logId: string, userId: string): { liked: boolean; likeCount: number } | null {
  const db = getDb();
  const exists = db.prepare('SELECT 1 FROM logs WHERE id = ?').get(logId);
  if (!exists) return null;
  const already = db.prepare('SELECT 1 FROM review_likes WHERE user_id = ? AND log_id = ?').get(userId, logId);
  if (already) {
    db.prepare('DELETE FROM review_likes WHERE user_id = ? AND log_id = ?').run(userId, logId);
  } else {
    db.prepare('INSERT INTO review_likes (user_id, log_id, created_at) VALUES (?, ?, ?)').run(userId, logId, nowIso());
  }
  const cnt = db.prepare('SELECT COUNT(*) AS c FROM review_likes WHERE log_id = ?').get(logId) as { c: number };
  return { liked: !already, likeCount: Number(cnt.c) };
}

export function toggleWatchlist(userId: string, titleId: string): { inWatchlist: boolean; count: number } | null {
  const db = getDb();
  const exists = db.prepare('SELECT 1 FROM titles WHERE id = ?').get(titleId);
  if (!exists) return null;
  const already = db.prepare('SELECT 1 FROM watchlist WHERE user_id = ? AND title_id = ?').get(userId, titleId);
  if (already) {
    db.prepare('DELETE FROM watchlist WHERE user_id = ? AND title_id = ?').run(userId, titleId);
  } else {
    db.prepare('INSERT INTO watchlist (user_id, title_id, added_at) VALUES (?, ?, ?)').run(userId, titleId, nowIso());
  }
  const cnt = db.prepare('SELECT COUNT(*) AS c FROM watchlist WHERE title_id = ?').get(titleId) as { c: number };
  return { inWatchlist: !already, count: Number(cnt.c) };
}

export function isInWatchlist(userId: string | null, titleId: string): boolean {
  if (!userId) return false;
  const db = getDb();
  return Boolean(db.prepare('SELECT 1 FROM watchlist WHERE user_id = ? AND title_id = ?').get(userId, titleId));
}

export function getUserWatchlist(userId: string): TitleWithStats[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT sub.*
       FROM watchlist w
       JOIN (${TITLE_STATS_SELECT}) sub ON sub.id = w.title_id
       WHERE w.user_id = ?
       ORDER BY w.added_at DESC`,
    )
    .all(userId) as Array<Record<string, unknown>>;
  return rows.map(rowToTitle);
}

export function listCuratedLists(opts: { userId?: string; viewerId?: string | null; limit?: number } = {}): ListSummary[] {
  const db = getDb();
  const where: string[] = [];
  const params: string[] = [];
  const viewerId = opts.viewerId ?? '';

  if (opts.userId) {
    where.push('lst.user_id = ?');
    params.push(opts.userId);
  }
  where.push('(lst.is_public = 1 AND u.is_private = 0 OR lst.user_id = ?)');
  params.push(viewerId);

  const limit = Math.min(100, Math.max(1, opts.limit ?? 40));
  const rows = db
    .prepare(
      `SELECT lst.*, u.handle AS user_handle, u.display_name AS user_display_name,
        (SELECT COUNT(*) FROM list_items li WHERE li.list_id = lst.id) AS item_count
       FROM lists lst
       JOIN users u ON u.id = lst.user_id
       WHERE ${where.join(' AND ')}
       ORDER BY lst.updated_at DESC
       LIMIT ${limit}`,
    )
    .all(...params) as Array<Record<string, unknown>>;

  const previewStmt = db.prepare(
    `SELECT t.id, t.slug, t.title, t.year, t.catalog_code, t.studio
     FROM list_items li
     JOIN titles t ON t.id = li.title_id
     WHERE li.list_id = ?
     ORDER BY li.position ASC
     LIMIT 4`,
  );

  return rows.map((r) => {
    const previews = previewStmt.all(String(r.id)) as Array<Record<string, unknown>>;
    return {
      id: String(r.id),
      slug: String(r.slug),
      userId: String(r.user_id),
      userHandle: String(r.user_handle),
      userDisplayName: String(r.user_display_name),
      title: String(r.title),
      description: String(r.description ?? ''),
      isRanked: Number(r.is_ranked ?? 0) === 1,
      isPublic: Number(r.is_public ?? 1) === 1,
      itemCount: Number(r.item_count ?? 0),
      previewTitles: previews.map((p) => ({
        id: String(p.id),
        slug: String(p.slug),
        title: String(p.title),
        year: Number(p.year),
        catalogCode: String(p.catalog_code ?? ''),
        studio: String(p.studio ?? ''),
      })),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });
}

export function getListBySlug(slug: string, viewerId?: string | null): ListDetail | null {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT lst.*, u.handle AS user_handle, u.display_name AS user_display_name, u.is_private AS user_is_private,
        (SELECT COUNT(*) FROM list_items li WHERE li.list_id = lst.id) AS item_count
       FROM lists lst
       JOIN users u ON u.id = lst.user_id
       WHERE lst.slug = ?
       LIMIT 1`,
    )
    .get(slug) as Record<string, unknown> | undefined;
  if (!r) return null;
  const isOwner = Boolean(viewerId && viewerId === String(r.user_id));
  if (!isOwner && (Number(r.is_public) !== 1 || Number(r.user_is_private) === 1)) {
    return null;
  }

  const itemRows = db
    .prepare(
      `SELECT li.position, li.note, sub.*
       FROM list_items li
       JOIN (${TITLE_STATS_SELECT}) sub ON sub.id = li.title_id
       WHERE li.list_id = ?
       ORDER BY li.position ASC`,
    )
    .all(String(r.id)) as Array<Record<string, unknown>>;

  const items = itemRows.map((row) => ({
    position: Number(row.position),
    note: String(row.note ?? ''),
    title: rowToTitle(row),
  }));

  return {
    id: String(r.id),
    slug: String(r.slug),
    userId: String(r.user_id),
    userHandle: String(r.user_handle),
    userDisplayName: String(r.user_display_name),
    title: String(r.title),
    description: String(r.description ?? ''),
    isRanked: Number(r.is_ranked ?? 0) === 1,
    isPublic: Number(r.is_public ?? 1) === 1,
    itemCount: items.length,
    previewTitles: items.slice(0, 4).map((i) => ({
      id: i.title.id,
      slug: i.title.slug,
      title: i.title.title,
      year: i.title.year,
      catalogCode: i.title.catalogCode,
      studio: i.title.studio,
    })),
    items,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function createList(input: {
  userId: string;
  title: string;
  description?: string;
  isRanked?: boolean;
  isPublic?: boolean;
  initialTitleIds?: string[];
}): { list?: ListDetail; error?: string } {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 120) {
    return { error: 'List title must be between 2 and 120 characters.' };
  }
  const description = (input.description ?? '').trim().slice(0, 800);
  const db = getDb();

  let slug = slugify(title);
  if (db.prepare('SELECT 1 FROM lists WHERE slug = ?').get(slug)) {
    slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
  }
  const id = makeId('lst');
  const ts = nowIso();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `INSERT INTO lists (id, slug, user_id, title, description, is_ranked, is_public, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, slug, input.userId, title, description, input.isRanked ? 1 : 0, input.isPublic === false ? 0 : 1, ts, ts);

    const uniqueIds = [...new Set(input.initialTitleIds ?? [])].slice(0, 50);
    uniqueIds.forEach((tid, idx) => {
      if (db.prepare('SELECT 1 FROM titles WHERE id = ?').get(tid)) {
        db.prepare(`INSERT OR IGNORE INTO list_items (list_id, title_id, position, note) VALUES (?, ?, ?, '')`).run(
          id,
          tid,
          idx + 1,
        );
      }
    });
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* ignore */
    }
    throw err;
  }

  return { list: getListBySlug(slug, input.userId) ?? undefined };
}

export function addTitleToList(input: {
  listSlug: string;
  userId: string;
  titleId: string;
  note?: string;
}): { ok: boolean; error?: string } {
  const db = getDb();
  const lst = db.prepare('SELECT id, user_id FROM lists WHERE slug = ?').get(input.listSlug) as
    | { id: string; user_id: string }
    | undefined;
  if (!lst) return { ok: false, error: 'List not found.' };
  if (lst.user_id !== input.userId) return { ok: false, error: 'Only the list owner can edit this list.' };
  if (!db.prepare('SELECT 1 FROM titles WHERE id = ?').get(input.titleId)) {
    return { ok: false, error: 'Title not found.' };
  }
  const maxPos = db
    .prepare('SELECT COALESCE(MAX(position), 0) AS m FROM list_items WHERE list_id = ?')
    .get(lst.id) as { m: number };
  const note = (input.note ?? '').trim().slice(0, 300);
  db.prepare(
    `INSERT INTO list_items (list_id, title_id, position, note)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(list_id, title_id) DO UPDATE SET note = excluded.note`,
  ).run(lst.id, input.titleId, Number(maxPos.m) + 1, note);
  db.prepare('UPDATE lists SET updated_at = ? WHERE id = ?').run(nowIso(), lst.id);
  return { ok: true };
}

export function removeTitleFromList(listSlug: string, userId: string, titleId: string): { ok: boolean; error?: string } {
  const db = getDb();
  const lst = db.prepare('SELECT id, user_id FROM lists WHERE slug = ?').get(listSlug) as
    | { id: string; user_id: string }
    | undefined;
  if (!lst) return { ok: false, error: 'List not found.' };
  if (lst.user_id !== userId) return { ok: false, error: 'Only the list owner can edit this list.' };
  db.prepare('DELETE FROM list_items WHERE list_id = ? AND title_id = ?').run(lst.id, titleId);
  db.prepare('UPDATE lists SET updated_at = ? WHERE id = ?').run(nowIso(), lst.id);
  return { ok: true };
}

export function createReport(input: {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string;
  reporterUserId?: string | null;
}): { id?: string; error?: string } {
  const validTargets: ReportTargetType[] = ['title', 'review', 'list'];
  const validReasons: ReportReason[] = ['ncii', 'illegal', 'dmca', 'spam', 'metadata'];
  if (!validTargets.includes(input.targetType)) return { error: 'Invalid report target.' };
  if (!validReasons.includes(input.reason)) return { error: 'Invalid report reason.' };
  const details = input.details.trim().slice(0, 1500);
  if (details.length < 10) return { error: 'Include at least 10 characters explaining the report.' };

  const db = getDb();
  const id = makeId('rpt');
  db.prepare(
    `INSERT INTO reports (id, target_type, target_id, reason, details, reporter_user_id, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
  ).run(id, input.targetType, input.targetId.slice(0, 80), input.reason, details, input.reporterUserId ?? null, nowIso());
  return { id };
}

export function getUserProfileBundle(handle: string, viewerId?: string | null) {
  const user = getUserByHandle(handle);
  if (!user) return null;
  const isOwner = Boolean(viewerId && viewerId === user.id);
  if (user.isPrivate && !isOwner) {
    return { user, isPrivateLocked: true as const };
  }

  const db = getDb();
  const logs = listLogs({ userId: user.id, viewerId, includePrivate: isOwner, limit: 100 });
  const watchlist = getUserWatchlist(user.id);
  const lists = listCuratedLists({ userId: user.id, viewerId, limit: 50 });

  const favoriteTitles: TitleWithStats[] = [];
  for (const fid of user.favorites) {
    const t = getTitleById(fid);
    if (t) favoriteTitles.push(t);
  }

  const uniqueTitleIds = new Set(logs.map((l) => l.titleId));
  const ratedLogs = logs.filter((l) => l.rating !== null);
  const ratingCounts = new Map<number, number>();
  for (const l of ratedLogs) {
    ratingCounts.set(l.rating!, (ratingCounts.get(l.rating!) ?? 0) + 1);
  }
  const histogram: RatingBucket[] = [];
  for (let h = 1; h <= 10; h += 1) {
    histogram.push({ halfStars: h, stars: h / 2, count: ratingCounts.get(h) ?? 0 });
  }
  const avgRating =
    ratedLogs.length > 0 ? ratedLogs.reduce((acc, l) => acc + (l.rating ?? 0), 0) / ratedLogs.length / 2 : null;

  const studioRows = db
    .prepare(
      `SELECT t.studio, COUNT(DISTINCT l.title_id) AS cnt
       FROM logs l
       JOIN titles t ON t.id = l.title_id
       WHERE l.user_id = ? AND trim(t.studio) != ''
       GROUP BY t.studio
       ORDER BY cnt DESC, lower(t.studio) ASC
       LIMIT 5`,
    )
    .all(user.id) as Array<{ studio: string; cnt: number }>;

  return {
    user,
    isPrivateLocked: false as const,
    isOwner,
    favoriteTitles,
    logs,
    watchlist,
    lists,
    histogram,
    stats: {
      uniqueTitles: uniqueTitleIds.size,
      totalLogs: logs.length,
      reviewsCount: logs.filter((l) => l.reviewText.trim().length > 0).length,
      watchlistCount: watchlist.length,
      listsCount: lists.length,
      avgRating,
      topStudios: studioRows.map((s) => ({ studio: s.studio, count: Number(s.cnt) })),
    },
  };
}

export function exportUserData(userId: string) {
  const db = getDb();
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown> | undefined;
  if (!userRow) return null;
  const user = rowToUser(userRow);
  const logs = listLogs({ userId, viewerId: userId, includePrivate: true, limit: 200 });
  const watchlist = getUserWatchlist(userId);
  const lists = listCuratedLists({ userId, viewerId: userId, limit: 100 });
  return {
    exportedAt: nowIso(),
    account: user,
    diary: logs,
    watchlist: watchlist.map((t) => ({ slug: t.slug, title: t.title, year: t.year, studio: t.studio })),
    lists,
  };
}

export function exportUserDiaryCsv(userId: string): string {
  const logs = listLogs({ userId, viewerId: userId, includePrivate: true, limit: 200 });
  const esc = (v: string | number | boolean | null) => {
    const s = v === null ? '' : String(v);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const header = ['WatchedDate', 'Title', 'Year', 'Studio', 'Format', 'Rating', 'Liked', 'Rewatch', 'Tags', 'Review'];
  const lines = [header.join(',')];
  for (const l of logs) {
    lines.push(
      [
        l.watchedOn ?? l.createdAt.slice(0, 10),
        l.titleName,
        l.titleYear,
        l.titleStudio,
        l.titleFormat,
        l.rating !== null ? (l.rating / 2).toFixed(1) : '',
        l.liked ? 'yes' : 'no',
        l.rewatch ? 'yes' : 'no',
        l.tags.join(' '),
        l.reviewText,
      ]
        .map(esc)
        .join(','),
    );
  }
  return `${lines.join('\n')}\n`;
}
