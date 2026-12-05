import Link from 'next/link';
import { formatAvgRating, formatRuntime } from '@/lib/metadata';
import type { TitleWithStats } from '@/lib/types';

export function FilmPlate({ title, rank }: { title: TitleWithStats; rank?: number }) {
  return (
    <Link className="plate-card" href={`/films/${title.slug}`}>
      <div className="plate-card__frame">
        <div className="plate-card__top">
          <span className="num">{rank ? `#${String(rank).padStart(2, '0')}` : title.catalogCode}</span>
          <span className="num">{title.year}</span>
        </div>

        <div className="plate-card__body">
          <p className="plate-card__title">{title.title}</p>
          <p className="plate-card__credit">{title.director || title.format}</p>
        </div>

        <div className="plate-card__meta">
          <span>{title.format}</span>
          <span className="num">{formatRuntime(title.runtimeMin)}</span>
        </div>
      </div>

      <div className="plate-card__foot">
        <span className="plate-card__studio">{title.studio || title.format}</span>
        <span className="plate-card__score num">
          {title.avgRating !== null ? `${formatAvgRating(title.avgRating)} / 5` : 'Unrated'}
        </span>
      </div>
    </Link>
  );
}
