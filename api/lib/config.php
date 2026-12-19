<?php
declare(strict_types=1);

/**
 * Loads the server configuration from (in order) the file named by
 * LEARNDUTCH_CONFIG, a `learndutch-config.php` above the document root, or
 * `api/config.php`, and applies environment overrides.
 *
 * The web root should not contain secrets. Prefer the file above the docroot.
 */
function &runtime_config(): array
{
    static $config = null;
    if ($config === null) {
        $config = load_config_from_files();
    }
    return $config;
}

function load_config(): array
{
    return runtime_config();
}

function load_config_from_files(): array
{
    $paths = [];
    $fromEnv = getenv('LEARNDUTCH_CONFIG');
    if (is_string($fromEnv) && $fromEnv !== '') {
        $paths[] = $fromEnv;
    }

    // Prefer a config file in the account home directory (outside the web
    // roots). On cPanel the docroot is usually <home>/public_html/<domain>;
    // when the docroot sits directly in public_html, look one level higher.
    $home = getenv('HOME');
    if (!is_string($home) || $home === '') {
        $home = isset($_SERVER['HOME']) && is_string($_SERVER['HOME']) ? $_SERVER['HOME'] : '';
    }
    if ($home !== '') {
        $paths[] = rtrim($home, '/') . '/learndutch-config.php';
    }
    // api/lib/config.php -> api -> docroot -> parent of docroot
    $docrootParent = dirname(__DIR__, 3);
    $parentName = strtolower(basename($docrootParent));
    if (in_array($parentName, ['public_html', 'www', 'httpdocs', 'htdocs'], true)) {
        $paths[] = dirname($docrootParent) . '/learndutch-config.php';
    }
    $paths[] = $docrootParent . '/learndutch-config.php';
    // Last resort for hosts that only let you edit inside the docroot.
    // api/.htaccess denies direct web requests to api/config.php.
    $paths[] = dirname(__DIR__) . '/config.php';

    $loaded = [];
    foreach ($paths as $path) {
        if (!is_file($path)) {
            continue;
        }
        $value = require $path;
        if (!is_array($value)) {
            throw new RuntimeException('Configuration file must return an array.');
        }
        $loaded = array_merge_recursive_distinct($loaded, $value);
        break;
    }

    $config = array_merge_recursive_distinct(default_config(), $loaded);
    apply_config_env($config);
    normalize_config($config);
    return $config;
}

function default_config(): array
{
    return [
        'db' => [
            'host' => 'localhost',
            'port' => 3306,
            'socket' => '',
            'name' => 'learndutch',
            'user' => '',
            'pass' => '',
        ],
        'auth' => [
            'secret' => '',
            // null = use the request scheme (https -> Secure cookie).
            'cookie_secure' => null,
        ],
        'ai' => [
            'mode' => 'byok',
            'key' => '',
            'base_url' => 'https://api.openai.com/v1',
            'model' => '',
            'reasoning_effort' => '',
            'daily_limit' => 100,
            'timeout_seconds' => 120,
            'allow_private_base_url' => false,
            // Base URL of the browser-facing LiteLLM/OpenAI-compatible router
            // used by signed-in users with an assigned virtual key.
            'intranet_base_url' => '',
            // Default model when a user has no per-user model override.
            'intranet_model' => '',
        ],
        'setup' => [
            'token' => '',
        ],
    ];
}

function array_merge_recursive_distinct(array $base, array $overrides): array
{
    foreach ($overrides as $key => $value) {
        if (is_array($value) && isset($base[$key]) && is_array($base[$key])) {
            $base[$key] = array_merge_recursive_distinct($base[$key], $value);
        } else {
            $base[$key] = $value;
        }
    }
    return $base;
}

function apply_config_env(array &$config): void
{
    $map = [
        'DB_HOST' => ['db', 'host', 'string'],
        'DB_PORT' => ['db', 'port', 'int'],
        'DB_SOCKET' => ['db', 'socket', 'string'],
        'DB_NAME' => ['db', 'name', 'string'],
        'DB_USER' => ['db', 'user', 'string'],
        'DB_PASS' => ['db', 'pass', 'string'],
        'AUTH_SECRET' => ['auth', 'secret', 'string'],
        'AUTH_COOKIE_SECURE' => ['auth', 'cookie_secure', 'bool_null'],
        'AI_MODE' => ['ai', 'mode', 'string'],
        'AI_API_KEY' => ['ai', 'key', 'string'],
        'AI_BASE_URL' => ['ai', 'base_url', 'string'],
        'AI_MODEL' => ['ai', 'model', 'string'],
        'AI_REASONING_EFFORT' => ['ai', 'reasoning_effort', 'string'],
        'AI_DAILY_LIMIT' => ['ai', 'daily_limit', 'int'],
        'AI_TIMEOUT_SECONDS' => ['ai', 'timeout_seconds', 'int'],
        'AI_ALLOW_PRIVATE_BASE_URL' => ['ai', 'allow_private_base_url', 'bool'],
        'AI_INTRANET_BASE_URL' => ['ai', 'intranet_base_url', 'string'],
        'AI_INTRANET_MODEL' => ['ai', 'intranet_model', 'string'],
        'SETUP_TOKEN' => ['setup', 'token', 'string'],
    ];

    foreach ($map as $envName => [$section, $key, $type]) {
        $raw = getenv($envName);
        if ($raw === false) {
            continue;
        }
        if ($type === 'int') {
            if (is_numeric($raw)) {
                $config[$section][$key] = (int) $raw;
            }
        } elseif ($type === 'bool') {
            $config[$section][$key] = filter_var($raw, FILTER_VALIDATE_BOOLEAN);
        } elseif ($type === 'bool_null') {
            $config[$section][$key] = $raw === '' ? null : filter_var($raw, FILTER_VALIDATE_BOOLEAN);
        } else {
            $config[$section][$key] = (string) $raw;
        }
    }
}

