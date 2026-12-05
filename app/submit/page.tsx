import { SubmitTitleForm } from '@/components/submit-title-form';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Drop a link',
  description:
    'Paste a Pornhub, XVideos, xHamster, SpankBang, or creator URL to deduplicate by video ID, autofill metadata, and add it to Goonerboxd.',
  path: '/submit',
});

export default async function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const initialUrl = typeof sp.url === 'string' ? sp.url : '';
  const viewer = await getCurrentUser();

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>Drop a link</h1>
          <p className="lead">
            Paste a URL from Pornhub, XVideos, xHamster, SpankBang, ManyVids, or any creator site. Duplicates get caught
            automatically by video ID.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container two-col">
          <SubmitTitleForm user={viewer} initialUrl={initialUrl} />

          <dl className="collector-sheet">
            <div className="collector-sheet__row">
              <dt>Supported sites</dt>
              <dd>
                Built-in video ID dedup for Pornhub, XVideos, XNXX, xHamster, SpankBang, Eporner, RedTube, YouPorn,
                ManyVids, and Clips4Sale, plus canonical URL matching for every other HTTPS link.
              </dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Why link it</dt>
              <dd>
                Mobile URLs, language subdomains (fr., m., www.), and tracking parameters resolve to one entry so
                everybody rates the same video instead of splitting reviews across duplicates.
              </dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Zero media hosted</dt>
              <dd>Goonerboxd never downloads, embeds, or proxies thumbnails or video files. Links and text only.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Hard red lines</dt>
              <dd>Non-consensual, deepfake, underage, or unlawful links get deleted immediately on report.</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
