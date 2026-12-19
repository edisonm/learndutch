<?php
declare(strict_types=1);

/**
 * Intranet-only credential endpoint for the company AI key.
 *
 * Deploy this directory on the intranet web server. The key lives in a config
 * file outside the web root (or in config.php, denied by .htaccess). Only the
 * configured app origins may read the JSON response over CORS, and an optional
 * client IP/CIDR allowlist adds another layer of defence.
 *
 * This endpoint never proxies AI requests; it only returns the key, base URL
 * and model to the LearnDutch browser app while the user is on the intranet.
 */

/**
 * Loads the config from LEARNDUTCH_INTRANET_CONFIG, the account home directory,
 * one directory above the intranet docroot, or config.php next to this file.
 */
function ld_intranet_load_config(): array
{
    $paths = [];
    $fromEnv = getenv('LEARNDUTCH_INTRANET_CONFIG');
    if (is_string($fromEnv) && $fromEnv !== '') {
        $paths[] = $fromEnv;
    }
    $home = getenv('HOME');
    if (!is_string($home) || $home === '') {
        $home = isset($_SERVER['HOME']) && is_string($_SERVER['HOME']) ? $_SERVER['HOME'] : '';
    }
    if ($home !== '') {
        $paths[] = rtrim($home, '/') . '/learndutch-intranet-config.php';
    }
    // __DIR__ is the intranet docroot (or its subdirectory). If its parent is
    // public_html/www/etc., the parent itself is web-accessible, so go one
    // level higher for the config file.
    $parent = dirname(__DIR__);
    $parentName = strtolower(basename($parent));
    if (in_array($parentName, ['public_html', 'www', 'httpdocs', 'htdocs'], true)) {
        $paths[] = dirname($parent) . '/learndutch-intranet-config.php';
    } else {
        $paths[] = $parent . '/learndutch-intranet-config.php';
    }
    // Fallback for hosts that only allow editing inside the docroot.
    // .htaccess denies direct HTTP access to config.php.
    $paths[] = __DIR__ . '/config.php';

    $raw = null;
    foreach (array_unique($paths) as $path) {
        if (!is_file($path)) {
            continue;
        }
        $value = require $path;
        if (!is_array($value)) {
            throw new RuntimeException('Intranet AI key configuration must return an array.');
        }
        $raw = $value;
        break;
    }
    return ld_intranet_normalize_config($raw ?? []);
}

function ld_intranet_normalize_origin(string $origin): ?string
{
    $origin = trim($origin);
    if ($origin === '' || strcasecmp($origin, 'null') === 0 || strlen($origin) > 512) {
        return null;
    }
    $parts = parse_url($origin);
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        return null;
    }
    if (isset($parts['user']) || isset($parts['pass']) || isset($parts['query']) || isset($parts['fragment'])) {
        return null;
    }
    if (isset($parts['path']) && $parts['path'] !== '' && $parts['path'] !== '/') {
        return null;
    }
    $scheme = strtolower((string) $parts['scheme']);
    if ($scheme !== 'http' && $scheme !== 'https') {
        return null;
    }
    $host = strtolower((string) $parts['host']);
    if ($host === '') {
        return null;
    }
    $port = isset($parts['port']) ? (int) $parts['port'] : null;
    if (($scheme === 'https' && $port === 443) || ($scheme === 'http' && $port === 80)) {
        $port = null;
    }
    $portPart = $port !== null && $port > 0 ? ':' . $port : '';
    return $scheme . '://' . $host . $portPart;
}

function ld_intranet_valid_base_url(string $url): bool
{
    $url = trim($url);
    if ($url === '' || strlen($url) > 2048 || preg_match('/[\x00-\x20\x7f]/', $url) === 1) {
        return false;
    }
    $parts = parse_url($url);
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        return false;
    }
    if (strtolower((string) $parts['scheme']) !== 'https') {
        return false;
    }
    if (isset($parts['user']) || isset($parts['pass']) || isset($parts['query']) || isset($parts['fragment'])) {
        return false;
    }
    return true;
}

function ld_intranet_normalize_config(array $raw): array
{
    $key = is_string($raw['key'] ?? null) ? trim($raw['key']) : '';
    $baseUrl = is_string($raw['base_url'] ?? null) ? trim($raw['base_url']) : '';
    if ($baseUrl === '') {
        $baseUrl = 'https://api.openai.com/v1';
    }
    $model = is_string($raw['model'] ?? null) ? trim($raw['model']) : '';

    $allowedOrigins = [];
    $rawOrigins = $raw['allowed_origins'] ?? [];
    if (is_array($rawOrigins)) {
        foreach ($rawOrigins as $origin) {
            if (!is_string($origin)) {
                continue;
            }
            $normalized = ld_intranet_normalize_origin($origin);
            if ($normalized !== null && !in_array($normalized, $allowedOrigins, true)) {
                $allowedOrigins[] = $normalized;
            }
        }
    }

    $allowedCidrs = [];
    $rawCidrs = $raw['allowed_cidrs'] ?? [];
    if (is_array($rawCidrs)) {
        foreach ($rawCidrs as $cidr) {
            if (is_string($cidr) && trim($cidr) !== '' && strlen(trim($cidr)) <= 128) {
                $allowedCidrs[] = trim($cidr);
            }
        }
    }

    return [
        'key' => $key,
        'base_url' => $baseUrl,
        'model' => $model,
        'allowed_origins' => $allowedOrigins,
        'allowed_cidrs' => $allowedCidrs,
    ];
}

