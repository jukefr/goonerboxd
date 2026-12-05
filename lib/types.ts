export type TitleFormat = 'feature' | 'scene' | 'anthology' | 'indie' | 'documentary';

export type PersonRole = 'performer' | 'director';

export interface TitleRecord {
  id: string;
  slug: string;
  title: string;
  year: number;
  format: TitleFormat;
  runtimeMin: number;
  studio: string;
  director: string;
  country: string;
  language: string;
  synopsis: string;
  awards: string;
  catalogCode: string;
  sourceUrl: string;
  sourceHost: string;
  canonicalKey: string;
  tags: string[];
  performers: string[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TitleWithStats extends TitleRecord {
  avgRating: number | null;
  ratingCount: number;
  logCount: number;
  likeCount: number;
  watchlistCount: number;
}

export interface RatingBucket {
  halfStars: number; // 1..10 (0.5..5.0)
  stars: number; // 0.5..5.0
  count: number;
}

export interface PersonRecord {
  id: string;
  slug: string;
  name: string;
  primaryRole: PersonRole;
  era: string;
  bio: string;
}

export interface PersonSummary extends PersonRecord {
  creditCount: number;
  avgRating: number | null;
}

export interface UserPublic {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  isPrivate: boolean;
  favorites: string[];
  createdAt: string;
}

export interface LogRecord {
  id: string;
  userId: string;
  userHandle: string;
  userDisplayName: string;
  titleId: string;
  titleSlug: string;
  titleName: string;
  titleYear: number;
  titleStudio: string;
  titleFormat: TitleFormat;
  titleCatalogCode: string;
  watchedOn: string | null;
  rating: number | null; // 1..10 half-star integer
  liked: boolean;
  rewatch: boolean;
  reviewText: string;
  hasSpoilers: boolean;
  tags: string[];
  likeCount: number;
  viewerLiked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ListSummary {
  id: string;
  slug: string;
  userId: string;
  userHandle: string;
  userDisplayName: string;
  title: string;
  description: string;
  isRanked: boolean;
  isPublic: boolean;
  itemCount: number;
  previewTitles: Array<{
    id: string;
    slug: string;
    title: string;
    year: number;
    catalogCode: string;
    studio: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ListDetail extends ListSummary {
  items: Array<{
    position: number;
    note: string;
    title: TitleWithStats;
  }>;
}

export interface CatalogStats {
  titles: number;
  people: number;
  logs: number;
  reviews: number;
  lists: number;
  members: number;
}

export type ReportReason = 'ncii' | 'illegal' | 'dmca' | 'spam' | 'metadata';
export type ReportTargetType = 'title' | 'review' | 'list';
