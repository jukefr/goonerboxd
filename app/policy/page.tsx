import { pageMetadata } from '@/lib/metadata';
import { site } from '@/site.config';

export const metadata = pageMetadata({
  title: '18+ content & takedown policy',
  description: 'Age restriction rules, zero explicit media hosting policy, anti-NCII commitment, and DMCA takedown reporting.',
  path: '/policy',
});

export default function PolicyPage() {
  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>18+ content &amp; takedown policy</h1>
          <p className="lead">
            Adults-only filmographic metadata with zero explicit media hosting and strict consent enforcement.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container prose">
          <h2>Adults-only audience (18+)</h2>
          <p>
            Goonerboxd catalogs and reviews adult cinema and is intended strictly for visitors aged 18 or older (or
            the age of majority in their jurisdiction). Every page carries the standard Restricted To Adults (RTA)
            self-rating meta tag ({site.rtaLabel}) to cooperate with parental filters and SafeSearch systems.
          </p>

          <h2>No sexually explicit media hosted</h2>
          <p>
            Goonerboxd hosts text metadata, production credits, ratings, lists, and non-explicit film criticism only.
            We do not host, stream, embed, or link to sexually explicit videos, photographs, or audio recordings.
          </p>

          <h2>Zero tolerance for non-consensual or illegal works</h2>
          <ul>
            <li>Entries referencing minors, non-consensual intimate imagery (NCII), deepfakes, or unlawful material are strictly forbidden and removed immediately upon review.</li>
            <li>User-submitted synopses and reviews must stay non-explicit and focus on filmographic or critical commentary.</li>
            <li>Harassment, doxxing, or publishing private personal information about performers or crew is prohibited.</li>
          </ul>

          <h2>Reporting &amp; takedowns</h2>
          <p>
            Use the Report entry button on any film page to log a safety, NCII, metadata, or DMCA copyright concern
            directly into our moderation queue, or write directly to{' '}
            <a href={`mailto:${site.email}`}>{site.email}</a> with the relevant URL and details.
          </p>
        </div>
      </section>
    </>
  );
}
