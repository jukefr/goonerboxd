import type { Metadata } from 'next';
import { site } from '@/site.config';

export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}): Metadata {
  const cleanPath = opts.path === '/' ? '/' : opts.path.replace(/\/$/, '');
  const canonical = `${site.domain}${cleanPath === '/' ? '/' : cleanPath}`;
  const ogImage = `${site.domain}/opengraph-image`;
  const description = opts.description.trim() || site.description;

  return {
    title: opts.title,
    description,
    alternates: {
      canonical,
      languages: {
        en: canonical,
        'x-default': canonical,
      },
    },
    robots: opts.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: opts.title,
      description,
      url: canonical,
      siteName: site.name,
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${site.name} catalog preview`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: opts.title,
      description,
      images: [ogImage],
    },
    other: {
      rating: 'adult',
      RATING: site.rtaLabel,
    },
  };
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'entry';
}

export function formatStars(halfStars: number | null | undefined): string {
  if (!halfStars || halfStars <= 0) return 'Unrated';
  const stars = halfStars / 2;
  return Number.isInteger(stars) ? `${stars}.0` : stars.toFixed(1);
}

export function formatAvgRating(avg: number | null | undefined): string {
  if (avg === null || avg === undefined || Number.isNaN(avg)) return 'No ratings';
  return avg.toFixed(2);
}

export function formatRuntime(minutes: number): string {
  if (!minutes || minutes <= 0) return 'Unknown length';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
