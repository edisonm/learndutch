# Deploying LearnDutch with cPanel File Manager

Target: a cPanel shared-hosting subdomain such as `dutch.edisonm.com`, served
by Apache with PHP 8.1+ and MySQL/MariaDB. No SSH, Composer, Node.js or FTP is
needed on the host. Everything below is done in cPanel.

The existing static site at `https://edisonm.com/site/` is separate. Only
upload to the document root of the `dutch.edisonm.com` subdomain.

## Prerequisites on the host

- PHP 8.1 or newer with `pdo_mysql`, `curl`, `mbstring`, `openssl`, `iconv`
  and `json`. Select the PHP version in cPanel **MultiPHP Manager** if needed.
- A MySQL/MariaDB database and database user.
- Apache with `.htaccess` support (`mod_rewrite`, `mod_headers`) and HTTPS
  enabled for the subdomain (cPanel AutoSSL).

## 1. Create the database

In cPanel **MySQL Databases**:

1. Create a database, for example `edisonm_learndutch`.
2. Create a user with a strong password, for example
   `edisonm_learndutch`.
3. Add the user to the database with **ALL PRIVILEGES**.

Write down the full database name and user name (cPanel prefixes them).

## 2. Build the upload archive locally

From the repository root:

```bash
npm ci
npm run package
```

This runs the static build and writes:

```
dist/learndutch-docroot.zip
```

The archive contains the contents of `out/` — `index.html`, `_next/`,
`api/`, `sw.js`, `.htaccess`, icons and the other static files — ready to be
extracted directly into the subdomain document root. It does **not** contain
any configuration file or secrets.

## 3. Upload and extract in File Manager

1. In cPanel open **Domains** (or **Subdomains**) and find the document root
   for `dutch.edisonm.com`, for example
   `/home/<cpanel-user>/public_html/dutch.edisonm.com` or
   `/home/<cpanel-user>/dutch.edisonm.com`.
2. Open **File Manager** and navigate into that document root.
3. If the subdomain is new, the directory should be empty. Remove only files
   inside this subdomain docroot if you are replacing an older LearnDutch
   deploy; never delete or modify `edisonm.com/site/`.
4. Enable **Settings → Show Hidden Files (dotfiles)** so `.htaccess` is
   visible.
5. Upload `dist/learndutch-docroot.zip` into the document root.
6. Right-click it and choose **Extract**. Confirm that the files land directly
   in the docroot: `index.html`, `.htaccess`, `api/index.php`, `api/lib/...`,
   `sw.js`, `_next/` and so on. If File Manager extracted into an extra
   subfolder, move those contents up one level.
7. Delete the uploaded zip from the docroot.

The root `.htaccess` forces HTTPS, sends `/api/*` requests to `api/index.php`,
sets security/cache headers and serves `404.html`. Inside `api/`, a second
`.htaccess` allows only `index.php`, `install.php` and `migrate.php`, and
denies `lib/`, `config.php`, `schema.sql`, `content.json`, `tests/` and other
internal files.

## 4. Create the server configuration

The API looks for `learndutch-config.php` in this order, taking the first file
that exists:

1. `LEARNDUTCH_CONFIG` environment variable (if the host sets it)
2. `/home/<cpanel-user>/learndutch-config.php` (cPanel home directory; no web access)
3. One directory above the subdomain document root (if that directory is
   `/home/<cpanel-user>/public_html`, the loader also checks `/home/<cpanel-user>/learndutch-config.php`)
4. `<docroot>/api/config.php` (fallback; denied from the web by `api/.htaccess`)

In File Manager, the safest place is the cPanel home directory next to
`public_html`. Create a new file named `learndutch-config.php` there, with
content based on `api/config.example.php` from the repository:

```php
<?php
declare(strict_types=1);

return [
    'db' => [
        'host' => 'localhost',
        'port' => 3306,
        'socket' => '',
        'name' => 'edisonm_learndutch',
        'user' => 'edisonm_learndutch',
        'pass' => 'YOUR_DATABASE_PASSWORD',
    ],
    'auth' => [
        // openssl rand -base64 32
        'secret' => 'YOUR_RANDOM_AUTH_SECRET',
        'cookie_secure' => null,
    ],
    'ai' => [
        // off | server | byok | both
        'mode' => 'byok',
        'key' => '',
        'base_url' => 'https://api.openai.com/v1',
        'model' => '',
        'reasoning_effort' => '',
        'daily_limit' => 100,
        'timeout_seconds' => 120,
        'allow_private_base_url' => false,
    ],
    'setup' => [
        // openssl rand -base64 24
        'token' => 'YOUR_RANDOM_SETUP_TOKEN',
    ],
];
```

Notes:

- Use the **full** cPanel database and user names.
- Generate `auth.secret` with `openssl rand -base64 32` and
  `setup.token` with `openssl rand -base64 24` (locally if you prefer).
- `ai.mode`:
  - `off` — AI disabled, everything else works.
  - `server` — use `ai.key` for all users, with `ai.daily_limit` per user/day.
  - `byok` — signed-in users can use an AI server (OpenAI-compatible URL, API
    key and model) assigned by an admin, or enter their own key in Settings
    (stored only in their browser); `ai.key` is ignored.
  - `both` — signed-in users use their saved personal key first, then their
    assigned AI server, then `ai.key` with the daily limit.
