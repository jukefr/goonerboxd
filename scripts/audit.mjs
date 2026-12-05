#!/usr/bin/env node
/**
 * Post-deploy live site audit gate.
 *
 *   bun run audit https://porn.juke.fr
 *   bun run audit https://porn.juke.fr --json
 *   bun run audit https://porn.juke.fr --no-lighthouse
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LOCALES = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'bn', 'pt', 'id', 'ur', 'ru', 'de'];
const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844, mobile: true },
  { name: 'desktop', width: 1366, height: 900, mobile: false },
];

const args = process.argv.slice(2);
const base = args.find((a) => a.startsWith('http'));
const asJson = args.includes('--json');
const skipLighthouse = args.includes('--no-lighthouse');

if (!base) {
  console.error('usage: bun run audit <https://example.com> [--json] [--no-lighthouse]');
  process.exit(2);
}

const origin = new URL(base).origin;
const problems = [];
const notes = [];

function fail(message) {
  problems.push(message);
}

function note(message) {
  notes.push(message);
}

async function loadPlaywright() {
  for (const name of ['playwright', 'playwright-core']) {
    try {
      return await import(name);
    } catch {
      /* try next */
    }
  }
  throw new Error('audit needs playwright or playwright-core in devDependencies');
}

async function axeSource() {
  let main = 'axe-core';
  try {
    const resolved = import.meta.resolve('axe-core');
    if (resolved.startsWith('file:')) main = new URL('./axe.min.js', resolved).href;
  } catch {
    throw new Error('audit needs axe-core in devDependencies');
  }
  return readFile(new URL(main), 'utf8');
}

async function sitemapPaths() {
  const response = await fetch(`${origin}/sitemap.xml`);
  if (!response.ok) throw new Error(`sitemap.xml returned ${response.status}`);
  const xml = await response.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]));
  return [...new Set(locs.filter((url) => url.origin === origin).map((url) => url.pathname))].sort();
}

function splitLocale(path) {
  const segments = path.split('/').filter(Boolean);
  const first = segments[0];
  if (first && first !== 'en' && LOCALES.includes(first)) {
    return { locale: first, route: `/${segments.slice(1).join('/')}`.replace(/\/$/, '') || '/' };
  }
  return { locale: 'en', route: path };
}

function routeShape(route) {
  const segments = route.split('/').filter(Boolean);
  if (segments.length <= 1) return `/${segments[0] ?? ''}`;
  return `/${segments[0]}/:`;
}

function sample(paths) {
  const englishByShape = new Map();
  const translatedHomes = new Map();

  for (const path of paths) {
    const { locale, route } = splitLocale(path);
    if (locale === 'en') {
      const shape = routeShape(route);
      const current = englishByShape.get(shape);
      if (!current || route.length < current.route.length) englishByShape.set(shape, { path, route });
    } else if (route === '/') {
      translatedHomes.set(locale, path);
    }
  }

  return [
    ...[...englishByShape.values()].map((entry) => ({ path: entry.path, viewports: ['mobile', 'desktop'] })),
    ...[...translatedHomes.values()].map((path) => ({ path, viewports: ['mobile'] })),
  ];
}

