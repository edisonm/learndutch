# Deploying LearnDutch

This is a minimal self-hosting example. Adapt it to your own infrastructure.

The app runs as a **systemd user service** on port `127.0.0.1:3000`. **Caddy**
runs as a system service, terminates TLS and proxies to the app:

```
browser ──https──> Caddy :443 ──http──> Next.js 127.0.0.1:3000
```

## First-time setup

The scripts default to an SSH host named `learndutch` and an app account named
`learndutch`. Override them with environment variables:

```bash
HOST=learndutch.mera.intra APP_USER=learndutch APP_DOMAIN=learndutch.mera.intra ./deploy.sh
```

`HOST` must be reachable over SSH; it can be a hostname or an alias from
`~/.ssh/config`. `APP_DOMAIN` is the hostname Caddy serves. It is rendered into
the Caddyfile by `setup-server.sh`, because the Caddy service does not inherit
this shell's environment.

For a private network, Caddy's internal CA is used. The root certificate is
served at `https://<app-domain>/caddy-root.crt` so devices can install it. For
a public deployment, replace `tls internal` in the Caddyfile with your normal
certificate setup and remove the `/caddy-root.crt` handlers.

```bash
./deploy/setup-server.sh   # packages, linger, Caddyfile, Caddy service
./deploy.sh                # sync, build, enable + start the user service
```

`deploy.sh` also calls `setup-server.sh`, so a single `./deploy.sh` is enough.
Re-run `setup-server.sh` on its own when only the Caddy config changed:

```bash
HOST=learndutch.mera.intra APP_DOMAIN=learndutch.mera.intra ./deploy/setup-server.sh
```

## Redeploying after code changes

```bash
./deploy.sh
```

To skip the apt/Caddy provisioning step:

```bash
SKIP_PROVISION=1 ./deploy.sh
```

The working tree is synced with `rsync --delete` (excluding `.git`,
`node_modules`, `.next`, `*.tsbuildinfo`, `next-env.d.ts`, `.data` and
`.env.local-*`). `.env.local` is copied from the local repo and given mode
`600` on the server.

## Progress sync

Progress is kept in IndexedDB in the browser and mirrored to the server as a
JSON snapshot, so logging in from another device restores the same data.

- The snapshot lives in `.data/state-<id>.json` inside the app directory, one
  file per account (keyed by the account's internal id, not its username, so
  renames and unicode usernames cannot collide). The directory is created on
  first write.
- Override the location with `DATA_DIR` (an absolute path outside the synced
  tree is a good idea if you ever remove the rsync exclusion).
- `deploy.sh` excludes `.data` from `rsync --delete`, so deploys never wipe it.
  Back that directory up along with the app.
- The client merges per row (cards by `lastReviewed`, progress by
  `completedAt`, activity by count, generated content and history by id) and
  retries on conflicts. It syncs after each activity, on window focus, and via
  the button on `/backup`.
- Custom lists are part of the same snapshot, so they follow the account
  across devices.
- Each account gets its own IndexedDB (`learndutch-<id>`) and its own
  namespaced `localStorage` keys, so two people sharing a device never see or
  sync each other's progress. The legacy `learndutch` database from before
  accounts existed can be imported explicitly from `/backup`.

## Installable app (PWA)

The app ships a web app manifest and a Serwist service worker, so it can be
installed to a phone or desktop home screen and opened without a browser UI.

- `npm run build` runs `next build` and then `serwist build`. The generated
  worker is `public/sw.js`; it is gitignored and rebuilt on every deploy.
- The worker precaches every prerendered route except `/login`, plus the
  `/offline` fallback. `/api/*` is always network-only, so progress sync and AI
  generation are never served from a stale cache.
- `src/proxy.ts` leaves `/sw.js`, `/manifest.webmanifest`, `/icons/*`,
  `/apple-icon.png` and `/offline` public; without those exceptions the auth
  proxy would redirect the PWA assets to `/login`.
- Install from Chrome/Edge via the install icon, or on iOS via Share → Add to
  Home Screen. The TLS certificate must be trusted first, otherwise the origin
  is not a secure context and the service worker cannot register.
- Offline, the app shell and IndexedDB progress still work. AI generation,
  chat replies, speech recognition and server sync need the server to be
  reachable.

## Authentication

The app has its own login form, so password managers can autofill it. The
session is a signed, HttpOnly cookie valid for 7 days.

Set these in the local `.env.local`:

```bash
AUTH_MODE=local
AUTH_SECRET=$(openssl rand -base64 32)
AUTH_USER=admin
AUTH_PASSWORD_HASH=$(node deploy/hash-password.mjs '<password>')
```

- On a fresh install the first start seeds an admin account from `AUTH_USER`
  and `AUTH_PASSWORD_HASH` into `$DATA_DIR/users.json`. After that, manage
  accounts with the CLI and the env pair is only a break-glass login.
- `AUTH_PASSWORD_HASH` uses `scrypt:...` with colon separators, so Next's
  dotenv loader does not expand `$` characters.
- `AUTH_MODE=ldap` is reserved for an Active Directory integration and is not
  implemented. It fails closed rather than falling back to local passwords.
- Changing `AUTH_SECRET` invalidates all sessions. Disabling a user, changing a
  password, or `users.mjs revoke` bumps that user's session version and logs
  them out on their next request; other users are unaffected.
- Login attempts are limited to 5 failures per 15 minutes per IP **and** per
  account.

### Managing accounts

```bash
node deploy/users.mjs list
node deploy/users.mjs add maria --name "Maria Jose" --password 'a-strong-one'
node deploy/users.mjs reset-password maria --password 'new-one'
node deploy/users.mjs disable maria
node deploy/users.mjs enable maria
node deploy/users.mjs role maria admin
node deploy/users.mjs revoke maria
node deploy/users.mjs delete-data maria
```

Run the CLI with the same `DATA_DIR` the app uses.
