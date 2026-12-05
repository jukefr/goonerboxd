import Link from 'next/link';
import { site } from '@/site.config';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <p className="site-footer__statement">
          Keep the cinema record. Leave the trackers and explicit hosting out.
        </p>

        <div className="site-footer__grid">
          <div className="site-footer__col">
            <Link className="wordmark" href="/">
              {site.name}
            </Link>
            <p className="site-footer__meta">
              Open-source AGPL-3.0 adult cinema diary and reference catalog. Metadata, half-star ratings,
              and written reviews only. Zero hosted explicit media, zero ad networks, no email required.
            </p>
            <p className="site-footer__meta">
              Source on{' '}
              <a href={site.repoUrl} rel="noreferrer">
                GitHub
              </a>
              . Contact{' '}
              <a href={`mailto:${site.email}`}>
                {site.email}
              </a>
              .
            </p>
          </div>

          <div className="site-footer__col">
            <h2>Browse</h2>
            {site.footer.browse.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </div>

          <div className="site-footer__col">
            <h2>Archive &amp; policy</h2>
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
