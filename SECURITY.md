# Security policy

## Reporting a vulnerability

Please report security issues privately by email to
[mail@edisonm.com](mailto:mail@edisonm.com). Do not open a public issue.

Include enough detail to reproduce the problem: affected version or commit,
steps, and the impact you expect. You will get a reply as soon as possible.

## Scope

This is a self-hosted application. Relevant issues include:

- authentication or session bypass
- access to another account's synced state
- exposure of API keys or other secrets
- injection in AI prompts or rendered content
- SQL injection, path traversal or file access in the PHP API
- server-side request forgery via user-supplied AI base URLs

## Deployment notes

- Keep `learndutch-config.php` outside all web roots (preferably the cPanel
  home directory) and never commit it. `api/config.php` is a fallback and is
  denied by `api/.htaccess`; keep `api/.htaccess` and the root `.htaccess` in
  place.
- Set a random `auth.secret` (for example `openssl rand -base64 32`). Session
  cookies are signed HMAC-SHA256 tokens, HttpOnly and SameSite=Lax, and are
  marked Secure on HTTPS.
- Serve the site over HTTPS only. The root `.htaccess` redirects HTTP to HTTPS;
  enable cPanel AutoSSL or another valid certificate.
- Set a strong MySQL user password and grant least privilege. Restrict the
  database user to the LearnDutch database. Back up the database regularly.
- Run `api/install.php` once with a random `setup.token`, then delete
  `api/install.php` (or clear `setup.token`). The installer refuses to run
  again once a user exists.
- Server-side AI keys belong only in the server config. In `byok` and `both`
  modes, user keys are stored in browser `localStorage` scoped per account and
  sent over HTTPS in the `Authorization` header; they are never written to
  MySQL or logs. The API reports only capabilities in `/api/me`, never a key.
- For an intranet-hosted company key, keep the key on the intranet endpoint
  (`intranet/`) with a restrictive origin allowlist, HTTPS and an intranet-only
  network boundary; never put it in `learndutch-config.php`, static files or
  the repository. The public server exposes the endpoint URL only to signed-in
  users in `/api/me`; guests never see it or fetch it. The browser holds the
  fetched key in memory only.
- Keep `ai.allow_private_base_url` disabled unless you deliberately use a
  trusted private AI gateway. User-supplied base URLs must be HTTPS, public
  IPs, no custom ports/credentials/queries, and redirects are not followed.
- Login failures are rate limited in MySQL (5 failures per 15 minutes per IP
  and per username). Do not disable this in production.
- Keep PHP and its extensions up to date. Required extensions: `pdo_mysql`,
  `curl`, `mbstring`, `openssl`, `iconv` and `json`.
- The admin UI guards the last active admin from being disabled, demoted or
  deleted, and sensitive account changes bump `session_version` to revoke
  sessions.
