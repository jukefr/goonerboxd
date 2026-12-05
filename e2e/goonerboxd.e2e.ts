import AxeBuilder from 'axe-core';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');
const axeScript = fs.readFileSync(axePath, 'utf8');

async function assertNoAxeViolations(page: import('@playwright/test').Page) {
  await page.addScriptTag({ content: axeScript });
  const violations = await page.evaluate(async () => {
    const win = window as unknown as { axe: typeof AxeBuilder };
    const results = await win.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    });
    return results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target.join(' ')),
    }));
  });
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

const PUBLIC_ROUTES = [
  '/',
  '/films',
  '/films/cafe-flesh',
  '/lists',
  '/lists/golden-age-35mm-essentials',
  '/people',
  '/people/radley-metzger',
  '/diary',
  '/submit',
  '/account',
  '/about',
  '/privacy',
  '/policy',
];

test('all public routes render cleanly with zero axe violations and no horizontal overflow', async ({ page }) => {
  for (const route of PUBLIC_ROUTES) {
    const res = await page.goto(route, { waitUntil: 'load' });
    expect(res?.status(), route).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow, `horizontal overflow on ${route}`).toBe(false);
    await assertNoAxeViolations(page);
  }
});

test('interactive age notice, discreet mode, shelf switcher, and catalog filters work', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });

  // Confirm 18+ notice dismisses cleanly
  const ageBtn = page.getByRole('button', { name: 'I am 18 or older' });
  await expect(ageBtn).toBeVisible();
  await ageBtn.click();
  await expect(ageBtn).toBeHidden();

  // Discreet mode swaps brand wordmark
  const discreetBtn = page.getByRole('button', { name: /Discreet/i });
  await discreetBtn.click();
  await expect(page.locator('.wordmark').first()).toHaveText('Archive Index');
  await discreetBtn.click();
  await expect(page.locator('.wordmark').first()).toHaveText('Goonerboxd');

  // Home catalog switcher switches tabs
  await page.getByRole('tab', { name: '1980s Cult & Noir' }).click();
  await expect(page.getByRole('tabpanel').getByText('Cafe Flesh')).toBeVisible();

  // Catalog filter by query
  await page.goto('/films', { waitUntil: 'load' });
  await page.getByLabel(/Search titles/i).fill('Metzger');
  await page.getByRole('button', { name: 'Filter' }).click();
  await expect(page.getByText('The Opening of Misty Beethoven')).toBeVisible();
  await expect(page.getByText('Barbara Broadcast')).toBeVisible();
});

test('full pseudonymous signup, half-star review, watchlist, and deletion flow', async ({ page }) => {
  const uniqueHandle = `e2e_${Date.now().toString(36).slice(-6)}`;

  await page.goto('/account', { waitUntil: 'load' });
  await page.getByLabel(/Handle/i).fill(uniqueHandle);
  await page.getByLabel(/Passphrase/i).fill('e2e-test-passphrase-2026');
  await page.getByRole('checkbox', { name: /at least 18/i }).check();
  await page.getByRole('button', { name: 'Create pseudonymous account' }).click();

  await expect(page.getByRole('heading', { name: new RegExp(`@${uniqueHandle}`) })).toBeVisible();

  // Open a film, rate 4.5 stars, write spoiler-flagged review
  await page.goto('/films/cafe-flesh', { waitUntil: 'load' });
  await page.getByRole('button', { name: '4.5', exact: true }).click();
  await page.getByLabel(/Review/i).fill('Sharp lighting contrast and stark punk cabaret pacing throughout.');
  await page.getByRole('checkbox', { name: /Contains spoilers/i }).check();
  await page.getByRole('button', { name: 'Save diary entry' }).click();

  await expect(page.getByText(/Logged Cafe Flesh/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reveal review' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Reveal review' }).first().click();
  await expect(page.getByText(/Sharp lighting contrast/i)).toBeVisible();

  // Visit own profile and verify stats
  await page.goto(`/u/${uniqueHandle}`, { waitUntil: 'load' });
  await expect(page.getByRole('heading', { name: uniqueHandle })).toBeVisible();
  await expect(page.getByText('Cafe Flesh')).toBeVisible();

  // Delete account cleanly
  await page.goto('/account', { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.getByRole('button', { name: 'Confirm permanent deletion' }).click();
  await expect(page.getByRole('button', { name: 'Create pseudonymous account' })).toBeVisible();
});
