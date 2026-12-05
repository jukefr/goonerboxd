#!/usr/bin/env node
/**
 * Post-build smoke test. Starts the production Next server against an isolated
 * empty SQLite directory and verifies every page, metadata tag, and API workflow.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.SMOKE_PORT ?? 4430);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA = path.join(ROOT, '.e2e-data', 'smoke');

const checks = [];
const failures = [];

const pass = (name) => checks.push(`  ok   ${name}`);
const fail = (name, detail) => failures.push(`  FAIL ${name}\n       ${detail}`);
const assert = (name, cond, detail) => (cond ? pass(name) : fail(name, detail));

async function waitForServer(timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      /* waiting */
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error('Server did not start in time');
}

async function checkPage(route, expectedText) {
  const res = await fetch(`${BASE}${route}`);
  const html = await res.text();
  assert(`${route} returns 200`, res.status === 200, `status ${res.status}`);
  assert(`${route} has a title`, /<title>[^<]{4,}<\/title>/.test(html), 'missing title');
  assert(
    `${route} has non-empty meta description`,
    /<meta\s+name="description"\s+content="[^"]{10,}"/.test(html),
    'missing or empty meta description',
  );
  assert(`${route} includes RTA meta`, html.includes('RTA-5042-1996-1400-1577-RTA'), 'missing RTA meta');
  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  assert(`${route} has exactly one h1`, h1Count === 1, `found ${h1Count} h1 tags`);
  if (expectedText) {
    assert(`${route} renders "${expectedText}"`, html.includes(expectedText), 'expected text missing');
  }
}

fs.rmSync(DATA, { recursive: true, force: true });
fs.mkdirSync(DATA, { recursive: true });

