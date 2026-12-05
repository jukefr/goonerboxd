import Link from 'next/link';

import { listPeople } from '@/lib/db';
import { formatAvgRating, pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Creators & directors',
  description: 'Browse linked creators, performers, and directors with full credit logs and community averages.',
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
            <h1>Creators &amp; directors</h1>
            <p className="lead num">
              {people.length} linked {people.length === 1 ? 'person' : 'people'} indexed from user-submitted titles.
            </p>
          </div>
          <div className="inline-row">
            <Link className={`btn btn--quiet${!role ? ' btn--active' : ''}`} href="/people">
              Everyone
            </Link>
            <Link
              className={`btn btn--quiet${role === 'performer' ? ' btn--active' : ''}`}
              href="/people?role=performer"
            >
              Creators / cast
            </Link>
            <Link className={`btn btn--quiet${role === 'director' ? ' btn--active' : ''}`} href="/people?role=director">
              Directors
            </Link>
          </div>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          <form className="inline-row" method="get" action="/people">
            {role && <input type="hidden" name="role" value={role} />}
            <label htmlFor="people-q" className="visually-hidden">
              Search creators or directors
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
              <h2>Nobody linked yet</h2>
              <p className="muted">
                Creator and director pages generate automatically the second someone pulls or drops a title.
              </p>
              <div className="inline-row">
                <Link className="btn btn--primary" href="/submit">
                  Drop the first title
                </Link>
              </div>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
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
                    <td>{p.primaryRole === 'performer' ? 'creator / cast' : 'director'}</td>
                    <td className="num">{p.era || 'Modern'}</td>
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
