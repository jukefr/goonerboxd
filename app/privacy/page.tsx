import Link from 'next/link';
import { pageMetadata } from '@/lib/metadata';
import { site } from '@/site.config';

export const metadata = pageMetadata({
  title: 'Privacy & data export',
  description: 'No email addresses, no analytics scripts, salted scrypt passphrases, Discreet Mode, and full JSON or CSV export.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>Privacy &amp; data ownership</h1>
          <p className="lead">
            Minimal data collection, zero ad networks, and one-click export or account deletion.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container prose">
          <h2>What we store</h2>
          <ul>
            <li>Your chosen handle, optional display name, bio, and a salted scrypt hash of your passphrase.</li>
            <li>The diary entries, half-star ratings, written reviews, watchlists, and lists you explicitly save.</li>
            <li>An HttpOnly session token cookie so your browser stays signed in for up to 30 days.</li>
            <li>Optional first-party UI preference cookies for 18+ confirmation and Discreet Mode.</li>
          </ul>

          <h2>What we never collect</h2>
          <ul>
            <li>No email addresses, phone numbers, real names, or third-party social logins.</li>
            <li>No analytics trackers, advertising pixels, behavioral profiling, or data brokers.</li>
            <li>No third-party image hotlinks or cross-site tracking embeds.</li>
          </ul>

          <h2>Your controls</h2>
          <p>
            Turn on Private Profile in <Link href="/account">Account settings</Link> to hide your diary, ratings, and
            lists from other visitors. Press Shift+D or toggle Discreet in the header to mask browser tab titles and
            soften archive plates on screen. Download a full JSON or CSV copy of your records or permanently erase your
            account at any time.
          </p>

          <p>
            Questions or privacy requests can be sent to <a href={`mailto:${site.email}`}>{site.email}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