function normalize_config(array &$config): void
{
    $config['db']['host'] = trim((string) ($config['db']['host'] ?? 'localhost')) ?: 'localhost';
    $config['db']['port'] = max(1, min(65535, (int) ($config['db']['port'] ?? 3306)));
    $config['db']['socket'] = trim((string) ($config['db']['socket'] ?? ''));
    $config['db']['name'] = trim((string) ($config['db']['name'] ?? ''));
    $config['db']['user'] = (string) ($config['db']['user'] ?? '');
    $config['db']['pass'] = (string) ($config['db']['pass'] ?? '');

    $config['auth']['secret'] = (string) ($config['auth']['secret'] ?? '');
    if ($config['auth']['cookie_secure'] !== null) {
        $config['auth']['cookie_secure'] = (bool) $config['auth']['cookie_secure'];
    }

    $mode = strtolower(trim((string) ($config['ai']['mode'] ?? 'byok')));
    if (!in_array($mode, ['server', 'byok', 'both', 'off'], true)) {
        $mode = 'off';
    }
    $config['ai']['mode'] = $mode;
    $config['ai']['key'] = trim((string) ($config['ai']['key'] ?? ''));
    $baseUrl = trim((string) ($config['ai']['base_url'] ?? 'https://api.openai.com/v1'));
    $config['ai']['base_url'] = $baseUrl !== '' ? $baseUrl : 'https://api.openai.com/v1';
    $config['ai']['model'] = trim((string) ($config['ai']['model'] ?? ''));
    $config['ai']['reasoning_effort'] = trim((string) ($config['ai']['reasoning_effort'] ?? ''));
    $limit = $config['ai']['daily_limit'] ?? 100;
    $config['ai']['daily_limit'] = is_numeric($limit) && (int) $limit >= 0 ? (int) $limit : 100;
    $timeout = $config['ai']['timeout_seconds'] ?? 120;
    $config['ai']['timeout_seconds'] = is_numeric($timeout)
        ? max(1, min(300, (int) $timeout))
        : 120;
    $config['ai']['allow_private_base_url'] = (bool) ($config['ai']['allow_private_base_url'] ?? false);
    $config['ai']['intranet_base_url'] = normalize_intranet_base_url(
        (string) ($config['ai']['intranet_base_url'] ?? '')
    );
    $config['ai']['intranet_model'] = normalize_intranet_model(
        (string) ($config['ai']['intranet_model'] ?? '')
    );

    $config['setup']['token'] = (string) ($config['setup']['token'] ?? '');
}

/**
 * Validates the browser-facing LiteLLM base URL. The app is served
 * over HTTPS, so only HTTPS URLs are accepted; query strings, fragments and
 * credentials are rejected. Returns an empty string for invalid values.
 */
function normalize_intranet_base_url(string $url): string
{
    $url = trim($url);
    if ($url === '' || strlen($url) > 2048 || preg_match('/[\x00-\x20\x7f]/', $url) === 1) {
        return '';
    }
    $parts = parse_url($url);
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        return '';
    }
    if (isset($parts['user']) || isset($parts['pass']) || isset($parts['query']) || isset($parts['fragment'])) {
        return '';
    }
    if (strtolower((string) $parts['scheme']) !== 'https') {
        return '';
    }
    $host = strtolower((string) $parts['host']);
    if ($host === '') {
        return '';
    }
    $port = isset($parts['port']) ? (int) $parts['port'] : 443;
    if ($port < 1 || $port > 65535) {
        return '';
    }
    $portPart = $port !== 443 ? ':' . $port : '';
    $path = isset($parts['path']) && is_string($parts['path']) ? rtrim($parts['path'], '/') : '';
    return 'https://' . $host . $portPart . $path;
}

function normalize_intranet_model(string $model): string
{
    $model = trim($model);
    if ($model === '' || strlen($model) > 200 || preg_match('/[\x00-\x1f\x7f]/', $model) === 1) {
        return '';
    }
    return $model;
}
