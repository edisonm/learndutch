<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

define('LEARNDUTCH_INTRANET_TEST', true);
require_once dirname(__DIR__) . '/ai-key.php';

$GLOBALS['it_run'] = 0;
$GLOBALS['it_failed'] = 0;

function it_test(string $name, callable $fn): void
{
    $GLOBALS['it_run']++;
    try {
        $fn();
        echo "PASS  {$name}\n";
    } catch (Throwable $e) {
        $GLOBALS['it_failed']++;
        echo "FAIL  {$name}\n      {$e->getMessage()}\n";
    }
}

function it_same(mixed $expected, mixed $actual, string $message = ''): void
{
    if ($expected !== $actual) {
        throw new RuntimeException(
            ($message !== '' ? $message . ': ' : '') . 'expected ' . var_export($expected, true)
            . ', got ' . var_export($actual, true)
        );
    }
}

function it_true(mixed $value, string $message = 'Expected true'): void
{
    if ($value !== true) {
        throw new RuntimeException($message . ' (got ' . var_export($value, true) . ')');
    }
}

function it_free_port(): int
{
    $sock = @stream_socket_server('tcp://127.0.0.1:0', $errno, $errstr);
    if ($sock === false) {
        throw new RuntimeException("Could not reserve a port: {$errstr}");
    }
    $name = (string) stream_socket_get_name($sock, false);
    fclose($sock);
    return (int) substr($name, strrpos($name, ':') + 1);
}

