#!/usr/bin/env node
/**
 * Post-build smoke test. Starts the production Next server against an isolated
 * throwaway SQLite directory and verifies every page, metadata tag, and API workflow.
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

  await checkPage('/', 'Adult cinema, cataloged and logged.');
  await checkPage('/films', 'Film &amp; scene catalog');
  await checkPage('/films/cafe-flesh', 'Cafe Flesh');
  await checkPage('/lists', 'Curated lists');
  await checkPage('/people', 'Performers &amp; directors');
  await checkPage('/people/radley-metzger', 'Radley Metzger');
  await checkPage('/diary', 'Watch diary');
  await checkPage('/submit', 'Submit a catalog entry');
  await checkPage('/account', 'Pseudonymous account');
  await checkPage('/about', 'About Goonerboxd');
  await checkPage('/privacy', 'Privacy &amp; data ownership');
  await checkPage('/policy', '18+ content &amp; takedown policy');

  const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
  const sitemapXml = await sitemapRes.text();
  assert(
    'sitemap.xml lists core routes and films',
    sitemapRes.status === 200 && sitemapXml.includes('/films/cafe-flesh') && sitemapXml.includes('/people/radley-metzger'),
    `status ${sitemapRes.status}`,
  );

  const ogRes = await fetch(`${BASE}/opengraph-image`);
  assert('opengraph-image renders PNG', ogRes.status === 200 && (ogRes.headers.get('content-type') ?? '').includes('image/png'), `status ${ogRes.status}`);

  const health = await (await fetch(`${BASE}/api/health`)).json();
  assert(
    'health reports ok with real titles and zero dummy users/reviews/lists',
    health.ok === true && health.titles === 28 && health.members === 0 && health.logs === 0 && health.lists === 0,
    JSON.stringify(health),
  );

  // Full authenticated lifecycle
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
  assert('register returns 201 and session cookie', regRes.status === 201 && cookieHeader.startsWith('goonerboxd_session='), `status ${regRes.status}`);

  const cafeRes = await fetch(`${BASE}/api/titles/cafe-flesh`);
  const cafeJson = await cafeRes.json();
  const cafeId = cafeJson.title?.id;
  assert('GET /api/titles/cafe-flesh returns title', Boolean(cafeId), JSON.stringify(cafeJson));

  const wlRes = await fetch(`${BASE}/api/watchlist`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({ titleId: cafeId }),
  });
  const wlJson = await wlRes.json();
  assert('POST /api/watchlist adds title', wlRes.status === 200 && wlJson.inWatchlist === true, JSON.stringify(wlJson));

  const logRes = await fetch(`${BASE}/api/logs`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({
      titleId: cafeId,
      watchedOn: '2026-12-04',
      rating: 9,
      liked: true,
      reviewText: 'Crisp high-contrast lighting and relentless cabaret staging.',
      tags: ['repertory', '35mm'],
    }),
  });
  const logJson = await logRes.json();
  assert('POST /api/logs records half-star review', logRes.status === 201 && logJson.log?.rating === 9, JSON.stringify(logJson));

  const exportCsvRes = await fetch(`${BASE}/api/export?format=csv`, { headers: { cookie: cookieHeader } });
  const csvText = await exportCsvRes.text();
  assert('GET /api/export?format=csv includes logged title', exportCsvRes.status === 200 && csvText.includes('Cafe Flesh'), csvText.slice(0, 120));

  const reportRes = await fetch(`${BASE}/api/reports`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({
      targetType: 'title',
      targetId: cafeId,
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
