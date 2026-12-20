<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once dirname(__DIR__) . '/lib/bootstrap.php';
require_once dirname(__DIR__) . '/lib/schema.php';

const T_TEST_PASSWORD = 'correct-horse-battery-123';

$GLOBALS['t_results'] = ['passed' => 0, 'failed' => 0];
$GLOBALS['t_tests'] = [];
$GLOBALS['t_mock'] = null;
$GLOBALS['t_mock_url'] = '';
$GLOBALS['t_baseline_ai'] = load_config()['ai'];

if (!str_ends_with((string) load_config()['db']['name'], '_test')
    && getenv('LEARNDUTCH_TEST_ALLOW_ANY_DB') !== '1') {
    fwrite(STDERR, "Refusing to run destructive tests: database name must end with _test.\n");
    fwrite(STDERR, "Set LEARNDUTCH_CONFIG to a test config or LEARNDUTCH_TEST_ALLOW_ANY_DB=1 explicitly.\n");
    exit(1);
}

if (!is_file(dirname(__DIR__) . '/content.json')) {
    fwrite(STDERR, "api/content.json is missing. Run `npm run export:content` first.\n");
    exit(1);
}

function t_test(string $name, callable $fn): void
{
    $GLOBALS['t_tests'][] = [$name, $fn];
}

function t_fail(string $message): never
{
    throw new RuntimeException($message);
}

function t_true(mixed $value, string $message = 'Expected true'): void
{
    if ($value !== true) {
        t_fail($message . ' (got ' . var_export($value, true) . ')');
    }
}

function t_false(mixed $value, string $message = 'Expected false'): void
{
    if ($value !== false) {
        t_fail($message . ' (got ' . var_export($value, true) . ')');
    }
}

function t_same(mixed $expected, mixed $actual, string $message = ''): void
{
    if ($expected !== $actual) {
        t_fail(($message !== '' ? $message . ': ' : '') . 'expected ' . var_export($expected, true)
            . ', got ' . var_export($actual, true));
    }
}

function t_contains(string $needle, string $haystack, string $message = ''): void
{
    if (!str_contains($haystack, $needle)) {
        t_fail(($message !== '' ? $message . ': ' : '') . "expected to find '{$needle}' in '{$haystack}'");
    }
}

function t_obj(array $data): stdClass
{
    return json_decode(json_encode_throw($data), false, 512, JSON_THROW_ON_ERROR);
}

function t_expect_http(callable $fn, int $status, ?string $errorCode = null): HttpError
{
    try {
        $fn();
    } catch (HttpError $e) {
        t_same($status, $e->status, 'HTTP error status');
        if ($errorCode !== null) {
            t_same($errorCode, $e->payload['error'] ?? null, 'HTTP error code');
        }
        return $e;
    }
    t_fail("Expected HttpError {$status}");
}

function t_reset_ai_config(): void
{
    $cfg = &runtime_config();
    $cfg['ai'] = $GLOBALS['t_baseline_ai'];
}

function t_ai_config(array $overrides): void
{
    $cfg = &runtime_config();
    foreach ($overrides as $key => $value) {
        $cfg['ai'][$key] = $value;
    }
}

function t_headers(?string $key = null, ?string $baseUrl = null, ?string $model = null): void
{
    unset(
        $_SERVER['HTTP_AUTHORIZATION'],
        $_SERVER['HTTP_X_AI_BASE_URL'],
        $_SERVER['HTTP_X_AI_MODEL']
    );
    if ($key !== null) {
        $_SERVER['HTTP_AUTHORIZATION'] = 'Bearer ' . $key;
    }
    if ($baseUrl !== null) {
        $_SERVER['HTTP_X_AI_BASE_URL'] = $baseUrl;
    }
    if ($model !== null) {
        $_SERVER['HTTP_X_AI_MODEL'] = $model;
    }
}

function t_wipe(): void
{
    $pdo = db();
    $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
    foreach (['users', 'user_ai_credentials', 'user_state', 'ai_usage', 'login_attempts'] as $table) {
        $pdo->exec("TRUNCATE TABLE `{$table}`");
    }
    $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
}

function t_create_admin(string $username = 'admin'): array
{
    return create_user([
        'username' => $username,
        'displayName' => 'Admin ' . $username,
        'password' => T_TEST_PASSWORD,
        'role' => 'admin',
    ]);
}

function t_free_port(): int
{
    $sock = @stream_socket_server('tcp://127.0.0.1:0', $errno, $errstr);
    if ($sock === false) {
        t_fail("Could not reserve a local port: {$errstr}");
    }
    $name = stream_socket_get_name($sock, false);
    fclose($sock);
    $pos = strrpos((string) $name, ':');
    return (int) substr((string) $name, $pos + 1);
}

function t_php_command(): string
{
    $custom = getenv('TEST_PHP_CMD');
    return is_string($custom) && $custom !== '' ? $custom : escapeshellarg(PHP_BINARY);
}

/**
 * Starts a PHP built-in server for a router script and waits until it accepts
 * connections. Returns [process, logFile, port, stdinPipe].
 */
function t_start_server(string $router, array $envOverrides = []): array
{
    $port = t_free_port();
    $log = tempnam(sys_get_temp_dir(), 'learndutch-test-');
    if ($log === false) {
        t_fail('Could not create a temporary log file.');
    }
    $root = dirname(__DIR__, 2);
    $cmd = t_php_command() . ' -S 127.0.0.1:' . $port . ' ' . escapeshellarg($router);
    $env = null;
    if ($envOverrides !== []) {
        $current = getenv();
        $env = is_array($current) ? $current : [];
        foreach ($envOverrides as $key => $value) {
            $env[$key] = $value;
        }
    }
    $descriptors = [
        0 => ['pipe', 'r'],
        1 => ['file', $log, 'a'],
        2 => ['file', $log, 'a'],
    ];
    $proc = proc_open($cmd, $descriptors, $pipes, $root, $env);
    if (!is_resource($proc)) {
        @unlink($log);
        t_fail('Could not start PHP built-in server.');
    }
    $started = false;
    for ($i = 0; $i < 60; $i++) {
        $fp = @fsockopen('127.0.0.1', $port, $errno, $errstr, 0.1);
        if ($fp !== false) {
            fclose($fp);
            $started = true;
            break;
        }
        usleep(100000);
    }
    if (!$started) {
        $contents = (string) @file_get_contents($log);
        proc_terminate($proc);
        proc_close($proc);
        @unlink($log);
        t_fail("Server did not start on port {$port}. Log:\n{$contents}");
    }
    return [$proc, $log, $port, $pipes[0]];
}

function t_stop_server(array $server): void
{
    [$proc, $log, , $stdin] = $server;
    if (is_resource($stdin)) {
        fclose($stdin);
    }
    if (is_resource($proc)) {
        proc_terminate($proc);
        proc_close($proc);
    }
    @unlink($log);
}

