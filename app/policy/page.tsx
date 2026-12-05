import { pageMetadata } from '@/lib/metadata';
import { site } from '@/site.config';

export const metadata = pageMetadata({
  title: '18+ & takedown rules',
  description: 'Adults-only rules, zero explicit media hosting policy, anti-NCII zero-tolerance stance, and DMCA takedowns.',
  path: '/policy',
});

export default function PolicyPage() {
  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>18+ &amp; takedown rules</h1>
          <p className="lead">
            Adults-only metadata, zero hosted explicit media, and zero tolerance for non-consensual content.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container prose">
          <h2>18+ only</h2>
          <p>
            Goonerboxd indexes and rates adult media and is strictly for visitors aged 18 or older (or the age of
            majority where you live). Every page includes the standard Restricted To Adults (RTA) self-rating meta tag
            ({site.rtaLabel}) for parental controls and SafeSearch.
          </p>

          <h2>Zero explicit media hosted</h2>
          <p>
            Goonerboxd stores reference links, titles, credits, ratings, lists, and SFW written takes only. We never
            host, upload, proxy, or embed explicit videos, thumbnails, or images. External URLs exist strictly for
            identification and deduplication and remain subject to immediate removal on report.
          </p>

          <h2>Hard red lines</h2>
          <ul>
            <li>Anything involving minors, non-consensual intimate imagery (NCII), deepfakes, or illegal material is strictly banned and deleted immediately on report.</li>
            <li>Keep synopses and reviews non-explicit, focused on premise, vibe, studio, or commentary.</li>
            <li>Doxxing, harassment, or leaking private personal info about creators or crew is an instant removal.</li>
          </ul>

          <h2>Reporting &amp; takedowns</h2>
          <p>
            Use the Report entry button on any title page to log an NCII, illegal-content, metadata, or DMCA report
            directly into our queue, or email <a href={`mailto:${site.email}`}>{site.email}</a> with the URL and
            details.
          </p>
        </div>
      </section>
    </>
  );
}
