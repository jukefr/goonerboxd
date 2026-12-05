'use client';

import { StarIcon } from '@/components/icons';
import { formatStars } from '@/lib/metadata';

export function RatingStars({ halfStars, showLabel = true }: { halfStars: number | null; showLabel?: boolean }) {
  if (!halfStars || halfStars <= 0) {
    return <span className="muted">Unrated</span>;
  }
  const stars = halfStars / 2;
  return (
    <span className="stars-inline" aria-label={`${formatStars(halfStars)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        if (stars >= i) return <StarIcon key={i} filled />;
        if (stars >= i - 0.5) return <StarIcon key={i} half />;
        return <StarIcon key={i} filled={false} />;
      })}
      {showLabel && <span className="stars-inline__num">{formatStars(halfStars)}</span>}
    </span>
  );
}

export function RatingPicker({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (next: number | null) => void;
}) {
  return (
    <fieldset className="rating-picker">
      <legend>Rating (half-star scale, optional)</legend>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((step) => {
        const selected = value === step;
        return (
          <button
            key={step}
            type="button"
            className={`rating-step${selected ? ' rating-step--selected' : ''}`}
            aria-pressed={selected}
            onClick={() => onChange(selected ? null : step)}
          >
            {(step / 2).toFixed(1)}
          </button>
        );
      })}
      {value !== null && (
        <button type="button" className="btn btn--quiet" onClick={() => onChange(null)}>
          Clear
        </button>
      )}
    </fieldset>
  );
}