async function headerReport() {
  const response = await fetch(`${origin}/`, { redirect: 'manual' });
  const headers = response.headers;
  const required = {
    'strict-transport-security': /max-age=[1-9]/,
    'x-content-type-options': /nosniff/,
    'referrer-policy': /./,
    'permissions-policy': /./,
  };
  for (const [name, pattern] of Object.entries(required)) {
    const value = headers.get(name);
    if (!value) fail(`missing header: ${name}`);
    else if (!pattern.test(value)) fail(`header ${name} does not look right: ${value}`);
  }
  if (headers.get('x-powered-by')) fail(`X-Powered-By leaks the stack: ${headers.get('x-powered-by')}`);
  if (headers.get('server')) note(`Server header present: ${headers.get('server')}`);

  if (origin.startsWith('https://')) {
    const insecure = await fetch(origin.replace('https://', 'http://'), { redirect: 'manual' }).catch(() => null);
    if (!insecure) note('http:// did not answer (fine behind a host that refuses the port)');
    else if (![301, 308].includes(insecure.status)) fail(`http:// answered ${insecure.status}, expected 301 or 308`);
  }

  const missing = await fetch(`${origin}/this-page-should-not-exist-${Date.now()}`, { redirect: 'manual' });
  if (missing.status !== 404) fail(`an unknown path answered ${missing.status}, expected 404`);

  const untranslated = await fetch(`${origin}/fr`, { redirect: 'manual' });
  if (untranslated.status !== 404) fail(`unadvertised locale /fr answered ${untranslated.status}, expected 404`);
}

async function pageReport(page, path, axeSourceText, advertisedLocales) {
  const url = new URL(path, origin).toString();
  const result = { path, viewports: {}, h1: 0, canonical: null, hreflang: [], robots: null, og: false };

  try {
    const response = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    if (response && !response.ok()) fail(`${path} answered ${response.status()}`);
  } catch (error) {
    fail(`${path} did not load: ${String(error.message).split('\n')[0]}`);
    return result;
  }

  result.h1 = await page.evaluate(() => document.querySelectorAll('h1').length);
  result.canonical = await page.evaluate(
    () => document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
  );
  result.robots = await page.evaluate(
    () => document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
  );
  result.og = await page.evaluate(() => Boolean(document.querySelector('meta[property="og:image"]')));
  result.hreflang = await page.evaluate(() =>
    [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((link) =>
      link.getAttribute('hreflang'),
    ),
  );

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    try {
      await page.addScriptTag({ content: axeSourceText });
      const violations = await page.evaluate(async () => {
        const results = await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
        });
        return results.violations.map((violation) => ({
          id: violation.id,
          impact: violation.impact,
          help: violation.help,
          nodes: violation.nodes.map((node) => node.target.join(' ')).slice(0, 4),
        }));
      });
      result.viewports[viewport.name] = violations;
      for (const violation of violations) {
        fail(`${path} [${viewport.name}] axe ${violation.id} (${violation.impact}): ${violation.nodes.join(', ')}`);
      }
    } catch (error) {
      fail(`${path} [${viewport.name}] axe did not run: ${String(error.message).split('\n')[0]}`);
    }
  }

  if (result.h1 !== 1) fail(`${path} has ${result.h1} h1 elements, exactly one is required`);
  if (!result.canonical) fail(`${path} has no canonical link`);
  else if (!result.canonical.startsWith(origin)) fail(`${path} canonical points elsewhere: ${result.canonical}`);
  if (!result.og) fail(`${path} has no og:image`);
  if (/noindex/.test(result.robots ?? '')) note(`${path} is noindex (${result.robots})`);

  const expected = [...advertisedLocales, 'x-default'];
  const present = new Set(result.hreflang);
  for (const tag of expected) if (!present.has(tag)) fail(`${path} has no hreflang for ${tag}`);
  for (const tag of present) {
    if (tag === 'x-default') continue;
    if (!LOCALES.includes(tag)) fail(`${path} advertises hreflang ${tag}, which is not a configured locale`);
    else if (!advertisedLocales.includes(tag)) {
      fail(`${path} advertises hreflang ${tag}, but the sitemap has no translated page for it`);
    }
  }

  return result;
}

function lighthouse(url, viewport) {
  const out = join(dir, `${viewport.name}-${Buffer.from(url).toString('hex').slice(-24)}.json`);
  const flags = [
    'lighthouse',
    url,
    '--output=json',
    `--output-path=${out}`,
    '--quiet',
    '--chrome-flags=--headless=new --no-sandbox',
    ...(viewport.mobile ? ['--form-factor=mobile'] : ['--preset=desktop']),
  ];
  const run = spawnSync('bunx', flags, { encoding: 'utf8', env: process.env });
  if (run.status !== 0 || !existsSync(out)) return null;
  return out;
}

