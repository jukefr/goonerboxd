export const site = {
  name: 'Goonerboxd',
  discreetName: 'Q4 Budget Sheet',
  domain: process.env.SITE_URL?.replace(/\/$/, '') || 'https://porn.juke.fr',
  tagline: 'Letterboxd for the incognito tab. Half-star ratings, honest takes, and private watchlists.',
  description:
    'Log scenes, creator drops, and full features with half-star ratings, burner no-email accounts, Boss Key mode, and zero hosted videos.',
  email: 'code@juke.fr',
  repoUrl: 'https://github.com/jukefr/goonerboxd',
  kofiUrl: 'https://ko-fi.com/cmoswipe',
  rtaLabel: 'RTA-5042-1996-1400-1577-RTA',
  nav: [
    { href: '/films', label: 'Stash' },
    { href: '/lists', label: 'Lists' },
    { href: '/people', label: 'Creators' },
    { href: '/diary', label: 'Logbook' },
    { href: '/submit', label: 'Drop a title' },
  ],
  footer: {
    browse: [
      { href: '/films', label: 'The stash' },
      { href: '/lists', label: 'Lists & canons' },
      { href: '/people', label: 'Creators & directors' },
      { href: '/diary', label: 'Community logbook' },
      { href: '/submit', label: 'Drop a title' },
    ],
    info: [
      { href: '/about', label: 'What is this' },
      { href: '/privacy', label: 'Privacy & export' },
      { href: '/policy', label: '18+ & takedown rules' },
      { href: '/account', label: 'Burner account' },
    ],
  },
} as const;

export type Site = typeof site;
