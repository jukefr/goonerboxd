import Link from 'next/link';
import { formatAvgRating, formatRuntime } from '@/lib/metadata';
import type { TitleWithStats } from '@/lib/types';

const FORMAT_LABELS: Record<string, string> = {
  scene: 'clip / video',
  indie: 'creator drop',
  feature: 'full feature',
  anthology: 'compilation',
  documentary: 'behind the scenes',
};

export function FilmPlate({ title, rank }: { title: TitleWithStats; rank?: number }) {
  return (
    <Link className="plate-card" href={`/films/${title.slug}`}>
      <div className="plate-card__frame">
        <div className="plate-card__top">
          <span className="num">{rank ? `#${String(rank).padStart(2, '0')}` : title.sourceHost || title.catalogCode}</span>
          <span className="num">{title.year}</span>
        </div>

        <div className="plate-card__body">
          <p className={`plate-card__title${title.title.length > 52 ? ' plate-card__title--long' : ''}`}>
            {title.title}
          </p>
          <p className="plate-card__credit">{title.director || title.performers[0] || title.studio || FORMAT_LABELS[title.format]}</p>
        </div>

        <div className="plate-card__meta">
          <span>{FORMAT_LABELS[title.format] ?? title.format}</span>
          <span className="num">{title.runtimeMin > 0 ? formatRuntime(title.runtimeMin) : title.catalogCode}</span>
        </div>
      </div>

      <div className="plate-card__foot">
        <span className="plate-card__studio">{title.sourceHost || title.studio || FORMAT_LABELS[title.format]}</span>
        <span className="plate-card__score num">
          {title.avgRating !== null ? `${formatAvgRating(title.avgRating)} / 5` : 'Unrated'}
        </span>
      </div>
    </Link>
  );
}
