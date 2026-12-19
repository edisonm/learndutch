<?php
declare(strict_types=1);

// Copy to a path outside the repository (for example /tmp/learndutch-test-config.php),
// edit the database credentials, then run:
//
//   LEARNDUTCH_CONFIG=/tmp/learndutch-test-config.php npm run test:api
//
// The test runner refuses to wipe a database whose name does not end in _test.
return [
    'db' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'socket' => '',
        'name' => 'learndutch_test',
        'user' => 'learndutch_test',
        'pass' => 'change-me',
    ],
    'auth' => [
        'secret' => 'test-only-auth-secret-change-me-32-bytes',
        'cookie_secure' => null,
    ],
    'ai' => [
        'mode' => 'byok',
        'key' => '',
        'base_url' => 'https://api.openai.com/v1',
        'model' => '',
        'reasoning_effort' => '',
        'daily_limit' => 100,
        'timeout_seconds' => 10,
        'allow_private_base_url' => false,
        'intranet_base_url' => '',
        'intranet_model' => '',
    ],
    'setup' => [
        'token' => 'test-setup-token',
    ],
];
