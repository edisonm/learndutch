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
  `api/install.php` and `api/migrate.php` (or clear `setup.token`). The
  installer refuses to run again once a user exists; `api/migrate.php` is an
  idempotent token-protected schema updater for existing installations.
- Server-side AI keys (`ai.key`) belong only in the server config. In `byok`
  and `both` modes, personal browser keys are stored in `localStorage` scoped
  per account and sent over HTTPS in the `Authorization` header; they are
  never written to MySQL or logs. The API reports only capabilities in
  `/api/me` (`mode`, `serverKey`, `allowUserKey`, `assignedAi`), never a key or
  assigned base URL.
- Admin-assigned AI servers (OpenAI-compatible URL, API key and model) are
  stored per user in the `user_ai_credentials` MySQL table. Keys are plaintext
  by design because they are only usable on the server network configured by
  the admin; protect database access, backups and admin accounts accordingly.
  Admin APIs expose only `aiKeySet`, `aiBaseUrl` and `aiModel`, never the key.
  The public API returns a user's assigned key only to that signed-in user in
  the `POST /api/ai-prepare` response so the browser can call the configured
  HTTPS AI server directly. That key is never written to browser storage,
  synced state or logs, and replica/clear operations take effect on the next
  AI action.
- Because the browser receives the assigned API key for direct calls,
  `ai.daily_limit` is advisory for that flow. Enforce real model allowlists,
  budgets, RPM/TPM limits and key revocation in the AI server/gateway, and
  restrict CORS to the site origin. Use HTTPS with a certificate trusted by
  employee browsers; each URL is configured per user with the AI server URL in
  **Settings → Users** (for example `https://api.openai.com/v1` or
  `https://litellm/v1`). URLs use HTTPS with port 443 by default; credentials,
  query strings and fragments are rejected. Admin model-list and connection-test
  calls are server-side, admin-only, bounded, never follow redirects and never
  log or return the API key.
- Keep `ai.allow_private_base_url` disabled unless you deliberately use a
  trusted private server-key gateway. User-supplied browser base URLs must be
  HTTPS, public IPs, no custom ports/credentials/queries, and redirects are
  not followed.
- Login failures are rate limited in MySQL (5 failures per 15 minutes per IP
  and per username). Do not disable this in production.
- Keep PHP and its extensions up to date. Required extensions: `pdo_mysql`,
  `curl`, `mbstring`, `openssl`, `iconv` and `json`.
- The admin UI guards the last active admin from being disabled, demoted or
  deleted, and sensitive account changes bump `session_version` to revoke
  sessions.
