import Link from 'next/link';

import { FilmPlate } from '@/components/film-plate';
import { getTitleFacets, listTitles } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'The stash',
  description:
    'Search and filter scenes, creator drops, compilations, and full features by format, decade, studio, and tag.',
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
  const siteFilter = typeof sp.site === 'string' ? sp.site : '';
  const tag = typeof sp.tag === 'string' ? sp.tag : '';
  const sortRaw = typeof sp.sort === 'string' ? sp.sort : 'rated';
  const sort = ['rated', 'popular', 'newest', 'oldest', 'title'].includes(sortRaw)
    ? (sortRaw as 'rated' | 'popular' | 'newest' | 'oldest' | 'title')
    : 'rated';

  const titles = listTitles({ q, format, decade, studio, site: siteFilter, tag, sort });
  const facets = getTitleFacets();
  const hasFilters = Boolean(q || format || decade || studio || siteFilter || tag);

  return (
    <>
      <section className="page-header">
        <div className="container page-header__row">
          <div>
            <h1>The stash</h1>
            <p className="lead num">
              {titles.length} {titles.length === 1 ? 'entry' : 'entries'} logged across scenes, creator drops, and full
              features.
            </p>
          </div>
          <Link className="btn btn--primary" href="/submit">
            Drop a title
          </Link>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          <form className="filter-bar" method="get" action="/films">
            <div className="field">
              <label htmlFor="filter-q">Search titles, creators, studios, tags</label>
              <input
                id="filter-q"
                name="q"
                type="search"
                className="input"
                defaultValue={q}
                placeholder="Search a title, creator, studio, or tag..."
              />
            </div>

            <div className="field">
              <label htmlFor="filter-format">Format</label>
              <select id="filter-format" name="format" className="select" defaultValue={format}>
                <option value="">All formats</option>
                <option value="scene">Scene / clip</option>
                <option value="indie">Indie / creator drop</option>
                <option value="feature">Full feature</option>
                <option value="anthology">Compilation / series</option>
                <option value="documentary">Behind the scenes / doc</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="filter-site">Site</label>
              <select id="filter-site" name="site" className="select" defaultValue={siteFilter}>
                <option value="">All sites</option>
                {facets.sites.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="filter-sort">Sort by</label>
              <select id="filter-sort" name="sort" className="select" defaultValue={sort}>
                <option value="rated">Peak rated</option>
                <option value="popular">Most logged</option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="title">A to Z</option>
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
              <h2>{hasFilters ? 'No hits for those filters' : 'Nothing in the stash yet'}</h2>
              <p className="muted">
                {hasFilters
                  ? 'Nothing matched that combo. Clear your filters or add the title yourself.'
                  : 'Zero fake seed entries here. Pull a real entry from Wikidata or drop a scene, creator release, or feature yourself.'}
              </p>
              <div className="inline-row">
                {hasFilters && (
                  <Link className="btn btn--quiet" href="/films">
                    Reset filters
                  </Link>
                )}
                <Link className="btn" href="/submit">
                  Drop a title or pull from Wikidata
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
