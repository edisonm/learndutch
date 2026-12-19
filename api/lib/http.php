<?php
declare(strict_types=1);

final class HttpError extends Exception
{
    public int $status;
    public array $payload;

    public function __construct(string $message, int $status, ?array $payload = null)
    {
        parent::__construct($message);
        $this->status = $status;
        $this->payload = $payload ?? ['error' => $message];
    }
}

function json_encode_throw(mixed $value, int $flags = 0): string
{
    try {
        return json_encode(
            $value,
            $flags | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
        );
    } catch (JsonException $e) {
        throw new RuntimeException('JSON encoding failed: ' . $e->getMessage(), 0, $e);
    }
}

function send_json(mixed $data, int $status = 200, array $headers = []): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    foreach ($headers as $name => $value) {
        header($name . ': ' . $value);
    }
    echo json_encode_throw($data);
    exit;
}

function send_error(string $message, int $status, ?array $payload = null): never
{
    send_json($payload ?? ['error' => $message], $status);
}

function request_method(): string
{
    return strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
}

function request_header(string $name): ?string
{
    $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    if (isset($_SERVER[$key]) && is_string($_SERVER[$key])) {
        return $_SERVER[$key];
    }
    if ($name === 'Authorization') {
        foreach (['REDIRECT_HTTP_AUTHORIZATION', 'PHP_AUTH_DIGEST'] as $fallback) {
            if (isset($_SERVER[$fallback]) && is_string($_SERVER[$fallback])) {
                return $_SERVER[$fallback];
            }
        }
    }
    if (function_exists('getallheaders')) {
        $headers = getallheaders();
        if (is_array($headers)) {
            foreach ($headers as $headerName => $value) {
                if (strcasecmp((string) $headerName, $name) === 0 && is_string($value)) {
                    return $value;
                }
            }
        }
    }
    return null;
}

function is_https_request(): bool
{
    $https = $_SERVER['HTTPS'] ?? '';
    if ($https !== '' && strtolower((string) $https) !== 'off') {
        return true;
    }
    if ((string) ($_SERVER['SERVER_PORT'] ?? '') === '443') {
        return true;
    }
    return false;
}

function client_ip(): string
{
    // On shared hosting REMOTE_ADDR is the connection address. Do not trust
    // X-Forwarded-For unless a trusted reverse proxy is explicitly configured.
    $ip = trim((string) ($_SERVER['REMOTE_ADDR'] ?? ''));
    return $ip !== '' ? $ip : 'unknown';
}

function is_https_configured(): bool
{
    $configured = load_config()['auth']['cookie_secure'];
    return $configured === null ? is_https_request() : (bool) $configured;
}

function check_same_origin(): void
{
    $site = strtolower(trim((string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '')));
    if ($site === 'cross-site') {
        throw new HttpError('Forbidden', 403);
    }
    // Browsers set Sec-Fetch-Site themselves and cross-site pages cannot
    // forge it. Modern same-origin requests can skip the Host comparison,
    // which also keeps the local Next.js dev proxy working.
    if ($site === 'same-origin') {
        return;
    }
    if ($site !== '' && !in_array($site, ['same-site', 'none'], true)) {
        throw new HttpError('Forbidden', 403);
    }

    $origin = request_header('Origin');
    if ($origin === null || trim($origin) === '') {
        return;
    }
    $origin = trim($origin);
    $parts = parse_url($origin);
    if (!is_array($parts) || empty($parts['host'])) {
        throw new HttpError('Forbidden', 403);
    }
    $scheme = strtolower((string) ($parts['scheme'] ?? ''));
    if ($scheme !== 'http' && $scheme !== 'https') {
        throw new HttpError('Forbidden', 403);
    }
    $originHost = strtolower((string) $parts['host']);
    $originPort = isset($parts['port']) ? (int) $parts['port'] : ($scheme === 'https' ? 443 : 80);

    $hostHeader = trim((string) $_SERVER['HTTP_HOST'] ?? '');
    if ($hostHeader === '') {
        throw new HttpError('Forbidden', 403);
    }
    $hostParts = parse_url('http://' . $hostHeader);
    if (!is_array($hostParts) || empty($hostParts['host'])) {
        throw new HttpError('Forbidden', 403);
    }
    $hostName = strtolower((string) $hostParts['host']);
    $hostPort = isset($hostParts['port'])
        ? (int) $hostParts['port']
        : (is_https_request() ? 443 : 80);

    if ($originHost !== $hostName || $originPort !== $hostPort) {
        throw new HttpError('Forbidden', 403);
    }
}

function read_raw_body(int $maxBytes, string $tooLargeMessage = 'Too large'): string
{
    $declared = $_SERVER['CONTENT_LENGTH'] ?? $_SERVER['HTTP_CONTENT_LENGTH'] ?? null;
    if ($declared !== null && $declared !== '' && is_numeric($declared) && (int) $declared > $maxBytes) {
        throw new HttpError($tooLargeMessage, 413);
    }

    $handle = fopen('php://input', 'rb');
    if ($handle === false) {
        $body = file_get_contents('php://input');
        $body = $body === false ? '' : $body;
    } else {
        $body = stream_get_contents($handle, $maxBytes + 1);
        fclose($handle);
        $body = $body === false ? '' : $body;
    }
    if (strlen($body) > $maxBytes) {
        throw new HttpError($tooLargeMessage, 413);
    }
    return $body;
}

function decode_json(string $raw, string $errorMessage = 'Invalid JSON.'): mixed
{
    if (trim($raw) === '') {
        throw new HttpError($errorMessage, 400);
    }
    try {
        return json_decode($raw, false, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        throw new HttpError($errorMessage, 400);
    }
}

function json_integer(mixed $value): ?int
{
    if (is_int($value)) {
        return $value;
    }
    if (is_float($value) && is_finite($value) && floor($value) === $value && abs($value) <= PHP_INT_MAX) {
        return (int) $value;
    }
    return null;
}

function now_iso(): string
{
    $now = microtime(true);
    $whole = (int) floor($now);
    $ms = (int) (($now - $whole) * 1000);
    return gmdate('Y-m-d\TH:i:s', $whole) . sprintf('.%03dZ', $ms);
}