function t_http(
    string $base,
    string $method,
    string $path,
    mixed $body = null,
    ?string $cookie = null,
    array $headers = [],
): array {
    $ch = curl_init($base . $path);
    if ($ch === false) {
        t_fail('curl_init failed.');
    }
    $responseHeaders = [];
    $rawHeaders = [];
    if ($cookie !== null) {
        $headers[] = 'Cookie: ' . $cookie;
    }
    if ($body !== null && !is_string($body)) {
        $body = json_encode_throw($body);
        if (!array_filter($headers, static fn ($h) => stripos($h, 'Content-Type:') === 0)) {
            $headers[] = 'Content-Type: application/json';
        }
    }
    $options = [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_HEADERFUNCTION => static function ($curl, string $line) use (&$responseHeaders, &$rawHeaders): int {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, 'HTTP/')) {
                return strlen($line);
            }
            $rawHeaders[] = $trimmed;
            $parts = explode(':', $trimmed, 2);
            if (count($parts) === 2) {
                $responseHeaders[strtolower(trim($parts[0]))][][] = trim($parts[1]);
            }
            return strlen($line);
        },
    ];
    if ($body !== null) {
        $options[CURLOPT_POSTFIELDS] = $body;
    }
    curl_setopt_array($ch, $options);
    $responseBody = curl_exec($ch);
    $error = curl_error($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if ($responseBody === false) {
        t_fail("HTTP request failed: {$error}");
    }
    $decoded = null;
    try {
        $decoded = json_decode((string) $responseBody, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        $decoded = null;
    }
    return [
        'status' => $status,
        'headers' => $responseHeaders,
        'rawHeaders' => $rawHeaders,
        'body' => (string) $responseBody,
        'json' => $decoded,
        'cookie' => t_session_cookie_from_headers($rawHeaders),
    ];
}

function t_session_cookie_from_headers(array $rawHeaders): ?string
{
    foreach ($rawHeaders as $line) {
        if (preg_match('/^Set-Cookie:\s*learndutch_session=([^;]*)/i', $line, $matches) === 1) {
            return $matches[1] === '' ? null : 'learndutch_session=' . $matches[1];
        }
    }
    return null;
}

function t_set_cookie_header(array $result): ?string
{
    foreach ($result['rawHeaders'] as $line) {
        if (str_starts_with(strtolower($line), 'set-cookie:') && stripos($line, 'learndutch_session=') !== false) {
            return $line;
        }
    }
    return null;
}

function t_header(array $result, string $name): ?string
{
    $values = $result['headers'][strtolower($name)] ?? [];
    return $values[0][0] ?? null;
}

/* ── Tests ─────────────────────────────────────────────────────────────── */

t_test('session tokens round-trip, expire and reject tampering', function (): void {
    $secret = 'unit-test-secret';
    $token = create_session_token('user-1', 3, $secret);
    $session = verify_session_token($token, $secret);
    t_true($session !== null, 'token should verify');
    t_same('user-1', $session['u']);
    t_same(3, $session['sv']);
    t_true($session['exp'] > $session['iat']);

    t_same(null, verify_session_token($token, 'other-secret'));
    $parts = explode('.', $token);
    $tamperedPayload = base64url_encode(json_encode_throw(['u' => 'user-2', 'sv' => 3, 'iat' => 1, 'exp' => time() * 1000 + 60000]));
    t_same(null, verify_session_token($tamperedPayload . '.' . $parts[1], $secret));
    t_same(null, verify_session_token($parts[0] . '.AAAA', $secret));
    t_same(null, verify_session_token('', $secret));
    t_same(null, verify_session_token($token, ''));

    $expiredPayload = base64url_encode(json_encode_throw(['u' => 'user-1', 'sv' => 3, 'iat' => 1, 'exp' => 1000]));
    $expiredSig = base64url_encode(hash_hmac('sha256', $expiredPayload, $secret, true));
    t_same(null, verify_session_token($expiredPayload . '.' . $expiredSig, $secret));
});

t_test('snapshot sanitizer fills uids, filters custom lists and validates shape', function (): void {
    $input = t_obj([
        'cards' => [['id' => 'c1', 'box' => 1], 'not-an-object'],
        'quizResults' => [['at' => 123], ['uid' => 'kept', 'at' => 124], ['uid' => '', 'at' => 125]],
        'writings' => [['at' => 200]],
        'conversations' => [['at' => 300]],
        'customLists' => [
            ['id' => 'ok', 'name' => 'Mijn lijst', 'kind' => 'verbs', 'items' => [['a' => 1]], 'createdAt' => 1, 'updatedAt' => 2],
            ['id' => '', 'name' => 'Bad', 'kind' => 'verbs', 'items' => [], 'createdAt' => 1, 'updatedAt' => 2],
            ['id' => 'bad-name', 'name' => '   ', 'kind' => 'verbs', 'items' => [], 'createdAt' => 1, 'updatedAt' => 2],
            ['id' => 'bad-kind', 'name' => 'Bad', 'kind' => 'nouns', 'items' => [], 'createdAt' => 1, 'updatedAt' => 2],
            ['id' => 'bad-items', 'name' => 'Bad', 'kind' => 'verbs', 'items' => 'nope', 'createdAt' => 1, 'updatedAt' => 2],
            ['id' => 'bad-date', 'name' => 'Bad', 'kind' => 'verbs', 'items' => [], 'createdAt' => '1', 'updatedAt' => 2],
        ],
        'deletedCustomLists' => [
            ['id' => 'gone', 'deletedAt' => 5],
            ['id' => '', 'deletedAt' => 5],
            ['id' => 'missing-date'],
        ],
        'locale' => 'es',
    ]);
    $snapshot = sanitize_snapshot($input);
    t_true($snapshot !== null);
    t_same(1, count($snapshot['cards']), 'non-object rows are dropped');
    t_true(is_string($snapshot['quizResults'][0]->uid) && $snapshot['quizResults'][0]->uid !== '');
    t_same('kept', $snapshot['quizResults'][1]->uid);
    t_true($snapshot['quizResults'][2]->uid !== '');
    t_true(is_string($snapshot['writings'][0]->uid) && $snapshot['writings'][0]->uid !== '');
    t_true(is_string($snapshot['conversations'][0]->uid) && $snapshot['conversations'][0]->uid !== '');
    t_same(1, count($snapshot['customLists']));
    t_same('ok', $snapshot['customLists'][0]->id);
    t_same(1, count($snapshot['deletedCustomLists']));
    t_same('gone', $snapshot['deletedCustomLists'][0]->id);
    t_same('es', $snapshot['locale']);

    t_same(null, sanitize_snapshot((object) ['cards' => null]));
    t_same(null, sanitize_snapshot((object) ['cards' => 'nope']));
    t_same(null, sanitize_snapshot((object) ['cards' => (object) []]));
    t_same(null, sanitize_snapshot([]));
    $empty = sanitize_snapshot((object) []);
    t_true($empty !== null);
    foreach (SNAPSHOT_ARRAY_KEYS as $key) {
        t_same([], $empty[$key], "empty snapshot {$key}");
    }
    $json = json_encode_throw($snapshot);
    $roundTrip = sanitize_snapshot_json($json);
    t_true($roundTrip !== null);
    t_same(count($snapshot['cards']), count($roundTrip['cards']));
    t_same('es', $roundTrip['locale']);
    t_same(null, sanitize_snapshot_json('{bad json'));
});

t_test('profile validation and password hashing', function (): void {
    t_expect_http(fn () => validate_new_password('short'), 400, 'invalidPassword');
    t_expect_http(fn () => validate_new_password(str_repeat('a', 201)), 400, 'invalidPassword');
    t_expect_http(fn () => validate_new_password("password\0with-null"), 400, 'invalidPassword');
    validate_new_password(T_TEST_PASSWORD);
    $hash = hash_password_value(T_TEST_PASSWORD);
    t_true(password_verify(T_TEST_PASSWORD, $hash));
    t_false(password_verify('wrong', $hash));
    t_expect_http(fn () => validate_admin_input_username('   '), 400, 'invalidUsername');
    t_same('admin', validate_admin_input_username('  admin  '));
    t_true(slugify_username('José María') === 'jose-maria', 'slugify transliterates');
});

t_test('schema migration renames user_ai_keys and adds the per-user base URL', function (): void {
    $pdo = db();
    run_schema_sql($pdo);
    t_true(schema_table_exists($pdo, 'user_ai_credentials'));
    t_true(schema_column_exists($pdo, 'user_ai_credentials', 'base_url'));

    // Recreate the legacy table and verify the idempotent migration upgrades it.
    $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
    $pdo->exec('DROP TABLE IF EXISTS `user_ai_credentials`');
    $pdo->exec(
        'CREATE TABLE `user_ai_keys` ('
        . 'user_id VARCHAR(64) NOT NULL, '
        . 'api_key VARCHAR(1024) NOT NULL, '
        . 'model VARCHAR(200) NULL, '
        . 'updated_at VARCHAR(32) NOT NULL, '
        . 'PRIMARY KEY (user_id), '
        . 'CONSTRAINT fk_user_ai_keys_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE'
        . ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
    $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');

    run_schema_sql($pdo);
    t_false(schema_table_exists($pdo, 'user_ai_keys'));
    t_true(schema_table_exists($pdo, 'user_ai_credentials'));
    t_true(schema_column_exists($pdo, 'user_ai_credentials', 'base_url'));
    run_schema_sql($pdo);
    t_true(schema_column_exists($pdo, 'user_ai_credentials', 'base_url'));
});

t_test('mysql schema, users, admin guards and session version bumps', function (): void {
    run_schema_sql(db());
    t_wipe();
    t_expect_http(
        fn () => create_user(['username' => '', 'displayName' => 'X', 'password' => T_TEST_PASSWORD]),
        400,
        'invalidUsername'
    );
    t_expect_http(
        fn () => create_user(['username' => 'bob', 'displayName' => ' ', 'password' => T_TEST_PASSWORD]),
        400,
        'displayNameRequired'
    );
    t_expect_http(
        fn () => create_user(['username' => 'bob', 'displayName' => 'Bob', 'password' => 'short']),
        400,
        'invalidPassword'
    );
    t_expect_http(
        fn () => create_user(['username' => 'bob', 'displayName' => 'Bob', 'password' => T_TEST_PASSWORD, 'role' => 'owner']),
        400,
        'invalidRole'
    );

    $admin = t_create_admin('Admin');
    t_same('admin', $admin['id']);
    t_same('admin', $admin['role']);
    t_true(str_starts_with($admin['passwordHash'], '$'));

    t_expect_http(
        fn () => create_user(['username' => 'admin', 'displayName' => 'Dup', 'password' => T_TEST_PASSWORD]),
        409,
        'duplicate'
    );
    t_expect_http(
        fn () => create_user(['username' => 'ADMIN', 'displayName' => 'Dup', 'password' => T_TEST_PASSWORD]),
        409,
        'duplicate'
    );

    t_same('admin', authenticate_local('admin', T_TEST_PASSWORD)['user']['id']);
    t_same('invalid', authenticate_local('admin', 'wrong')['reason']);
    t_same('invalid', authenticate_local('missing', T_TEST_PASSWORD)['reason']);

    t_expect_http(fn () => set_user_active($admin['id'], false), 409, 'lastAdmin');
    t_expect_http(fn () => set_user_role($admin['id'], 'member'), 409, 'lastAdmin');
    t_expect_http(fn () => delete_user($admin['id']), 409, 'lastAdmin');

    $admin2 = create_user(['username' => 'second', 'displayName' => 'Second', 'password' => T_TEST_PASSWORD, 'role' => 'admin']);
    t_same('second', $admin2['id']);
    $admin = set_user_active($admin['id'], false);
    t_same(false, $admin['active']);
    t_same('inactive', authenticate_local('admin', T_TEST_PASSWORD)['reason']);
    $admin = set_user_active($admin['id'], true);
    t_same(true, $admin['active']);
    $admin = set_user_role($admin['id'], 'member');
    t_same('member', $admin['role']);
    t_true(count_other_active_admins($admin['id']) >= 1);
    $admin = set_user_role($admin['id'], 'admin');
    t_same('admin', $admin['role']);

    $member = create_user(['username' => 'maria', 'displayName' => 'Maria', 'password' => T_TEST_PASSWORD, 'role' => 'member']);
    t_same('maria', $member['id']);
    t_same('member', $member['role']);
    $beforeRev = $member['sessionVersion'];
    $member = set_user_active($member['id'], false);
    t_same($beforeRev + 1, $member['sessionVersion']);
    $member = set_user_active($member['id'], true);
    t_same($beforeRev + 2, $member['sessionVersion']);
    $member = set_user_password($member['id'], 'new-password-456');
    t_same($beforeRev + 3, $member['sessionVersion']);
    t_same(true, authenticate_local('maria', 'new-password-456')['ok'] ?? false);
    t_same('invalid', authenticate_local('maria', T_TEST_PASSWORD)['reason']);
    $member = set_user_display_name($member['id'], 'Maria José');
    t_same('Maria José', $member['displayName']);
    $member = revoke_user_sessions($member['id']);
    t_same($beforeRev + 4, $member['sessionVersion']);

    t_expect_http(fn () => set_user_active('missing', true), 404, 'unknownUser');
    t_expect_http(fn () => delete_user('missing'), 404, 'unknownUser');
    delete_user($member['id']);
    t_same(null, find_user_by_id($member['id']));
    $public = public_user($admin2);
    t_false(array_key_exists('passwordHash', $public));
    t_false(array_key_exists('sessionVersion', $public));
    t_same(false, $public['aiKeySet']);
    t_same(null, $public['aiBaseUrl']);
    t_same(null, $public['aiModel']);

    t_expect_http(fn () => validate_ai_api_key_input(''), 400, 'invalidAiKey');
    t_expect_http(fn () => validate_ai_api_key_input("bad key"), 400, 'invalidAiKey');
    t_expect_http(fn () => validate_ai_api_key_input(123), 400, 'invalidAiKey');
    t_same(null, validate_ai_base_url_input(''));
    t_same('https://litellm/v1', validate_ai_base_url_input('  https://litellm/v1/  '));
    t_expect_http(fn () => validate_ai_base_url_input('http://litellm/v1'), 400, 'invalidAiBaseUrl');
    t_expect_http(fn () => validate_ai_base_url_input('not a url'), 400, 'invalidAiBaseUrl');
    t_expect_http(fn () => validate_ai_base_url_input(123), 400, 'invalidAiBaseUrl');
    t_same(null, validate_ai_model_input(''));
    t_same('my-model', validate_ai_model_input('  my-model  '));
    t_expect_http(fn () => validate_ai_model_input(str_repeat('m', 201)), 400, 'invalidAiModel');
    t_expect_http(fn () => validate_ai_model_input("bad\nmodel"), 400, 'invalidAiModel');

    update_user_ai_credentials(
        $admin2['id'],
        true,
        'https://litellm/v1',
        true,
        'sk-assigned-1',
        true,
        'assigned-model'
    );
    $withAi = find_user_by_id($admin2['id']);
    t_true($withAi !== null && $withAi['aiKeySet'] === true);
    t_same('https://litellm/v1', $withAi['aiBaseUrl']);
    t_same('assigned-model', $withAi['aiModel']);
    $publicAi = public_user($withAi);
    t_false(array_key_exists('apiKey', $publicAi));
    t_false(str_contains(json_encode_throw($publicAi), 'sk-assigned-1'));

    update_user_ai_credentials($admin2['id'], false, null, false, null, true, 'model-two');
    $withAi = find_user_by_id($admin2['id']);
    t_true($withAi !== null && $withAi['aiKeySet'] === true, 'omitting key keeps it');
    t_same('model-two', $withAi['aiModel']);
    t_same('https://litellm/v1', $withAi['aiBaseUrl']);
    update_user_ai_credentials($admin2['id'], true, 'https://other/v1', true, 'sk-assigned-2', false, null);
    $credentials = user_ai_credentials($admin2['id']);
    t_same('sk-assigned-2', $credentials['apiKey'] ?? null);
    t_same('https://other/v1', $credentials['baseUrl'] ?? null);
    t_same('model-two', $credentials['model'] ?? null);
    update_user_ai_credentials($admin2['id'], true, null, true, null, true, null);
    t_same(null, user_ai_credentials($admin2['id']));

    // URL, key and model must be complete together.
    t_expect_http(
        fn () => update_user_ai_credentials($admin2['id'], true, 'https://litellm/v1', true, 'sk-partial', false, null),
        400,
        'aiModelRequired'
    );
    t_expect_http(
        fn () => update_user_ai_credentials($admin2['id'], true, 'https://litellm/v1', false, null, true, 'm'),
        400,
        'aiKeyRequired'
    );
    update_user_ai_credentials($admin2['id'], true, 'https://litellm/v1', true, 'sk-kept', true, 'm');
    t_expect_http(
        fn () => update_user_ai_credentials($admin2['id'], false, null, false, null, true, null),
        400,
        'aiModelRequired'
    );
    t_expect_http(
        fn () => update_user_ai_credentials($admin2['id'], true, 'https://litellm/v1', true, null, false, null),
        400,
        'aiKeyRequired'
    );
    update_user_ai_credentials($admin2['id'], true, null, true, null, true, null);
    t_same(null, user_ai_credentials($admin2['id']));
    t_same(false, find_user_by_id($admin2['id'])['aiKeySet']);

    // A migrated partial row (key without URL/model) is not usable until completed.
    db()->prepare(
        'INSERT INTO user_ai_credentials (user_id, base_url, api_key, model, updated_at) VALUES (?, NULL, ?, NULL, ?)'
    )->execute([$admin2['id'], 'sk-legacy', now_iso()]);
    t_true(user_ai_credentials($admin2['id']) !== null);
    t_same(null, assigned_ai_connection($admin2['id']));
    t_expect_http(fn () => assigned_ai_require_connection($admin2['id']), 403, 'No AI server is assigned to this account.');
    update_user_ai_credentials($admin2['id'], true, 'https://litellm/v1', false, null, true, 'legacy-model');
    t_same('https://litellm/v1', assigned_ai_connection($admin2['id'])['baseUrl'] ?? null);
    update_user_ai_credentials($admin2['id'], true, null, true, null, true, null);

    $otherTmp = create_user(['username' => 'cascade', 'displayName' => 'Cascade', 'password' => T_TEST_PASSWORD]);
    update_user_ai_credentials($otherTmp['id'], true, 'https://litellm/v1', true, 'sk-cascade-user', true, 'm');
    delete_user($otherTmp['id']);
    $stmtKeys = db()->prepare('SELECT COUNT(*) FROM user_ai_credentials WHERE user_id = ?');
    $stmtKeys->execute([$otherTmp['id']]);
    t_same('0', (string) $stmtKeys->fetchColumn(), 'deleting a user removes the assigned credentials');
});

t_test('login rate limits are stored in mysql and expire', function (): void {
    t_wipe();
    $now = 1000000;
    $ipKey = 'ip:127.0.0.1';
    $userKey = 'user:alice';
    t_false(rate_limit_is_limited($ipKey, $now));
    for ($i = 0; $i < 4; $i++) {
        rate_limit_record_failure($ipKey, $now);
    }
    t_false(rate_limit_is_limited($ipKey, $now));
    rate_limit_record_failure($ipKey, $now);
    t_true(rate_limit_is_limited($ipKey, $now));
    t_false(rate_limit_is_limited($ipKey, $now + LOGIN_WINDOW_SECONDS + 1), 'old limit should expire');
    t_false(rate_limit_is_limited($ipKey, $now + 1), 'expired row should be cleared');

    rate_limit_record_failure($userKey, $now);
    for ($i = 0; $i < 4; $i++) {
        rate_limit_record_failure($userKey, $now + 10);
    }
    t_true(rate_limit_is_limited($userKey, $now + 20));
    rate_limit_clear($userKey);
    t_false(rate_limit_is_limited($userKey, $now + 20));

    rate_limit_record_failure('ip:old', $now - 90000);
    rate_limit_prune($now);
    $stmt = db()->query("SELECT COUNT(*) FROM login_attempts WHERE limiter_key = 'ip:old'");
    t_same('0', (string) $stmt->fetchColumn());
});

t_test('state store uses optimistic concurrency per account', function (): void {
    t_wipe();
    $a = t_create_admin('alice');
    $b = create_user(['username' => 'bob', 'displayName' => 'Bob', 'password' => T_TEST_PASSWORD]);

    $initial = get_state($a['id']);
    t_same(0, $initial['rev']);
    t_same(null, $initial['updatedAt']);
    t_same([], $initial['data']['cards']);

    $snapshot = sanitize_snapshot(t_obj([
        'cards' => [['id' => 'c1']],
        'quizResults' => [['at' => 1]],
        'locale' => 'nl',
    ]));
    $first = put_state($a['id'], 0, $snapshot);
    t_true($first['ok']);
    t_same(1, $first['rev']);
    t_true(is_string($first['updatedAt']) && $first['updatedAt'] !== '');
    $state = get_state($a['id']);
    t_same(1, $state['rev']);
    t_same(1, count($state['data']['cards']));
    t_true($state['data']['quizResults'][0]->uid !== '');
    t_same('nl', $state['data']['locale']);

    $conflict = put_state($a['id'], 0, sanitize_snapshot(t_obj(['cards' => []])));
    t_false($conflict['ok']);
    t_same(1, $conflict['state']['rev']);
    t_same(1, count($conflict['state']['data']['cards']));

    $second = put_state($a['id'], 1, sanitize_snapshot(t_obj(['cards' => []])));
    t_true($second['ok']);
    t_same(2, $second['rev']);
    t_same(2, get_state($a['id'])['rev']);
    t_same(0, get_state($b['id'])['rev'], 'other account state is isolated');
    t_false(put_state($b['id'], 1, sanitize_snapshot((object) []))['ok']);
    t_true(put_state($b['id'], 0, sanitize_snapshot((object) []))['ok']);
    t_same(1, get_state($b['id'])['rev']);
});

t_test('AI mode matrix and SSRF-safe base URL validation', function (): void {
    t_reset_ai_config();
    $cfg = &runtime_config();
    $cfg['ai']['key'] = '';
    $cfg['ai']['model'] = '';
    $cfg['ai']['base_url'] = 'https://api.openai.com/v1';
    $cfg['ai']['reasoning_effort'] = '';
    $cfg['ai']['allow_private_base_url'] = false;
    t_headers();

    t_true(ip_is_public('8.8.8.8'));
    t_true(ip_is_public('2606:4700:4700::1111'));
    t_false(ip_is_public('10.0.0.1'));
    t_false(ip_is_public('192.168.1.1'));
    t_false(ip_is_public('172.16.0.1'));
    t_false(ip_is_public('127.0.0.1'));
    t_false(ip_is_public('169.254.169.254'));
    t_false(ip_is_public('::1'));
    t_false(ip_is_public('fc00::1'));
    t_false(ip_is_public('fe80::1'));
    t_false(ip_is_public('::ffff:127.0.0.1'));
    t_false(ip_is_public('100.64.0.1'));

    // off: nothing is allowed, even with a full set of headers.
    $cfg['ai']['mode'] = 'off';
    t_same(['mode' => 'off', 'serverKey' => false, 'allowUserKey' => false, 'assignedAi' => false], ai_capability());
    t_headers('user-key', 'https://api.openai.com/v1', 'gpt-test');
    t_expect_http(fn () => resolve_ai_request(), 503);

    // byok: the browser key is mandatory; the server key is ignored.
    $cfg['ai']['mode'] = 'byok';
    $cfg['ai']['key'] = 'server-key';
    $cfg['ai']['model'] = 'server-model';
    t_same(['mode' => 'byok', 'serverKey' => false, 'allowUserKey' => true, 'assignedAi' => false], ai_capability());
    t_same([
        'mode' => 'byok',
        'serverKey' => false,
        'allowUserKey' => true,
        'assignedAi' => true,
    ], ai_capability(true));
    t_same([
        'mode' => 'byok',
        'serverKey' => false,
        'allowUserKey' => true,
        'assignedAi' => false,
    ], ai_capability());
    t_headers();
    t_expect_http(fn () => resolve_ai_request(), 400);
    t_headers('user-key', null, null);
    t_expect_http(fn () => resolve_ai_request(), 400, null);
    t_headers('user-key', 'https://api.openai.com/v1', 'user-model');
    $ai = resolve_ai_request();
    t_same('user-key', $ai['key']);
    t_same('https://api.openai.com/v1', $ai['base']);
    t_same('user-model', $ai['model']);
    t_false($ai['uses_server_key']);
    t_false($ai['allow_http']);

    // byok rejects non-HTTPS, credentials, queries, private IPs and local names.
    foreach ([
        'http://api.openai.com/v1',
        'https://user:pass@api.openai.com/v1',
        'https://api.openai.com/v1?x=1',
        'https://127.0.0.1/v1',
        'https://[::1]/v1',
        'https://10.1.2.3/v1',
        'https://169.254.169.254/latest',
        'https://localhost/v1',
        'https://metadata.google.internal/v1',
        'https://api.openai.com:99999/v1',
        'not a url',
    ] as $badUrl) {
        t_headers('user-key', $badUrl, 'user-model');
        t_expect_http(fn () => resolve_ai_request(), 400);
    }

    // server: uses the server key, ignores any user key.
    $cfg['ai']['mode'] = 'server';
    t_same(['mode' => 'server', 'serverKey' => true, 'allowUserKey' => false, 'assignedAi' => false], ai_capability());
    t_headers('ignored-user-key', 'https://evil.example/v1', 'ignored-model');
    $ai = resolve_ai_request();
    t_same('server-key', $ai['key']);
    t_same('server-model', $ai['model']);
    t_true($ai['uses_server_key']);
    t_headers();

    // server without key/model is unavailable instead of falling back to BYOK.
    $cfg['ai']['key'] = '';
    t_same(['mode' => 'server', 'serverKey' => false, 'allowUserKey' => false, 'assignedAi' => false], ai_capability());
    t_headers('user-key', 'https://api.openai.com/v1', 'user-model');
    t_expect_http(fn () => resolve_ai_request(), 503);

    // server private base is rejected by default, allowed only with the flag.
    $cfg['ai']['key'] = 'server-key';
    $cfg['ai']['base_url'] = 'http://127.0.0.1:9000/v1';
    t_expect_http(fn () => resolve_ai_request(), 500, null);
    $cfg['ai']['allow_private_base_url'] = true;
    $ai = resolve_ai_request();
    t_same('http://127.0.0.1:9000/v1', $ai['base']);
    t_true($ai['allow_http']);

    // both: a user key overrides; without one the server key is used.
    $cfg['ai']['mode'] = 'both';
    $cfg['ai']['base_url'] = 'https://api.openai.com/v1';
    $cfg['ai']['allow_private_base_url'] = false;
    t_same(['mode' => 'both', 'serverKey' => true, 'allowUserKey' => true, 'assignedAi' => false], ai_capability());
    t_headers('user-key', 'https://api.openai.com/v1', 'user-model');
    $ai = resolve_ai_request();
    t_same('user-key', $ai['key']);
    t_false($ai['uses_server_key']);
    t_headers();
    $ai = resolve_ai_request();
    t_same('server-key', $ai['key']);
    t_true($ai['uses_server_key']);

    // both with no server key still allows a user key, but requires one.
    $cfg['ai']['key'] = '';
    t_same(['mode' => 'both', 'serverKey' => false, 'allowUserKey' => true, 'assignedAi' => false], ai_capability());
    t_expect_http(fn () => resolve_ai_request(), 400);
    t_headers('user-key', 'https://api.openai.com/v1', 'user-model');
    $ai = resolve_ai_request();
    t_same('user-key', $ai['key']);
    t_reset_ai_config();
    t_headers();
});

t_test('assigned AI server URLs accept HTTPS and reject unsafe values', function (): void {
    $cases = [
        ['https://litellm/v1', 'https://litellm/v1'],
        ['https://litellm/v1/', 'https://litellm/v1'],
        ['https://litellm.example.test/v1', 'https://litellm.example.test/v1'],
        ['https://litellm:8443/v1', 'https://litellm:8443/v1'],
        ['  https://LiteLLM.example/v1  ', 'https://litellm.example/v1'],
        ['', null],
    ];
    foreach ($cases as [$input, $expected]) {
        t_same($expected, validate_ai_base_url_input($input), 'normalized ' . var_export($input, true));
    }
    $invalid = [
        'http://litellm/v1',
        'https://user:pass@litellm/v1',
        'https://litellm/v1?x=1',
        'https://litellm/v1#fragment',
        'not a url',
        'ftp://litellm/v1',
        'https:///v1',
        'https://' . str_repeat('a', 2040) . '/v1',
    ];
    foreach ($invalid as $input) {
        t_expect_http(fn () => validate_ai_base_url_input($input), 400, 'invalidAiBaseUrl');
    }
    t_expect_http(fn () => validate_ai_base_url_input(123), 400, 'invalidAiBaseUrl');
});

t_test('AI quota counts only server-key usage and resets by UTC day', function (): void {
    t_wipe();
    $user = t_create_admin('quota');
    t_ai_config(['mode' => 'server', 'key' => 'server-key', 'model' => 'mock-model', 'daily_limit' => 2]);
    consume_ai_quota($user['id']);
    consume_ai_quota($user['id']);
    $error = t_expect_http(fn () => consume_ai_quota($user['id']), 429);
    t_contains('Daily AI limit reached (2 calls). It resets at midnight.', $error->getMessage());
    $stmt = db()->prepare('SELECT `count` FROM ai_usage WHERE user_id = ? AND `day` = ?');
    $stmt->execute([$user['id'], gmdate('Y-m-d')]);
    t_same('2', (string) $stmt->fetchColumn());

    $other = create_user(['username' => 'other', 'displayName' => 'Other', 'password' => T_TEST_PASSWORD]);
    consume_ai_quota($other['id']);
    $stmt->execute([$other['id'], gmdate('Y-m-d')]);
    t_same('1', (string) $stmt->fetchColumn());

    t_ai_config(['daily_limit' => 0]);
    consume_ai_quota($user['id']);
    consume_ai_quota($user['id']);
    consume_ai_quota($user['id']);
    $stmt->execute([$user['id'], gmdate('Y-m-d')]);
    t_same('2', (string) $stmt->fetchColumn(), 'zero limit never increments usage');
    t_reset_ai_config();
});

t_test('AI parsers validate cards, lessons, readings and prepositions', function (): void {
    t_reset_ai_config();
    $cfg = &runtime_config();
    $cfg['ai']['mode'] = 'server';
    $cfg['ai']['key'] = 'k';
    $cfg['ai']['model'] = 'm';

    $cards = ai_parse_cards(
        json_encode_throw(['cards' => [
            ['nl' => 'de fiets', 'gloss' => ['en' => 'bicycle', 'es' => 'bicicleta', 'nl' => 'tweewieler'], 'example' => 'Ik ga met de fiets.'],
            ['nl' => 'De Fiets', 'gloss' => ['en' => 'bicycle', 'es' => 'bicicleta', 'nl' => 'tweewieler']],
            ['nl' => 'huis', 'gloss' => ['en' => 'house', 'es' => 'casa', 'nl' => 'woning']],
            ['nl' => 'het brood', 'gloss' => ['en' => 'bread', 'es' => 'pan', 'nl' => 'voedsel'], 'example' => 'Ik koop brood.'],
            ['nl' => 'geen uitleg', 'gloss' => ['en' => 'x']],
        ]]),
        'a0-a1-01',
        5,
        ['huis']
    );
    t_same(2, count($cards), 'duplicate and avoided cards are dropped');
    t_same('gen-a0-a1-01-de-fiets', $cards[0]['id']);
    t_same('bicycle', $cards[0]['gloss']['en']);
    t_same('het brood', $cards[1]['nl']);
    t_same('The AI returned invalid JSON. Try again.', t_expect_http(fn () => ai_parse_cards('no json here', 'deck', 2, []), 502)->getMessage());
    t_same('The AI returned no cards. Try again.', t_expect_http(fn () => ai_parse_cards('{"cards":null}', 'deck', 2, []), 502)->getMessage());
    t_same('The AI returned no usable cards. Try again.', t_expect_http(fn () => ai_parse_cards('{"cards":[{"nl":""}]}', 'deck', 2, []), 502)->getMessage());

    $exercise = [
        'prompt' => 'Ik weet dat hij ___.',
        'options' => ['komt', 'komen'],
        'answer' => 0,
        'explanation' => ['en' => 'Verb at the end', 'es' => 'Verbo al final', 'nl' => 'Werkwoord aan het eind'],
    ];
    $lessonRaw = json_encode_throw([
        'title' => ['en' => 'Title', 'es' => 'Título', 'nl' => 'Titel'],
        'rules' => ['en' => ['Rule one'], 'es' => ['Regla uno'], 'nl' => ['Regel een']],
        'exercises' => [$exercise, $exercise, $exercise, $exercise, $exercise],
    ]);
    $unit = content_data()['units']['a0-a1-01'];
    $lesson = ai_parse_lesson($lessonRaw, $unit);
    t_same(5, count($lesson['exercises']));
    t_true(str_starts_with($lesson['id'], 'gen-lesson-a0-a1-01'), 'lesson id prefix');
    t_same('Title', $lesson['title']['en']);
    $badExercise = $exercise;
    $badExercise['options'] = ['komt', 'komt'];
    $badLesson = json_encode_throw([
        'title' => ['en' => 'Title', 'es' => 'Título', 'nl' => 'Titel'],
        'rules' => ['en' => ['Rule one'], 'es' => ['Regla uno'], 'nl' => ['Regel een']],
        'exercises' => [$badExercise, $exercise, $exercise, $exercise, $exercise],
    ]);
    t_same('The AI returned an incomplete lesson. Try again.', t_expect_http(fn () => ai_parse_lesson($badLesson, $unit), 502)->getMessage());
    t_same('The AI returned invalid JSON. Try again.', t_expect_http(fn () => ai_parse_lesson(substr($lessonRaw, 0, -60), $unit), 502)->getMessage());

    $question = [
        'question' => 'Waar gaat de schrijver naartoe?',
        'options' => ['Naar de markt', 'Naar school'],
        'answer' => 0,
        'explanation' => ['en' => 'The text says the market', 'es' => 'El texto dice el mercado', 'nl' => 'De tekst zegt de markt'],
    ];
    $readingRaw = json_encode_throw([
        'title' => 'Een dag op de markt',
        'text' => 'Elke zaterdag ga ik naar de markt.',
        'questions' => [$question, $question, $question, $question],
    ]);
    $reading = ai_parse_reading($readingRaw, $unit);
    t_same(3, count($reading['questions']), 'extra questions are discarded');
    t_true(str_starts_with($reading['id'], 'gen-reading-a0-a1-01'), 'reading id prefix');
    $badQuestion = $question;
    $badQuestion['answer'] = 5;
    $badReadingRaw = json_encode_throw([
        'title' => 'Title',
        'text' => 'Text',
        'questions' => [$badQuestion, $question, $question],
    ]);
    t_same('The AI returned an incomplete reading. Try again.', t_expect_http(fn () => ai_parse_reading($badReadingRaw, $unit), 502)->getMessage());

    $sentencesRaw = json_encode_throw(['sentences' => [
        ['combination' => 'wachten op', 'prompt' => 'Ik wacht ___ de bus.', 'answer' => 'OP'],
        ['combination' => 'houden van', 'prompt' => 'Ik hou ___ mijn familie.', 'answer' => 'van'],
        ['combination' => 'denken aan', 'prompt' => 'Ik denk ___ morgen.', 'answer' => 'aan'],
        ['combination' => 'onbekend', 'prompt' => 'Fout ___ hier.', 'answer' => 'op'],
        ['combination' => 'wachten op', 'prompt' => 'Fout antwoord ___.', 'answer' => 'in'],
    ]]);
    $sentences = ai_parse_preposition_sentences($sentencesRaw);
    t_same(3, count($sentences));
    t_same('op', $sentences[0]['answer'], 'answers are lowercased');
    $tooFew = json_encode_throw(['sentences' => [
        ['combination' => 'wachten op', 'prompt' => 'Ik wacht ___ de bus.', 'answer' => 'op'],
    ]]);
    t_same('The AI returned too few valid sentences. Try again.', t_expect_http(fn () => ai_parse_preposition_sentences($tooFew), 502)->getMessage());

    // chat message validation happens before any provider call
    $parsed = ai_chat_messages(t_obj([
        'mode' => 'chat',
        'locale' => 'es',
        'unit' => 'a0-a1-01',
        'messages' => array_merge(
            array_fill(0, 14, ['role' => 'user', 'content' => 'Hoi']),
            [['role' => 'assistant', 'content' => 'Hallo'], ['role' => 'user', 'content' => 'Hoe gaat het?']]
        ),
    ]));
    t_same(12, count($parsed['messages']), 'only the last 12 messages are kept');
    t_same('Hoe gaat het?', $parsed['messages'][11]['content']);
    t_contains('Spanish', $parsed['system']);
    t_contains('Hello!', $parsed['system']);
    t_expect_http(fn () => ai_chat_messages(t_obj(['mode' => 'bad', 'messages' => [['role' => 'user', 'content' => 'x']]])), 400);
    t_expect_http(fn () => ai_chat_messages(t_obj(['mode' => 'chat', 'messages' => []])), 400);
    t_expect_http(fn () => ai_chat_messages(t_obj(['mode' => 'chat', 'messages' => [['role' => 'system', 'content' => 'x']]])), 400);
    t_expect_http(fn () => ai_chat_messages(t_obj(['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => str_repeat('a', 2001)]]])), 413);
    t_expect_http(fn () => handle_ai_generate(t_obj(['unit' => 'missing', 'count' => 3]), 'u'), 400);
    t_expect_http(fn () => handle_ai_generate(t_obj(['unit' => 'a0-a1-01', 'count' => 0]), 'u'), 400);
    t_expect_http(fn () => handle_ai_generate(t_obj(['unit' => 'a0-a1-01', 'count' => 21]), 'u'), 400);
    $cfg['ai']['mode'] = 'off';
    t_expect_http(fn () => handle_ai_test(new stdClass(), 'u'), 503, null);
    t_reset_ai_config();
});

t_test('AI provider integration with mock server, errors, quota and daily test', function (): void {
    global $t_mock_url;
    if ($t_mock_url === '') {
        t_fail('Mock provider is not running.');
    }
    t_wipe();
    $user = t_create_admin('ai');
    t_ai_config([
        'mode' => 'server',
        'key' => 'server-key',
        'base_url' => $t_mock_url,
        'model' => 'mock-model',
        'reasoning_effort' => '',
        'daily_limit' => 100,
        'timeout_seconds' => 10,
        'allow_private_base_url' => true,
    ]);
    t_headers();

    $chat = handle_ai_chat(t_obj([
        'mode' => 'chat',
        'locale' => 'en',
        'unit' => 'a0-a1-01',
        'messages' => [['role' => 'user', 'content' => 'Hoi']],
    ]), $user['id']);
    t_contains('Hallo!', $chat['reply']);
    $stmt = db()->prepare('SELECT `count` FROM ai_usage WHERE user_id = ? AND `day` = ?');
    $stmt->execute([$user['id'], gmdate('Y-m-d')]);
    t_same('1', (string) $stmt->fetchColumn());

    $correct = handle_ai_chat(t_obj([
        'mode' => 'correct',
        'locale' => 'nl',
        'messages' => [['role' => 'user', 'content' => 'Ik ga naar winkel.']],
    ]), $user['id']);
    t_contains('Corrected:', $correct['reply']);

    $generated = handle_ai_generate(t_obj(['unit' => 'a0-a1-01', 'count' => 2, 'avoid' => ['huis']]), $user['id']);
    t_same(2, count($generated['cards']));
    t_same('de fiets', $generated['cards'][0]['nl']);
    t_same('het brood', $generated['cards'][1]['nl']);

    $lesson = handle_ai_generate_grammar(t_obj(['unit' => 'a0-a1-01']), $user['id']);
    t_same(5, count($lesson['lesson']['exercises']));

    $reading = handle_ai_generate_reading(t_obj(['unit' => 'a0-a1-01', 'avoid' => ['Old title']]), $user['id']);
    t_same(3, count($reading['reading']['questions']));

    $prepositions = handle_ai_generate_prepositions(t_obj(['unit' => 'a0-a1-01']), $user['id']);
    t_same(3, count($prepositions['sentences']));

    $stmt->execute([$user['id'], gmdate('Y-m-d')]);
    t_same('6', (string) $stmt->fetchColumn(), 'six server-key calls consumed quota');

    // Quota is enforced before the provider is called.
    t_ai_config(['daily_limit' => 2]);
    t_expect_http(
        fn () => handle_ai_chat(t_obj(['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]]), $user['id']),
        429
    );
    t_ai_config(['daily_limit' => 0]);
    $reply = handle_ai_chat(t_obj(['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]]), $user['id']);
    t_contains('Hallo!', $reply['reply']);
    $stmt->execute([$user['id'], gmdate('Y-m-d')]);
    t_same('6', (string) $stmt->fetchColumn(), 'daily_limit=0 does not write usage');

    // Provider error shapes and messages.
    t_ai_config(['daily_limit' => 0, 'model' => 'mock-server-auth', 'key' => 'server-key']);
    $ok = handle_ai_test(new stdClass(), $user['id']);
    t_true($ok['ok']);
    t_same('OK', $ok['reply']);
    t_ai_config(['model' => 'mock-server-auth', 'key' => 'wrong-server-key']);
    $err = t_expect_http(fn () => handle_ai_chat(t_obj(['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]]), $user['id']), 502);
    t_same('The AI provider returned an error (401). Check the server log.', $err->getMessage());
    t_false(str_contains($err->getMessage(), 'wrong-server-key'));

    t_ai_config(['model' => 'mock-error']);
    $err = t_expect_http(fn () => handle_ai_chat(t_obj(['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]]), $user['id']), 502);
    t_same('The AI provider returned an error (500). Check the server log.', $err->getMessage());

    t_ai_config(['model' => 'mock-invalid-json']);
    $err = t_expect_http(fn () => handle_ai_generate(t_obj(['unit' => 'a0-a1-01', 'count' => 1]), $user['id']), 502);
    t_same('The AI returned invalid JSON. Try again.', $err->getMessage());

    t_ai_config(['model' => 'mock-length']);
    $err = t_expect_http(fn () => handle_ai_chat(t_obj(['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]]), $user['id']), 502);
    t_same('The AI reply was cut off before it finished. Try again.', $err->getMessage());

    t_ai_config(['model' => 'mock-empty']);
    $err = t_expect_http(fn () => handle_ai_chat(t_obj(['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]]), $user['id']), 502);
    t_same('The AI returned an empty reply.', $err->getMessage());

    t_ai_config(['model' => 'mock-redirect']);
    $err = t_expect_http(fn () => handle_ai_chat(t_obj(['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]]), $user['id']), 502);
    t_contains('The AI provider returned an error (302)', $err->getMessage());

    t_ai_config(['mode' => 'byok', 'key' => 'server-key', 'model' => 'user-model', 'allow_private_base_url' => false]);
    t_headers();
    t_expect_http(fn () => handle_ai_test(new stdClass(), $user['id']), 400, null);
    t_reset_ai_config();
    t_headers();
});

t_test('HTTP API: auth, cookies, CSRF, state, admin UI, installer and AI modes', function (): void {
    run_schema_sql(db());
    t_wipe();
    $admin = t_create_admin('admin');
    $base = '';
    $servers = [];
    try {
        [$proc, $log, $port, $stdin] = t_start_server(dirname(__DIR__) . '/dev-router.php');
        $servers[] = [$proc, $log, $stdin];
        $base = 'http://127.0.0.1:' . $port;

        // Unauthenticated and cross-site requests.
        $res = t_http($base, 'GET', '/api/me');
        t_same(401, $res['status']);
        t_same(['error' => 'Unauthorized'], $res['json']);
        $res = t_http($base, 'POST', '/api/login', ['username' => 'admin', 'password' => T_TEST_PASSWORD], null, ['Sec-Fetch-Site: cross-site']);
        t_same(403, $res['status']);
        t_same(['error' => 'Forbidden'], $res['json']);
        $res = t_http($base, 'POST', '/api/login', ['username' => 'admin', 'password' => T_TEST_PASSWORD], null, ['Origin: https://evil.example']);
        t_same(403, $res['status']);
        $res = t_http($base, 'POST', '/api/login', ['username' => 'admin', 'password' => T_TEST_PASSWORD], null, ['Origin: ' . $base, 'Sec-Fetch-Site: same-origin']);
        t_same(200, $res['status']);
        t_same(['ok' => true], $res['json']);
        $adminCookie = $res['cookie'];
        t_true($adminCookie !== null && str_contains($adminCookie, 'learndutch_session='));
        $setCookie = (string) t_set_cookie_header($res);
        t_contains('HttpOnly', $setCookie);
        t_contains('SameSite=Lax', $setCookie);
        t_false(stripos($setCookie, '; secure') !== false, 'local HTTP cookie should not be Secure');

        // Rate limiting: five failures for a user/IP then 429.
        for ($i = 0; $i < 5; $i++) {
            $res = t_http($base, 'POST', '/api/login', ['username' => 'ghost', 'password' => 'wrong']);
            t_same(401, $res['status']);
            t_same(['error' => 'invalid'], $res['json']);
        }
        $res = t_http($base, 'POST', '/api/login', ['username' => 'ghost', 'password' => 'wrong']);
        t_same(429, $res['status']);
        t_same(['error' => 'rate'], $res['json']);
        db()->exec('DELETE FROM login_attempts');

        // Inactive account login and disabled session invalidation later.
        $member = create_user(['username' => 'member', 'displayName' => 'Member', 'password' => T_TEST_PASSWORD]);
        set_user_active($member['id'], false);
        $res = t_http($base, 'POST', '/api/login', ['username' => 'member', 'password' => T_TEST_PASSWORD]);
        t_same(403, $res['status']);
        t_same(['error' => 'inactive'], $res['json']);
        set_user_active($member['id'], true);
        $res = t_http($base, 'POST', '/api/login', ['username' => 'member', 'password' => T_TEST_PASSWORD]);
        t_same(200, $res['status']);
        $memberCookie = $res['cookie'];
        t_true($memberCookie !== null);

        // /api/me exposes the capability but never the key.
        $res = t_http($base, 'GET', '/api/me', null, $adminCookie);
        t_same(200, $res['status']);
        t_same('admin', $res['json']['role']);
        t_same($admin['id'], $res['json']['id']);
        t_same('admin', $res['json']['username']);
        t_true(isset($res['json']['ai']));
        t_false(array_key_exists('key', $res['json']['ai']));
        t_same('byok', $res['json']['ai']['mode']);
        t_same(false, $res['json']['ai']['serverKey']);
        t_same(true, $res['json']['ai']['allowUserKey']);
        t_same(false, $res['json']['ai']['assignedAi']);

        // State API validation, sanitization, optimistic concurrency and CSRF.
        $res = t_http($base, 'GET', '/api/state', null, $adminCookie);
        t_same(200, $res['status']);
        t_same(0, $res['json']['rev']);
        t_same(null, $res['json']['updatedAt']);
        t_same([], $res['json']['data']['cards']);

        t_same(400, t_http($base, 'PUT', '/api/state', '{bad', $adminCookie)['status']);
        t_same(['error' => 'Invalid JSON'], t_http($base, 'PUT', '/api/state', '{bad', $adminCookie)['json']);
        t_same(['error' => 'Invalid revision'], t_http($base, 'PUT', '/api/state', ['baseRev' => -1, 'data' => []], $adminCookie)['json']);
        t_same(['error' => 'Invalid revision'], t_http($base, 'PUT', '/api/state', ['baseRev' => 1.5, 'data' => []], $adminCookie)['json']);
        t_same(['error' => 'Invalid state'], t_http($base, 'PUT', '/api/state', ['baseRev' => 0, 'data' => ['cards' => 'no']], $adminCookie)['json']);
        t_same(403, t_http($base, 'PUT', '/api/state', ['baseRev' => 0, 'data' => []], $adminCookie, ['Sec-Fetch-Site: cross-site'])['status']);
        t_same(401, t_http($base, 'PUT', '/api/state', ['baseRev' => 0, 'data' => []])['status']);

        $payload = [
            'baseRev' => 0,
            'data' => [
                'cards' => [['id' => 'card-1', 'box' => 2]],
                'quizResults' => [['at' => 10]],
                'customLists' => [
                    ['id' => 'list-1', 'name' => 'Mijn lijst', 'kind' => 'verbs', 'items' => [], 'createdAt' => 1, 'updatedAt' => 2],
                    ['id' => 'bad', 'name' => '', 'kind' => 'verbs', 'items' => [], 'createdAt' => 1, 'updatedAt' => 2],
                ],
                'locale' => 'es',
            ],
        ];
        $res = t_http($base, 'PUT', '/api/state', $payload, $adminCookie);
        t_same(200, $res['status']);
        t_same(1, $res['json']['rev']);
        t_true(is_string($res['json']['updatedAt']));
        $res = t_http($base, 'GET', '/api/state', null, $adminCookie);
        t_same(1, $res['json']['rev']);
        t_same(1, count($res['json']['data']['cards']));
        t_true($res['json']['data']['quizResults'][0]['uid'] !== '');
        t_same(1, count($res['json']['data']['customLists']));
        t_same('es', $res['json']['data']['locale']);

        $conflict = t_http($base, 'PUT', '/api/state', $payload, $adminCookie);
        t_same(409, $conflict['status']);
        t_same('conflict', $conflict['json']['error']);
        t_same(1, $conflict['json']['rev']);
        t_same(1, count($conflict['json']['data']['cards']));
        t_same(2, t_http($base, 'PUT', '/api/state', ['baseRev' => 1, 'data' => ['cards' => []]], $adminCookie)['json']['rev']);

        // Admin user API and role guards.
        t_same(403, t_http($base, 'GET', '/api/users', null, $memberCookie)['status']);
        t_same(403, t_http($base, 'POST', '/api/users', ['username' => 'x'], $memberCookie)['status']);
        $res = t_http($base, 'GET', '/api/users', null, $adminCookie);
        t_same(200, $res['status']);
        t_same(2, count($res['json']['users']));

        $res = t_http($base, 'POST', '/api/users', ['username' => 'newbie', 'displayName' => 'New Bie', 'password' => T_TEST_PASSWORD, 'role' => 'member'], $adminCookie);
        t_same(201, $res['status']);
        $newUser = $res['json']['user'];
        t_same('newbie', $newUser['id']);
        t_same('member', $newUser['role']);
        t_same(true, $newUser['active']);
        t_false(array_key_exists('passwordHash', $newUser));
        t_false(array_key_exists('sessionVersion', $newUser));
        t_same(['error' => 'duplicate'], t_http($base, 'POST', '/api/users', ['username' => 'newbie', 'displayName' => 'Dup', 'password' => T_TEST_PASSWORD], $adminCookie)['json']);
        t_same(['error' => 'invalidUsername'], t_http($base, 'POST', '/api/users', ['username' => '  ', 'displayName' => 'X', 'password' => T_TEST_PASSWORD], $adminCookie)['json']);
        t_same(['error' => 'displayNameRequired'], t_http($base, 'POST', '/api/users', ['username' => 'valid', 'displayName' => ' ', 'password' => T_TEST_PASSWORD], $adminCookie)['json']);
        t_same(['error' => 'invalidPassword'], t_http($base, 'POST', '/api/users', ['username' => 'valid', 'displayName' => 'Valid', 'password' => 'short'], $adminCookie)['json']);

        // Admin AI server create, update, clear and never expose the key.
        t_same(['error' => 'invalidAiKey'], t_http($base, 'POST', '/api/users', ['username' => 'badkey', 'displayName' => 'Bad', 'password' => T_TEST_PASSWORD, 'aiApiKey' => 'bad key'], $adminCookie)['json']);
        t_same(['error' => 'aiKeyRequired'], t_http($base, 'POST', '/api/users', ['username' => 'nomodelkey', 'displayName' => 'Bad', 'password' => T_TEST_PASSWORD, 'aiModel' => 'm'], $adminCookie)['json']);
        t_same(['error' => 'invalidAiBaseUrl'], t_http($base, 'POST', '/api/users', ['username' => 'badurl', 'displayName' => 'Bad', 'password' => T_TEST_PASSWORD, 'aiApiKey' => 'sk-ok', 'aiBaseUrl' => 'http://litellm/v1', 'aiModel' => 'm'], $adminCookie)['json']);
        t_same(['error' => 'invalidAiModel'], t_http($base, 'POST', '/api/users', ['username' => 'badmodel', 'displayName' => 'Bad', 'password' => T_TEST_PASSWORD, 'aiApiKey' => 'sk-ok', 'aiBaseUrl' => 'https://litellm/v1', 'aiModel' => str_repeat('m', 201)], $adminCookie)['json']);
        $res = t_http($base, 'POST', '/api/users', ['username' => 'withai', 'displayName' => 'With AI', 'password' => T_TEST_PASSWORD, 'aiApiKey' => 'sk-with-ai', 'aiBaseUrl' => 'https://litellm/v1', 'aiModel' => 'model-one'], $adminCookie);
        t_same(201, $res['status']);
        $withAi = $res['json']['user'];
        t_true($withAi['aiKeySet'] === true);
        t_same('https://litellm/v1', $withAi['aiBaseUrl']);
        t_same('model-one', $withAi['aiModel']);
        t_false(str_contains($res['body'], 'sk-with-ai'));
        $res = t_http($base, 'PATCH', '/api/users/' . $withAi['id'], ['aiApiKey' => 'sk-replaced', 'aiBaseUrl' => 'https://litellm2/v1', 'aiModel' => 'model-two'], $adminCookie);
        t_same(200, $res['status']);
        t_true($res['json']['user']['aiKeySet'] === true);
        t_same('https://litellm2/v1', $res['json']['user']['aiBaseUrl']);
        t_same('model-two', $res['json']['user']['aiModel']);
        t_false(str_contains($res['body'], 'sk-replaced'));
        $res = t_http($base, 'PATCH', '/api/users/' . $withAi['id'], ['aiBaseUrl' => 'https://litellm3/v1'], $adminCookie);
        t_same(200, $res['status']);
        t_same('https://litellm3/v1', $res['json']['user']['aiBaseUrl']);
        t_same('model-two', $res['json']['user']['aiModel']);
        t_same(['error' => 'invalidAiKey'], t_http($base, 'PATCH', '/api/users/' . $withAi['id'], ['aiApiKey' => 'bad key'], $adminCookie)['json']);
        t_same(['error' => 'invalidAiBaseUrl'], t_http($base, 'PATCH', '/api/users/' . $withAi['id'], ['aiBaseUrl' => 'https://litellm/v1?x=1'], $adminCookie)['json']);
        t_same(['error' => 'invalidAiModel'], t_http($base, 'PATCH', '/api/users/' . $withAi['id'], ['aiModel' => "bad\nmodel"], $adminCookie)['json']);
        t_same(['error' => 'aiModelRequired'], t_http($base, 'PATCH', '/api/users/' . $withAi['id'], ['aiModel' => ''], $adminCookie)['json']);
        $res = t_http($base, 'PATCH', '/api/users/' . $withAi['id'], ['aiApiKey' => ''], $adminCookie);
        t_same(200, $res['status']);
        t_false($res['json']['user']['aiKeySet']);
        t_same(null, $res['json']['user']['aiBaseUrl']);
        t_same(null, $res['json']['user']['aiModel']);
        t_same(['error' => 'aiKeyRequired'], t_http($base, 'PATCH', '/api/users/' . $withAi['id'], ['aiModel' => 'orphan-model'], $adminCookie)['json']);
        t_same(['error' => 'aiBaseUrlRequired'], t_http($base, 'PATCH', '/api/users/' . $withAi['id'], ['aiApiKey' => 'sk-orphan', 'aiModel' => 'orphan-model'], $adminCookie)['json']);
        $res = t_http($base, 'GET', '/api/users', null, $adminCookie);
        t_false(str_contains($res['body'], 'sk-with-ai'));
        t_false(str_contains($res['body'], 'sk-replaced'));
        t_same(200, t_http($base, 'DELETE', '/api/users/' . $withAi['id'], null, $adminCookie)['status']);

        t_same(['error' => 'invalidRequest'], t_http($base, 'PATCH', '/api/users/' . $newUser['id'], ['active' => 'no'], $adminCookie)['json']);
        t_same(['error' => 'invalidRole'], t_http($base, 'PATCH', '/api/users/' . $newUser['id'], ['role' => 'owner'], $adminCookie)['json']);
        t_same(['error' => 'invalidPassword'], t_http($base, 'PATCH', '/api/users/' . $newUser['id'], ['password' => 'short'], $adminCookie)['json']);
        t_same(['error' => 'displayNameRequired'], t_http($base, 'PATCH', '/api/users/' . $newUser['id'], ['displayName' => ' '], $adminCookie)['json']);
        t_same(['error' => 'unknownUser'], t_http($base, 'PATCH', '/api/users/missing', ['displayName' => 'X'], $adminCookie)['json']);
        t_same(['error' => 'unknownUser'], t_http($base, 'DELETE', '/api/users/missing', null, $adminCookie)['json']);

        t_same(['error' => 'lastAdmin'], t_http($base, 'PATCH', '/api/users/' . $admin['id'], ['role' => 'member'], $adminCookie)['json']);
        t_same(['error' => 'lastAdmin'], t_http($base, 'PATCH', '/api/users/' . $admin['id'], ['active' => false], $adminCookie)['json']);
        t_same(['error' => 'lastAdmin'], t_http($base, 'DELETE', '/api/users/' . $admin['id'], null, $adminCookie)['json']);

        $res = t_http($base, 'POST', '/api/users', ['username' => 'secondadmin', 'displayName' => 'Second Admin', 'password' => T_TEST_PASSWORD, 'role' => 'admin'], $adminCookie);
        t_same(201, $res['status']);
        $secondAdmin = $res['json']['user'];
        $res = t_http($base, 'PATCH', '/api/users/' . $secondAdmin['id'], ['role' => 'member'], $adminCookie);
        t_same(200, $res['status']);
        t_same('member', $res['json']['user']['role']);

        // Display name change streams through; password change and revoke kill sessions.
        $res = t_http($base, 'PATCH', '/api/users/' . $newUser['id'], ['displayName' => 'Nieuwe Naam'], $adminCookie);
        t_same(200, $res['status']);
        t_same('Nieuwe Naam', $res['json']['user']['displayName']);
        $loginNewbie = t_http($base, 'POST', '/api/login', ['username' => 'newbie', 'password' => T_TEST_PASSWORD], null, ['Origin: ' . $base, 'Sec-Fetch-Site: same-origin']);
        t_same(200, $loginNewbie['status']);
        $newbieCookie = $loginNewbie['cookie'];
        t_same(200, t_http($base, 'GET', '/api/me', null, $newbieCookie)['status']);
        t_same(200, t_http($base, 'PATCH', '/api/users/' . $newUser['id'], ['password' => 'brand-new-password'], $adminCookie)['status']);
        t_same(401, t_http($base, 'GET', '/api/me', null, $newbieCookie)['status']);
        t_same(['error' => 'invalid'], t_http($base, 'POST', '/api/login', ['username' => 'newbie', 'password' => T_TEST_PASSWORD])['json']);
        db()->exec('DELETE FROM login_attempts');
        $res = t_http($base, 'POST', '/api/login', ['username' => 'newbie', 'password' => 'brand-new-password']);
        t_same(200, $res['status']);
        $newbieCookie = $res['cookie'];
        t_same(200, t_http($base, 'GET', '/api/me', null, $newbieCookie)['status']);
        t_same(200, t_http($base, 'PATCH', '/api/users/' . $newUser['id'], ['revoke' => true], $adminCookie)['status']);
        t_same(401, t_http($base, 'GET', '/api/me', null, $newbieCookie)['status']);
        t_same(200, t_http($base, 'DELETE', '/api/users/' . $newUser['id'], null, $adminCookie)['status']);
        t_same(404, t_http($base, 'DELETE', '/api/users/' . $newUser['id'], null, $adminCookie)['status']);

        // AI routes: authenticated user with no BYOK key gets 400, not 401.
        $res = t_http($base, 'POST', '/api/chat', ['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]], $adminCookie);
        t_same(400, $res['status']);
        t_same(['error' => 'API key required. Add your key in Settings.'], $res['json']);
        $res = t_http($base, 'POST', '/api/ai-test', [], $adminCookie);
        t_same(400, $res['status']);
        t_same(['error' => 'API key required. Add your key in Settings.'], $res['json']);
        $res = t_http($base, 'POST', '/api/chat', ['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]]);
        t_same(400, $res['status']);
        t_same(['error' => 'API key required. Add your key in Settings.'], $res['json']);
        t_same(404, t_http($base, 'GET', '/api/nope', null, $adminCookie)['status']);
        t_same(405, t_http($base, 'GET', '/api/chat', null, $adminCookie)['status']);
        t_same(200, t_http($base, 'GET', '/api/state', null, $adminCookie)['status'], 'state GET is allowed');

        // One-time schema migration endpoint is token-protected and idempotent.
        t_same(405, t_http($base, 'GET', '/api/migrate.php')['status']);
        t_same(403, t_http($base, 'POST', '/api/migrate.php', ['token' => 'wrong'])['status']);
        $res = t_http($base, 'POST', '/api/migrate.php', ['token' => load_config()['setup']['token']]);
        t_same(200, $res['status']);
        t_same(['ok' => true], $res['json']);

        // Installer: GET status, wrong token, and refusal once users exist.
        $res = t_http($base, 'GET', '/api/install.php', null, null, ['Accept: application/json']);
        t_same(200, $res['status']);
        t_same(true, $res['json']['ready']);
        t_same(true, $res['json']['authSecretConfigured']);
        t_same(3, $res['json']['users']);
        t_same(false, $res['json']['needsSetup']);
        $res = t_http($base, 'POST', '/api/install.php', ['token' => 'wrong', 'username' => 'x', 'displayName' => 'X', 'password' => T_TEST_PASSWORD]);
        t_same(403, $res['status']);
        $res = t_http($base, 'POST', '/api/install.php', ['token' => load_config()['setup']['token'], 'username' => 'x', 'displayName' => 'X', 'password' => T_TEST_PASSWORD]);
        t_same(410, $res['status']);

        // Logout returns 303 to the guest home page and clears the cookie.
        $res = t_http($base, 'GET', '/api/logout', null, $adminCookie);
        t_same(303, $res['status']);
        t_same('/', t_header($res, 'location'));
        $clearCookie = (string) t_set_cookie_header($res);
        t_contains('learndutch_session=', $clearCookie);
        t_true(str_contains($clearCookie, 'expires=') || str_contains($clearCookie, 'Max-Age=0'));

        // A second server with AI_MODE=off and a third with both+server key.
        [$offProc, $offLog, $offPort, $offStdin] = t_start_server(dirname(__DIR__) . '/dev-router.php', ['AI_MODE' => 'off']);
        $servers[] = [$offProc, $offLog, $offStdin];
        $offBase = 'http://127.0.0.1:' . $offPort;
        $res = t_http($offBase, 'POST', '/api/chat', ['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]], $adminCookie);
        t_same(503, $res['status']);
        t_same(['error' => 'AI is disabled on this server.'], $res['json']);
        $res = t_http($offBase, 'GET', '/api/me', null, $adminCookie);
        t_same(['mode' => 'off', 'serverKey' => false, 'allowUserKey' => false, 'assignedAi' => false], $res['json']['ai']);
        $res = t_http($offBase, 'POST', '/api/ai-test', [], $adminCookie);
        t_same(503, $res['status']);

        [$bothProc, $bothLog, $bothPort, $bothStdin] = t_start_server(dirname(__DIR__) . '/dev-router.php', [
            'AI_MODE' => 'both',
            'AI_API_KEY' => 'super-secret-server-key',
            'AI_MODEL' => 'mock-model',
            'AI_BASE_URL' => 'https://api.openai.com/v1',
        ]);
        $servers[] = [$bothProc, $bothLog, $bothStdin];
        $bothBase = 'http://127.0.0.1:' . $bothPort;
        $res = t_http($bothBase, 'GET', '/api/me', null, $adminCookie);
        t_same(200, $res['status']);
        t_same(['mode' => 'both', 'serverKey' => true, 'allowUserKey' => true, 'assignedAi' => false], $res['json']['ai']);
        t_false(str_contains($res['body'], 'super-secret-server-key'), '/api/me must never leak the server key');
        $res = t_http($bothBase, 'GET', '/api/ai-capability');
        t_same(200, $res['status']);
        t_same(['mode' => 'both', 'serverKey' => true, 'allowUserKey' => true, 'assignedAi' => false], $res['json']);
        $res = t_http($bothBase, 'POST', '/api/chat', ['mode' => 'chat', 'messages' => [['role' => 'user', 'content' => 'Hoi']]]);
        t_same(403, $res['status']);
        t_same(['error' => 'Sign in to use the server AI key, or add your own API key in Settings.'], $res['json']);

        // Assigned AI is advertised only to signed-in users with a complete server config.
        update_user_ai_credentials(
            $admin['id'],
            true,
            'https://litellm/v1',
            true,
            'assigned-secret-key',
            true,
            'assigned-model'
        );
        $res = t_http($base, 'GET', '/api/me', null, $adminCookie);
        t_same(200, $res['status']);
        t_same(true, $res['json']['ai']['assignedAi']);
        t_false(str_contains($res['body'], 'assigned-secret-key'));
        t_false(str_contains($res['body'], 'litellm/v1'), '/api/me must not expose the assigned server URL');
        $res = t_http($base, 'GET', '/api/users', null, $adminCookie);
        t_same(200, $res['status']);
        $listedAdmin = array_values(array_filter($res['json']['users'], static fn (array $u): bool => $u['id'] === $admin['id']))[0] ?? null;
        t_true($listedAdmin !== null && ($listedAdmin['aiKeySet'] ?? null) === true);
        t_same('https://litellm/v1', $listedAdmin['aiBaseUrl'] ?? null);
        t_same('assigned-model', $listedAdmin['aiModel'] ?? null);
        t_false(str_contains($res['body'], 'assigned-secret-key'));

        [$assignedProc, $assignedLog, $assignedPort, $assignedStdin] = t_start_server(dirname(__DIR__) . '/dev-router.php', [
            'AI_MODE' => 'byok',
            'AI_API_KEY' => '',
        ]);
        $servers[] = [$assignedProc, $assignedLog, $assignedStdin];
        $assignedBase = 'http://127.0.0.1:' . $assignedPort;
        $res = t_http($assignedBase, 'GET', '/api/me', null, $adminCookie);
        t_same(200, $res['status']);
        t_same([
            'mode' => 'byok',
            'serverKey' => false,
            'allowUserKey' => true,
            'assignedAi' => true,
        ], $res['json']['ai']);
        t_false(str_contains($res['body'], 'assigned-secret-key'), '/api/me must never leak the assigned key');
        t_false(str_contains($res['body'], 'litellm/v1'), '/api/me must not expose the assigned base URL');
        $res = t_http($assignedBase, 'GET', '/api/ai-capability');
        t_same(200, $res['status']);
        t_same([
            'mode' => 'byok',
            'serverKey' => false,
            'allowUserKey' => true,
            'assignedAi' => false,
        ], $res['json']);
        t_false(str_contains($res['body'], 'litellm/v1'), 'guest capability must not reveal the assigned base URL');
        update_user_ai_credentials($admin['id'], true, null, true, null, true, null);
        $res = t_http($assignedBase, 'GET', '/api/me', null, $adminCookie);
        t_same(false, $res['json']['ai']['assignedAi']);
    } finally {
        foreach ($servers as [$proc, $log, $stdin]) {
            if (is_resource($stdin)) {
                fclose($stdin);
            }
            if (is_resource($proc)) {
                proc_terminate($proc);
                proc_close($proc);
            }
            @unlink($log);
        }
    }
});

t_test('assigned AI prepare/complete routes require auth, validate and count quota', function (): void {
    t_wipe();
    $user = t_create_admin('intra');
    update_user_ai_credentials(
        $user['id'],
        true,
        'https://litellm/v1',
        true,
        'assigned-virtual-key',
        true,
        'litellm-default-model'
    );
    $server = t_start_server(dirname(__DIR__) . '/dev-router.php', [
        'AI_MODE' => 'byok',
        'AI_API_KEY' => 'super-secret-server-key',
        'AI_MODEL' => 'server-model',
        'AI_BASE_URL' => 'http://127.0.0.1:1/v1',
        'AI_ALLOW_PRIVATE_BASE_URL' => 'true',
        'AI_DAILY_LIMIT' => '5',
    ]);
    try {
        $base = 'http://127.0.0.1:' . $server[2];
        $login = t_http($base, 'POST', '/api/login', [
            'username' => 'intra',
            'password' => T_TEST_PASSWORD,
        ]);
        t_same(200, $login['status']);
        $cookie = $login['cookie'];
        t_true($cookie !== null && str_contains($cookie, 'learndutch_session='));

        // Assigned credentials are advertised as capability only, never leaked.
        $res = t_http($base, 'GET', '/api/me', null, $cookie);
        t_same(200, $res['status']);
        t_same(true, $res['json']['ai']['assignedAi']);
        t_false(array_key_exists('apiKey', $res['json']['ai']));
        t_false(array_key_exists('baseUrl', $res['json']['ai']));
        t_false(str_contains($res['body'], 'assigned-virtual-key'));
        t_false(str_contains($res['body'], 'litellm/v1'));

        $chatBody = [
            'mode' => 'chat',
            'locale' => 'en',
            'unit' => 'a0-a1-01',
            'messages' => [['role' => 'user', 'content' => 'Hoi']],
        ];
        $generateBody = ['unit' => 'a0-a1-01', 'count' => 1, 'avoid' => []];
        $grammarBody = ['unit' => 'a0-a1-01'];
        $readingBody = ['unit' => 'a0-a1-01', 'avoid' => []];
        $prepositionsBody = ['unit' => 'a0-a1-01'];

        $exercise = [
            'prompt' => 'Ik weet dat hij ___.',
            'options' => ['komt', 'komen'],
            'answer' => 0,
            'explanation' => ['en' => 'Verb at the end', 'es' => 'Verbo al final', 'nl' => 'Werkwoord aan het eind'],
        ];
        $question = [
            'question' => 'Waar gaat hij naartoe?',
            'options' => ['Naar de markt', 'Naar school'],
            'answer' => 0,
            'explanation' => ['en' => 'The market', 'es' => 'El mercado', 'nl' => 'De markt'],
        ];
        $rawByRoute = [
            'chat' => '  Hallo! Hoe gaat het?  ',
            'generate' => json_encode_throw(['cards' => [[
                'nl' => 'de fiets',
                'gloss' => ['en' => 'bicycle', 'es' => 'bicicleta', 'nl' => 'tweewieler'],
                'example' => 'Ik ga met de fiets naar school.',
            ]]]),
            'generate-grammar' => json_encode_throw([
                'title' => ['en' => 'Title', 'es' => 'Título', 'nl' => 'Titel'],
                'rules' => ['en' => ['Rule one'], 'es' => ['Regla uno'], 'nl' => ['Regel een']],
                'exercises' => array_fill(0, 5, $exercise),
            ]),
            'generate-reading' => json_encode_throw([
                'title' => 'Een dag op de markt',
                'text' => 'Elke zaterdag ga ik naar de markt in het centrum van de stad.',
                'questions' => array_fill(0, 3, $question),
            ]),
            'generate-prepositions' => json_encode_throw(['sentences' => [
                ['combination' => 'wachten op', 'prompt' => 'Ik wacht ___ de bus.', 'answer' => 'op'],
                ['combination' => 'houden van', 'prompt' => 'Ik hou ___ mijn familie.', 'answer' => 'van'],
                ['combination' => 'denken aan', 'prompt' => 'Ik denk ___ morgen.', 'answer' => 'aan'],
            ]]),
        ];
        $bodies = [
            'chat' => $chatBody,
            'generate' => $generateBody,
            'generate-grammar' => $grammarBody,
            'generate-reading' => $readingBody,
            'generate-prepositions' => $prepositionsBody,
        ];

        // Authentication and CSRF/auth guards.
        $res = t_http($base, 'POST', '/api/ai-prepare', ['route' => 'chat', 'body' => $chatBody]);
        t_same(401, $res['status']);
        $res = t_http($base, 'POST', '/api/ai-complete', [
            'route' => 'chat',
            'body' => $chatBody,
            'raw' => 'Hallo!',
        ]);
        t_same(401, $res['status']);
        t_same(405, t_http($base, 'GET', '/api/ai-prepare', null, $cookie)['status']);
        t_same(405, t_http($base, 'GET', '/api/ai-complete', null, $cookie)['status']);
        t_same(403, t_http($base, 'POST', '/api/ai-prepare', ['route' => 'chat', 'body' => $chatBody], $cookie, ['Sec-Fetch-Site: cross-site'])['status']);

        // Invalid route/body/raw input.
        $res = t_http($base, 'POST', '/api/ai-prepare', ['route' => 'unknown', 'body' => $chatBody], $cookie);
        t_same(400, $res['status']);
        t_same(['error' => 'Unknown AI route.'], $res['json']);
        $res = t_http($base, 'POST', '/api/ai-prepare', ['route' => 'generate', 'body' => ['unit' => 'a0-a1-01', 'count' => 0]], $cookie);
        t_same(400, $res['status']);
        $res = t_http($base, 'POST', '/api/ai-complete', [
            'route' => 'generate',
            'body' => $generateBody,
            'raw' => 'not json',
        ], $cookie);
        t_same(502, $res['status']);
        $res = t_http($base, 'POST', '/api/ai-complete', [
            'route' => 'chat',
            'body' => $chatBody,
            'raw' => 123,
        ], $cookie);
        t_same(400, $res['status']);
        $res = t_http($base, 'POST', '/api/ai-complete', [
            'route' => 'chat',
            'body' => $chatBody,
            'raw' => '   ',
        ], $cookie);
        t_same(502, $res['status']);

        // Every route prepares a provider request and completes its fake reply.
        foreach ($bodies as $route => $body) {
            $prepared = t_http($base, 'POST', '/api/ai-prepare', ['route' => $route, 'body' => $body], $cookie);
            t_same(200, $prepared['status'], $route . ' prepare status');
            t_same('litellm-default-model', $prepared['json']['request']['model'] ?? null);
            t_true(is_array($prepared['json']['request']['messages'] ?? null), $route . ' prepare messages');
            t_true(is_int($prepared['json']['request']['max_tokens'] ?? null), $route . ' prepare max_tokens');
            t_true(is_numeric($prepared['json']['request']['temperature'] ?? null), $route . ' prepare temperature');
            if ($route === 'chat') {
                t_false(array_key_exists('response_format', $prepared['json']['request']), $route . ' chat is not JSON mode');
            } else {
                t_same(['type' => 'json_object'], $prepared['json']['request']['response_format'] ?? null);
            }
            t_same([
                'baseUrl' => 'https://litellm/v1',
                'apiKey' => 'assigned-virtual-key',
            ], $prepared['json']['connection'] ?? null);

            $completed = t_http($base, 'POST', '/api/ai-complete', [
                'route' => $route,
                'body' => $body,
                'raw' => $rawByRoute[$route],
            ], $cookie);
            t_same(200, $completed['status'], $route . ' complete status');
            t_false(str_contains($completed['body'], 'assigned-virtual-key'), $route . ' complete must not leak assigned key');
            t_false(str_contains($completed['body'], 'super-secret-server-key'), $route . ' complete must not leak server key');
            if ($route === 'chat') {
                t_same(['reply' => 'Hallo! Hoe gaat het?'], $completed['json']);
            } elseif ($route === 'generate') {
                t_same(1, count($completed['json']['cards']));
                t_same('de fiets', $completed['json']['cards'][0]['nl']);
            } elseif ($route === 'generate-grammar') {
                t_same(5, count($completed['json']['lesson']['exercises']));
            } elseif ($route === 'generate-reading') {
                t_same(3, count($completed['json']['reading']['questions']));
            } elseif ($route === 'generate-prepositions') {
                t_same(3, count($completed['json']['sentences']));
            }
        }

        // ai-test works without consuming quota.
        $res = t_http($base, 'POST', '/api/ai-prepare', ['route' => 'ai-test', 'body' => new stdClass()], $cookie);
        t_same(200, $res['status']);
        t_same('Reply with OK.', $res['json']['request']['messages'][0]['content'] ?? null);
        t_same('assigned-virtual-key', $res['json']['connection']['apiKey'] ?? null);
        $res = t_http($base, 'POST', '/api/ai-complete', ['route' => 'ai-test', 'body' => new stdClass(), 'raw' => 'OK'], $cookie);
        t_same(200, $res['status']);
        t_same(['ok' => true, 'reply' => 'OK'], $res['json']);

        $stmt = db()->prepare('SELECT `count` FROM ai_usage WHERE user_id = ? AND `day` = ?');
        $stmt->execute([$user['id'], gmdate('Y-m-d')]);
        t_same('5', (string) $stmt->fetchColumn(), 'five normal prepares consumed quota; ai-test did not');

        // Normal prepares are refused once the daily limit is reached.
        $res = t_http($base, 'POST', '/api/ai-prepare', ['route' => 'chat', 'body' => $chatBody], $cookie);
        t_same(429, $res['status']);
        t_contains('Daily AI limit reached (5 calls)', (string) ($res['json']['error'] ?? ''));

        // Replacing the key/server/model takes effect on the next AI action; clearing rejects.
        db()->prepare('DELETE FROM ai_usage WHERE user_id = ?')->execute([$user['id']]);
        update_user_ai_credentials(
            $user['id'],
            true,
            'https://litellm2/v1',
            true,
            'replacement-key',
            true,
            'user-override-model'
        );
        $res = t_http($base, 'POST', '/api/ai-prepare', ['route' => 'chat', 'body' => $chatBody], $cookie);
        t_same(200, $res['status']);
        t_same('user-override-model', $res['json']['request']['model'] ?? null);
        t_same('replacement-key', $res['json']['connection']['apiKey'] ?? null);
        t_same('https://litellm2/v1', $res['json']['connection']['baseUrl'] ?? null);

        update_user_ai_credentials($user['id'], true, null, true, null, true, null);
        $res = t_http($base, 'POST', '/api/ai-prepare', ['route' => 'chat', 'body' => $chatBody], $cookie);
        t_same(403, $res['status']);
        t_same(['error' => 'No AI server is assigned to this account.'], $res['json']);
        $res = t_http($base, 'GET', '/api/me', null, $cookie);
        t_same(false, $res['json']['ai']['assignedAi']);
    } finally {
        t_stop_server($server);
    }
});

t_test('admin AI server model listing and connection test', function (): void {
    // Pure parser/response helpers.
    t_same(
        ['mock-a', 'mock-b', 'Mock-Model'],
        admin_ai_parse_models(json_encode_throw(['data' => [
            ['id' => 'Mock-Model'],
            ['id' => 'mock-a'],
            ['id' => 'mock-a'],
            ['id' => ''],
            ['id' => 123],
            ['id' => "bad\nid"],
            ['id' => 'mock-b'],
        ]])),
        'models are filtered, deduplicated and sorted'
    );
    t_same([], admin_ai_parse_models('{"data":[]}'));
    t_expect_http(fn () => admin_ai_parse_models('not json'), 502, 'aiInvalidResponse');
    t_expect_http(fn () => admin_ai_parse_models('{"data":"nope"}'), 502, 'aiInvalidResponse');
    t_expect_http(fn () => admin_ai_parse_models('[]'), 502, 'aiInvalidResponse');
    $many = [];
    for ($i = 0; $i < ADMIN_AI_MAX_MODELS + 10; $i++) {
        $many[] = ['id' => sprintf('model-%04d', $i)];
    }
    t_same(ADMIN_AI_MAX_MODELS, count(admin_ai_parse_models(json_encode_throw(['data' => $many]))));
    admin_ai_assert_test_reply('{"choices":[{"message":{"content":"OK"}}]}');
    t_expect_http(
        fn () => admin_ai_assert_test_reply('{"choices":[{"message":{"content":"   "}}]}'),
        502,
        'aiInvalidResponse'
    );
    t_expect_http(fn () => admin_ai_assert_test_reply('{"choices":[]}'), 502, 'aiInvalidResponse');
    t_expect_http(fn () => admin_ai_assert_test_reply('nope'), 502, 'aiInvalidResponse');
    t_expect_http(fn () => admin_ai_assert_success(401), 400, 'aiAuthFailed');
    t_expect_http(fn () => admin_ai_assert_success(403), 400, 'aiAuthFailed');
    t_expect_http(fn () => admin_ai_assert_success(500), 502, 'aiProviderError');
    admin_ai_assert_success(200);

    // Low-level request helper against the local mock (HTTP only for tests).
    global $t_mock_url;
    $modelsRes = admin_ai_http_json('GET', $t_mock_url . '/models', 'mock-models-key', null, null, true);
    t_same(200, $modelsRes['status']);
    t_same(
        ['mock-a', 'mock-b', 'Mock-Model'],
        admin_ai_parse_models($modelsRes['body'])
    );
    $unauthorized = admin_ai_http_json('GET', $t_mock_url . '/models', 'wrong-key', null, null, true);
    t_same(401, $unauthorized['status']);
    t_expect_http(fn () => admin_ai_assert_success($unauthorized['status']), 400, 'aiAuthFailed');
    $testRes = admin_ai_http_json(
        'POST',
        $t_mock_url . '/chat/completions',
        'any-key',
        [
            'model' => 'mock-model',
            'messages' => [['role' => 'user', 'content' => 'Reply with OK.']],
            'max_tokens' => 16,
            'temperature' => 0.0,
        ],
        null,
        true
    );
    t_same(200, $testRes['status']);
    admin_ai_assert_test_reply($testRes['body']);
    t_expect_http(
        fn () => admin_ai_http_json('GET', 'http://127.0.0.1:1/v1/models', 'key', null, null, true),
        502,
        'aiUnreachable'
    );

    // HTTP endpoints: admin-only, URL/key validation and stored-key handling.
    t_wipe();
    $admin = t_create_admin('admin');
    $member = create_user([
        'username' => 'member',
        'displayName' => 'Member',
        'password' => T_TEST_PASSWORD,
    ]);
    $server = t_start_server(dirname(__DIR__) . '/dev-router.php');
    try {
        $base = 'http://127.0.0.1:' . $server[2];
        $loginAdmin = t_http($base, 'POST', '/api/login', [
            'username' => 'admin',
            'password' => T_TEST_PASSWORD,
        ]);
        t_same(200, $loginAdmin['status']);
        $adminCookie = $loginAdmin['cookie'];
        $loginMember = t_http($base, 'POST', '/api/login', [
            'username' => 'member',
            'password' => T_TEST_PASSWORD,
        ]);
        t_same(200, $loginMember['status']);
        $memberCookie = $loginMember['cookie'];

        foreach (['/api/users/ai-models', '/api/users/ai-test'] as $path) {
            t_same(405, t_http($base, 'GET', $path, null, $adminCookie)['status']);
            t_same(401, t_http($base, 'POST', $path, [])['status']);
            t_same(403, t_http($base, 'POST', $path, [], $memberCookie)['status']);
        }

        $res = t_http($base, 'POST', '/api/users/ai-models', [], $adminCookie);
        t_same(400, $res['status']);
        t_same(['error' => 'aiBaseUrlRequired'], $res['json']);
        $res = t_http($base, 'POST', '/api/users/ai-models', ['aiBaseUrl' => 'http://api.openai.com/v1'], $adminCookie);
        t_same(['error' => 'invalidAiBaseUrl'], $res['json']);
        $res = t_http($base, 'POST', '/api/users/ai-models', [
            'aiBaseUrl' => 'https://api.openai.com/v1',
        ], $adminCookie);
        t_same(['error' => 'aiKeyRequired'], $res['json']);
        $res = t_http($base, 'POST', '/api/users/ai-models', [
            'aiBaseUrl' => 'https://api.openai.com/v1',
            'aiApiKey' => 'bad key',
        ], $adminCookie);
        t_same(['error' => 'invalidAiKey'], $res['json']);
        $res = t_http($base, 'POST', '/api/users/ai-models', [
            'aiBaseUrl' => 'https://api.openai.com/v1',
            'userId' => 'missing-user',
        ], $adminCookie);
        t_same(404, $res['status']);
        t_same(['error' => 'unknownUser'], $res['json']);

        $res = t_http($base, 'POST', '/api/users/ai-test', [
            'aiBaseUrl' => 'https://api.openai.com/v1',
            'aiApiKey' => 'sk-test',
        ], $adminCookie);
        t_same(['error' => 'aiModelRequired'], $res['json']);
        $res = t_http($base, 'POST', '/api/users/ai-test', [
            'aiBaseUrl' => 'https://api.openai.com/v1',
            'aiApiKey' => 'sk-test',
            'aiModel' => "bad\nmodel",
        ], $adminCookie);
        t_same(['error' => 'invalidAiModel'], $res['json']);

        // A stored key is only reused for the exact saved URL.
        update_user_ai_credentials(
            $admin['id'],
            true,
            'https://127.0.0.1:1/v1',
            true,
            'stored-admin-key',
            true,
            'stored-model'
        );
        $res = t_http($base, 'POST', '/api/users/ai-models', [
            'aiBaseUrl' => 'https://api.example/v1',
            'userId' => $admin['id'],
        ], $adminCookie);
        t_same(['error' => 'aiKeyRequired'], $res['json']);
        $res = t_http($base, 'POST', '/api/users/ai-test', [
            'aiBaseUrl' => 'https://api.example/v1',
            'aiModel' => 'stored-model',
            'userId' => $admin['id'],
        ], $adminCookie);
        t_same(['error' => 'aiKeyRequired'], $res['json']);

        // Matching saved URL uses the stored key and attempts the request.
        $res = t_http($base, 'POST', '/api/users/ai-models', [
            'aiBaseUrl' => 'https://127.0.0.1:1/v1/',
            'userId' => $admin['id'],
        ], $adminCookie);
        t_same(502, $res['status']);
        t_same(['error' => 'aiUnreachable'], $res['json']);
        t_false(str_contains($res['body'], 'stored-admin-key'));
        $res = t_http($base, 'POST', '/api/users/ai-test', [
            'aiBaseUrl' => 'https://127.0.0.1:1/v1',
            'aiModel' => 'stored-model',
            'userId' => $admin['id'],
        ], $adminCookie);
        t_same(502, $res['status']);
        t_same(['error' => 'aiUnreachable'], $res['json']);
        t_false(str_contains($res['body'], 'stored-admin-key'));
        $stmt = db()->prepare('SELECT COUNT(*) FROM ai_usage WHERE user_id = ?');
        $stmt->execute([$admin['id']]);
        t_same('0', (string) $stmt->fetchColumn(), 'admin AI requests do not consume quota');
        t_same($member['id'], find_user_by_id($member['id'])['id']);
    } finally {
        t_stop_server($server);
    }
});

/* ── Runner ────────────────────────────────────────────────────────────── */

try {
    run_schema_sql(db());
    $GLOBALS['t_mock'] = t_start_server(dirname(__FILE__) . '/mock_provider.php');
    $GLOBALS['t_mock_url'] = 'http://127.0.0.1:' . $GLOBALS['t_mock'][2] . '/v1';
} catch (Throwable $e) {
    fwrite(STDERR, 'Setup failed: ' . $e->getMessage() . "\n");
    exit(1);
}

try {
    foreach ($GLOBALS['t_tests'] as [$name, $fn]) {
        try {
            t_reset_ai_config();
            t_headers();
            $fn();
            $GLOBALS['t_results']['passed']++;
            echo "PASS  {$name}\n";
        } catch (Throwable $e) {
            $GLOBALS['t_results']['failed']++;
            echo "FAIL  {$name}\n      {$e->getMessage()}\n";
            if ($e->getFile() !== '') {
                echo '      at ' . $e->getFile() . ':' . $e->getLine();
                $trace = $e->getTrace();
                foreach ($trace as $frame) {
                    if (($frame['file'] ?? '') === __FILE__ && ($frame['line'] ?? 0) > 320 && ($frame['line'] ?? 0) < 1080) {
                        echo ' (test line ' . $frame['line'] . ')';
                        break;
                    }
                }
                echo "\n";
            }
        }
    }
} finally {
    if (is_array($GLOBALS['t_mock'])) {
        t_stop_server($GLOBALS['t_mock']);
    }
}

$results = $GLOBALS['t_results'];
echo "\n{$results['passed']} passed, {$results['failed']} failed\n";
exit($results['failed'] === 0 ? 0 : 1);
