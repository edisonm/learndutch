<?php
declare(strict_types=1);

const LOGIN_WINDOW_SECONDS = 15 * 60;
const LOGIN_MAX_ATTEMPTS = 5;

function rate_limit_is_limited(string $key, ?int $now = null): bool
{
    $now = $now ?? time();
    $stmt = db()->prepare('SELECT attempts, reset_at FROM login_attempts WHERE limiter_key = ?');
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    if (!$row) {
        return false;
    }
    if ((int) $row['reset_at'] <= $now) {
        $del = db()->prepare('DELETE FROM login_attempts WHERE limiter_key = ?');
        $del->execute([$key]);
        return false;
    }
    return (int) $row['attempts'] >= LOGIN_MAX_ATTEMPTS;
}

function rate_limit_record_failure(string $key, ?int $now = null): void
{
    $now = $now ?? time();
    $resetAt = $now + LOGIN_WINDOW_SECONDS;
    $stmt = db()->prepare(
        'INSERT INTO login_attempts (limiter_key, attempts, reset_at) VALUES (?, 1, ?) '
        . 'ON DUPLICATE KEY UPDATE '
        . 'attempts = IF(reset_at <= ?, 1, attempts + 1), '
        . 'reset_at = IF(reset_at <= ?, VALUES(reset_at), reset_at)'
    );
    $stmt->execute([$key, $resetAt, $now, $now]);
}

function rate_limit_clear(string $key): void
{
    $stmt = db()->prepare('DELETE FROM login_attempts WHERE limiter_key = ?');
    $stmt->execute([$key]);
}

function rate_limit_prune(?int $now = null): void
{
    $now = $now ?? time();
    $stmt = db()->prepare('DELETE FROM login_attempts WHERE reset_at < ?');
    $stmt->execute([$now - 86400]);
}
