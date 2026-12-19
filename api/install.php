<?php
declare(strict_types=1);

/**
 * One-time web installer. Creates the tables (idempotent) and the first admin
 * account. It requires the SETUP_TOKEN from the server configuration and
 * refuses to run again once any user exists.
 *
 * For a JSON API call:
 *   curl -X POST https://dutch.edisonm.com/api/install.php \
 *     -H 'Content-Type: application/json' \
 *     -d '{"token":"...","username":"admin","displayName":"Admin","password":"..."}'
 *
 * Remove this file after setup if you prefer.
 */

ini_set('display_errors', '0');
error_reporting(E_ALL);

require_once __DIR__ . '/lib/config.php';
require_once __DIR__ . '/lib/http.php';
require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/users.php';
require_once __DIR__ . '/lib/schema.php';

function install_is_form_request(): bool
{
    $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
    $accept = strtolower((string) ($_SERVER['HTTP_ACCEPT'] ?? ''));
    return str_contains($contentType, 'application/x-www-form-urlencoded')
        || str_contains($accept, 'text/html');
}

function install_respond(int $status, array $json, ?string $htmlMessage = null): never
{
    if (install_is_form_request() && $htmlMessage !== null) {
        http_response_code($status);
        header('Content-Type: text/html; charset=utf-8');
        header('Cache-Control: no-store');
        $escaped = htmlspecialchars($htmlMessage, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        echo "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">"
            . "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
            . "<title>LearnDutch setup</title></head><body style=\"font-family: system-ui, sans-serif; max-width: 32rem; margin: 3rem auto; padding: 0 1rem;\">"
            . "<h1>LearnDutch setup</h1><p>{$escaped}</p><p><a href=\"/\">Open the app</a></p></body></html>";
        exit;
    }
    send_json($json, $status);
}

function install_user_count(): int
{
    try {
        return (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn();
    } catch (PDOException) {
        return 0;
    }
}

if (request_method() === 'GET') {
    $config = load_config();
    $tokenConfigured = $config['setup']['token'] !== '';
    $secretConfigured = $config['auth']['secret'] !== '';
    $users = null;
    $dbError = null;
    try {
        $users = install_user_count();
    } catch (Throwable $e) {
        error_log('Installer database error: ' . $e->getMessage());
        $dbError = 'Database connection failed.';
    }
    if (install_is_form_request()) {
        http_response_code(200);
        header('Content-Type: text/html; charset=utf-8');
        header('Cache-Control: no-store');
        $statusText = $dbError !== null
            ? htmlspecialchars($dbError, ENT_QUOTES, 'UTF-8')
            : ($users > 0
                ? 'Setup is already complete.'
                : (!$secretConfigured
                    ? 'Set auth.secret (AUTH_SECRET) in the server configuration before running the installer.'
                    : ($tokenConfigured
                        ? 'Ready to create the first admin account.'
                        : 'Set setup.token in the server configuration before running the installer.')));
        $disabled = $users > 0 || !$tokenConfigured || !$secretConfigured || $dbError !== null ? ' disabled' : '';
        echo '<!doctype html><html lang="en"><head><meta charset="utf-8">'
            . '<meta name="viewport" content="width=device-width, initial-scale=1">'
            . '<title>LearnDutch setup</title></head>'
            . '<body style="font-family: system-ui, sans-serif; max-width: 32rem; margin: 3rem auto; padding: 0 1rem;">'
            . '<h1>LearnDutch setup</h1>'
            . '<p>' . $statusText . '</p>'
            . '<form method="post" action="install.php" style="display:grid;gap:.75rem;">'
            . '<label>Setup token<br><input name="token" type="password" required' . $disabled . ' style="width:100%;padding:.5rem;"></label>'
            . '<label>Admin username<br><input name="username" required' . $disabled . ' style="width:100%;padding:.5rem;"></label>'
            . '<label>Display name<br><input name="displayName" required' . $disabled . ' style="width:100%;padding:.5rem;"></label>'
            . '<label>Password (min 8 characters)<br><input name="password" type="password" minlength="8" required' . $disabled . ' style="width:100%;padding:.5rem;"></label>'
            . '<button type="submit" style="padding:.6rem 1rem;"' . $disabled . '>Create admin</button>'
            . '</form></body></html>';
        exit;
    }
    if ($dbError !== null) {
        install_respond(500, ['ready' => false, 'error' => $dbError]);
    }
    install_respond(200, [
        'ready' => true,
        'setupTokenConfigured' => $tokenConfigured,
        'authSecretConfigured' => $secretConfigured,
        'users' => $users,
        'needsSetup' => $users === 0,
    ]);
}

if (request_method() !== 'POST') {
    install_respond(405, ['error' => 'Method not allowed.']);
}

$config = load_config();
if ($config['auth']['secret'] === '') {
    install_respond(500, ['error' => 'Auth secret is not configured.'], 'Set auth.secret (AUTH_SECRET) in the server configuration before running the installer.');
}
$configuredToken = $config['setup']['token'];
if ($configuredToken === '') {
    install_respond(403, ['error' => 'Setup token is not configured.'], 'Setup token is not configured in the server configuration.');
}

$contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
$htmlForm = str_contains($contentType, 'application/x-www-form-urlencoded');
$input = [];
if ($htmlForm) {
    $input = $_POST;
} else {
    try {
        $raw = read_raw_body(16 * 1024);
        $decoded = decode_json($raw);
        $input = $decoded instanceof stdClass ? get_object_vars($decoded) : [];
    } catch (HttpError $e) {
        install_respond($e->status, $e->payload, $e->getMessage());
    }
}
$providedToken = $input['token'] ?? $input['setupToken'] ?? request_header('X-Setup-Token') ?? '';
if (!is_string($providedToken) || !hash_equals($configuredToken, $providedToken)) {
    install_respond(403, ['error' => 'Invalid setup token.'], 'Invalid setup token.');
}

try {
    run_schema_sql(db());
    $existing = install_user_count();
    if ($existing > 0) {
        install_respond(410, ['error' => 'Setup is already complete.'], 'Setup is already complete. Remove api/install.php if you no longer need it.');
    }
    $username = (string) ($input['username'] ?? $input['adminUsername'] ?? '');
    $displayName = (string) ($input['displayName'] ?? $input['adminDisplayName'] ?? $username);
    $password = (string) ($input['password'] ?? $input['adminPassword'] ?? '');
    $user = create_user([
        'username' => $username,
        'displayName' => $displayName,
        'password' => $password,
        'role' => 'admin',
    ]);
    install_respond(
        201,
        ['ok' => true, 'user' => public_user($user)],
        'The first admin account was created. You can now sign in.'
    );
} catch (HttpError $e) {
    install_respond($e->status, $e->payload, 'Setup failed: ' . $e->getMessage());
} catch (Throwable $e) {
    error_log('Installer error: ' . $e->getMessage());
    install_respond(500, ['error' => 'Setup failed.'], 'Setup failed. Check the server error log.');
}
