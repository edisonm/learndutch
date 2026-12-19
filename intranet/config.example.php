<?php
declare(strict_types=1);

/**
 * Copy this file to `learndutch-intranet-config.php` in your intranet account
 * home directory or one directory above the intranet docroot, or to
 * `config.php` next to `ai-key.php` (denied by `.htaccess`). Never commit the
 * real key.
 *
 * Environment variable LEARNDUTCH_INTRANET_CONFIG overrides the config path.
 */
return [
    // Server-side AI provider key. Keep this secret on the intranet only.
    'key' => 'sk-your-company-key',
    // OpenAI-compatible endpoint. Must be HTTPS and reachable from the PUBLIC
    // LearnDutch server, because that server performs the upstream AI request.
    'base_url' => 'https://api.openai.com/v1',
    'model' => 'gpt-4o-mini',

    // App origins that may read this endpoint from a browser. Do not use "*".
    // Exact scheme://host[:port] values, no paths or trailing slashes.
    'allowed_origins' => [
        'https://dutch.edisonm.com',
    ],

    // Optional extra defence: only return the key to these client IP/CIDR
    // ranges. Leave empty if the endpoint is only reachable on the intranet.
    'allowed_cidrs' => [
        // '10.0.0.0/8',
        // '192.168.0.0/16',
        // 'fd00::/8',
    ],
];
