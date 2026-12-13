#!/usr/bin/env bash
set -euo pipefail

# Deploy LearnDutch to a server and restart the user service.
#
#   ./deploy.sh                  full deploy (provision + sync + build + restart)
#   SKIP_PROVISION=1 ./deploy.sh app-only redeploy
#
# Requires SSH access to $HOST as $APP_USER and root.
#
# Environment:
#   HOST        SSH host name (default: learndutch)
#   APP_USER    account that runs the app (default: learndutch)
#   APP_DIR     install directory (default: /home/$APP_USER/learndutch)
#   APP_DOMAIN  public hostname (default: learndutch.localhost)

HOST="${HOST:-learndutch}"
APP_USER="${APP_USER:-learndutch}"
APP_DIR="${APP_DIR:-/home/${APP_USER}/learndutch}"
APP_DOMAIN="${APP_DOMAIN:-learndutch.localhost}"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET="${APP_USER}@${HOST}"
ROOT_TARGET="root@${HOST}"

if [ ! -f "$REPO_DIR/.env.local" ]; then
  echo "error: $REPO_DIR/.env.local is missing (it holds the LLM credentials)" >&2
  exit 1
fi

if [ "${SKIP_PROVISION:-0}" != "1" ]; then
  HOST="$HOST" APP_USER="$APP_USER" APP_DOMAIN="$APP_DOMAIN" "$REPO_DIR/deploy/setup-server.sh"
fi

echo "==> Syncing app to ${TARGET}:${APP_DIR}"
rsync -az --delete \
  --exclude '.git' \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude '*.tsbuildinfo' \
  --exclude 'next-env.d.ts' \
  --exclude '.env.local-*' \
  --exclude '.data' \
  --exclude 'public/sw.js' \
  --exclude 'public/sw.js.map' \
  "$REPO_DIR/" "$TARGET:$APP_DIR/"

ssh "$TARGET" "chmod 600 '$APP_DIR/.env.local'"

echo "==> Installing user service"
ssh "$TARGET" 'mkdir -p "$HOME/.config/systemd/user"'
ssh "$TARGET" 'cat > "$HOME/.config/systemd/user/learndutch.service"' < "$REPO_DIR/deploy/learndutch.service"

echo "==> Installing dependencies and building"
ssh "$TARGET" "cd '$APP_DIR' && npm ci && NODE_OPTIONS=--max-old-space-size=768 npm run build"

echo "==> Restarting learndutch user service"
ssh "$TARGET" 'systemctl --user daemon-reload && systemctl --user enable learndutch && systemctl --user restart learndutch'

echo "==> Health check"
ssh "$TARGET" 'for i in $(seq 1 30); do curl -fsS http://127.0.0.1:3000/login >/dev/null 2>&1 && break; sleep 1; done; curl -fsS -o /dev/null -w "app: HTTP %{http_code}\n" http://127.0.0.1:3000/login; curl -fsS -o /dev/null -w "manifest: HTTP %{http_code}\n" http://127.0.0.1:3000/manifest.webmanifest; curl -fsS -o /dev/null -w "service worker: HTTP %{http_code}\n" http://127.0.0.1:3000/sw.js'

echo "==> Done: https://${APP_DOMAIN}"
echo "    Internal CA certificate: https://${APP_DOMAIN}/caddy-root.crt"