function ld_intranet_ip_in_cidr(string $ip, string $cidr): bool
{
    $parts = explode('/', $cidr, 2);
    if (count($parts) !== 2) {
        return false;
    }
    $ipBin = @inet_pton($ip);
    $netBin = @inet_pton($parts[0]);
    if ($ipBin === false || $netBin === false || strlen($ipBin) !== strlen($netBin)) {
        return false;
    }
    if (!ctype_digit($parts[1])) {
        return false;
    }
    $bits = (int) $parts[1];
    $maxBits = strlen($ipBin) * 8;
    if ($bits < 0 || $bits > $maxBits) {
        return false;
    }
    $bytes = intdiv($bits, 8);
    $rem = $bits % 8;
    if ($bytes > 0 && substr($ipBin, 0, $bytes) !== substr($netBin, 0, $bytes)) {
        return false;
    }
    if ($rem === 0) {
        return true;
    }
    $mask = (0xff << (8 - $rem)) & 0xff;
    return (ord($ipBin[$bytes]) & $mask) === (ord($netBin[$bytes]) & $mask);
}

function ld_intranet_ip_allowed(string $ip, array $allowedCidrs): bool
{
    if (count($allowedCidrs) === 0) {
        return true;
    }
    $ip = trim($ip);
    if (filter_var($ip, FILTER_VALIDATE_IP) === false) {
        return false;
    }
    foreach ($allowedCidrs as $cidr) {
        if (ld_intranet_ip_in_cidr($ip, (string) $cidr)) {
            return true;
        }
    }
    return false;
}

/** Returns the JSON payload, or null when the config is incomplete/invalid. */
function ld_intranet_credentials(array $config): ?array
{
    $key = (string) ($config['key'] ?? '');
    $baseUrl = (string) ($config['base_url'] ?? '');
    $model = (string) ($config['model'] ?? '');
    if ($key === '' || strlen($key) > 4096) {
        return null;
    }
    if ($model === '' || strlen($model) > 200) {
        return null;
    }
    if (!ld_intranet_valid_base_url($baseUrl)) {
        return null;
    }
    return [
        'key' => $key,
        'baseUrl' => $baseUrl,
        'model' => $model,
    ];
}

function ld_intranet_send_json(int $status, array $payload): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ld_intranet_main(): void
{
    try {
        $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        $originHeader = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
        $origin = ld_intranet_normalize_origin($originHeader);
        $config = ld_intranet_load_config();
        $originAllowed = $origin !== null && in_array($origin, $config['allowed_origins'], true);

        header('Vary: Origin');
        if ($originAllowed) {
            header('Access-Control-Allow-Origin: ' . $origin);
        }

        if ($method === 'OPTIONS') {
            if (!$originAllowed) {
                ld_intranet_send_json(403, ['error' => 'Origin not allowed.']);
            }
            header('Access-Control-Allow-Methods: POST, OPTIONS');
            header('Access-Control-Allow-Headers: Content-Type');
            header('Access-Control-Max-Age: 600');
            http_response_code(204);
            exit;
        }
        if ($method !== 'POST') {
            header('Allow: POST, OPTIONS');
            ld_intranet_send_json(405, ['error' => 'Method Not Allowed']);
        }
        if (!$originAllowed) {
            ld_intranet_send_json(403, ['error' => 'Origin not allowed.']);
        }
        $ip = trim((string) ($_SERVER['REMOTE_ADDR'] ?? ''));
        if (!ld_intranet_ip_allowed($ip, $config['allowed_cidrs'])) {
            ld_intranet_send_json(403, ['error' => 'Client not allowed.']);
        }
        $credentials = ld_intranet_credentials($config);
        if ($credentials === null) {
            ld_intranet_send_json(503, ['error' => 'Intranet AI key is not configured.']);
        }
        ld_intranet_send_json(200, $credentials);
    } catch (Throwable $e) {
        error_log('Intranet AI key error: ' . $e->getMessage());
        ld_intranet_send_json(500, ['error' => 'Intranet AI key is unavailable.']);
    }
}

if (!defined('LEARNDUTCH_INTRANET_TEST')) {
    ld_intranet_main();
}
