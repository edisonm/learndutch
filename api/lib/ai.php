<?php
declare(strict_types=1);

const MAX_UPSTREAM_RESPONSE_BYTES = 4 * 1024 * 1024;

function ai_settings(): array
{
    $cfg = load_config()['ai'];
    $mode = $cfg['mode'];
    $serverReady = in_array($mode, ['server', 'both'], true)
        && $cfg['key'] !== ''
        && $cfg['model'] !== ''
        && $cfg['base_url'] !== '';
    $cfg['server_ready'] = $serverReady;
    $cfg['intranet_key_enabled'] = in_array($mode, ['byok', 'both'], true)
        && ($cfg['intranet_key_url'] ?? '') !== '';
    return $cfg;
}

/**
 * Advertises AI capabilities; never includes any key. The intranet endpoint
 * URL is only included for authenticated callers (`/api/me`), not guests.
 */
function ai_capability(bool $includeIntranet = false): array
{
    $cfg = ai_settings();
    $capability = [
        'mode' => $cfg['mode'],
        'serverKey' => (bool) $cfg['server_ready'],
        'allowUserKey' => in_array($cfg['mode'], ['byok', 'both'], true),
        'intranetKey' => $includeIntranet && (bool) ($cfg['intranet_key_enabled'] ?? false),
    ];
    if ($capability['intranetKey']) {
        $capability['intranetKeyUrl'] = (string) $cfg['intranet_key_url'];
    }
    return $capability;
}

function bearer_key_from_header(?string $header): string
{
    if ($header === null) {
        return '';
    }
    if (preg_match('/^\s*Bearer\s+(.+?)\s*$/i', $header, $matches) === 1) {
        return trim($matches[1]);
    }
    return '';
}

function ip_in_cidr(string $ip, string $cidr): bool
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
    $bits = (int) $parts[1];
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

