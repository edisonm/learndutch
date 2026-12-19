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


const GUEST_AI_WINDOW_SECONDS = 15 * 60;
const GUEST_AI_MAX_REQUESTS = 60;

/** Simple fixed-window per-IP throttle for unauthenticated (BYOK) AI calls. */
function guest_ai_rate_limit(): void
{
    $now = time();
    $key = 'ai:ip:' . client_ip();
    try {
        rate_limit_prune($now);
        $select = db()->prepare('SELECT attempts, reset_at FROM login_attempts WHERE limiter_key = ?');
        $select->execute([$key]);
        $row = $select->fetch();
        if ($row && (int) $row['reset_at'] > $now && (int) $row['attempts'] >= GUEST_AI_MAX_REQUESTS) {
            throw new HttpError('Too many requests. Try again in a few minutes.', 429);
        }
        $resetAt = $now + GUEST_AI_WINDOW_SECONDS;
        $hit = db()->prepare(
            'INSERT INTO login_attempts (limiter_key, attempts, reset_at) VALUES (?, 1, ?) '
            . 'ON DUPLICATE KEY UPDATE '
            . 'attempts = IF(reset_at <= ?, 1, attempts + 1), '
            . 'reset_at = IF(reset_at <= ?, VALUES(reset_at), reset_at)'
        );
        $hit->execute([$key, $resetAt, $now, $now]);
    } catch (PDOException $e) {
        error_log('Guest AI rate limit error: ' . $e->getMessage());
        throw new HttpError('AI is unavailable right now.', 503);
    }
}
