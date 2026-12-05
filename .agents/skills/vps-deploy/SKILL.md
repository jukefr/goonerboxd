---
name: vps-deploy
description: Deploy Goonerboxd to porn.juke.fr via scripts/deploy.sh, manage live SQLite migrations in lib/db.ts, and run the mandatory post-deploy live audit gate. Use when releasing to the VPS, editing systemd/Caddy configs, or inspecting live production state.
---

# Goonerboxd VPS Deploy and SQLite Ops

Goonerboxd runs as a single Next.js 16 + `node:sqlite` process behind systemd (`goonerboxd.service` on `127.0.0.1:3400`) and Caddy (`porn.juke.fr`).

## Architecture Rules
- Production SQLite lives at `/srv/goonerboxd/shared/goonerboxd.db` via `APP_DATA_DIR=/srv/goonerboxd/shared`.
- Never overwrite or wipe `shared/goonerboxd.db` on release; add idempotent `runOnce(...)` migrations in [lib/db.ts](../../../lib/db.ts).
- Target VPS is `aarch64`, so [scripts/deploy.sh](../../../scripts/deploy.sh) ships source and runs `bun install --frozen-lockfile` + `bun run build` on the server.

## Release Workflow
```bash
bun run verify
export DEPLOY_HOST=<ssh-host>
DRY_RUN=1 ./scripts/deploy.sh
./scripts/deploy.sh
bun run audit https://porn.juke.fr
```

## Rollback and Logs
- Health check: `curl -fsS https://porn.juke.fr/api/health`
- Logs: `ssh "$DEPLOY_HOST" 'sudo journalctl -u goonerboxd -n 60 --no-pager'`
- Rollback (keeps 5 releases, auto-rolls back on failed health check):
  ```bash
  ssh "$DEPLOY_HOST" 'ls -1dt /srv/goonerboxd/releases/* | head -5'
  ssh "$DEPLOY_HOST" 'ln -sfn /srv/goonerboxd/releases/<release> /srv/goonerboxd/current && sudo systemctl restart goonerboxd'
  ```

## Verification
- `bun run verify` exits `0` locally before deploy.
- `bun run audit https://porn.juke.fr` exits `0` after deploy with Accessibility `100`, SEO `100`, and zero axe violations.
