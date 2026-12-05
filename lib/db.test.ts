import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  addTitleToList,
  createList,
  createLog,
  createReport,
  createTitle,
  deleteLog,
  deleteSession,
  deleteUserAccount,
  exportUserData,
  exportUserDiaryCsv,
  getCatalogStats,
  getListBySlug,
  getPersonBySlug,
  getRatingHistogram,
  getTitleBySlug,
  getUserBySessionToken,
  getUserProfileBundle,
  listCuratedLists,
  listLogs,
  listPeople,
  listTitles,
  loginUser,
  registerUser,
  removeTitleFromList,
  toggleReviewLike,
  toggleWatchlist,
  updateUserProfile,
} from './db';
import { formatAvgRating, formatRuntime, formatStars, slugify } from './metadata';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonerboxd-test-'));

beforeAll(() => {
  process.env.APP_DATA_DIR = tmpDir;
});

afterAll(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('metadata helpers', () => {
  test('formats half-star ratings, averages, runtimes, and slugs cleanly', () => {
    expect(formatStars(9)).toBe('4.5');
    expect(formatStars(8)).toBe('4.0');
    expect(formatStars(null)).toBe('Unrated');
    expect(formatAvgRating(4.25)).toBe('4.25');
    expect(formatRuntime(84)).toBe('1h 24m');
    expect(formatRuntime(45)).toBe('45 min');
    expect(slugify('Café Flesh (1982)')).toBe('cafe-flesh-1982');
  });
});

describe('seeded catalog and core workflows', () => {
  test('seeds factual historical and contemporary titles and credits with zero dummy users, reviews, or lists', () => {
    const stats = getCatalogStats();
    expect(stats.titles).toBe(28);
    expect(stats.lists).toBe(0);
    expect(stats.reviews).toBe(0);
    expect(stats.members).toBe(0);
    expect(stats.people).toBeGreaterThanOrEqual(30);

    const cafe = getTitleBySlug('cafe-flesh');
    expect(cafe).not.toBeNull();
    expect(cafe!.year).toBe(1982);
    expect(cafe!.avgRating).toBeNull();

    const metzger = getPersonBySlug('radley-metzger');
    expect(metzger).not.toBeNull();
    expect(metzger!.credits.length).toBeGreaterThanOrEqual(2);
  });

  test('filters titles by query, format, decade, and tag', () => {
    const scifi = listTitles({ tag: 'sci-fi' });
    expect(scifi.some((t) => t.slug === 'cafe-flesh')).toBe(true);
    const anthology = listTitles({ format: 'anthology' });
    expect(anthology.some((t) => t.slug === 'xconfessions-vol-1')).toBe(true);
    const seventies = listTitles({ decade: '1970' });
    expect(seventies.every((t) => t.year >= 1970 && t.year <= 1979)).toBe(true);
    const search = listTitles({ q: 'Metzger' });
    expect(search.length).toBeGreaterThanOrEqual(2);
  });

  test('registers pseudonymous account, logs ratings/reviews, toggles watchlist, manages lists, exports, and deletes', () => {
    const reg = registerUser({
      handle: 'cinephile_test',
      passphrase: 'correct-horse-battery',
      displayName: 'Test Cinephile',
    });
    expect(reg.error).toBeUndefined();
    expect(reg.user?.handle).toBe('cinephile_test');
    expect(reg.token).toBeTruthy();

    const authed = getUserBySessionToken(reg.token);
    expect(authed?.id).toBe(reg.user!.id);

    const badLogin = loginUser({ handle: 'cinephile_test', passphrase: 'wrong-password' });
    expect(badLogin.error).toBeTruthy();

    const goodLogin = loginUser({ handle: 'cinephile_test', passphrase: 'correct-horse-battery' });
    expect(goodLogin.user?.id).toBe(reg.user!.id);
    deleteSession(goodLogin.token);

    // Watchlist add & check
    const cafe = getTitleBySlug('cafe-flesh')!;
    const wl1 = toggleWatchlist(reg.user!.id, cafe.id);
    expect(wl1?.inWatchlist).toBe(true);

    // Log a review + half-star rating (auto-removes from watchlist)
    const logged = createLog({
      userId: reg.user!.id,
      titleId: cafe.id,
      watchedOn: '2026-12-01',
      rating: 9,
      liked: true,
      rewatch: false,
      reviewText: 'Stark black-and-white framing and a standout electronic score.',
      hasSpoilers: false,
      tags: ['repertory', '35mm'],
    });
    expect(logged.error).toBeUndefined();
    expect(logged.log?.rating).toBe(9);

    // Like review
    const liked = toggleReviewLike(logged.log!.id, reg.user!.id);
    expect(liked?.liked).toBe(true);
    expect(liked?.likeCount).toBe(1);

    // Histogram reflects 4.5 star bucket (halfStars=9)
    const hist = getRatingHistogram(cafe.id);
    const bucket9 = hist.find((b) => b.halfStars === 9);
    expect(bucket9!.count).toBe(1);

    // Create custom list, add & remove item
    const createdList = createList({
      userId: reg.user!.id,
      title: 'Midnight Repertory Picks',
      description: 'Late-night screenings worth tracking down.',
      isRanked: true,
      isPublic: true,
      initialTitleIds: [cafe.id],
    });
    expect(createdList.list?.items.length).toBe(1);

    const drive = getTitleBySlug('drive-2019')!;
    const addRes = addTitleToList({
      listSlug: createdList.list!.slug,
      userId: reg.user!.id,
      titleId: drive.id,
      note: 'Anamorphic desert neo-noir.',
    });
    expect(addRes.ok).toBe(true);
    expect(getListBySlug(createdList.list!.slug, reg.user!.id)?.items.length).toBe(2);

    const remRes = removeTitleFromList(createdList.list!.slug, reg.user!.id, drive.id);
    expect(remRes.ok).toBe(true);
    expect(getListBySlug(createdList.list!.slug, reg.user!.id)?.items.length).toBe(1);

    // Submit a new community title & auto-link credits
    const submitted = createTitle({
      title: 'Velvet Projection',
      year: 2025,
      format: 'indie',
      runtimeMin: 78,
      studio: 'Archive Test Pictures',
      director: 'Elena Vance',
      country: 'France',
      language: 'French',
      synopsis: 'Independent nocturnal portrait of a Paris repertory cinema projectionist cataloging lost 35mm reels.',
      awards: 'Festival Selection',
      tags: ['indie', 'paris'],
      performers: ['Clara Moreau'],
      userId: reg.user!.id,
    });
    expect(submitted.error).toBeUndefined();
    expect(submitted.title?.slug).toBe('velvet-projection-2025');
    expect(listPeople({ q: 'Elena Vance' }).length).toBe(1);

    // Report filing
    const rep = createReport({
      targetType: 'title',
      targetId: submitted.title!.id,
      reason: 'metadata',
      details: 'Year should be double checked against studio release ledger.',
      reporterUserId: reg.user!.id,
    });
    expect(rep.id).toBeTruthy();

    // Update profile & check privacy lock
    updateUserProfile(reg.user!.id, {
      bio: 'Tracking 35mm cinema.',
      favorites: [cafe.id],
      isPrivate: true,
    });
    const lockedView = getUserProfileBundle('cinephile_test', null);
    expect(lockedView?.isPrivateLocked).toBe(true);
    const ownerView = getUserProfileBundle('cinephile_test', reg.user!.id);
    expect(ownerView?.isPrivateLocked).toBe(false);
    if (ownerView && !ownerView.isPrivateLocked) {
      expect(ownerView.favoriteTitles.length).toBe(1);
    }

    // Export JSON + CSV
    const jsonExport = exportUserData(reg.user!.id);
    expect(jsonExport?.diary.length).toBe(1);
    const csvExport = exportUserDiaryCsv(reg.user!.id);
    expect(csvExport).toContain('Cafe Flesh');
    expect(csvExport).toContain('4.5');

    // Cleanup via deleteLog + deleteUserAccount
    expect(deleteLog(logged.log!.id, reg.user!.id)).toBe(true);
    expect(listLogs({ userId: reg.user!.id, viewerId: reg.user!.id, includePrivate: true }).length).toBe(0);
    deleteUserAccount(reg.user!.id);
    expect(getUserBySessionToken(reg.token)).toBeNull();
    expect(listCuratedLists().length).toBe(0);
  });
});
