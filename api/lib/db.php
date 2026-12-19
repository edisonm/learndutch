<?php
declare(strict_types=1);

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $cfg = load_config()['db'];
    if ($cfg['socket'] !== '') {
        $dsn = 'mysql:unix_socket=' . $cfg['socket'] . ';dbname=' . $cfg['name'] . ';charset=utf8mb4';
    } else {
        $dsn = 'mysql:host=' . $cfg['host'] . ';port=' . $cfg['port']
            . ';dbname=' . $cfg['name'] . ';charset=utf8mb4';
    }

    $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}
