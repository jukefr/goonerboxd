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

test('interactive age notice and boss key toggle cleanly', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });

  const ageBtn = page.getByRole('button', { name: 'Yeah I am 18+' });
  await expect(ageBtn).toBeVisible();
  await ageBtn.click();
  await expect(ageBtn).toBeHidden();

  const bossBtn = page.getByRole('button', { name: /boss key/i });
  await bossBtn.click();
  await expect(page.locator('.wordmark').first()).toHaveText('Q4 Budget Sheet');
  await bossBtn.click();
  await expect(page.locator('.wordmark').first()).toHaveText('Goonerboxd');
});

test('full burner signup via submit prefill return, half-star take, creator page, and deletion flow', async ({
  page,
}) => {
  const uniqueHandle = `e2e_${Date.now().toString(36).slice(-6)}`;
  const uniqueKey = `phe2e${Date.now().toString(36).slice(-6)}`;
  const prefillParams = new URLSearchParams({
    url: `https://fr.pornhub.com/view_video.php?viewkey=${uniqueKey}&utm_source=test`,
    title: 'Late Night Studio Session',
    creator: 'NightChannel',
    performers: 'Creator Alpha',
    runtime: '18',
    tags: 'pov, verified',
  });

  // Start logged out on /submit with bookmarklet prefill params -> sign up -> return to /submit with fields intact
  await page.goto(`/submit?${prefillParams.toString()}`, { waitUntil: 'load' });
  await page.getByRole('button', { name: '1-click bookmarklet' }).click();
  await expect(page.getByRole('link', { name: '+ Log on Goonerboxd' })).toBeVisible();
  await assertNoAxeViolations(page);

  await page.getByRole('link', { name: 'Make a burner or sign in' }).click();
  await expect(page).toHaveURL(/\/account\?next=/);
  await page.getByLabel(/Burner handle/i).fill(uniqueHandle);
  await page.getByLabel(/Passphrase/i).fill('e2e-test-passphrase-2026');
  await page.getByRole('checkbox', { name: /at least 18/i }).check();
  await page.getByRole('button', { name: 'Create burner account' }).click();

  // Returned straight back to /submit with prefilled title, channel, and link
  await expect(page).toHaveURL(/\/submit\?/);
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Late Night Studio Session');
  await expect(page.getByLabel(/Channel, uploader, or director/i)).toHaveValue('NightChannel');
  await page.getByRole('checkbox', { name: /legal, consenting 18\+/i }).check();
  await page.getByRole('button', { name: 'Drop into stash' }).click();

  await expect(page).toHaveURL(/\/films\/late-night-studio-session/);
  await expect(page.getByRole('heading', { name: 'Late Night Studio Session' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Open on pornhub\.com/i })).toBeVisible();
  await assertNoAxeViolations(page);

  // Rate 4.5 stars and write spoiler-flagged review
  await page.getByRole('button', { name: '4.5', exact: true }).click();
  await page.getByLabel(/Your take/i).fill('Clean camera work and solid pacing from start to finish.');
  await page.getByRole('checkbox', { name: /Contains spoilers/i }).check();
  await page.getByRole('button', { name: 'Post to logbook' }).click();

  await expect(page.getByText(/Logged Late Night Studio Session/i)).toBeVisible();
  await page.getByRole('button', { name: 'Reveal review' }).first().click();
  await expect(page.getByText(/Clean camera work/i)).toBeVisible();

  // Verify duplicate link detection on Home page using mobile URL variant
  await page.goto('/', { waitUntil: 'load' });
  await page.getByLabel(/Paste video or scene URL/i).fill(`https://m.pornhub.com/view_video.php?viewkey=${uniqueKey}&t=42`);
  await page.getByRole('button', { name: 'Check link' }).click();
  await expect(page.getByText(/Already in the stash: Late Night Studio Session/i)).toBeVisible();

  // Verify linked channel page
  await page.goto('/people/nightchannel', { waitUntil: 'load' });
  await expect(page.getByRole('heading', { name: 'NightChannel' })).toBeVisible();
  await assertNoAxeViolations(page);

  // Verify profile and delete account cleanly
  await page.goto(`/u/${uniqueHandle}`, { waitUntil: 'load' });
  await expect(page.getByRole('heading', { name: uniqueHandle })).toBeVisible();

  await page.goto('/account', { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.getByRole('button', { name: 'Confirm permanent deletion' }).click();
  await expect(page.getByRole('button', { name: 'Create burner account' })).toBeVisible();
});