function it_http(string $base, string $method, array $headers = [], ?string $body = null): array
{
    $ch = curl_init($base);
    if ($ch === false) {
        throw new RuntimeException('curl_init failed.');
    }
    $responseHeaders = [];
    $options = [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_HEADERFUNCTION => static function ($curl, string $line) use (&$responseHeaders): int {
            $trimmed = trim($line);
            if ($trimmed !== '' && !str_starts_with($trimmed, 'HTTP/')) {
                $parts = explode(':', $trimmed, 2);
                if (count($parts) === 2) {
                    $responseHeaders[strtolower(trim($parts[0]))] = trim($parts[1]);
                }
            }
            return strlen($line);
        },
    ];
    if ($body !== null) {
        $options[CURLOPT_POSTFIELDS] = $body;
    }
    curl_setopt_array($ch, $options);
    $raw = curl_exec($ch);
    $error = curl_error($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if ($raw === false) {
        throw new RuntimeException("HTTP request failed: {$error}");
    }
    $decoded = json_decode((string) $raw, true);
    return [
        'status' => $status,
        'headers' => $responseHeaders,
        'body' => (string) $raw,
        'json' => is_array($decoded) ? $decoded : null,
    ];
}

it_test('origin and base URL validation', function (): void {
    it_same('https://dutch.edisonm.com', ld_intranet_normalize_origin('https://DUTCH.edisonm.com:443/'));
    it_same('http://localhost:3000', ld_intranet_normalize_origin('http://localhost:3000'));
    it_same(null, ld_intranet_normalize_origin('https://dutch.edisonm.com/path'));
    it_same(null, ld_intranet_normalize_origin('null'));
    it_same(null, ld_intranet_normalize_origin(''));
    it_true(ld_intranet_valid_base_url('https://api.openai.com/v1'));
    it_same(false, ld_intranet_valid_base_url('http://api.openai.com/v1'));
    it_same(false, ld_intranet_valid_base_url('https://user:pass@api.openai.com/v1'));
    it_same(false, ld_intranet_valid_base_url('https://api.openai.com/v1?x=1'));
});

it_test('config normalization and credential checks', function (): void {
    $config = ld_intranet_normalize_config([
        'key' => '  secret-key  ',
        'base_url' => 'https://api.openai.com/v1',
        'model' => ' test-model ',
        'allowed_origins' => ['https://dutch.edisonm.com/', 'not-an-origin', 'https://dutch.edisonm.com'],
        'allowed_cidrs' => [' 10.0.0.0/8 ', ''],
    ]);
    it_same('secret-key', $config['key']);
    it_same('https://dutch.edisonm.com', $config['allowed_origins'][0] ?? null);
    it_same(1, count($config['allowed_origins']));
    it_same(['10.0.0.0/8'], $config['allowed_cidrs']);
    $creds = ld_intranet_credentials($config);
    it_true(is_array($creds));
    it_same(['key' => 'secret-key', 'baseUrl' => 'https://api.openai.com/v1', 'model' => 'test-model'], $creds);
    it_same(null, ld_intranet_credentials(['key' => '', 'base_url' => 'https://api.openai.com/v1', 'model' => 'm']));
    it_same(null, ld_intranet_credentials(['key' => 'k', 'base_url' => 'http://api.openai.com/v1', 'model' => 'm']));
    it_same(null, ld_intranet_credentials(['key' => 'k', 'base_url' => 'https://api.openai.com/v1', 'model' => '']));
});

it_test('client IP CIDR allowlist', function (): void {
    it_true(ld_intranet_ip_allowed('127.0.0.1', []));
    it_true(ld_intranet_ip_allowed('10.1.2.3', ['10.0.0.0/8']));
    it_same(false, ld_intranet_ip_allowed('192.168.1.1', ['10.0.0.0/8']));
    it_true(ld_intranet_ip_allowed('fd00::1', ['fd00::/8']));
    it_same(false, ld_intranet_ip_allowed('not-an-ip', ['10.0.0.0/8']));
    it_same(false, ld_intranet_ip_allowed('10.0.0.1', ['10.0.0.0/99']));
});

it_test('endpoint enforces methods, origins, CORS and returns credentials', function (): void {
    $configPath = tempnam(sys_get_temp_dir(), 'learndutch-intranet-config-');
    if ($configPath === false) {
        throw new RuntimeException('Could not create temp config.');
    }
    file_put_contents($configPath, "<?php\nreturn [\n"
        . "    'key' => 'test-intranet-key',\n"
        . "    'base_url' => 'https://api.openai.com/v1',\n"
        . "    'model' => 'test-model',\n"
        . "    'allowed_origins' => ['https://dutch.edisonm.com'],\n"
        . "    'allowed_cidrs' => [],\n"
        . "];\n");

    $port = it_free_port();
    $log = tempnam(sys_get_temp_dir(), 'learndutch-intranet-log-');
    $cmd = escapeshellarg(PHP_BINARY) . ' -S 127.0.0.1:' . $port . ' '
        . escapeshellarg(dirname(__DIR__) . '/ai-key.php');
    $env = getenv();
    $env = is_array($env) ? $env : [];
    $env['LEARNDUTCH_INTRANET_CONFIG'] = $configPath;
    $proc = proc_open(
        $cmd,
        [0 => ['pipe', 'r'], 1 => ['file', $log, 'a'], 2 => ['file', $log, 'a']],
        $pipes,
        dirname(__DIR__, 2),
        $env
    );
    if (!is_resource($proc)) {
        @unlink($configPath);
        @unlink($log);
        throw new RuntimeException('Could not start PHP built-in server.');
    }
    try {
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
            throw new RuntimeException('Intranet test server did not start.');
        }
        $base = 'http://127.0.0.1:' . $port . '/ai-key.php';

        $res = it_http($base, 'OPTIONS', [
            'Origin: https://dutch.edisonm.com',
            'Access-Control-Request-Method: POST',
            'Access-Control-Request-Headers: content-type',
        ]);
        it_same(204, $res['status']);
        it_same('https://dutch.edisonm.com', $res['headers']['access-control-allow-origin'] ?? null);
        it_true(str_contains($res['headers']['access-control-allow-methods'] ?? '', 'POST'));
        it_true(str_contains(strtolower($res['headers']['access-control-allow-headers'] ?? ''), 'content-type'));

        $res = it_http(
            $base,
            'POST',
            ['Origin: https://dutch.edisonm.com', 'Content-Type: application/json'],
            '{}'
        );
        it_same(200, $res['status']);
        it_same('https://dutch.edisonm.com', $res['headers']['access-control-allow-origin'] ?? null);
        it_same('no-store', $res['headers']['cache-control'] ?? null);
        it_same([
            'key' => 'test-intranet-key',
            'baseUrl' => 'https://api.openai.com/v1',
            'model' => 'test-model',
        ], $res['json']);

        $res = it_http(
            $base,
            'POST',
            ['Origin: https://evil.example', 'Content-Type: application/json'],
            '{}'
        );
        it_same(403, $res['status']);
        it_same(null, $res['headers']['access-control-allow-origin'] ?? null);

        $res = it_http($base, 'POST', ['Content-Type: application/json'], '{}');
        it_same(403, $res['status']);

        $res = it_http($base, 'GET', ['Origin: https://dutch.edisonm.com']);
        it_same(405, $res['status']);
        it_true(str_contains($res['headers']['allow'] ?? '', 'POST'));
    } finally {
        if (is_resource($proc)) {
            proc_terminate($proc);
            proc_close($proc);
        }
        @unlink($configPath);
        @unlink($log);
    }
});

$failed = $GLOBALS['it_failed'];
$run = $GLOBALS['it_run'];
echo "\n" . ($run - $failed) . " passed, {$failed} failed\n";
exit($failed === 0 ? 0 : 1);
