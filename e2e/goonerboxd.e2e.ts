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

const PUBLIC_ROUTES = ['/', '/films', '/lists', '/people', '/diary', '/submit', '/account', '/about', '/privacy', '/policy'];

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

test('interactive age notice and discreet mode toggle cleanly', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });

  const ageBtn = page.getByRole('button', { name: 'I am 18 or older' });
  await expect(ageBtn).toBeVisible();
  await ageBtn.click();
  await expect(ageBtn).toBeHidden();

  const discreetBtn = page.getByRole('button', { name: /discreet/i });
  await discreetBtn.click();
  await expect(page.locator('.wordmark').first()).toHaveText('Archive Index');
  await discreetBtn.click();
  await expect(page.locator('.wordmark').first()).toHaveText('Goonerboxd');
});

test('full pseudonymous signup, title submission, half-star review, filmography, and deletion flow', async ({
  page,
}) => {
  const uniqueHandle = `e2e_${Date.now().toString(36).slice(-6)}`;

  await page.goto('/account', { waitUntil: 'load' });
  await page.getByLabel(/Handle/i).fill(uniqueHandle);
  await page.getByLabel(/Passphrase/i).fill('e2e-test-passphrase-2026');
  await page.getByRole('checkbox', { name: /at least 18/i }).check();
  await page.getByRole('button', { name: 'Create pseudonymous account' }).click();
  await expect(page.getByRole('heading', { name: new RegExp(`@${uniqueHandle}`) })).toBeVisible();

  // Submit a real catalog entry
  await page.goto('/submit', { waitUntil: 'load' });
  await page.getByLabel('Title', { exact: true }).fill('Cafe Flesh');
  await page.getByLabel('Release year').fill('1982');
  await page.getByLabel('Studio or label').fill('VCA Pictures');
  await page.getByLabel('Director').fill('Stephen Sayadian');
  await page.getByLabel(/Credited performers/i).fill('Michelle Bauer');
  await page.getByLabel(/Tags/i).fill('sci-fi, 35mm');
  await page.getByLabel(/Editorial synopsis/i).fill(
    'Post-apocalyptic punk cabaret feature with stark chiaroscuro lighting and electronic score.',
  );
  await page.getByRole('checkbox', { name: /legal, consenting adult/i }).check();
  await page.getByRole('button', { name: 'Add to catalog' }).click();

  await expect(page).toHaveURL(/\/films\/cafe-flesh-1982/);
  await expect(page.getByRole('heading', { name: 'Cafe Flesh' })).toBeVisible();
  await assertNoAxeViolations(page);

  // Rate 4.5 stars and write spoiler-flagged review
  await page.getByRole('button', { name: '4.5', exact: true }).click();
  await page.getByLabel(/Review/i).fill('Sharp lighting contrast and stark punk cabaret pacing throughout.');
  await page.getByRole('checkbox', { name: /Contains spoilers/i }).check();
  await page.getByRole('button', { name: 'Save diary entry' }).click();

  await expect(page.getByText(/Logged Cafe Flesh/i)).toBeVisible();
  await page.getByRole('button', { name: 'Reveal review' }).first().click();
  await expect(page.getByText(/Sharp lighting contrast/i)).toBeVisible();

  // Verify linked director filmography page
  await page.goto('/people/stephen-sayadian', { waitUntil: 'load' });
  await expect(page.getByRole('heading', { name: 'Stephen Sayadian' })).toBeVisible();
  await assertNoAxeViolations(page);

  // Verify profile and delete account cleanly
  await page.goto(`/u/${uniqueHandle}`, { waitUntil: 'load' });
  await expect(page.getByRole('heading', { name: uniqueHandle })).toBeVisible();

  await page.goto('/account', { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.getByRole('button', { name: 'Confirm permanent deletion' }).click();
  await expect(page.getByRole('button', { name: 'Create pseudonymous account' })).toBeVisible();
});
