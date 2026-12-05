import Link from 'next/link';

import { FilmPlate } from '@/components/film-plate';
import { getTitleFacets, listTitles } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Catalog',
  description:
    'Search and filter adult feature films, studio showcases, anthologies, and independent releases by decade, format, studio, and tag.',
  path: '/films',
});

export default async function FilmsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q : '';
  const format = typeof sp.format === 'string' ? sp.format : '';
  const decade = typeof sp.decade === 'string' ? sp.decade : '';
  const studio = typeof sp.studio === 'string' ? sp.studio : '';
  const tag = typeof sp.tag === 'string' ? sp.tag : '';
  const sortRaw = typeof sp.sort === 'string' ? sp.sort : 'rated';
  const sort = ['rated', 'popular', 'newest', 'oldest', 'title'].includes(sortRaw)
    ? (sortRaw as 'rated' | 'popular' | 'newest' | 'oldest' | 'title')
    : 'rated';

  const titles = listTitles({ q, format, decade, studio, tag, sort });
  const facets = getTitleFacets();
  const hasFilters = Boolean(q || format || decade || studio || tag);

  return (
    <>
      <section className="page-header">
        <div className="container page-header__row">
          <div>
            <h1>Film &amp; scene catalog</h1>
            <p className="lead num">
              Showing {titles.length} {titles.length === 1 ? 'entry' : 'entries'} across features, anthologies, and
              studio releases.
            </p>
          </div>
          <Link className="btn btn--primary" href="/submit">
            Submit a title
          </Link>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          <form className="filter-bar" method="get" action="/films">
            <div className="field">
              <label htmlFor="filter-q">Search titles, directors, performers, studios</label>
              <input
                id="filter-q"
                name="q"
                type="search"
                className="input"
                defaultValue={q}
                placeholder="Cafe Flesh, Metzger, Wicked..."
              />
            </div>

            <div className="field">
              <label htmlFor="filter-format">Format</label>
              <select id="filter-format" name="format" className="select" defaultValue={format}>
                <option value="">All formats</option>
                <option value="feature">Feature film</option>
                <option value="scene">Studio scene</option>
                <option value="anthology">Anthology</option>
                <option value="indie">Indie / gonzo</option>
                <option value="documentary">Documentary</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="filter-decade">Decade</label>
              <select id="filter-decade" name="decade" className="select" defaultValue={decade}>
                <option value="">All decades</option>
                {facets.decades.map((d) => (
                  <option key={d} value={String(d)}>
                    {d}s
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="filter-sort">Sort order</label>
              <select id="filter-sort" name="sort" className="select" defaultValue={sort}>
                <option value="rated">Highest rated</option>
                <option value="popular">Most logged</option>
                <option value="newest">Newest release</option>
                <option value="oldest">Oldest release</option>
                <option value="title">Title (A to Z)</option>
              </select>
            </div>

            <div className="inline-row">
              <button type="submit" className="btn">
                Filter
              </button>
              {hasFilters && (
                <Link className="btn btn--quiet" href="/films">
                  Reset
                </Link>
              )}
            </div>
          </form>

          {facets.tags.length > 0 && (
            <div className="tag-row" aria-label="Filter by tag">
              {facets.tags.slice(0, 14).map((t) => (
                <Link
                  key={t}
                  href={tag === t ? '/films' : `/films?tag=${encodeURIComponent(t)}`}
                  className={`tag-link${tag === t ? ' btn--active' : ''}`}
                >
                  {t}
                </Link>
              ))}
            </div>
          )}

          {titles.length === 0 ? (
            <div className="panel">
              <h2>{hasFilters ? 'No matching catalog entries' : 'The catalog is empty'}</h2>
              <p className="muted">
                {hasFilters
                  ? 'No title matched your current filters. Clear filters or contribute this release to the archive.'
                  : 'No pre-filled seed entries are loaded. Import a real film from Wikidata or submit one manually.'}
              </p>
              <div className="inline-row">
                {hasFilters && (
                  <Link className="btn btn--quiet" href="/films">
                    Clear all filters
                  </Link>
                )}
                <Link className="btn" href="/submit">
                  Import from Wikidata or submit
                </Link>
              </div>
            </div>
          ) : (
            <div className="plate-grid">
              {titles.map((title) => (
                <FilmPlate key={title.id} title={title} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
