export const site = {
  name: 'Goonerboxd',
  discreetName: 'Archive Index',
  domain: process.env.SITE_URL?.replace(/\/$/, '') || 'https://porn.juke.fr',
  tagline: 'A quiet watch diary and metadata catalog for adult cinema.',
  description:
    'Log, rate in half stars, review, and list adult feature films and studio releases with pseudonymous no-email accounts and zero hosted explicit media.',
  email: 'code@juke.fr',
  repoUrl: 'https://github.com/jukefr/goonerboxd',
  kofiUrl: 'https://ko-fi.com/cmoswipe',
  rtaLabel: 'RTA-5042-1996-1400-1577-RTA',
  nav: [
    { href: '/films', label: 'Films' },
    { href: '/lists', label: 'Lists' },
    { href: '/people', label: 'People' },
    { href: '/diary', label: 'Diary' },
    { href: '/submit', label: 'Submit' },
  ],
  footer: {
    browse: [
      { href: '/films', label: 'Catalog' },
      { href: '/lists', label: 'Curated lists' },
      { href: '/people', label: 'Performers & directors' },
      { href: '/diary', label: 'Community diary' },
      { href: '/submit', label: 'Submit a title' },
    ],
    info: [
      { href: '/about', label: 'About' },
      { href: '/privacy', label: 'Privacy & export' },
      { href: '/policy', label: '18+ & takedown policy' },
      { href: '/account', label: 'Account' },
    ],
  },
} as const;

export type Site = typeof site;
