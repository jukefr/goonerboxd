import Link from 'next/link';
import { getCatalogStats } from '@/lib/db';
import { pageMetadata } from '@/lib/metadata';
import { site } from '@/site.config';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'What is Goonerboxd',
  description: 'Why Goonerboxd exists, how metadata-only logging works, and how the open-source AGPL-3.0 stack runs.',
  path: '/about',
});

export default function AboutPage() {
  const stats = getCatalogStats();

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>What is Goonerboxd</h1>
          <p className="lead">
            Letterboxd for the incognito tab, minus the sketchy popups and real-name snitching.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container prose">
          <p>
            Letterboxd hides adult entries behind buried toggles, blurs covers on mobile apps, skips modern studio and
            creator scenes entirely, and sits right next to your coworkers and film-bro mutuals. Tube playlists vanish
            every time a clip gets nuked, and old reference databases look like 1999 Excel sheets. Goonerboxd gives
            your late-night watch history its own half-star diary, review feed, and list builder.
          </p>

          <h2>Metadata only, zero videos hosted</h2>
          <p>
            Goonerboxd stores titles, credits, half-star ratings, lists, and SFW takes in SQLite. We host zero videos,
            zero explicit thumbnails, and zero ad networks. Every entry renders as a crisp typographic card, and hitting
            Shift+D swaps the whole tab into a fake Q4 Budget Sheet.
          </p>

          <h2>Open source and zero fake data</h2>
          <p>
            The code is public under GNU AGPL v3.0 at{' '}
            <a href={site.repoUrl} rel="noreferrer">
              github.com/jukefr/goonerboxd
            </a>
            . Nothing is pre-filled with fake reviews or dummy accounts. Right now the live database holds{' '}
            {stats.titles} titles, {stats.people} linked creators and directors, and {stats.logs} diary logs. Export
            your whole logbook to CSV or JSON whenever you want.
          </p>

          <div className="inline-row">
            <Link className="btn btn--primary" href="/submit">
              Drop a title
            </Link>
            <Link className="btn btn--quiet" href="/privacy">
              How privacy works
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