const dir = await mkdtemp(join(tmpdir(), 'audit-'));
const { chromium } = await loadPlaywright();
const axeSourceText = await axeSource();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox'],
});

const report = { origin, generatedAt: new Date().toISOString(), pages: [], scores: {}, headers: {}, problems, notes };

try {
  await headerReport();

  const paths = await sitemapPaths();
  const advertisedLocales = [
    'en',
    ...LOCALES.filter((locale) => locale !== 'en' && paths.some((path) => splitLocale(path).locale === locale)),
  ];

  const context = await browser.newContext();
  const page = await context.newPage();
  let done = 0;
  for (const path of paths) {
    report.pages.push(await pageReport(page, path, axeSourceText, advertisedLocales));
    done += 1;
    if (process.stdout.isTTY) process.stdout.write(`\raxe ${done}/${paths.length}`);
  }
  if (process.stdout.isTTY) process.stdout.write('\n');
  await context.close();

  const targets = skipLighthouse ? [] : sample(paths);
  if (!skipLighthouse && !asJson) {
    console.log(`lighthouse: ${targets.length} runs, about ${Math.round((targets.length * 17) / 60)} minutes`);
  }
  for (const target of targets) {
    const url = new URL(target.path, origin).toString();
    report.scores[target.path] = {};
    for (const viewport of VIEWPORTS.filter((entry) => target.viewports.includes(entry.name))) {
      const file = lighthouse(url, viewport);
      if (!file) {
        note(`lighthouse did not run for ${target.path} [${viewport.name}]`);
        continue;
      }
      const json = JSON.parse(await readFile(file, 'utf8'));
      const categories = json.categories ?? {};
      report.scores[target.path][viewport.name] = Object.fromEntries(
        Object.entries(categories).map(([key, value]) => [key, Math.round((value.score ?? 0) * 100)]),
      );
      for (const key of ['accessibility', 'seo']) {
        const score = report.scores[target.path][viewport.name][key];
        if (typeof score === 'number' && score < 100) {
          fail(`lighthouse ${key} ${score} on ${target.path} [${viewport.name}]`);
        }
      }
    }
  }
} finally {
  await browser.close();
  await rm(dir, { recursive: true, force: true });
}

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`\n${origin} (${report.pages.length} pages from sitemap.xml)`);
  console.log(
    `locales advertised by the sitemap: ${[...new Set(report.pages.flatMap((entry) => entry.hreflang))]
      .filter((tag) => tag !== 'x-default')
      .join(' ')}`,
  );

  console.log('page'.padEnd(36) + 'view    perf  a11y   bp  seo');
  for (const [path, scores] of Object.entries(report.scores)) {
    for (const viewport of VIEWPORTS) {
      const score = scores[viewport.name];
      if (!score) continue;
      console.log(
        path.padEnd(36) +
          viewport.name.padEnd(8) +
          String(score.performance ?? '-').padStart(4) +
          String(score.accessibility ?? '-').padStart(6) +
          String(score['best-practices'] ?? '-').padStart(5) +
          String(score.seo ?? '-').padStart(5),
      );
    }
  }

  const axeCount = report.pages.reduce(
    (total, entry) => total + Object.values(entry.viewports).reduce((sum, list) => sum + list.length, 0),
    0,
  );
  console.log(`\naxe: ${axeCount} violation types across ${report.pages.length} pages x 2 viewports`);
  if (notes.length) console.log(`notes:\n${notes.map((line) => `  - ${line}`).join('\n')}`);
  if (problems.length) {
    console.log(`\n${problems.length} problem(s):\n${problems.map((line) => `  x ${line}`).join('\n')}`);
  } else {
    console.log('\nall gates passed');
  }
}

process.exit(problems.length ? 1 : 0);