function ip_is_public(string $ip): bool
{
    $ip = trim($ip);
    if (filter_var($ip, FILTER_VALIDATE_IP) === false) {
        return false;
    }
    // Normalize IPv4-mapped IPv6 addresses to their IPv4 form.
    if (strpos($ip, ':') !== false && stripos($ip, '::ffff:') === 0) {
        $mapped = substr($ip, 7);
        if (filter_var($mapped, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
            $ip = $mapped;
        }
    }
    $public = filter_var(
        $ip,
        FILTER_VALIDATE_IP,
        FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
    ) !== false;
    if (!$public) {
        return false;
    }
    $blocked = [
        '0.0.0.0/8',
        '10.0.0.0/8',
        '100.64.0.0/10',
        '127.0.0.0/8',
        '169.254.0.0/16',
        '172.16.0.0/12',
        '192.0.0.0/24',
        '192.0.2.0/24',
        '192.88.99.0/24',
        '192.168.0.0/16',
        '198.18.0.0/15',
        '198.51.100.0/24',
        '203.0.113.0/24',
        '224.0.0.0/4',
        '240.0.0.0/4',
        '::/128',
        '::1/128',
        'fc00::/7',
        'fe80::/10',
        'ff00::/8',
        '100::/64',
        '2001:db8::/32',
        '2001:10::/28',
    ];
    foreach ($blocked as $cidr) {
        if (ip_in_cidr($ip, $cidr)) {
            return false;
        }
    }
    return true;
}

/**
 * Validates an AI base URL and resolves a public IP to pin in cURL.
 * Returns ['url' => normalized base, 'resolve' => ?string].
 */
function validate_ai_base_url(string $url, bool $allowPrivate, int $errorStatus, string $errorMessage): array
{
    $url = trim($url);
    if ($url === '' || strlen($url) > 2048 || preg_match('/[\x00-\x20\x7f]/', $url) === 1) {
        throw new HttpError($errorMessage, $errorStatus);
    }
    $parts = parse_url($url);
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        throw new HttpError($errorMessage, $errorStatus);
    }
    $scheme = strtolower((string) $parts['scheme']);
    if ($allowPrivate) {
        if ($scheme !== 'http' && $scheme !== 'https') {
            throw new HttpError($errorMessage, $errorStatus);
        }
    } elseif ($scheme !== 'https') {
        throw new HttpError($errorMessage, $errorStatus);
    }
    if (isset($parts['user']) || isset($parts['pass']) || isset($parts['query']) || isset($parts['fragment'])) {
        throw new HttpError($errorMessage, $errorStatus);
    }
    $host = strtolower((string) $parts['host']);
    $bareHost = $host;
    if (str_starts_with($bareHost, '[') && str_ends_with($bareHost, ']')) {
        $bareHost = substr($bareHost, 1, -1);
    }
    if ($bareHost === '') {
        throw new HttpError($errorMessage, $errorStatus);
    }
    $port = isset($parts['port']) ? (int) $parts['port'] : ($scheme === 'https' ? 443 : 80);
    if ($port < 1 || $port > 65535) {
        throw new HttpError($errorMessage, $errorStatus);
    }

    if (!$allowPrivate) {
        foreach (['localhost', 'metadata.google.internal'] as $blockedHost) {
            if ($bareHost === $blockedHost) {
                throw new HttpError($errorMessage, $errorStatus);
            }
        }
        foreach (['.localhost', '.local', '.internal', '.home.arpa', '.localdomain'] as $suffix) {
            if (str_ends_with($bareHost, $suffix)) {
                throw new HttpError($errorMessage, $errorStatus);
            }
        }
    }

    $isIpLiteral = filter_var($bareHost, FILTER_VALIDATE_IP) !== false;
    $resolvedIp = null;
    if ($isIpLiteral) {
        if (!$allowPrivate && !ip_is_public($bareHost)) {
            throw new HttpError($errorMessage, $errorStatus);
        }
    } else {
        if (!$allowPrivate && strpos($bareHost, '.') === false) {
            throw new HttpError($errorMessage, $errorStatus);
        }
        $ips = [];
        $records = @dns_get_record($bareHost, DNS_A | DNS_AAAA);
        if (is_array($records)) {
            foreach ($records as $record) {
                if (isset($record['ip']) && is_string($record['ip'])) {
                    $ips[] = $record['ip'];
                }
                if (isset($record['ipv6']) && is_string($record['ipv6'])) {
                    $ips[] = $record['ipv6'];
                }
            }
        }
        if ($ips === []) {
            $v4 = @gethostbynamel($bareHost);
            if (is_array($v4)) {
                $ips = $v4;
            }
        }
        $ips = array_values(array_unique($ips));
        if ($ips === []) {
            throw new HttpError($errorMessage, $errorStatus);
        }
        foreach ($ips as $ip) {
            if (!$allowPrivate && !ip_is_public($ip)) {
                throw new HttpError($errorMessage, $errorStatus);
            }
            if (!filter_var($ip, FILTER_VALIDATE_IP)) {
                throw new HttpError($errorMessage, $errorStatus);
            }
        }
        $resolvedIp = $ips[0];
    }

    $path = isset($parts['path']) && is_string($parts['path']) ? $parts['path'] : '';
    $defaultPort = $scheme === 'https' ? 443 : 80;
    $portPart = ($port !== $defaultPort) ? ':' . $port : '';
    $hostPart = strpos($host, ':') !== false && !str_starts_with($host, '[') ? '[' . $host . ']' : $host;
    $normalized = $scheme . '://' . $hostPart . $portPart . $path;
    $normalized = rtrim($normalized, '/');

    $resolve = null;
    if ($resolvedIp !== null) {
        $ipPart = strpos($resolvedIp, ':') !== false ? '[' . $resolvedIp . ']' : $resolvedIp;
        $resolve = $bareHost . ':' . $port . ':' . $ipPart;
    }
    return ['url' => $normalized, 'resolve' => $resolve];
}

