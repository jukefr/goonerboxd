import type { Metadata, Viewport } from 'next';
import { Barlow, Sofia_Sans_Extra_Condensed } from 'next/font/google';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';

import { AgeNoticeBar } from '@/components/age-notice-bar';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { AGE_COOKIE, DISCREET_COOKIE } from '@/lib/cookies';
import { getCurrentUser } from '@/lib/session';
import { site } from '@/site.config';
import './globals.css';

const sofia = Sofia_Sans_Extra_Condensed({
  subsets: ['latin'],
  weight: ['200', '400'],
  variable: '--font-sofia',
  display: 'swap',
});

const barlow = Barlow({
  subsets: ['latin'],
  weight: ['300', '400'],
  variable: '--font-barlow',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(site.domain),
  title: {
    default: `${site.name}: Adult Cinema Watch Diary and Catalog`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  other: {
    rating: 'adult',
    RATING: site.rtaLabel,
  },
};

export const viewport: Viewport = {
  themeColor: '#161412',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [user, cookieStore] = await Promise.all([getCurrentUser(), cookies()]);
  const initialDiscreet = cookieStore.get(DISCREET_COOKIE)?.value === '1';
  const initialAgeConfirmed = cookieStore.get(AGE_COOKIE)?.value === '1';

  return (
    <html
      lang="en"
      className={`${sofia.variable} ${barlow.variable}`}
      data-discreet={initialDiscreet ? '1' : '0'}
    >
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <AgeNoticeBar initialConfirmed={initialAgeConfirmed} />
        <SiteHeader user={user} initialDiscreet={initialDiscreet} />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
