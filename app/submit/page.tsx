import { SubmitTitleForm } from '@/components/submit-title-form';
import { pageMetadata } from '@/lib/metadata';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Submit a title',
  description:
    'Contribute non-explicit filmographic metadata for legal, consenting adult features, anthologies, and studio releases.',
  path: '/submit',
});

export default async function SubmitPage() {
  const viewer = await getCurrentUser();

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>Submit a catalog entry</h1>
          <p className="lead">
            Add missing adult feature films, indie anthologies, or notable studio scenes using clean editorial metadata.
          </p>
        </div>
      </section>

      <section className="section--tight">
        <div className="container two-col">
          <SubmitTitleForm user={viewer} />

          <dl className="collector-sheet">
            <div className="collector-sheet__row">
              <dt>Eligible works</dt>
              <dd>Legal, consenting 18+ theatrical features, studio releases, anthologies, documentaries, and scenes.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Editorial tone</dt>
              <dd>Keep synopses factual and non-explicit, focused on premise, era, cinematography, and credits.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Zero media uploads</dt>
              <dd>Goonerboxd generates typographic archive plates automatically and accepts no image or video uploads.</dd>
            </div>
            <div className="collector-sheet__row">
              <dt>Zero tolerance</dt>
              <dd>Non-consensual, underage, or unlawful references are removed permanently upon report.</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
