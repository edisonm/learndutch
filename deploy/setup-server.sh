#!/usr/bin/env bash
set -euo pipefail

# One-time (idempotent) provisioning of a server for LearnDutch.
# Run from the repo root: ./deploy/setup-server.sh
#
# Override with environment variables:
#   HOST=my-server APP_USER=myuser APP_DOMAIN=learn.example.com ./deploy/setup-server.sh

HOST="${HOST:-learndutch}"
APP_USER="${APP_USER:-learndutch}"
APP_DOMAIN="${APP_DOMAIN:-learndutch.localhost}"
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_TARGET="root@${HOST}"

if [[ ! "$APP_DOMAIN" =~ ^[A-Za-z0-9.-]+$ ]]; then
  echo "error: APP_DOMAIN must be a hostname, got: $APP_DOMAIN" >&2
  exit 1
fi

echo "==> Installing packages on ${HOST}"
ssh "$ROOT_TARGET" 'export DEBIAN_FRONTEND=noninteractive; apt-get update -qq; apt-get install -y -qq nodejs npm rsync caddy curl'

echo "==> Enabling linger for ${APP_USER}"
ssh "$ROOT_TARGET" "loginctl enable-linger '${APP_USER}'"

echo "==> Installing Caddyfile for ${APP_DOMAIN}"
# Render the domain here: the Caddy service does not read APP_DOMAIN from the
# deploy shell's environment, so a literal {$APP_DOMAIN} would fall back to the
# default hostname.
sed "s|{\$APP_DOMAIN:[^}]*}|${APP_DOMAIN}|g" "$DIR/Caddyfile" \
  | ssh "$ROOT_TARGET" "cat > /etc/caddy/Caddyfile && chmod 644 /etc/caddy/Caddyfile"

echo "==> Enabling and restarting Caddy"
ssh "$ROOT_TARGET" 'caddy validate --config /etc/caddy/Caddyfile && systemctl enable caddy && systemctl reload-or-restart caddy'
