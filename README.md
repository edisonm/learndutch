# LearnDutch

A self-hosted web app for learning Dutch as a second language (NT2). It
combines a curated CEFR curriculum with spaced-repetition flashcards, grammar
practice, readings, listening, speaking and writing exercises, and an optional
AI tutor.

The course is standalone: it is **not** a companion to any textbook and does
not reproduce any published course. The curriculum is original and organised
in four CEFR bands:

| Band | Units | Target level |
| --- | --- | --- |
| A1 · First steps | 8 | A1 |
| A1 → A2 | 10 | A2 |
| A2 → B1 | 10 | B1 |
| B1 → B2 | 10 | B2 |

Every unit has its own theme, can-do statements, grammar topics, situations and
vocabulary deck.

## Features

- **Flashcards** — spaced repetition on the built-in vocabulary, plus
  AI-generated cards on the current unit's theme.
- **Grammar** — short lessons with multiple-choice exercises, plus optional
  AI-generated lessons.
- **Quiz** — mixes grammar and vocabulary from the selected unit.
- **Reading** — AI-generated texts with comprehension questions.
- **Listening** — dictation and listening comprehension with the browser's
  speech synthesis.
- **Speaking** — pronunciation practice using the Web Speech API.
- **Writing** — free writing with AI feedback.
- **Conversation** — a chat partner for Dutch practice.
- **Verbs and prepositions** — drills for irregular verbs and fixed
  verb + preposition combinations.
- **My lists** — import and export your own verb or preposition lists for
  private practice. Custom lists stay in your browser, sync to your account
  when signed in, and are never sent to the AI.
- **Guest mode** — the app is usable without an account. Guest progress stays
  in this browser only and is never sent to the server.
- **Backup and sync** — export/import a JSON backup; when signed in, progress
  is mirrored to MySQL through the PHP API so you can continue on another
  device.
- **Installable PWA** — add it to your home screen; the app shell and your
  progress work offline.

## Tech stack

- Next.js (App Router) and React, exported as static files (`out/`)
- TypeScript
- Dexie (IndexedDB) for local data
- Serwist for the service worker
- Apache + PHP 8.1+ + MySQL/MariaDB for accounts, sync and the AI proxy
- Any OpenAI-compatible chat completions API for the AI features

There is no Node.js runtime on the production host. Apache serves the static
export and routes `/api/*` to the PHP front controller in `api/`.

## Getting started (local)

Requirements: Node.js 20 or newer, npm, PHP 8.1+ CLI with the `pdo_mysql`,
`curl`, `mbstring`, `openssl`, `iconv` and `json` extensions, and a local
MySQL/MariaDB database.

```bash
npm install
cp api/config.example.php api/config.php
# Edit api/config.php with your local database credentials, AUTH secret and
# setup token. api/config.php is gitignored and blocked by api/.htaccess.
npm run dev:api   # terminal 1: PHP API on http://127.0.0.1:8081
npm run dev       # terminal 2: Next.js on http://localhost:3000
```

Create the first admin account at <http://localhost:3000/api/install.php>
using the `setup.token` from `api/config.php`. Then sign in at
<http://localhost:3000/login>. During development Next.js proxies `/api/*` to
the PHP server.

To test the production static build locally:

```bash
npm run build      # writes out/ (static site + PHP API + .htaccess)
npm run preview    # serves out/ on http://localhost:3000 (no PHP API)
```

`npm run build` also runs `scripts/export-content.mjs` to generate
`api/content.json`, builds the Serwist service worker from `out/`, and
assembles `out/api/` without tests or local configuration.

## Deployment (cPanel / Apache / PHP / MySQL)

The production target is a cPanel shared hosting account (no SSH or Node on
the host) with a subdomain such as `dutch.edisonm.com`. Deploy through
cPanel's **File Manager**:

1. In cPanel **MySQL Databases**, create a database and a user, and grant that
   user all privileges on the database.
2. Run `npm run package` locally. This builds the site and writes
   `dist/learndutch-docroot.zip`.
3. In cPanel **File Manager**, open the subdomain's document root (not the
   parent `edisonm.com` site), upload `dist/learndutch-docroot.zip`, and
   extract it there. Make sure hidden files are shown so `.htaccess` is kept.
