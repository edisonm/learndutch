<?php
declare(strict_types=1);

/**
 * Local development router for PHP's built-in server:
 *
 *   php -S 127.0.0.1:8081 api/dev-router.php
 *
 * Apache uses .htaccess in production. This router mirrors the same /api/*
 * routing so `npm run dev` can proxy to the PHP backend without Apache.
 */

ini_set('display_errors', '0');
error_reporting(E_ALL);

$path = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
$path = is_string($path) ? $path : '/';

$_SERVER['HTTP_AUTHORIZATION'] = $_SERVER['HTTP_AUTHORIZATION']
    ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
    ?? $_SERVER['REDIRECT_REDIRECT_HTTP_AUTHORIZATION']
    ?? '';

if ($path === '/api/install.php') {
    $_SERVER['SCRIPT_NAME'] = '/api/install.php';
    require __DIR__ . '/install.php';
    return true;
}

if ($path === '/api/migrate.php') {
    $_SERVER['SCRIPT_NAME'] = '/api/migrate.php';
    require __DIR__ . '/migrate.php';
    return true;
}

if ($path === '/api' || str_starts_with($path, '/api/')) {
    $_SERVER['SCRIPT_NAME'] = '/api/index.php';
    $_SERVER['SCRIPT_FILENAME'] = __DIR__ . '/index.php';
    require __DIR__ . '/index.php';
    return true;
}

http_response_code(404);
header('Content-Type: text/plain; charset=utf-8');
echo "Not found\n";
return true;
