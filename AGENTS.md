# AGENTS.md

Bun + Next 16 + `node:sqlite` (Darkroom CSS tokens in `app/tokens.css`, `app/base.css`, `app/globals.css`; no Tailwind/Bulma).

## Commands
- Dev (`127.0.0.1:3000`) / unit: `bun run dev` / `bun test ./lib`
- Checks / smoke / E2E: `bun run typecheck && bun run copy-lint` / `bun run smoke` / `bun run test:e2e`
- Full local gate / live audit: `bun run verify` / `bun run audit https://porn.juke.fr`

## Guardrails
- Keep catalog strictly metadata-only: zero explicit image or video uploads, hotlinks, or explicit prose.
- Never require email addresses or add analytics/ad scripts; keep RTA meta tags and report/takedown routes intact.
- Keep `lib/cookies.ts` free of `next/headers` imports so client components stay clean under Turbopack.
- Live SQLite DB lives in `APP_DATA_DIR/goonerboxd.db` (`data/` locally, `/srv/goonerboxd/shared/` in prod); ship idempotent migrations only.
- Use `ALLOW_INSECURE_COOKIES=1` only in local HTTP smoke/E2E runs, never in production.
- No GitHub Actions or hosted CI; run `bun run verify` before deploy and `bun run audit https://porn.juke.fr` after deploy.
