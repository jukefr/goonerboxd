import Link from 'next/link';

import { CreateListForm } from '@/components/list-builder';
import { listCuratedLists, listTitles } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Lists & canons',
  description: 'Hall-of-fame rankings, hyper-specific tropes, and late-night rotations curated by members.',
  path: '/lists',
});

export default async function ListsPage() {
  const viewer = await getCurrentUser();
  const lists = listCuratedLists({ viewerId: viewer?.id, limit: 60 });
  const titles = listTitles({ sort: 'rated', limit: 28 });

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>Lists &amp; canons</h1>
          <p className="lead">
            Hall-of-fame rankings, hyper-specific niches, and late-night rotations built by real users.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          {lists.length === 0 ? (
            <div className="panel">
              <p className="lead">No lists posted yet.</p>
              <p className="muted">
                Zero pre-filled lists here. Sign into a burner handle below and drop the first canon.
              </p>
            </div>
          ) : (
            <div className="lists-grid">
              {lists.map((lst) => (
                <article key={lst.id} className="list-entry">
                  <div className="stack-sm">
                    <Link className="list-entry__title" href={`/lists/${lst.slug}`}>
                      {lst.title}
                    </Link>
                    <p className="muted">{lst.description || 'No description yet.'}</p>
                  </div>

                  <div className="list-entry__strip">
                    {lst.previewTitles.map((p) => (
                      <div key={p.id} className="list-entry__mini">
                        <span className="muted num">{p.year}</span>
                        <span className="list-entry__mini-name">{p.title}</span>
                      </div>
                    ))}
                  </div>

                  <div className="list-entry__foot">
                    <Link href={`/u/${lst.userHandle}`}>@{lst.userHandle}</Link>
                    <span className="num">
                      {lst.isRanked ? 'Ranked' : 'Unranked'}, {lst.itemCount}{' '}
                      {lst.itemCount === 1 ? 'title' : 'titles'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}

          <CreateListForm user={viewer} titles={titles} />
        </div>
      </section>
    </>
  );
}
