import Link from 'next/link';

import { listPeople } from '@/lib/db';
import { formatAvgRating, pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Performers and directors',
  description: 'Browse credited adult cinema directors and performers with linked filmographies and catalog averages.',
  path: '/people',
});

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const role = typeof sp.role === 'string' ? sp.role : '';
  const q = typeof sp.q === 'string' ? sp.q : '';
  const people = listPeople({ role, q });

  return (
    <>
      <section className="page-header">
        <div className="container page-header__row">
          <div>
            <h1>Performers &amp; directors</h1>
            <p className="lead num">
              {people.length} credited {people.length === 1 ? 'person' : 'people'} linked to catalog filmographies.
            </p>
          </div>
          <div className="inline-row">
            <Link className={`btn btn--quiet${!role ? ' btn--active' : ''}`} href="/people">
              All roles
            </Link>
            <Link className={`btn btn--quiet${role === 'director' ? ' btn--active' : ''}`} href="/people?role=director">
              Directors
            </Link>
            <Link
              className={`btn btn--quiet${role === 'performer' ? ' btn--active' : ''}`}
              href="/people?role=performer"
            >
              Performers
            </Link>
          </div>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          <form className="inline-row" method="get" action="/people">
            {role && <input type="hidden" name="role" value={role} />}
            <label htmlFor="people-q" className="visually-hidden">
              Search people
            </label>
            <input
              id="people-q"
              name="q"
              type="search"
              className="input"
              style={{ maxWidth: '24rem' }}
              placeholder="Search name or era..."
              defaultValue={q}
            />
            <button type="submit" className="btn">
              Search
            </button>
          </form>

          {people.length === 0 ? (
            <div className="panel">
              <h2>No credited people yet</h2>
              <p className="muted">
                Director and performer filmographies are generated automatically whenever members import or submit
                titles.
              </p>
              <div className="inline-row">
                <Link className="btn btn--primary" href="/submit">
                  Import or submit the first title
                </Link>
              </div>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Primary role</th>
                  <th>Era</th>
                  <th>Credits</th>
                  <th>Avg rating</th>
                </tr>
              </thead>
              <tbody>
                {people.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link className="data-table__title" href={`/people/${p.slug}`}>
                        {p.name}
                      </Link>
                      {p.bio && <p className="muted">{p.bio}</p>}
                    </td>
                    <td>{p.primaryRole}</td>
                    <td className="num">{p.era || 'Archive'}</td>
                    <td className="num">{p.creditCount}</td>
                    <td className="num">{formatAvgRating(p.avgRating)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
