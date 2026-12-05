# VPS deployment and operations

Goonerboxd deploys to a single Linux VPS running Bun, systemd, and Caddy.

## Server layout

```text
/srv/goonerboxd/
  releases/<timestamp>/    # synced source, node_modules, and .next build
  current -> releases/...  # atomic symlink switched on deploy
  shared/
    goonerboxd.db         # live SQLite database (WAL mode, preserved across deploys)
    .env                   # optional production env overrides (chmod 600)
```

## First-time server setup

1. Copy [deploy/goonerboxd.service.example](../deploy/goonerboxd.service.example) to `/etc/systemd/system/goonerboxd.service`, set the server user and `ExecStart` path to `bun`, then run `sudo systemctl daemon-reload && sudo systemctl enable goonerboxd`.
2. Copy [deploy/Caddyfile.example](../deploy/Caddyfile.example) to `/etc/caddy/conf.d/goonerboxd.caddy` and run `sudo systemctl reload caddy`.
3. Create `/srv/goonerboxd/shared/.env` (`chmod 600`) using [.env.example](../.env.example).

## Deploying a release

Because local workstations may be `x86_64` while the VPS may be `aarch64`, `scripts/deploy.sh` transfers source via `rsync` and runs `bun install --frozen-lockfile` and `bun run build` on the target host.

```bash
bun run verify
export DEPLOY_HOST=deploy@203.0.113.10
DRY_RUN=1 ./scripts/deploy.sh
./scripts/deploy.sh
```

The deploy script polls `http://127.0.0.1:3400/api/health` after restarting `goonerboxd.service`. If the health check fails within 30 seconds, it automatically rolls the `current` symlink back to the previous release.

## Post-deploy live audit

After every deploy, run the live audit gate against production:

```bash
bun run audit https://porn.juke.fr
```

This checks every URL in `/sitemap.xml` with `axe-core` at mobile and desktop viewports, validates canonicals, `hreflang`, single `<h1>`, `og:image`, security headers, HTTP-to-HTTPS redirect, 404 responses, and Lighthouse Accessibility and SEO scores.

## Backups and rollback

Back up SQLite safely using the SQLite online backup command or `.backup` rather than copying raw WAL files while active:

```bash
sqlite3 /srv/goonerboxd/shared/goonerboxd.db ".backup '/srv/goonerboxd/shared/backup.db'"
```

To roll back manually to one of the last 5 kept releases:

```bash
ssh "$DEPLOY_HOST" 'ls -1dt /srv/goonerboxd/releases/* | head -5'
ssh "$DEPLOY_HOST" 'ln -sfn /srv/goonerboxd/releases/<timestamp> /srv/goonerboxd/current && sudo systemctl restart goonerboxd'
```
