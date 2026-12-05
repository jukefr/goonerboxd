import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { FilmPlate } from '@/components/film-plate';
import { getPersonBySlug } from '@/lib/db';
import { formatAvgRating, pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = getPersonBySlug(slug);
  if (!data) {
    return pageMetadata({
      title: 'Person not found',
      description: 'No filmography found for that slug.',
      path: `/people/${slug}`,
      noIndex: true,
    });
  }
  return pageMetadata({
    title: `${data.person.name} filmography`,
    description:
      data.person.bio || `Cataloged ${data.person.primaryRole} credits and average ratings for ${data.person.name}.`,
    path: `/people/${data.person.slug}`,
  });
}

export default async function PersonDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getPersonBySlug(slug);
  if (!data) notFound();

  const { person, credits } = data;

  return (
    <>
      <section className="page-header">
        <div className="container stack-sm">
          <h1>{person.name}</h1>
          <p className="lead">
            {person.bio || `Credited ${person.primaryRole} active during ${person.era || 'catalog era'}.`}
          </p>
          <div className="inline-row muted num">
            <span>Role: {person.primaryRole}</span>
            <span>Era: {person.era || 'Archive'}</span>
            <span>Credits: {person.creditCount}</span>
            <span>Average rating: {formatAvgRating(person.avgRating)}</span>
          </div>
        </div>
      </section>

      <section className="section--tight">
        <div className="container stack-lg">
          <div className="section-head">
            <h2>Cataloged credits</h2>
            <p>
              <Link href="/people">All people</Link>
            </p>
          </div>

          <div className="plate-grid">
            {credits.map((c) => (
              <FilmPlate key={`${c.role}-${c.title.id}`} title={c.title} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
