import Link from 'next/link';
import { site } from '@/site.config';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <p className="site-footer__statement">
          Log the late-night rotation. Keep the trackers out.
        </p>

        <div className="site-footer__grid">
          <div className="site-footer__col">
            <Link className="wordmark" href="/">
              {site.name}
            </Link>
            <p className="site-footer__meta">
              Open-source AGPL-3.0 watch log and rating site for the incognito tab. Titles, half-star verdicts, lists,
              and takes only. Zero hosted videos, zero ad trackers, zero email required.
            </p>
            <p className="site-footer__meta">
              Code on{' '}
              <a href={site.repoUrl} rel="noreferrer">
                GitHub
              </a>
              . Reach out at{' '}
              <a href={`mailto:${site.email}`}>
                {site.email}
              </a>
              .
            </p>
          </div>

          <div className="site-footer__col">
            <h2>Explore</h2>
            {site.footer.browse.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </div>

          <div className="site-footer__col">
            <h2>Rules &amp; receipts</h2>
            {site.footer.info.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