4. Copy `api/config.example.php` to `learndutch-config.php` in your cPanel
   home directory (outside all web roots), or one directory above the
   subdomain docroot. Fill in the database credentials, a random
   `auth.secret`, the `setup.token`, and the AI mode/keys. `api/config.php`
   is a fallback if you can only edit inside the docroot; `api/.htaccess`
   denies direct web requests to it.
5. Visit `https://dutch.edisonm.com/api/install.php` in a browser and create
   the first admin account with the setup token.
6. Delete `api/install.php` (or at least clear `setup.token`) after setup.
7. Sign in at `https://dutch.edisonm.com/login`. Manage accounts and AI
   settings from the **Settings** page.

See [`deploy/README.md`](deploy/README.md) for the full File Manager checklist,
updates and troubleshooting.

## AI configuration

The PHP API supports four modes for `ai.mode` (or the `AI_MODE` environment
variable):

| Mode | Behaviour |
| --- | --- |
| `off` | AI endpoints return `503`. The rest of the app works offline of AI. |
| `server` | Uses the server API key in the config. Signed-in users without their own key can use it (calls count against the per-user daily limit); guests cannot use the server key. |
| `byok` | Each user, including guests, saves their own API key in the browser. The server key is ignored. User keys are never stored on the server. Unauthenticated calls are rate-limited per IP. |
| `both` | Signed-in users can use the server key with the daily limit, or their own browser key (no daily limit). Guests can only use their own browser key. |

Configuration keys in `learndutch-config.php`:

| Key | Purpose |
| --- | --- |
| `db.host`, `db.port`, `db.socket`, `db.name`, `db.user`, `db.pass` | MySQL connection. cPanel usually uses `localhost` and prefixed names such as `edisonm_learndutch`. |
| `auth.secret` | Random secret used to sign session cookies. Required. Generate with `openssl rand -base64 32`. |
| `auth.cookie_secure` | `null` auto-detects HTTPS; set `true` to always mark cookies Secure. |
| `ai.mode` | `off`, `server`, `byok` or `both`. |
| `ai.key` | Server-side AI API key (used for `server` and as fallback in `both`). |
| `ai.base_url` | OpenAI-compatible endpoint including `/v1`. |
| `ai.model`, `ai.reasoning_effort` | Model name and optional reasoning setting. |
| `ai.daily_limit` | Per-user daily server-key call cap (default 100; `0` disables the cap). |
| `ai.timeout_seconds` | Upstream request timeout. |
| `ai.allow_private_base_url` | Only enable for a trusted private gateway; by default private/loopback destinations are rejected. |
| `ai.intranet_key_url` | Optional intranet-only endpoint serving the company key to signed-in browsers on the intranet. Keep `ai.key` empty on the public server. |
| `setup.token` | One-time token for `api/install.php`. |

Environment variables `DB_HOST`, `DB_PORT`, `DB_SOCKET`, `DB_NAME`, `DB_USER`,
`DB_PASS`, `AUTH_SECRET`, `AUTH_COOKIE_SECURE`, `AI_MODE`, `AI_API_KEY`,
`AI_BASE_URL`, `AI_MODEL`, `AI_REASONING_EFFORT`, `AI_DAILY_LIMIT`,
`AI_TIMEOUT_SECONDS`, `AI_ALLOW_PRIVATE_BASE_URL`, `AI_INTRANET_KEY_URL` and
`SETUP_TOKEN` override the config file when set by the host. See `.env.example`.

Browser-supplied keys (BYOK) are stored only in the browser's `localStorage`,
scoped per account (or to the guest namespace when signed out), and sent over
HTTPS in the `Authorization` header to the same-origin API. They are kept in memory only for the upstream request and are
never written to MySQL, logs or a config file. The `/api/me` response reports
only capabilities (`mode`, `serverKey`, `allowUserKey`, `intranetKey`), never a
key. The intranet endpoint URL is only included for signed-in users.

### Company intranet key

To keep the company API key off the public web server, host it in the
standalone PHP endpoint in [`intranet/`](intranet/README.md) on your intranet
server. The public deployment runs with `ai.mode = byok` (or `both`), an empty
`ai.key`, and:

```php
'ai' => [
    'intranet_key_url' => 'https://intranet.example.com/learndutch/ai-key.php',
],
```

