export interface WikidataFilmCandidate {
  qid: string;
  title: string;
  year: number | null;
  description: string;
  director: string;
  studio: string;
  country: string;
  runtimeMin: number;
  performers: string[];
  imdbId: string;
  wikidataUrl: string;
}

interface WdEntity {
  id?: string;
  labels?: Record<string, { value?: string }>;
  descriptions?: Record<string, { value?: string }>;
  claims?: Record<
    string,
    Array<{
      mainsnak?: {
        datavalue?: {
          value?: unknown;
        };
      };
    }>
  >;
}

const FILM_CLASS_QIDS = new Set([
  'Q11424', // film
  'Q185529', // pornographic film
  'Q24869', // feature film
  'Q24862', // short film
  'Q93204', // documentary film
  'Q202866', // animated film
  'Q226730', // silent film
  'Q506240', // television film
  'Q1261214', // direct-to-video film
]);

function claimEntityIds(entity: WdEntity, prop: string, limit = 6): string[] {
  const list = entity.claims?.[prop] ?? [];
  const ids: string[] = [];
  for (const c of list) {
    const val = c.mainsnak?.datavalue?.value as { id?: string } | undefined;
    if (val?.id) ids.push(val.id);
    if (ids.length >= limit) break;
  }
  return ids;
}