function resolve_ai_request(): array
{
    $cfg = ai_settings();
    $mode = $cfg['mode'];
    if ($mode === 'off') {
        throw new HttpError('AI is disabled on this server.', 503);
    }

    $userKey = bearer_key_from_header(request_header('Authorization'));
    if (strlen($userKey) > 4096) {
        throw new HttpError('Invalid API key.', 400);
    }
    $baseHeaderRaw = request_header('X-AI-Base-URL');
    $modelHeaderRaw = request_header('X-AI-Model');
    $baseHeader = trim((string) ($baseHeaderRaw ?? ''));
    $modelHeader = trim((string) ($modelHeaderRaw ?? ''));
    if (strlen($baseHeader) > 2048 || strlen($modelHeader) > 200) {
        throw new HttpError('Invalid AI settings.', 400);
    }

    $useUserKey = ($mode === 'byok') || ($mode === 'both' && $userKey !== '');
    if ($useUserKey) {
        if ($userKey === '') {
            throw new HttpError('API key required. Add your key in Settings.', 400);
        }
        $base = $baseHeader !== '' ? $baseHeader : 'https://api.openai.com/v1';
        if ($modelHeader === '') {
            throw new HttpError('Model is required. Add a model in Settings.', 400);
        }
        $validated = validate_ai_base_url($base, false, 400, 'Invalid API base URL.');
        return [
            'key' => $userKey,
            'base' => $validated['url'],
            'resolve' => $validated['resolve'],
            'model' => $modelHeader,
            'reasoning_effort' => '',
            'timeout' => $cfg['timeout_seconds'],
            'uses_server_key' => false,
            'allow_http' => false,
        ];
    }

    if ($mode === 'server' || $mode === 'both') {
        if (!$cfg['server_ready']) {
            if ($mode === 'both') {
                throw new HttpError('API key required. Add your key in Settings.', 400);
            }
            throw new HttpError('AI is not configured on this server.', 503);
        }
        $validated = validate_ai_base_url(
            $cfg['base_url'],
            (bool) $cfg['allow_private_base_url'],
            500,
            'AI is not configured correctly.'
        );
        return [
            'key' => $cfg['key'],
            'base' => $validated['url'],
            'resolve' => $validated['resolve'],
            'model' => $cfg['model'],
            'reasoning_effort' => $cfg['reasoning_effort'],
            'timeout' => $cfg['timeout_seconds'],
            'uses_server_key' => true,
            'allow_http' => str_starts_with($validated['url'], 'http://'),
        ];
    }

    throw new HttpError('AI is disabled on this server.', 503);
}

/**
 * Resolves an AI request for an optional signed-in user. Guests may only use
 * their own browser-supplied key; the server key always requires a session.
 */
function resolve_ai_for_user(?string $userId, bool $consumeQuota = true): array
{
    $ai = resolve_ai_request();
    if ($ai['uses_server_key']) {
        if ($userId === null) {
            throw new HttpError(
                'Sign in to use the server AI key, or add your own API key in Settings.',
                403
            );
        }
        if ($consumeQuota) {
            consume_ai_quota($userId);
        }
    }
    return $ai;
}

