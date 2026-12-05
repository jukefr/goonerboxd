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
  updateTitleBySlug,
  updateUserProfile,
} from './db';
import { buildSubmitBookmarklet, sanitizeNextPath } from './bookmarklet';
import { formatAvgRating, formatRuntime, formatStars, slugify } from './metadata';
import { isBlockedOrGenericTitle, isPrivateOrReservedIp, normalizeSourceUrl, parseHtmlMetadata } from './url-normalize';
import { parseWikidataEntities } from './wikidata';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonerboxd-test-'));

beforeAll(() => {
  process.env.APP_DATA_DIR = tmpDir;
});

afterAll(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('metadata and wikidata helpers', () => {
  test('formats half-star ratings, averages, runtimes, and slugs cleanly', () => {
    expect(formatStars(9)).toBe('4.5');
    expect(formatStars(8)).toBe('4.0');
    expect(formatStars(null)).toBe('Unrated');
    expect(formatAvgRating(4.25)).toBe('4.25');
    expect(formatRuntime(84)).toBe('1h 24m');
    expect(formatRuntime(45)).toBe('45 min');
    expect(slugify('Café Flesh (1982)')).toBe('cafe-flesh-1982');
  });

  test('normalizes tube URLs across mobile/locale subdomains, strips tracking params, blocks SSRF, and parses metadata', () => {
    const ph1 = normalizeSourceUrl('https://fr.pornhub.com/view_video.php?viewkey=ph64abc123&utm_source=reddit&t=42');
    const ph2 = normalizeSourceUrl('https://m.pornhub.com/view_video.php?viewkey=ph64abc123&pkey=999');
    expect(ph1.normalized?.canonicalKey).toBe('pornhub:ph64abc123');
    expect(ph2.normalized?.canonicalKey).toBe('pornhub:ph64abc123');
    expect(ph1.normalized?.sourceHost).toBe('pornhub.com');

    const xv = normalizeSourceUrl('https://www.xvideos.com/video.khd9876/late_night_clip?ref=share');
    expect(xv.normalized?.canonicalKey).toBe('xvideos:khd9876');
    expect(xv.normalized?.slugTitle).toBe('Late Night Clip');

    const xh = normalizeSourceUrl('https://m.xhamster.com/videos/midnight-scene-xhAbCdE');
    expect(xh.normalized?.canonicalKey).toBe('xhamster:xhabcde');

    const sb = normalizeSourceUrl('https://la.spankbang.com/9abcd/video/example+clip');
    expect(sb.normalized?.canonicalKey).toBe('spankbang:9abcd');

    expect(normalizeSourceUrl('http://127.0.0.1:3000/secret').error).toBeTruthy();
    expect(normalizeSourceUrl('javascript:alert(1)').error).toBeTruthy();
    expect(isPrivateOrReservedIp('127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('10.0.0.5')).toBe(true);
    expect(isPrivateOrReservedIp('192.168.1.1')).toBe(true);
    expect(isPrivateOrReservedIp('::1')).toBe(true);
    expect(isPrivateOrReservedIp('1.1.1.1')).toBe(false);

    const html = `<html><head><title>Neon Studio Session - Pornhub.com</title><script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"VideoObject","name":"Neon&#x27;s Studio Session","duration":"PT18M30S","uploadDate":"2026-03-14","author":{"name":"StudioChannel"}}]}</script></head></html>`;
    const meta = parseHtmlMetadata(html, ph1.normalized!);
    expect(meta.title).toBe("Neon's Studio Session");
    expect(meta.runtimeMin).toBe(19);
    expect(meta.year).toBe(2026);
    expect(meta.creator).toBe('StudioChannel');
    expect(meta.fetched).toBe(true);
    expect(meta.fetchStatus).toBe('ok');

    // Geo-blocked Pornhub French SFW homepage must NEVER autofill "Pornhub" as the title
    const phGeoHtml = `<html><head><title>Pornhub</title><script>var pageKeyStat = "sfw_homepage";</script></head><body>Pornhub</body></html>`;
    const phGeo = parseHtmlMetadata(phGeoHtml, ph1.normalized!);
    expect(phGeo.fetched).toBe(false);
    expect(phGeo.title).toBe('');
    expect(phGeo.fetchStatus).toBe('geo_blocked');
    expect(isBlockedOrGenericTitle('Pornhub', ph1.normalized!)).toBe(true);
    expect(isBlockedOrGenericTitle('Age verification', ph1.normalized!)).toBe(true);

    // Age-gated Eporner page falls back cleanly to the URL slug title instead of "Age verification"
    const ep = normalizeSourceUrl('https://www.eporner.com/video-abc1234/late-night-rehearsal/')!;
    const epGateHtml = `<html><head><title>Age verification - Eporner</title></head><body>Age verification</body></html>`;
    const epGate = parseHtmlMetadata(epGateHtml, ep.normalized!);
    expect(epGate.fetched).toBe(false);
    expect(epGate.fetchStatus).toBe('slug_only');
    expect(epGate.title).toBe('Late Night Rehearsal');

    // Cloudflare challenge HTML must report bot_blocked and never autofill "Just a moment..."
    const cfHtml = `<html><head><title>Just a moment...</title></head><body class="challenge-platform"></body></html>`;
    const cfMeta = parseHtmlMetadata(cfHtml, ph1.normalized!);
    expect(cfMeta.fetched).toBe(false);
    expect(cfMeta.title).toBe('');
    expect(cfMeta.fetchStatus).toBe('bot_blocked');

    // Bookmarklet builder and nextPath sanitizer
    const bm = buildSubmitBookmarklet('https://porn.juke.fr');
    expect(bm.startsWith('javascript:')).toBe(true);
    expect(() => new Function(bm.slice('javascript:'.length))).not.toThrow();
    expect(sanitizeNextPath('/submit?url=https%3A%2F%2Fpornhub.com')).toBe('/submit?url=https%3A%2F%2Fpornhub.com');
    expect(sanitizeNextPath('//evil.example/phish')).toBe('');
    expect(sanitizeNextPath('https://evil.example/phish')).toBe('');
  });

  test('parses Wikidata film claims into structured candidates', () => {
    const parsed = parseWikidataEntities(
      {
        Q1025603: {
          id: 'Q1025603',
          labels: { en: { value: 'Cafe Flesh' } },
          descriptions: { en: { value: '1982 film by Stephen Sayadian' } },
          claims: {
            P31: [{ mainsnak: { datavalue: { value: { id: 'Q11424' } } } }],
            P577: [{ mainsnak: { datavalue: { value: { time: '+1982-01-01T00:00:00Z' } } } }],
            P57: [{ mainsnak: { datavalue: { value: { id: 'Q1' } } } }],
            P272: [{ mainsnak: { datavalue: { value: { id: 'Q2' } } } }],
            P2047: [{ mainsnak: { datavalue: { value: { amount: '+74' } } } }],
            P161: [{ mainsnak: { datavalue: { value: { id: 'Q3' } } } }],
          },
        },
      },
      ['Q1025603'],
      { Q1: 'Stephen Sayadian', Q2: 'VCA Pictures', Q3: 'Michelle Bauer' },
    );
    expect(parsed.length).toBe(1);
    expect(parsed[0]!.year).toBe(1982);
    expect(parsed[0]!.director).toBe('Stephen Sayadian');
    expect(parsed[0]!.studio).toBe('VCA Pictures');
    expect(parsed[0]!.runtimeMin).toBe(74);
    expect(parsed[0]!.performers).toEqual(['Michelle Bauer']);
  });
});

describe('clean empty database and full user lifecycle', () => {
  test('starts with zero pre-seeded titles, people, users, reviews, or lists', () => {
    const stats = getCatalogStats();
    expect(stats.titles).toBe(0);
    expect(stats.people).toBe(0);
    expect(stats.logs).toBe(0);
    expect(stats.reviews).toBe(0);
    expect(stats.lists).toBe(0);
    expect(stats.members).toBe(0);
  });

  test('registers account, adds titles, auto-links credits, logs reviews, manages lists, exports, and deletes', () => {
    const reg = registerUser({
      handle: 'cinephile_test',
      passphrase: 'correct-horse-battery',
      displayName: 'Test Cinephile',
    });
    expect(reg.error).toBeUndefined();
    expect(reg.user?.handle).toBe('cinephile_test');
    expect(getUserBySessionToken(reg.token)?.id).toBe(reg.user!.id);

    const badLogin = loginUser({ handle: 'cinephile_test', passphrase: 'wrong-password' });
    expect(badLogin.error).toBeTruthy();

    const goodLogin = loginUser({ handle: 'cinephile_test', passphrase: 'correct-horse-battery' });
    expect(goodLogin.user?.id).toBe(reg.user!.id);
    deleteSession(goodLogin.token);

    // Submit online clip with long 180+ char title and verify full preservation, capped slug, and creator edit
    const longTitle =
      'Late Night Extended Studio Session With Full Behind The Scenes Commentary, Dual Camera Angles, Natural Lighting, And Complete Unedited Ending Sequence Part One';
    const clip1 = createTitle({
      title: longTitle,
      sourceUrl: 'https://www.pornhub.com/view_video.php?viewkey=ph99test01&utm_source=x',
      format: 'scene',
      runtimeMin: 18,
      director: 'StudioChannel',
      tags: ['verified', 'pov'],
      userId: reg.user!.id,
    });
    expect(clip1.error).toBeUndefined();
    expect(clip1.title?.title).toBe(longTitle);
    expect(clip1.title!.slug.length).toBeLessThanOrEqual(82);
    expect(clip1.title?.sourceHost).toBe('pornhub.com');
    expect(clip1.title?.canonicalKey).toBe('pornhub:ph99test01');

    // Creator can update title; non-owner gets 403
    const updatedClip = updateTitleBySlug(clip1.title!.slug, reg.user!.id, {
      title: `${longTitle} (Remastered)`,
    });
    expect(updatedClip.error).toBeUndefined();
    expect(updatedClip.title?.title).toBe(`${longTitle} (Remastered)`);
    expect(updateTitleBySlug(clip1.title!.slug, 'usr_someone_else', { title: 'Hijack' }).status).toBe(403);

    const dupClip = createTitle({
      title: 'Same Clip From Mobile Link',
      sourceUrl: 'https://m.pornhub.com/view_video.php?viewkey=ph99test01&t=55',
      format: 'scene',
      userId: reg.user!.id,
    });
    expect(dupClip.duplicate?.id).toBe(clip1.title!.id);
    expect(dupClip.error).toBeTruthy();

    expect(listTitles({ site: 'pornhub.com' }).length).toBe(1);

    // Submit two titles and verify automatic person & credit linking + filters
    const t1 = createTitle({
      title: 'Cafe Flesh',
      year: 1982,
      format: 'feature',
      runtimeMin: 74,
      studio: 'VCA Pictures',
      director: 'Stephen Sayadian',
      country: 'United States',
      language: 'English',
      synopsis: 'Post-apocalyptic punk cabaret feature with chiaroscuro lighting and Mitchell Froom score.',
      awards: 'XRCO Hall of Fame',
      tags: ['eighties', 'sci-fi', '35mm'],
      performers: ['Michelle Bauer', 'Andrew Nichols'],
      userId: reg.user!.id,
    });
    expect(t1.error).toBeUndefined();
    expect(t1.title?.slug).toBe('cafe-flesh-1982');

    const t2 = createTitle({
      title: 'Drive',
      year: 2019,
      format: 'feature',
      runtimeMin: 156,
      studio: 'Deeper',
      director: 'Kayden Kross',
      country: 'United States',
      language: 'English',
      synopsis: 'Neo-noir desert road drama exploring fame and creative burnout across desert highways.',
      awards: 'AVN Movie of the Year',
      tags: ['2010s', 'noir'],
      performers: ['Maitland Ward', 'Angela White'],
      userId: reg.user!.id,
    });
    expect(t2.error).toBeUndefined();

    expect(listTitles({ tag: 'sci-fi' }).length).toBe(1);
    expect(listTitles({ decade: '1980' }).length).toBe(1);
    expect(listPeople({ q: 'Stephen Sayadian' }).length).toBe(1);
    const dirProfile = getPersonBySlug('stephen-sayadian');
    expect(dirProfile?.credits.length).toBe(1);

    const cafe = getTitleBySlug(t1.title!.slug)!;
    const drive = getTitleBySlug(t2.title!.slug)!;

    // Watchlist add & check
    const wl1 = toggleWatchlist(reg.user!.id, cafe.id);
    expect(wl1?.inWatchlist).toBe(true);

    // Log half-star review (auto-clears watchlist)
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

    const liked = toggleReviewLike(logged.log!.id, reg.user!.id);
    expect(liked?.liked).toBe(true);
    expect(liked?.likeCount).toBe(1);

    const hist = getRatingHistogram(cafe.id);
    expect(hist.find((b) => b.halfStars === 9)!.count).toBe(1);

    // Lists
    const createdList = createList({
      userId: reg.user!.id,
      title: 'Midnight Repertory Picks',
      description: 'Late-night screenings worth tracking down.',
      isRanked: true,
      isPublic: true,
      initialTitleIds: [cafe.id],
    });
    expect(createdList.list?.items.length).toBe(1);

    expect(
      addTitleToList({
        listSlug: createdList.list!.slug,
        userId: reg.user!.id,
        titleId: drive.id,
        note: 'Anamorphic desert neo-noir.',
      }).ok,
    ).toBe(true);
    expect(getListBySlug(createdList.list!.slug, reg.user!.id)?.items.length).toBe(2);

    expect(removeTitleFromList(createdList.list!.slug, reg.user!.id, drive.id).ok).toBe(true);
    expect(getListBySlug(createdList.list!.slug, reg.user!.id)?.items.length).toBe(1);

    // Report filing
    const rep = createReport({
      targetType: 'title',
      targetId: cafe.id,
      reason: 'metadata',
      details: 'Year check against studio release archive.',
      reporterUserId: reg.user!.id,
    });
    expect(rep.id).toBeTruthy();

    // Profile privacy & favorites
    updateUserProfile(reg.user!.id, {
      bio: 'Tracking 35mm cinema.',
      favorites: [cafe.id],
      isPrivate: true,
    });
    expect(getUserProfileBundle('cinephile_test', null)?.isPrivateLocked).toBe(true);
    const ownerView = getUserProfileBundle('cinephile_test', reg.user!.id);
    expect(ownerView?.isPrivateLocked).toBe(false);
    if (ownerView && !ownerView.isPrivateLocked) {
      expect(ownerView.favoriteTitles.length).toBe(1);
    }

    // Export JSON + CSV
    expect(exportUserData(reg.user!.id)?.diary.length).toBe(1);
    const csvExport = exportUserDiaryCsv(reg.user!.id);
    expect(csvExport).toContain('Cafe Flesh');
    expect(csvExport).toContain('4.5');

    // Cleanup
    expect(deleteLog(logged.log!.id, reg.user!.id)).toBe(true);
    expect(listLogs({ userId: reg.user!.id, viewerId: reg.user!.id, includePrivate: true }).length).toBe(0);
    deleteUserAccount(reg.user!.id);
    expect(getUserBySessionToken(reg.token)).toBeNull();
    expect(listCuratedLists().length).toBe(0);
  });
});
