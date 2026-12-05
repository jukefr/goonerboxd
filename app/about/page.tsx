import Link from 'next/link';
import { getCatalogStats } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { site } from '@/site.config';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'About Goonerboxd',
  description: 'Why Goonerboxd exists, how metadata-only cataloging works, and how the open-source AGPL-3.0 catalog is run.',
  path: '/about',
});

export default function AboutPage() {
  const stats = getCatalogStats();

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>About Goonerboxd</h1>
          <p className="lead">
            A calm, open-source watch diary and reference catalog dedicated to adult cinema history and studio craft.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container prose">
          <p>
            Mainstream film diaries hide adult releases behind opt-in filters, blur cover art on mobile devices, and
            tie logging history to public social graphs. Legacy reference databases preserve credits well, yet lack
            personal diaries, half-star rating curves, and curated lists. Goonerboxd closes that gap with a single
            purpose-built web app.
          </p>

          <h2>Metadata only, by design</h2>
          <p>
            Goonerboxd stores filmographic metadata, credits, ratings, lists, and written criticism in SQLite. We host
            zero video files, zero image galleries, and zero third-party ad scripts. Every title renders as a uniform
            typographic archive plate so the catalog loads fast and stays discreet.
          </p>

          <h2>Open source and portable</h2>
          <p>
            The entire codebase is licensed under GNU AGPL v3.0 at{' '}
            <a href={site.repoUrl} rel="noreferrer">
              github.com/jukefr/goonerboxd
            </a>
            . Today the live index holds {stats.titles} cataloged titles, {stats.people} linked directors and
            performers, and {stats.logs} diary logs. Every member can export their full history to JSON or CSV in one
            click.
          </p>

          <div className="inline-row">
            <Link className="btn btn--primary" href="/films">
              Explore the catalog
            </Link>
            <Link className="btn btn--quiet" href="/privacy">
              Read privacy rules
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
