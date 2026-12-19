<?php
declare(strict_types=1);

/**
 * Copy this file to `learndutch-config.php` in your cPanel home directory
 * (`/home/<cpanel-user>/learndutch-config.php`, outside every web root), or
 * one directory above the website docroot. If neither location is reachable,
 * `api/config.php` also works because `api/.htaccess` denies direct access.
 * Use cPanel File Manager to create/edit it; never commit the real file.
 *
 * Environment variables (DB_HOST, AUTH_SECRET, AI_MODE, AI_API_KEY, ...)
 * override these values when the host lets you set them.
 */
return [
    'db' => [
        // cPanel MySQL hosts are usually "localhost".
        'host' => 'localhost',
        'port' => 3306,
        // Optional unix socket path. Leave empty to use host/port.
        'socket' => '',
        // cPanel prefixes database and user names, e.g. "edisonm_learndutch".
        'name' => 'yourdbname',
        'user' => 'yourdbuser',
        'pass' => 'your-db-password',
    ],
    'auth' => [
        // Random 32-byte base64 string: openssl rand -base64 32
        'secret' => '',
        // null = Secure cookies automatically on HTTPS requests.
        'cookie_secure' => null,
    ],
    'ai' => [
        // server | byok | both | off
        //   server: always use the key below (company deployment)
        //   byok:   each user supplies a key stored in their browser
        //   both:   user key overrides the server key when present
        //   off:    disable AI endpoints
        'mode' => 'byok',
        'key' => '',
        'base_url' => 'https://api.openai.com/v1',
        'model' => '',
        'reasoning_effort' => '',
        // Daily cap per user for server-key calls only. 0 disables it.
        'daily_limit' => 100,
        'timeout_seconds' => 120,
        // Only enable for a trusted company gateway that uses private addresses.
        'allow_private_base_url' => false,
        // Optional intranet-only endpoint serving the company AI key to
        // signed-in browsers on the intranet. Keep 'key' empty here. Example:
        // 'https://intranet.example.com/learndutch/ai-key.php'
        'intranet_key_url' => '',
    ],
    'setup' => [
        // Required by api/install.php. Generate with: openssl rand -base64 24
        // Remove install.php or clear this token after setup.
        'token' => '',
    ],
];
