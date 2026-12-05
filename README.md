# Goonerboxd

Letterboxd for the incognito tab. A watch log, half-star rating site, and metadata catalog for scenes, creator drops, and full features, built on zero-email burner accounts with Boss Key mode and zero hosted explicit media.

[![Live](https://img.shields.io/badge/Live-porn.juke.fr-2EA44F?style=flat-square)](https://porn.juke.fr)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-AGPL--3.0-blue?style=flat-square)](https://github.com/jukefr/goonerboxd/blob/main/LICENSE)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-Support-FF5E5B?style=flat-square&logo=ko-fi&logoColor=white)](https://ko-fi.com/cmoswipe)

![Goonerboxd home page showing Darkroom print-black layout, banner headline, and zero-seed empty stash ready for Wikidata imports or manual drops](./assets/preview.png)

## Run locally

Requires Bun 1.4+ (uses built-in `node:sqlite` with no external database server).

```bash
git clone https://github.com/jukefr/goonerboxd.git
cd goonerboxd
bun install
bun run dev
```

Open `http://127.0.0.1:3000`. On first boot, the app creates an empty `data/goonerboxd.db` with zero pre-filled dummy entries. Paste any Pornhub, XVideos, xHamster, SpankBang, Eporner, RedTube, ManyVids, or creator URL on the home page or `/submit` to deduplicate by canonical video ID, autofill metadata, and log it.

## What it does

- Logs dated screenings, rewatches, half-star ratings (0.5 to 5.0), likes, spoiler-curtained reviews, and watchlists against SQLite.
- Keeps accounts pseudonymous with handle and salted scrypt passphrase sign-up, zero email collection, private profile locks, and a Shift+D Discreet Mode toggle.
- Hosts zero explicit imagery or video, rendering uniform typographic 35mm archive plates alongside 10-bucket rating histograms and RTA self-rating metadata.
- Normalizes and deduplicates online links across Pornhub, XVideos, XNXX, xHamster, SpankBang, Eporner, RedTube, YouPorn, ManyVids, Clips4Sale, and generic HTTPS creator URLs by canonical video ID, with SSRF-safe metadata autofill and optional Wikidata lookup for movies.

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
