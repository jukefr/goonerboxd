import dns from 'node:dns/promises';
import net from 'node:net';

export interface NormalizedSourceUrl {
  rawUrl: string;
  canonicalUrl: string;
  sourceHost: string;
  platformName: string;
  canonicalKey: string;
  videoId: string;
  slugTitle: string;
}

export interface ExtractedUrlMetadata {
  title: string;
  description: string;
  studio: string;
  creator: string;
  performers: string[];
  runtimeMin: number;
  year: number | null;
  tags: string[];
  fetched: boolean;
}

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'ref',
  'referer',
  'referrer',
  'share',
  'si',
  's',
  't',
  'time',
  'pkey',
  'from',
  'promo',
  'click_id',
  'aff',
  'affiliate',
]);

function humanizeSlug(slug: string): string {
  const cleaned = decodeURIComponent(slug)
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || /^\d+$/.test(cleaned)) return '';
  return cleaned.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 120);
}

function stripSubdomain(host: string): string {
  const lower = host.toLowerCase().replace(/\.$/, '');
  const parts = lower.split('.');
  if (parts.length <= 2) return lower;
  const sub = parts[0]!;
  // Strip common locale/mobile/www subdomains (www, m, fr, de, es, jp, pt, cn, la, rt, en, mobile)
  if (/^(www|m|mobile|[a-z]{2})$/.test(sub)) {
    return parts.slice(1).join('.');
  }
  return lower;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b! >= 16 && b! <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b! >= 64 && b! <= 127) return true; // CGNAT
    if (a! >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const low = ip.toLowerCase();
    if (low === '::1' || low === '::') return true;
    if (low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe8') || low.startsWith('fe9') || low.startsWith('fea') || low.startsWith('feb')) {
      return true;
    }
    if (low.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(low.slice(7));
    }
    return false;
  }
  return true;
}

