import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="section">
      <div className="container stack-lg">
        <h1>Entry not found</h1>
        <p className="lead">
          That film, list, or archive path is not in the catalog.
        </p>
        <div className="hero-actions">
          <Link className="btn btn--primary" href="/films">
            Browse catalog
          </Link>
          <Link className="btn" href="/">
            Back home
          </Link>
        </div>
      </div>
    </section>
  );
}
