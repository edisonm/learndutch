# LearnDutch intranet AI key endpoint

This directory is a standalone PHP endpoint for the **intranet web server**. It
holds the company AI API key and gives it to the LearnDutch browser app only
when the browser can reach the intranet. The public LearnDutch server never
stores the key.

## Files

- `ai-key.php` — the endpoint (`POST` only, JSON response).
- `config.example.php` — copy to a private config file and fill in the key.
- `.htaccess` — forces HTTPS and blocks direct access to config, tests and
  documentation files.

## Deploy on the intranet server

Requirements: Apache with `.htaccess` support, PHP 8.1+ (`json` extension),
HTTPS for the intranet hostname, and the endpoint reachable only from the
intranet/VPN.

1. Upload the contents of this directory to an intranet-only site, for example
   `https://intranet.example.com/learndutch/` (document root = this directory).
2. Create the config file **outside the web root**, for example
   `/home/<user>/learndutch-intranet-config.php`, or
   `learndutch-intranet-config.php` one directory above the site document root.
   Alternatively use `config.php` next to `ai-key.php`; `.htaccess` denies direct
   HTTP access to it. See `config.example.php` for all fields.
3. Set:
   - `key` — the company AI API key.
   - `base_url` — an HTTPS OpenAI-compatible endpoint that is reachable from
     the **public** LearnDutch server (it forwards AI requests upstream).
   - `model` — the model the public server should use.
   - `allowed_origins` — the exact public app origin, for example
     `https://dutch.edisonm.com`. Do not use `*`.
   - `allowed_cidrs` — optional intranet client IP ranges as extra defence.
4. Make sure HTTPS works for the intranet hostname. A page served from HTTPS
   cannot fetch an HTTP endpoint; browsers refuse mixed content.

## Configure the public LearnDutch server

In the public `learndutch-config.php` (or environment variables):

```php
'ai' => [
    'mode' => 'byok', // no 'key' here!
    'key' => '',
    'intranet_key_url' => 'https://intranet.example.com/learndutch/ai-key.php',
    // ... base_url/model are not needed for intranet mode
],
```

Or set `AI_MODE=byok` and
`AI_INTRANET_KEY_URL=https://intranet.example.com/learndutch/ai-key.php`.

The public server only exposes the endpoint URL to signed-in users in
`/api/me`; it never exposes a key. Guests never fetch the intranet endpoint.

## API contract

Request (from the browser, cross-origin):

```http
POST /learndutch/ai-key.php HTTP/1.1
Origin: https://dutch.edisonm.com
Content-Type: application/json

{}
```

Successful response (`200`, `Cache-Control: no-store`):

```json
{
  "key": "sk-...",
  "baseUrl": "https://api.openai.com/v1",
  "model": "gpt-4o-mini"
}
```

Preflight `OPTIONS` requests from an allowed origin return `204` with CORS
headers. Requests from other origins, missing origins, disallowed IPs or
non-`POST` methods are rejected.

## Security notes

- The browser only holds the key in memory and never saves it to
  `localStorage`, IndexedDB or sync state. It re-fetches on reload.
- The key is visible to signed-in employees' browsers while on the intranet and
  passes through the public PHP API per request. The intranet network boundary
  is the access control; signed-in-only is enforced by the LearnDutch app.
- Requests that use this key go through the public API's BYOK path, so
  `ai.daily_limit` does not apply to them.
- Rotate the key by editing the intranet config; employees pick it up on their
  next reload, with no public server redeploy.
- Run the endpoint tests with `npm run test:intranet` (or
  `php intranet/tests/run.php`) and check the HTTP response with `curl` from
  inside the intranet.