export function normalizeSourceUrl(input: string): { normalized?: NormalizedSourceUrl; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) return { error: 'Paste a URL first.' };

  let parsed: URL;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    parsed = new URL(withProto);
  } catch {
    return { error: 'That does not look like a valid web URL.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { error: 'Only http:// and https:// links are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { error: 'Links with embedded credentials are not allowed.' };
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return { error: 'Non-standard ports are not allowed.' };
  }

  const rawHost = parsed.hostname.toLowerCase();
  if (
    !rawHost.includes('.') ||
    rawHost === 'localhost' ||
    rawHost.endsWith('.local') ||
    rawHost.endsWith('.internal') ||
    rawHost.endsWith('.localhost') ||
    net.isIP(rawHost) !== 0
  ) {
    return { error: 'Use a public domain URL, not a local or IP address.' };
  }

  const baseHost = stripSubdomain(rawHost);
  const path = parsed.pathname.replace(/\/+$/, '') || '/';

  // 1. Pornhub / Pornhub Premium
  if (baseHost === 'pornhub.com' || baseHost === 'pornhubpremium.com' || baseHost === 'pornhub.org') {
    const viewkey = parsed.searchParams.get('viewkey')?.trim();
    const embedMatch = path.match(/^\/embed\/([a-z0-9_-]+)/i);
    const id = viewkey || embedMatch?.[1] || '';
    if (id) {
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://www.pornhub.com/view_video.php?viewkey=${encodeURIComponent(id)}`,
          sourceHost: 'pornhub.com',
          platformName: 'Pornhub',
          canonicalKey: `pornhub:${id.toLowerCase()}`,
          videoId: id,
          slugTitle: '',
        },
      };
    }
  }

  // 2. XVideos (xvideos.com, xvideos2.com, xvideos3.com, xnxx.com)
  if (/^xvideos\d*\.com$/.test(baseHost)) {
    const m = path.match(/^\/video\.?([a-z0-9]+)(?:\/([^/?#]+))?/i);
    if (m?.[1]) {
      const id = m[1].toLowerCase();
      const slug = m[2] ?? '';
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://www.xvideos.com/video.${id}${slug ? `/${slug}` : ''}`,
          sourceHost: 'xvideos.com',
          platformName: 'XVideos',
          canonicalKey: `xvideos:${id}`,
          videoId: id,
          slugTitle: slug ? humanizeSlug(slug) : '',
        },
      };
    }
  }

  if (/^xnxx\d*\.com$/.test(baseHost)) {
    const m = path.match(/^\/video-([a-z0-9]+)(?:\/([^/?#]+))?/i);
    if (m?.[1]) {
      const id = m[1].toLowerCase();
      const slug = m[2] ?? '';
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://www.xnxx.com/video-${id}${slug ? `/${slug}` : ''}`,
          sourceHost: 'xnxx.com',
          platformName: 'XNXX',
          canonicalKey: `xnxx:${id}`,
          videoId: id,
          slugTitle: slug ? humanizeSlug(slug) : '',
        },
      };
    }
  }

  // 3. XHamster (xhamster.com, xhamster2.com, xhamster.desi, etc.)
  if (/^xhamster\d*\.[a-z]+$/.test(baseHost)) {
    const m = path.match(/^\/videos\/(.+)-([a-z0-9]+)$/i);
    if (m?.[2]) {
      const id = m[2].toLowerCase();
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://xhamster.com/videos/${m[1]}-${m[2]}`,
          sourceHost: 'xhamster.com',
          platformName: 'xHamster',
          canonicalKey: `xhamster:${id}`,
          videoId: id,
          slugTitle: humanizeSlug(m[1] ?? ''),
        },
      };
    }
  }

  // 4. SpankBang
  if (baseHost === 'spankbang.com') {
    const m = path.match(/^\/([a-z0-9]+)\/video(?:\/([^/?#]+))?/i);
    if (m?.[1]) {
      const id = m[1].toLowerCase();
      const slug = m[2] ?? '';
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://spankbang.com/${id}/video/${slug}`,
          sourceHost: 'spankbang.com',
          platformName: 'SpankBang',
          canonicalKey: `spankbang:${id}`,
          videoId: id,
          slugTitle: slug ? humanizeSlug(slug) : '',
        },
      };
    }
  }

  // 5. Eporner
  if (baseHost === 'eporner.com') {
    const m = path.match(/^\/(?:video-|hd-porn\/)([a-z0-9]+)(?:\/([^/?#]+))?/i);
    if (m?.[1]) {
      const id = m[1].toLowerCase();
      const slug = m[2] ?? '';
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://www.eporner.com/video-${id}/${slug}`,
          sourceHost: 'eporner.com',
          platformName: 'Eporner',
          canonicalKey: `eporner:${id}`,
          videoId: id,
          slugTitle: slug ? humanizeSlug(slug) : '',
        },
      };
    }
  }

  // 6. RedTube
  if (baseHost === 'redtube.com') {
    const m = path.match(/^\/(\d+)$/);
    if (m?.[1]) {
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://www.redtube.com/${m[1]}`,
          sourceHost: 'redtube.com',
          platformName: 'RedTube',
          canonicalKey: `redtube:${m[1]}`,
          videoId: m[1],
          slugTitle: '',
        },
      };
    }
  }

  // 7. YouPorn
  if (baseHost === 'youporn.com') {
    const m = path.match(/^\/watch\/(\d+)(?:\/([^/?#]+))?/i);
    if (m?.[1]) {
      const slug = m[2] ?? '';
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://www.youporn.com/watch/${m[1]}/${slug}`,
          sourceHost: 'youporn.com',
          platformName: 'YouPorn',
          canonicalKey: `youporn:${m[1]}`,
          videoId: m[1],
          slugTitle: slug ? humanizeSlug(slug) : '',
        },
      };
    }
  }

  // 8. ManyVids
  if (baseHost === 'manyvids.com') {
    const m = path.match(/^\/Video\/(\d+)(?:\/([^/?#]+))?/i);
    if (m?.[1]) {
      const slug = m[2] ?? '';
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://www.manyvids.com/Video/${m[1]}/${slug}`,
          sourceHost: 'manyvids.com',
          platformName: 'ManyVids',
          canonicalKey: `manyvids:${m[1]}`,
          videoId: m[1],
          slugTitle: slug ? humanizeSlug(slug) : '',
        },
      };
    }
  }

  // 9. Clips4Sale
  if (baseHost === 'clips4sale.com') {
    const m = path.match(/^\/studio\/\d+\/(\d+)(?:\/([^/?#]+))?/i);
    if (m?.[1]) {
      const slug = m[2] ?? '';
      return {
        normalized: {
          rawUrl: trimmed,
          canonicalUrl: `https://www.clips4sale.com${path}`,
          sourceHost: 'clips4sale.com',
          platformName: 'Clips4Sale',
          canonicalKey: `clips4sale:${m[1]}`,
          videoId: m[1],
          slugTitle: slug ? humanizeSlug(slug) : '',
        },
      };
    }
  }

  // 10. Twitter / X
  const normalizedHost = baseHost === 'twitter.com' ? 'x.com' : baseHost;

  // Generic HTTPS normalization: strip tracking params and sort remaining query keys
  const keptParams: Array<[string, string]> = [];
  for (const [k, v] of parsed.searchParams.entries()) {
    const kl = k.toLowerCase();
    if (TRACKING_PARAMS.has(kl) || kl.startsWith('utm_')) continue;
    keptParams.push([k, v]);
  }
  keptParams.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
  const qs = keptParams.length ? `?${new URLSearchParams(keptParams).toString()}` : '';
  const canonicalUrl = `https://${rawHost}${path}${qs}`;
  const canonicalKey = `url:${normalizedHost}${path.toLowerCase()}${qs.toLowerCase()}`;

  const lastSeg = path.split('/').filter(Boolean).pop() ?? '';
  const platformPretty = normalizedHost.split('.')[0] ?? normalizedHost;
  const platformName = platformPretty.charAt(0).toUpperCase() + platformPretty.slice(1);

  return {
    normalized: {
      rawUrl: trimmed,
      canonicalUrl,
      sourceHost: normalizedHost,
      platformName,
      canonicalKey,
      videoId: '',
      slugTitle: humanizeSlug(lastSeg),
    },
  };
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanPageTitle(raw: string, platformName: string): string {
  let t = decodeHtmlEntities(raw);
  // Strip common site suffix patterns (" - Pornhub.com", " - XVIDEOS.COM", " | xHamster", etc.)
  t = t
    .replace(/\s*[-|:]\s*(pornhub(?:\.com)?|xvideos(?:\.com)?|xhamster(?:\.com)?|spankbang(?:\.com)?|eporner(?:\.com)?|redtube(?:\.com)?|youporn(?:\.com)?|xnxx(?:\.com)?|manyvids(?:\.com)?|clips4sale(?:\.com)?).*$/i, '')
    .trim();
  if (platformName && t.toLowerCase().endsWith(` - ${platformName.toLowerCase()}`)) {
    t = t.slice(0, -(platformName.length + 3)).trim();
  }
  return t.slice(0, 140);
}

function parseIsoDurationMinutes(iso: string): number {
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return 0;
  const h = Number(m[1] ?? 0);
  const mins = Number(m[2] ?? 0);
  const secs = Number(m[3] ?? 0);
  const totalSec = h * 3600 + mins * 60 + secs;
  return totalSec > 0 ? Math.max(1, Math.round(totalSec / 60)) : 0;
}

export function parseHtmlMetadata(html: string, norm: NormalizedSourceUrl): ExtractedUrlMetadata {
  let title = '';
  let description = '';
  let creator = '';
  let runtimeMin = 0;
  let year: number | null = null;
  const performers: string[] = [];
  const tags: string[] = [];

  // 1. JSON-LD VideoObject parsing (very common on major video sites)
  const ldMatches = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const match of ldMatches) {
    try {
      const parsed = JSON.parse(match[1] ?? '') as Record<string, unknown> | Array<Record<string, unknown>>;
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const obj of items) {
        if (!obj || typeof obj !== 'object') continue;
        const typeStr = String(obj['@type'] ?? '').toLowerCase();
        if (!typeStr.includes('video') && !typeStr.includes('movie')) continue;
        if (!title && typeof obj.name === 'string') title = cleanPageTitle(obj.name, norm.platformName);
        if (!description && typeof obj.description === 'string') {
          description = decodeHtmlEntities(obj.description).slice(0, 300);
        }
        if (!runtimeMin && typeof obj.duration === 'string') {
          runtimeMin = parseIsoDurationMinutes(obj.duration);
        }
        if (!year && typeof obj.uploadDate === 'string') {
          const ym = obj.uploadDate.match(/^(\d{4})/);
          if (ym) year = Number(ym[1]);
        }
        if (!creator && obj.author) {
          if (typeof obj.author === 'string') creator = decodeHtmlEntities(obj.author);
          else if (typeof (obj.author as { name?: unknown }).name === 'string') {
            creator = decodeHtmlEntities(String((obj.author as { name: string }).name));
          }
        }
        if (typeof obj.keywords === 'string') {
          for (const kw of obj.keywords.split(',')) {
            const c = kw.trim().toLowerCase();
            if (c && c.length <= 28) tags.push(c);
          }
        }
        if (Array.isArray(obj.actor)) {
          for (const a of obj.actor) {
            const name = typeof a === 'string' ? a : (a as { name?: string })?.name;
            if (name) performers.push(decodeHtmlEntities(name));
          }
        }
      }
    } catch {
      /* ignore invalid JSON-LD blocks */
    }
  }

  // 2. Meta tags fallback (og:title, meta description, video:duration)
  const metaContent = (attr: string, name: string): string => {
    const re1 = new RegExp(`<meta[^>]+${attr}=["']${name}["'][^>]+content=["']([^"']+)["']`, 'i');
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${attr}=["']${name}["']`, 'i');
    const hit = html.match(re1)?.[1] ?? html.match(re2)?.[1] ?? '';
    return decodeHtmlEntities(hit);
  };

  if (!title) {
    const og = metaContent('property', 'og:title') || metaContent('name', 'twitter:title');
    if (og) title = cleanPageTitle(og, norm.platformName);
  }
  if (!title) {
    const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
    if (titleTag) title = cleanPageTitle(titleTag, norm.platformName);
  }
  if (!title && norm.slugTitle) {
    title = norm.slugTitle;
  }

  if (!description) {
    description = (metaContent('property', 'og:description') || metaContent('name', 'description')).slice(0, 300);
  }

  if (!runtimeMin) {
    const durSec = Number(metaContent('property', 'video:duration'));
    if (Number.isFinite(durSec) && durSec > 0) {
      runtimeMin = Math.max(1, Math.round(durSec / 60));
    }
  }

  return {
    title,
    description,
    studio: norm.platformName,
    creator,
    performers: [...new Set(performers)].slice(0, 10),
    runtimeMin,
    year,
    tags: [...new Set(tags)].slice(0, 8),
    fetched: Boolean(title),
  };
}

export async function fetchUrlMetadataSafe(norm: NormalizedSourceUrl): Promise<ExtractedUrlMetadata> {
  const fallback: ExtractedUrlMetadata = {
    title: norm.slugTitle,
    description: '',
    studio: norm.platformName,
    creator: '',
    performers: [],
    runtimeMin: 0,
    year: new Date().getFullYear(),
    tags: [],
    fetched: false,
  };

  try {
    const target = new URL(norm.canonicalUrl);
    const records = await dns.lookup(target.hostname, { all: true });
    if (records.length === 0 || records.some((r) => isPrivateOrReservedIp(r.address))) {
      return fallback;
    }

    const res = await fetch(norm.canonicalUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(5000),
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; GoonerboxdBot/0.1; +https://porn.juke.fr)',
        accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'accept-language': 'en-US,en;q=0.9',
      },
    });

    if (!res.ok) return fallback;
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.toLowerCase().includes('text/html')) return fallback;

    // Cap response body read to 256 KB
    const reader = res.body?.getReader();
    if (!reader) return fallback;
    const chunks: Uint8Array[] = [];
    let total = 0;
    const MAX_BYTES = 262_144;
    while (total < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.byteLength;
    }
    try {
      await reader.cancel();
    } catch {
      /* ignore */
    }

    const html = new TextDecoder('utf-8', { fatal: false }).decode(Buffer.concat(chunks));
    const parsed = parseHtmlMetadata(html, norm);
    return {
      ...fallback,
      ...parsed,
      title: parsed.title || fallback.title,
      year: parsed.year ?? fallback.year,
    };
  } catch {
    return fallback;
  }
}