- Set `ai.key`, `ai.model` and `ai.base_url` for server-key deployments. Never
  put the server key in the static files or repository.
- To use assigned AI servers, keep `ai.mode` as `byok` or `both` and `ai.key`
  empty if all AI should use assigned servers. In **Settings → Users**, create
  or edit accounts and set the **AI server URL** (an HTTPS OpenAI-compatible
  endpoint including `/v1`, for example `https://api.openai.com/v1` or
  `https://litellm/v1` on a company intranet), the **AI API key** (for example
  a LiteLLM virtual key) and the **AI model**. Use **Load models** to fetch
  model suggestions from the server (`/models`) and **Test connection** to run
  a minimal request before saving. Each user can point at a different
  server/intranet. The AI server must allow CORS from the site origin
  and use a certificate trusted by employee browsers. The public API returns
  the assigned key only to that signed-in user's browser during an AI request,
  so enforce model, budget, RPM/TPM and revocation limits in the AI gateway;
  `ai.daily_limit` is advisory for assigned-server calls. Admin model-list and
  connection-test calls run server-side, require an admin session, do not
  consume quota and never return or log the key.
- Keep the config file permissions restrictive (`0600` if File Manager allows
  it). Since it returns a PHP array it prints nothing if requested over HTTP,
  but it should still live outside web roots.

## 5. Run the one-time installer

Open in a browser:

```
https://dutch.edisonm.com/api/install.php
```

The page reports whether the database connection and configuration are ready.
Enter the setup token from `config`, choose an admin username, display name
and a password of at least 8 characters, then submit. The installer creates
the tables from `api/schema.sql` and the first admin account.

The installer refuses to run again once any user exists. After the first
admin is created:

1. Delete `api/install.php` and `api/migrate.php` in File Manager
   (recommended), or at least clear `setup.token` in the config file.
2. Keep `api/.htaccess` in place.

## 6. Sign in and verify

1. Open `https://dutch.edisonm.com/login` and sign in as the admin.
2. Open **Settings** to manage users and AI settings.
3. Verify `/api/me` returns your account and AI capability JSON (with no key):
   `https://dutch.edisonm.com/api/me` should return `401` when signed out.
4. For a `byok` deployment, enter a personal API key in **Settings → AI** and
   use "Test connection".
5. Confirm `https://edisonm.com/site/` is unchanged.

## Updating a deployment

1. Run `npm run package` locally again.
2. In File Manager, delete the old static files in the subdomain docroot, or
   upload the new files over the existing ones. Keep `api/config.php` only if
   you used that fallback config location; if config is in the home directory
   it is untouched. Never delete `learndutch-config.php`.
3. Upload and extract the new `dist/learndutch-docroot.zip` in the docroot.
4. Remove `api/install.php` again if the fresh archive restored it (the
   installer still refuses to run once users exist, but deleting it removes
   the endpoint).
5. Keep the database as-is. On an existing installation, run the idempotent
   migration once with the setup token from `learndutch-config.php`:

   ```bash
   curl -X POST https://dutch.edisonm.com/api/migrate.php \
     -H 'Content-Type: application/json' \
     -d '{"token":"YOUR_SETUP_TOKEN"}'
   ```

   It returns `{"ok":true}` and is safe to repeat. It creates any missing
   tables, renames the legacy `user_ai_keys` table to `user_ai_credentials` and
   adds the per-user `base_url` column. Afterwards remove `api/migrate.php` and
   `api/install.php` from the docroot and/or clear `setup.token`. Existing
   assigned users have no AI server URL yet: in **Settings → Users**, fill in
   **AI server URL** and **AI model** (and the key if needed) for each of them.
   Fresh installations through `api/install.php` create the table automatically.
6. Reload the site. The service worker is served with `Cache-Control:
   no-cache`, and HTML is no-cache, so the new version is picked up promptly.

## Troubleshooting

- **500 on every PHP request**: check the PHP version and extensions in cPanel
  and the error log. Likely missing `pdo_mysql`/`curl`/`mbstring`, an invalid
  config file, or wrong database credentials.
- **`/api/me` returns the static 404 or HTML**: `.htaccess` was not uploaded
  or `mod_rewrite` is unavailable. Ensure **Show Hidden Files** was enabled and
  `.htaccess` is in the docroot.
- **`api/config.php` shows 403**: expected; direct access to config files is
  denied. Move the config to the home directory or update it through the
  allowed `learndutch-config.php` location.
- **Login works but cookies do not persist**: ensure HTTPS is active and that
  `auth.cookie_secure` is not incorrectly set to `true` on plain HTTP.
- **AI returns `503`**: `ai.mode` is `off`, or `server`/`both` mode has no
  `ai.key`/`ai.model`. **400 "API key required"** in `byok`/`both` means no
  browser key was saved. **403 "No AI server is assigned to this account."**
  means the signed-in user has no complete assigned AI server (URL, key and
  model); set them in **Settings → Users**.
- **Database "access denied"**: use cPanel's full prefixed user/database names
  and confirm the user is added to the database with privileges.

## Removing the old Node deployment files

The previous deployment used `deploy.sh`, `deploy/` systemd/Caddy files,
`deploy/users.mjs`, `.data/` and a Node server. Those are no longer used and
have been removed from the repository. If you have a server copy, stop and
disable the old service there before switching DNS; do not copy `.data/` to
the new host.
