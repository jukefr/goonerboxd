import Link from 'next/link';

import { CreateListForm } from '@/components/list-builder';
import { listCuratedLists, listTitles } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Curated lists',
  description: 'Explore ranked canons, decade guides, studio retrospectives, and member-built adult cinema lists.',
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
          <h1>Curated lists</h1>
          <p className="lead">
            Ranked canons, studio retrospectives, and genre indexes assembled by archive members.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          {lists.length === 0 ? (
            <div className="panel">
              <p className="lead">No public lists published yet.</p>
              <p className="muted">
                All lists on Goonerboxd are created by members. Sign in below to publish the first curated list.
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
                    <p className="muted">{lst.description || 'No description provided.'}</p>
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
