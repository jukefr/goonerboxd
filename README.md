# Goonerboxd

A watch diary, half-star rating log, and reference catalog for adult cinema, inspired by Letterboxd. It runs on pseudonymous no-email accounts and stores only filmographic metadata, credits, lists, and written reviews with zero hosted explicit media.

[![Live](https://img.shields.io/badge/Live-porn.juke.fr-2EA44F?style=flat-square)](https://porn.juke.fr)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-AGPL--3.0-blue?style=flat-square)](https://github.com/jukefr/goonerboxd/blob/main/LICENSE)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-Support-FF5E5B?style=flat-square&logo=ko-fi&logoColor=white)](https://ko-fi.com/cmoswipe)

![Goonerboxd home page showing Darkroom print-black layout, banner headline, catalog tabs, and 35mm typographic film plates](./assets/preview.png)

## Run locally

Requires Bun 1.4+ (uses built-in `node:sqlite` with no external database server).

```bash
git clone https://github.com/jukefr/goonerboxd.git
cd goonerboxd
bun install
bun run dev
```

Open `http://127.0.0.1:3000`. On first boot, the app creates an empty `data/goonerboxd.db` with zero pre-filled dummy entries. Use `/submit` to import real film records live from Wikidata or add titles manually.

## What it does

- Logs dated screenings, rewatches, half-star ratings (0.5 to 5.0), likes, spoiler-curtained reviews, and watchlists against SQLite.
- Keeps accounts pseudonymous with handle and salted scrypt passphrase sign-up, zero email collection, private profile locks, and a Shift+D Discreet Mode toggle.
- Hosts zero explicit imagery or video, rendering uniform typographic 35mm archive plates alongside 10-bucket rating histograms and RTA self-rating metadata.
- Imports real film metadata on demand from Wikidata (no API key required) and supports manual submissions, ranked or unranked lists, anti-NCII and DMCA reporting, and one-click JSON or CSV export plus permanent account deletion.

## Verification

```bash
bun run verify                              # typecheck, copy-lint, unit tests, build, smoke, Playwright + axe-core
bun run audit https://porn.juke.fr          # post-deploy sitemap, axe-core, security headers, and Lighthouse audit
```

## Docs

- [Architecture and data model](./docs/architecture.md)
- [VPS deployment and operations](./docs/deployment.md)
- [Market research and unit economics](./docs/market-research.md)
- [Design system](./DESIGN.md)

## License

Licensed under GNU AGPL v3.0 or later (`AGPL-3.0-or-later`). See [LICENSE](./LICENSE) for the full text.
