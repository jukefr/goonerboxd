import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { FilmPlate } from '@/components/film-plate';
import { ListOwnerEditor } from '@/components/list-builder';
import { getListBySlug, listTitles } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const lst = getListBySlug(slug, null);
  if (!lst) {
    return pageMetadata({
      title: 'List not found',
      description: 'Requested list is private or does not exist.',
      path: `/lists/${slug}`,
      noIndex: true,
    });
  }
  return pageMetadata({
    title: lst.title,
    description: lst.description || `${lst.itemCount} curated titles by @${lst.userHandle}.`,
    path: `/lists/${lst.slug}`,
  });
}

export default async function ListDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const viewer = await getCurrentUser();
  const lst = getListBySlug(slug, viewer?.id);
  if (!lst) notFound();

  const isOwner = Boolean(viewer && viewer.id === lst.userId);
  const allTitles = isOwner ? listTitles({ sort: 'title', limit: 100 }) : [];

  return (
    <>
      <section className="page-header">
        <div className="container stack-sm">
          <h1>{lst.title}</h1>
          {lst.description && <p className="lead">{lst.description}</p>}
          <div className="inline-row muted">
            <span>
              Curated by <Link href={`/u/${lst.userHandle}`}>@{lst.userHandle}</Link>
            </span>
            <span className="num">
              {lst.itemCount} {lst.itemCount === 1 ? 'title' : 'titles'}
            </span>
            <span>{lst.isRanked ? 'Ranked list' : 'Unranked selection'}</span>
            {!lst.isPublic && <span>Private list</span>}
          </div>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          {lst.items.length === 0 ? (
            <p className="muted">This list has no entries yet.</p>
          ) : (
            <>
              <div className="plate-grid">
                {lst.items.map((item) => (
                  <FilmPlate
                    key={item.title.id}
                    title={item.title}
                    rank={lst.isRanked ? item.position : undefined}
                  />
                ))}
              </div>

              <div className="section--tight">
                <div className="section-head">
                  <h2>Curator notes</h2>
                </div>
                <dl className="collector-sheet">
                  {lst.items.map((item) => (
                    <div key={item.title.id} className="collector-sheet__row">
                      <dt>
                        <Link href={`/films/${item.title.slug}`}>
                          {lst.isRanked ? `${item.position}. ` : ''}
                          {item.title.title} ({item.title.year})
                        </Link>
                      </dt>
                      <dd>{item.note || item.title.synopsis}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </>
          )}

          {isOwner && (
            <ListOwnerEditor
              listSlug={lst.slug}
              allTitles={allTitles}
              existingIds={lst.items.map((i) => i.title.id)}
            />
          )}
        </div>
      </section>
    </>
  );
}