When a signed-in user loads the app, the browser tries to fetch the key from
that intranet URL with a short timeout. If reachable, the app uses it as a
transient managed BYOK key; off the intranet it falls back to a saved personal
key or asks for one. Guests never fetch it, and a saved personal key takes
precedence over the intranet key. The intranet key is held in browser memory
only and is re-fetched on reload. It passes through the public PHP API per
request like BYOK, so `ai.daily_limit` does not apply to it.

AI features are optional. Without a key (or with mode `off`), the static
curriculum, flashcards, grammar, quiz, verbs and prepositions still work.

## Guest mode

No account is required. When signed out, the app uses a separate local
IndexedDB database (`learndutch-anonymous`), so guest progress never mixes
with signed-in accounts or the legacy `learndutch` database. Guest data is not
synchronised to the server; use **Backup** to export it or import it later into
an account. AI features in guest mode work only with a personal BYOK key and
never use the server's key.

## Accounts

Accounts live in MySQL. There is no CLI or SSH step required on the host:

- The first admin is created through `api/install.php` using `setup.token`.
- Admins can create users, change display names, set roles, reset passwords,
  disable/enable accounts, revoke sessions and delete users from **Settings →
  Users**.
- The last active admin cannot be disabled, demoted or deleted.
- Passwords use PHP's `password_hash` (`argon2id` when available, otherwise
  `bcrypt`). Sessions use signed HttpOnly cookies and a per-user
  `session_version` for revocation.

## Migration from the old Node server

Older versions of LearnDutch ran as a Next.js Node server with file storage
and a `users.json` CLI. That deployment (`.data/`, `deploy.sh`, Caddy/systemd
files and `deploy/users.mjs`) has been removed. Production now uses the static
export plus PHP/MySQL API described above. Accounts are created fresh through
the web installer and admin UI.

## Custom lists

Open **My lists** to import a list:

- **Verbs** — JSON, CSV or TSV.
- **Prepositions** — JSON.

The JSON format is described in [`CONTENT.md`](CONTENT.md). CSV/TSV files for
verbs need these columns:

```csv
infinitive,past,pastPlural,aux,participle,en,es
gaan,ging,gingen,zijn,gegaan,to go,ir
```

Multiple forms can be separated with `/`, for example
`past` = `wilde/wou` and `aux` = `hebben/zijn`.

Custom lists are personal material. They are stored in IndexedDB, included in
backups and sync, and excluded from every AI prompt. Only import content you
have the right to use.

## Data and privacy

- Learning progress lives in IndexedDB in your browser and is mirrored to
  MySQL as a JSON snapshot per account, so it can follow you across devices.
- Guest progress never leaves the browser; it has its own local database and
  is not sent to MySQL.
- Accounts, snapshots and AI usage counts are stored in MySQL.
- AI requests send only the current unit, level and the exercise text you are
  working on. Custom lists are never included.
- Company intranet keys are fetched only by signed-in browsers on the intranet,
  kept in memory, and never stored in the database, `localStorage` or logs on
  the public server.
- There is no analytics or third-party tracking.

## Tests

With a local PHP 8.1+ CLI and a dedicated test MySQL/MariaDB database (the
database name must end in `_test`), copy `api/tests/config.example.php` to a
location outside the repository, fill in the credentials and run:

```bash
cp api/tests/config.example.php /tmp/learndutch-test-config.php
# edit /tmp/learndutch-test-config.php
LEARNDUTCH_CONFIG=/tmp/learndutch-test-config.php npm run test:api
```

The test suite covers session signing, snapshot sanitisation, password
hashing, MySQL schema/users/admin guards, rate limiting, state optimistic
concurrency, AI mode resolution, SSRF checks, quota, AI parsers, a mock
provider integration and the HTTP API routes. The runner refuses to wipe a
database whose name does not end in `_test`. Run the standalone intranet
endpoint tests (no database needed) with `npm run test:intranet`.

Lint with `npm run lint`.

## Contributing

Contributions are welcome. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md)
before adding content: learning content must be original or compatibly
licensed, and by contributing you agree to license it under CC BY-SA 4.0.

## Licensing

- **Code** — MIT. See [`LICENSE`](LICENSE).
- **Learning content** — CC BY-SA 4.0. See [`LICENSE-CONTENT`](LICENSE-CONTENT)
  and [`CONTENT.md`](CONTENT.md).
- **Third-party material** — see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

The names "NT2" and "CEFR" are used descriptively. This project is not
affiliated with or endorsed by any publisher, language school or examination
body.
