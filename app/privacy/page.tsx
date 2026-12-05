import Link from 'next/link';
import { pageMetadata } from '@/lib/metadata';
import { site } from '@/site.config';

export const metadata = pageMetadata({
  title: 'Privacy & data export',
  description: 'Zero email addresses, zero trackers, salted scrypt passphrases, Shift+D Boss Key, and instant JSON or CSV export.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>Privacy &amp; receipts</h1>
          <p className="lead">
            No email, no analytics trackers, and a real nuke button that wipes your rows.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container prose">
          <h2>What we store</h2>
          <ul>
            <li>Your burner handle, optional display name, bio, and a salted scrypt hash of your passphrase.</li>
            <li>The logs, half-star ratings, takes, saved-for-later items, and lists you explicitly submit.</li>
            <li>An HttpOnly session cookie so your browser stays signed in for up to 30 days.</li>
            <li>Optional first-party cookies for 18+ confirmation and Boss Key stealth mode.</li>
          </ul>

          <h2>What we never touch</h2>
          <ul>
            <li>No email addresses, phone numbers, real names, or third-party social logins.</li>
            <li>No analytics scripts, ad pixels, behavioral profiling, or data brokers.</li>
            <li>No third-party image hotlinks or tracking embeds.</li>
          </ul>

          <h2>Your controls</h2>
          <p>
            Flip Private Profile on in <Link href="/account">Account settings</Link> to hide your logbook, ratings, and
            lists from everyone else. Hit Shift+D or toggle Boss key in the header to disguise the tab title as Q4
            Budget Sheet and dim every title card. Grab a full JSON or CSV backup or delete your burner account
            permanently anytime.
          </p>

          <p>
            Privacy questions or takedown requests go to <a href={`mailto:${site.email}`}>{site.email}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