function claimFirstString(entity: WdEntity, prop: string): string {
  const list = entity.claims?.[prop] ?? [];
  for (const c of list) {
    const val = c.mainsnak?.datavalue?.value;
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  return '';
}

function claimYear(entity: WdEntity): number | null {
  const list = entity.claims?.P577 ?? [];
  const years: number[] = [];
  for (const c of list) {
    const val = c.mainsnak?.datavalue?.value as { time?: string } | undefined;
    const m = val?.time?.match(/^[+-](\d{4})-/);
    if (m) {
      const y = Number(m[1]);
      if (y >= 1920 && y <= new Date().getFullYear() + 1) years.push(y);
    }
  }
  if (years.length === 0) return null;
  return Math.min(...years);
}

function claimRuntimeMin(entity: WdEntity): number {
  const list = entity.claims?.P2047 ?? [];
  for (const c of list) {
    const val = c.mainsnak?.datavalue?.value as { amount?: string } | undefined;
    if (val?.amount) {
      const n = Math.round(Number(val.amount.replace(/^\+/, '')));
      if (Number.isFinite(n) && n > 0 && n <= 600) return n;
    }
  }
  return 0;
}

export function isFilmEntity(entity: WdEntity): boolean {
  const p31 = claimEntityIds(entity, 'P31', 10);
  if (p31.some((id) => FILM_CLASS_QIDS.has(id))) return true;
  const p136 = claimEntityIds(entity, 'P136', 10);
  if (p136.includes('Q185529')) return true;
  const desc = (entity.descriptions?.en?.value ?? '').toLowerCase();
  return /\bfilm\b/.test(desc) && !/\b(actor|actress|director|studio|trilogy|series|character)\b/.test(desc);
}

export function parseWikidataEntities(
  entities: Record<string, WdEntity>,
  orderedQids: string[],
  labelMap: Record<string, string>,
): WikidataFilmCandidate[] {
  const results: WikidataFilmCandidate[] = [];
  for (const qid of orderedQids) {
    const e = entities[qid];
    if (!e || !isFilmEntity(e)) continue;
    const title = e.labels?.en?.value?.trim() ?? '';
    if (!title) continue;
    const description = e.descriptions?.en?.value?.trim() ?? '';
    const directorIds = claimEntityIds(e, 'P57', 2);
    const studioIds = claimEntityIds(e, 'P272', 2);
    const countryIds = claimEntityIds(e, 'P495', 2);
    const castIds = claimEntityIds(e, 'P161', 10);

    results.push({
      qid,
      title,
      year: claimYear(e),
      description,
      director: directorIds.map((id) => labelMap[id]).filter(Boolean).join(', '),
      studio: studioIds.map((id) => labelMap[id]).filter(Boolean)[0] ?? '',
      country: countryIds.map((id) => labelMap[id]).filter(Boolean)[0] ?? '',
      runtimeMin: claimRuntimeMin(e),
      performers: castIds.map((id) => labelMap[id]).filter(Boolean),
      imdbId: claimFirstString(e, 'P345'),
      wikidataUrl: `https://www.wikidata.org/wiki/${qid}`,
    });
  }
  return results;
}

const UA = 'Goonerboxd/0.1 (https://porn.juke.fr; metadata lookup)';

export async function searchWikidataFilms(query: string): Promise<WikidataFilmCandidate[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const searchUrl = new URL('https://www.wikidata.org/w/api.php');
  searchUrl.searchParams.set('action', 'query');
  searchUrl.searchParams.set('list', 'search');
  searchUrl.searchParams.set('format', 'json');
  searchUrl.searchParams.set('srlimit', '12');
  searchUrl.searchParams.set('srsearch', `${clean} film`);

  const searchRes = await fetch(searchUrl, {
    headers: { 'user-agent': UA },
    signal: AbortSignal.timeout(8000),
  });
  if (!searchRes.ok) return [];
  const searchJson = (await searchRes.json()) as {
    query?: { search?: Array<{ title?: string }> };
  };
  const qids = (searchJson.query?.search ?? [])
    .map((s) => s.title ?? '')
    .filter((id) => /^Q\d+$/.test(id))
    .slice(0, 10);
  if (qids.length === 0) return [];

  const entUrl = new URL('https://www.wikidata.org/w/api.php');
  entUrl.searchParams.set('action', 'wbgetentities');
  entUrl.searchParams.set('format', 'json');
  entUrl.searchParams.set('languages', 'en');
  entUrl.searchParams.set('props', 'labels|descriptions|claims');
  entUrl.searchParams.set('ids', qids.join('|'));

  const entRes = await fetch(entUrl, {
    headers: { 'user-agent': UA },
    signal: AbortSignal.timeout(8000),
  });
  if (!entRes.ok) return [];
  const entJson = (await entRes.json()) as { entities?: Record<string, WdEntity> };
  const entities = entJson.entities ?? {};

  // Gather referenced QIDs for directors, studios, countries, and cast labels
  const refIds = new Set<string>();
  for (const qid of qids) {
    const e = entities[qid];
    if (!e || !isFilmEntity(e)) continue;
    for (const id of claimEntityIds(e, 'P57', 2)) refIds.add(id);
    for (const id of claimEntityIds(e, 'P272', 2)) refIds.add(id);
    for (const id of claimEntityIds(e, 'P495', 2)) refIds.add(id);
    for (const id of claimEntityIds(e, 'P161', 10)) refIds.add(id);
  }

  const labelMap: Record<string, string> = {};
  const refList = [...refIds].slice(0, 50);
  if (refList.length > 0) {
    const lblUrl = new URL('https://www.wikidata.org/w/api.php');
    lblUrl.searchParams.set('action', 'wbgetentities');
    lblUrl.searchParams.set('format', 'json');
    lblUrl.searchParams.set('languages', 'en');
    lblUrl.searchParams.set('props', 'labels');
    lblUrl.searchParams.set('ids', refList.join('|'));
    const lblRes = await fetch(lblUrl, {
      headers: { 'user-agent': UA },
      signal: AbortSignal.timeout(8000),
    });
    if (lblRes.ok) {
      const lblJson = (await lblRes.json()) as { entities?: Record<string, WdEntity> };
      for (const [id, ent] of Object.entries(lblJson.entities ?? {})) {
        const lbl = ent.labels?.en?.value?.trim();
        if (lbl) labelMap[id] = lbl;
      }
    }
  }

  return parseWikidataEntities(entities, qids, labelMap);
}
