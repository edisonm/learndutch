<?php
declare(strict_types=1);

const SESSION_COOKIE = 'learndutch_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function base64url_encode(string $bytes): string
{
    return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
}

function base64url_decode(string $value): string|false
{
    $base64 = strtr($value, '-_', '+/');
    $padding = (4 - (strlen($base64) % 4)) % 4;
    $decoded = base64_decode($base64 . str_repeat('=', $padding), true);
    return $decoded;
}

function create_session_token(string $userId, int $sessionVersion, string $secret): string
{
    $now = (int) floor(microtime(true) * 1000);
    $payload = json_encode_throw([
        'u' => $userId,
        'sv' => $sessionVersion,
        'iat' => $now,
        'exp' => $now + SESSION_MAX_AGE * 1000,
    ]);
    $encodedPayload = base64url_encode($payload);
    $signature = hash_hmac('sha256', $encodedPayload, $secret, true);
    return $encodedPayload . '.' . base64url_encode($signature);
}

function verify_session_token(?string $token, string $secret): ?array
{
    if ($token === null || $token === '' || $secret === '') {
        return null;
    }
    $parts = explode('.', $token);
    if (count($parts) !== 2 || $parts[0] === '' || $parts[1] === '') {
        return null;
    }
    [$payload, $signature] = $parts;
    $expected = base64url_encode(hash_hmac('sha256', $payload, $secret, true));
    if (!hash_equals($expected, $signature)) {
        return null;
    }
    $decoded = base64url_decode($payload);
    if ($decoded === false) {
        return null;
    }
    $data = json_decode($decoded, true);
    if (!is_array($data)) {
        return null;
    }
    if (!isset($data['u']) || !is_string($data['u']) || $data['u'] === '') {
        return null;
    }
    if (!isset($data['sv']) || !is_int($data['sv'])) {
        return null;
    }
    if (!isset($data['exp']) || !is_numeric($data['exp'])) {
        return null;
    }
    $now = (int) floor(microtime(true) * 1000);
    if ((float) $data['exp'] <= $now) {
        return null;
    }
    return [
        'u' => $data['u'],
        'sv' => $data['sv'],
        'iat' => isset($data['iat']) && is_numeric($data['iat']) ? (int) $data['iat'] : 0,
        'exp' => (int) $data['exp'],
    ];
}

function set_session_cookie(string $token): void
{
    setcookie(SESSION_COOKIE, $token, [
        'expires' => time() + SESSION_MAX_AGE,
        'path' => '/',
        'secure' => is_https_configured(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function clear_session_cookie(): void
{
    setcookie(SESSION_COOKIE, '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => is_https_configured(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function start_session(string $userId, int $sessionVersion): void
{
    $secret = load_config()['auth']['secret'];
    if ($secret === '') {
        throw new RuntimeException('AUTH_SECRET is not set.');
    }
    set_session_cookie(create_session_token($userId, $sessionVersion, $secret));
}

function current_auth(): ?array
{
    $secret = load_config()['auth']['secret'];
    if ($secret === '') {
        return null;
    }
    $token = $_COOKIE[SESSION_COOKIE] ?? null;
    if (!is_string($token)) {
        return null;
    }
    $session = verify_session_token($token, $secret);
    if ($session === null) {
        return null;
    }
    $user = find_user_by_id($session['u']);
    if ($user === null || !(int) $user['active']) {
        return null;
    }
    if ((int) $user['sessionVersion'] !== $session['sv']) {
        return null;
    }
    return ['session' => $session, 'user' => $user];
}

function require_auth(): array
{
    $auth = current_auth();
    if ($auth === null) {
        throw new HttpError('Unauthorized', 401);
    }
    return $auth;
}

function require_admin(): array
{
    $auth = require_auth();
    if (($auth['user']['role'] ?? '') !== 'admin') {
        throw new HttpError('Forbidden', 403);
    }
    return $auth;
}
