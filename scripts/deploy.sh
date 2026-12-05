#!/usr/bin/env bash
# Deploy Goonerboxd to a Linux VPS over SSH.
#
# Ships source and builds directly on the target host so native dependencies
# and Turbopack artifacts match the server CPU architecture (e.g. aarch64).
# Live SQLite data stays in $DEPLOY_PATH/shared/goonerboxd.db across releases.
#
# Required env:
#   DEPLOY_HOST   deploy@203.0.113.10 (or SSH config alias)
#
# Optional:
#   DEPLOY_PATH   /srv/goonerboxd
#   SERVICE_NAME  goonerboxd
#   PORT          3400
#   HEALTH_URL    http://127.0.0.1:3400/api/health
#   KEEP_RELEASES 5
#   DRY_RUN       1 to print what would happen without touching the server
#   SSH_OPTS      extra ssh flags

set -euo pipefail

: "${DEPLOY_HOST:?set DEPLOY_HOST, e.g. deploy@203.0.113.10}"

DEPLOY_PATH="${DEPLOY_PATH:-/srv/goonerboxd}"
SERVICE_NAME="${SERVICE_NAME:-goonerboxd}"
PORT="${PORT:-3400}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:${PORT}/api/health}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
SSH_OPTS="${SSH_OPTS:--o BatchMode=yes -o ConnectTimeout=10}"
DRY_RUN="${DRY_RUN:-0}"

cd "$(dirname "$0")/.."

release="$(date -u +%Y-%m-%dT%H-%M-%S)"
remote_release="$DEPLOY_PATH/releases/$release"
remote() { ssh $SSH_OPTS "$DEPLOY_HOST" "$@"; }

echo "==> release $release"

if [[ "$DRY_RUN" == "1" ]]; then
  echo "dry run: would sync source to $DEPLOY_HOST:$remote_release,"
  echo "install dependencies and build remotely, preserve $DEPLOY_PATH/shared/goonerboxd.db,"
  echo "switch $DEPLOY_PATH/current and restart $SERVICE_NAME"
  exit 0
fi

echo "==> preparing remote directory"
remote "mkdir -p '$remote_release' '$DEPLOY_PATH/shared'"

echo "==> uploading source"
rsync -az --delete \
  --exclude '.git' \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude 'data' \
  --exclude '.e2e-data' \
  --exclude 'test-results' \
  --exclude 'playwright-report' \
  --exclude '.playwright' \
  --exclude '.hallmark' \
  --exclude '.env' \
  --exclude '*.tsbuildinfo' \
  ./ "$DEPLOY_HOST:$remote_release/"

echo "==> installing dependencies on target"
remote "cd '$remote_release' && export PATH=\"\$HOME/.bun/bin:\$PATH\" && bun install --frozen-lockfile"

echo "==> building Next.js on target"
remote "cd '$remote_release' && export PATH=\"\$HOME/.bun/bin:\$PATH\" && NODE_ENV=production APP_DATA_DIR='$DEPLOY_PATH/shared' bun run build"

previous="$(remote "readlink -f '$DEPLOY_PATH/current' 2>/dev/null || true")"
if [[ "$previous" == "$DEPLOY_PATH/current" ]]; then
  previous=""
fi

echo "==> switching current symlink and restarting $SERVICE_NAME"
remote "ln -sfn '$remote_release' '$DEPLOY_PATH/current' && sudo systemctl restart '$SERVICE_NAME'"

echo "==> waiting for $HEALTH_URL"
healthy=0
for _ in $(seq 1 30); do
  if remote "curl -fsS -o /dev/null --max-time 3 '$HEALTH_URL'"; then
    healthy=1
    break
  fi
  sleep 1
done

if [[ "$healthy" != "1" ]]; then
  echo "!! health check failed" >&2
  remote "sudo journalctl -u '$SERVICE_NAME' -n 40 --no-pager" >&2 || true

  if [[ -n "$previous" && "$previous" != "$remote_release" ]]; then
    echo "==> rolling back to $previous" >&2
    remote "ln -sfn '$previous' '$DEPLOY_PATH/current' && sudo systemctl restart '$SERVICE_NAME'" || true
  fi
  exit 1
fi

echo "==> pruning old releases (keeping $KEEP_RELEASES)"
remote "ls -1dt '$DEPLOY_PATH/releases'/* 2>/dev/null | tail -n +$((KEEP_RELEASES + 1)) | xargs -r rm -rf"

echo "==> live: $HEALTH_URL (release $release)"