function consume_ai_quota(string $userId): void
{
    $limit = (int) ai_settings()['daily_limit'];
    if ($limit === 0) {
        return;
    }
    $day = gmdate('Y-m-d');
    $pdo = db();
    $allowed = false;
    $pdo->beginTransaction();
    try {
        $insert = $pdo->prepare('INSERT IGNORE INTO ai_usage (user_id, `day`, count) VALUES (?, ?, 0)');
        $insert->execute([$userId, $day]);
        $select = $pdo->prepare('SELECT count FROM ai_usage WHERE user_id = ? AND `day` = ? FOR UPDATE');
        $select->execute([$userId, $day]);
        $used = (int) $select->fetchColumn();
        if ($used < $limit) {
            $update = $pdo->prepare('UPDATE ai_usage SET count = count + 1 WHERE user_id = ? AND `day` = ?');
            $update->execute([$userId, $day]);
            $allowed = true;
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
    if (!$allowed) {
        throw new HttpError(
            "Daily AI limit reached ($limit calls). It resets at midnight.",
            429
        );
    }
}

function complete_ai(array $ai, array $messages, int $maxTokens, float $temperature, bool $json = false): string
{
    $payload = [
        'model' => $ai['model'],
        'max_tokens' => $maxTokens,
        'temperature' => $temperature,
    ];
    if ($ai['reasoning_effort'] !== '') {
        $payload['reasoning_effort'] = $ai['reasoning_effort'];
    }
    if ($json) {
        $payload['response_format'] = ['type' => 'json_object'];
    }
    $payload['messages'] = $messages;
    $requestBody = json_encode_throw($payload);

    $url = $ai['base'] . '/chat/completions';
    $headers = [
        'Content-Type: application/json',
        'Accept: application/json',
        'Authorization: Bearer ' . $ai['key'],
        'Expect:',
    ];

    $responseBody = '';
    $tooLarge = false;
    $ch = curl_init($url);
    if ($ch === false) {
        throw new HttpError('The AI provider could not be reached. Try again.', 502);
    }
    $protocols = $ai['allow_http'] ? (CURLPROTO_HTTP | CURLPROTO_HTTPS) : CURLPROTO_HTTPS;
    $options = [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $requestBody,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => false,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_MAXREDIRS => 0,
        CURLOPT_CONNECTTIMEOUT => min(10, max(1, (int) $ai['timeout'])),
        CURLOPT_TIMEOUT => max(1, (int) $ai['timeout']),
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_PROTOCOLS => $protocols,
        CURLOPT_REDIR_PROTOCOLS => 0,
        CURLOPT_WRITEFUNCTION => static function ($curl, string $chunk) use (&$responseBody, &$tooLarge): int {
            if (strlen($responseBody) + strlen($chunk) > MAX_UPSTREAM_RESPONSE_BYTES) {
                $tooLarge = true;
                return 0;
            }
            $responseBody .= $chunk;
            return strlen($chunk);
        },
    ];
    if (!empty($ai['resolve'])) {
        $options[CURLOPT_RESOLVE] = [$ai['resolve']];
    }
    curl_setopt_array($ch, $options);

    $result = curl_exec($ch);
    $errno = curl_errno($ch);
    $error = curl_error($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);

    if ($tooLarge) {
        error_log('Provider response exceeded the size limit.');
        throw new HttpError('The AI provider returned too much data. Try again.', 502);
    }
    if ($result === false) {
        error_log('Provider request failed: ' . $errno . ' ' . $error);
        throw new HttpError('The AI provider could not be reached. Try again.', 502);
    }
    if ($status < 200 || $status >= 300) {
        $safeBody = str_replace($ai['key'], '[redacted]', $responseBody);
        error_log('Provider error ' . $status . ': ' . substr($safeBody, 0, 2000));
        throw new HttpError(
            "The AI provider returned an error ($status). Check the server log.",
            502
        );
    }

    try {
        $decoded = json_decode($responseBody, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        error_log('Provider returned invalid JSON.');
        throw new HttpError('The AI provider returned an invalid response.', 502);
    }
    $choice = is_array($decoded) ? ($decoded['choices'][0] ?? null) : null;
    if (!is_array($choice)) {
        throw new HttpError('The AI returned an empty reply.', 502);
    }
    if (($choice['finish_reason'] ?? null) === 'length') {
        throw new HttpError('The AI reply was cut off before it finished. Try again.', 502);
    }
    $content = $choice['message']['content'] ?? null;
    $reply = is_string($content) ? trim($content) : '';
    if ($reply === '') {
        throw new HttpError('The AI returned an empty reply.', 502);
    }
    return $reply;
}

function parse_ai_json_reply(string $raw): mixed
{
    $start = strpos($raw, '{');
    $end = strrpos($raw, '}');
    if ($start === false || $end === false || $end <= $start) {
        error_log('Reply without JSON object: ' . substr($raw, 0, 500));
        throw new HttpError('The AI returned invalid JSON. Try again.', 502);
    }
    try {
        return json_decode(substr($raw, $start, $end - $start + 1), false, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        error_log('Unparseable JSON reply: ' . substr($raw, 0, 500));
        throw new HttpError('The AI returned invalid JSON. Try again.', 502);
    }
}

function ai_is_text(mixed $value, int $max): bool
{
    return is_string($value) && trim($value) !== '' && mb_strlen($value) <= $max;
}

function ai_localized(mixed $value, int $max): ?array
{
    if (!($value instanceof stdClass)) {
        return null;
    }
    $out = [];
    foreach (['en', 'es', 'nl'] as $locale) {
        $text = $value->{$locale} ?? null;
        if (!ai_is_text($text, $max)) {
            return null;
        }
        $out[$locale] = trim($text);
    }
    return $out;
}

function ai_normalize_word(string $word): string
{
    return mb_strtolower(trim($word), 'UTF-8');
}

function ai_slug(string $word): string
{
    $value = trim($word);
    $converted = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $value);
    if ($converted !== false) {
        $value = $converted;
    }
    $value = strtolower($value);
    $value = preg_replace('/[^a-z0-9]+/', '-', $value) ?? '';
    return trim($value, '-');
}