const server = spawn('bun', ['run', 'start', '--', '-p', String(PORT)], {
  cwd: ROOT,
  env: {
    ...process.env,
    NODE_ENV: 'production',
    APP_DATA_DIR: DATA,
    ALLOW_INSECURE_COOKIES: '1',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let serverLog = '';
server.stdout.on('data', (c) => {
  serverLog += c.toString();
});
server.stderr.on('data', (c) => {
  serverLog += c.toString();
});

try {
  await waitForServer();

  // Verify completely empty initial DB (zero fake/pre-seeded rows)
  const health = await (await fetch(`${BASE}/api/health`)).json();
  assert(
    'health starts cleanly with zero pre-seeded records',
    health.ok === true &&
      health.titles === 0 &&
      health.people === 0 &&
      health.logs === 0 &&
      health.lists === 0 &&
      health.members === 0,
    JSON.stringify(health),
  );

  await checkPage('/', 'Rate your watch history. Zero shame.');
  await checkPage('/films', 'The stash');
  await checkPage('/lists', 'Lists &amp; canons');
  await checkPage('/people', 'Creators &amp; directors');
  await checkPage('/diary', 'The logbook');
  await checkPage('/submit', 'Drop a link');
  await checkPage('/account', 'Make a burner');
  await checkPage('/about', 'What is Goonerboxd');
  await checkPage('/privacy', 'Privacy &amp; receipts');
  await checkPage('/policy', '18+ &amp; takedown rules');

  const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
  const sitemapXml = await sitemapRes.text();
  assert(
    'sitemap.xml lists core routes',
    sitemapRes.status === 200 && sitemapXml.includes('/films') && sitemapXml.includes('/submit'),
    `status ${sitemapRes.status}`,
  );

  const ogRes = await fetch(`${BASE}/opengraph-image`);
  assert(
    'opengraph-image renders PNG',
    ogRes.status === 200 && (ogRes.headers.get('content-type') ?? '').includes('image/png'),
    `status ${ogRes.status}`,
  );

  // Full authenticated lifecycle: register -> submit title -> verify film & person page -> watchlist -> log -> export -> report -> delete account
  const regRes = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      handle: 'smoke_archivist',
      displayName: 'Smoke Archivist',
      passphrase: 'smoke-test-passphrase',
      confirmAdult: true,
    }),
  });
  const setCookie = regRes.headers.get('set-cookie') ?? '';
  const cookieHeader = setCookie.split(';')[0];
  assert(
    'register returns 201 and session cookie',
    regRes.status === 201 && cookieHeader.startsWith('goonerboxd_session='),
    `status ${regRes.status}`,
  );

  const subRes = await fetch(`${BASE}/api/titles`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({
      title: 'Late Night Verified Clip',
      sourceUrl: 'https://fr.pornhub.com/view_video.php?viewkey=phsmoke12345&utm_source=share',
      year: 2026,
      format: 'scene',
      runtimeMin: 18,
      studio: 'Pornhub',
      director: 'CreatorChannel',
      performers: ['Creator One'],
      tags: ['pov', 'verified'],
      confirmAdultConsenting: true,
    }),
  });
  const subJson = await subRes.json();
  const titleId = subJson.title?.id;
  const titleSlug = subJson.title?.slug;
  assert(
    'POST /api/titles publishes online link with canonical dedup key',
    subRes.status === 201 && Boolean(titleId) && subJson.title?.canonicalKey === 'pornhub:phsmoke12345',
    JSON.stringify(subJson),
  );

  // Lookup mobile duplicate URL -> must return duplicate status without creating a second record
  const lookupDup = await fetch(`${BASE}/api/lookup-url`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      url: 'https://m.pornhub.com/view_video.php?viewkey=phsmoke12345&t=99',
      skipFetch: true,
    }),
  });
  const lookupDupJson = await lookupDup.json();
  assert(
    'POST /api/lookup-url detects mobile/locale duplicate by video ID',
    lookupDup.status === 200 && lookupDupJson.status === 'duplicate' && lookupDupJson.existing?.id === titleId,
    JSON.stringify(lookupDupJson),
  );

  const dupSubmit = await fetch(`${BASE}/api/titles`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({
      title: 'Duplicate Clip Attempt',
      sourceUrl: 'https://www.pornhub.com/view_video.php?viewkey=phsmoke12345',
      confirmAdultConsenting: true,
    }),
  });
  assert('POST /api/titles rejects duplicate URL with 409', dupSubmit.status === 409, `status ${dupSubmit.status}`);

  await checkPage(`/films/${titleSlug}`, 'Late Night Verified Clip');
  await checkPage('/people/creatorchannel', 'CreatorChannel');

  const patchRes = await fetch(`${BASE}/api/titles/${titleSlug}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({
      title: 'Late Night Verified Clip Extended Full Uncut Version With Long Title Beyond One Hundred Forty Characters To Verify Zero Truncation On Save',
    }),
  });
  const patchJson = await patchRes.json();
  assert(
    'PATCH /api/titles/[slug] updates title beyond 140 chars without truncation',
    patchRes.status === 200 && patchJson.title?.title?.endsWith('Zero Truncation On Save'),
    JSON.stringify(patchJson),
  );

  const wlRes = await fetch(`${BASE}/api/watchlist`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({ titleId }),
  });
  const wlJson = await wlRes.json();
  assert('POST /api/watchlist adds title', wlRes.status === 200 && wlJson.inWatchlist === true, JSON.stringify(wlJson));

  const logRes = await fetch(`${BASE}/api/logs`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({
      titleId,
      watchedOn: '2026-12-04',
      rating: 9,
      liked: true,
      reviewText: 'Crisp high-contrast lighting and relentless cabaret staging.',
      tags: ['repertory', '35mm'],
    }),
  });
  const logJson = await logRes.json();
  assert(
    'POST /api/logs records half-star review',
    logRes.status === 201 && logJson.log?.rating === 9,
    JSON.stringify(logJson),
  );

  const exportCsvRes = await fetch(`${BASE}/api/export?format=csv`, { headers: { cookie: cookieHeader } });
  const csvText = await exportCsvRes.text();
  assert(
    'GET /api/export?format=csv includes logged title',
    exportCsvRes.status === 200 && csvText.includes('Late Night Verified Clip'),
    csvText.slice(0, 120),
  );

  const reportRes = await fetch(`${BASE}/api/reports`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({
      targetType: 'title',
      targetId: titleId,
      reason: 'metadata',
      details: 'Smoke test metadata report check.',
    }),
  });
  assert('POST /api/reports returns 201', reportRes.status === 201, `status ${reportRes.status}`);

  const delRes = await fetch(`${BASE}/api/auth/me`, { method: 'DELETE', headers: { cookie: cookieHeader } });
  assert('DELETE /api/auth/me deletes account', delRes.status === 200, `status ${delRes.status}`);

  const missing = await fetch(`${BASE}/does-not-exist-smoke`);
  assert('unknown route returns 404', missing.status === 404, `status ${missing.status}`);
} catch (err) {
  fail('smoke execution', err instanceof Error ? err.message : String(err));
} finally {
  server.kill('SIGTERM');
}

console.log([...checks, ...failures].join('\n'));
if (failures.length) {
  console.error(`\n${checks.length} passed, ${failures.length} failed`);
  if (serverLog.trim()) console.error(`\nserver log:\n${serverLog.trim()}`);
  process.exit(1);
}
console.log(`\n${checks.length} checks, 0 failed`);
process.exit(0);
