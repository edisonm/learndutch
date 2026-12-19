<?php
declare(strict_types=1);

/**
 * Idempotent schema updater for existing installations.
 *
 * Enable setup.token in the server config and call once:
 *   curl -X POST https://your-host/api/migrate.php \
 *     -H 'Content-Type: application/json' \
 *     -d '{"token":"..."}'
 *
 * Safe to run repeatedly. Clear setup.token or remove this file afterwards.
 */

ini_set('display_errors', '0');
error_reporting(E_ALL);

require_once __DIR__ . '/lib/config.php';
require_once __DIR__ . '/lib/http.php';
require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/schema.php';

try {
    if (request_method() !== 'POST') {
        throw new HttpError('Method Not Allowed', 405);
    }
    $config = load_config();
    $configuredToken = (string) ($config['setup']['token'] ?? '');
    if ($configuredToken === '') {
        throw new HttpError('Setup token is not configured.', 403);
    }
    $raw = read_raw_body(16 * 1024);
    $body = decode_json($raw);
    $provided = $body instanceof stdClass ? ($body->token ?? null) : null;
    if (!is_string($provided) || !hash_equals($configuredToken, $provided)) {
        throw new HttpError('Invalid setup token.', 403);
    }
    run_schema_sql(db());
    send_json(['ok' => true]);
} catch (HttpError $e) {
    send_json($e->payload, $e->status);
} catch (Throwable $e) {
    error_log('Schema migration failed: ' . $e->getMessage());
    send_json(['error' => 'Migration failed.'], 500);
}
