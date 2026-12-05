import type { MetadataRoute } from 'next';
import { listCuratedLists, listPeople, listTitles } from '@/lib/db';
import { site } from '@/site.config';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticPaths = ['/', '/films', '/lists', '/people', '/diary', '/submit', '/about', '/privacy', '/policy'];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${site.domain}${p === '/' ? '/' : p}`,
    lastModified: now,
    changeFrequency: p === '/' || p === '/films' || p === '/diary' ? 'daily' : 'weekly',
    priority: p === '/' ? 1 : 0.8,
  }));

  for (const t of listTitles({ limit: 100 })) {
    entries.push({
      url: `${site.domain}/films/${t.slug}`,
      lastModified: new Date(t.updatedAt),
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }

  for (const lst of listCuratedLists({ limit: 50 })) {
    entries.push({
      url: `${site.domain}/lists/${lst.slug}`,
      lastModified: new Date(lst.updatedAt),
      changeFrequency: 'weekly',
      priority: 0.6,
    });
  }

  for (const p of listPeople().slice(0, 20)) {
    entries.push({
      url: `${site.domain}/people/${p.slug}`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    });
  }

  return entries;
}
