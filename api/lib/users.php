<?php
declare(strict_types=1);

const DUMMY_PASSWORD_HASH = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

function map_user_row(array $row): array
{
    return [
        'id' => (string) $row['id'],
        'username' => (string) $row['username'],
        'displayName' => (string) $row['display_name'],
        'role' => $row['role'] === 'admin' ? 'admin' : 'member',
        'active' => (bool) (int) $row['active'],
        'sessionVersion' => (int) $row['session_version'],
        'passwordHash' => $row['password_hash'] !== null ? (string) $row['password_hash'] : null,
        'createdAt' => (string) $row['created_at'],
        'updatedAt' => (string) $row['updated_at'],
        'lastLoginAt' => $row['last_login_at'] !== null ? (string) $row['last_login_at'] : null,
    ];
}

function public_user(array $user): array
{
    return [
        'id' => $user['id'],
        'username' => $user['username'],
        'displayName' => $user['displayName'],
        'role' => $user['role'],
        'active' => $user['active'],
        'createdAt' => $user['createdAt'],
        'updatedAt' => $user['updatedAt'],
        'lastLoginAt' => $user['lastLoginAt'],
    ];
}

function find_user_by_id(string $id): ?array
{
    $stmt = db()->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ? map_user_row($row) : null;
}

function find_user_by_username(string $username): ?array
{
    $username = trim($username);
    if ($username === '') {
        return null;
    }
    $stmt = db()->prepare('SELECT * FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $row = $stmt->fetch();
    return $row ? map_user_row($row) : null;
}

function list_users(): array
{
    $rows = db()->query('SELECT * FROM users ORDER BY username ASC')->fetchAll();
    return array_map('map_user_row', $rows);
}

function slugify_username(string $value): string
{
    $value = trim($value);
    $converted = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $value);
    if ($converted !== false) {
        $value = $converted;
    }
    $value = strtolower($value);
    $value = preg_replace('/[^a-z0-9._-]+/', '-', $value) ?? '';
    $value = preg_replace('/\.{2,}/', '-', $value) ?? '';
    $value = trim($value, '.-');
    return substr($value, 0, 64);
}

function unique_user_id(string $username): string
{
    $base = slugify_username($username);
    if ($base === '') {
        throw new HttpError('invalidUsername', 400);
    }
    $stem = substr($base, 0, 54);
    $candidate = $base;
    for ($suffix = 2; ; $suffix++) {
        $stmt = db()->prepare('SELECT 1 FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([$candidate]);
        if (!$stmt->fetchColumn()) {
            return $candidate;
        }
        $candidate = $stem . '-' . $suffix;
    }
}

function password_algorithm(): string
{
    if (function_exists('password_algos') && in_array('argon2id', password_algos(), true)) {
        return PASSWORD_ARGON2ID;
    }
    return PASSWORD_BCRYPT;
}

function hash_password_value(string $password): string
{
    $algorithm = password_algorithm();
    if ($algorithm === PASSWORD_BCRYPT && strlen($password) > 72) {
        throw new HttpError('invalidPassword', 400);
    }
    if (str_contains($password, "\0")) {
        throw new HttpError('invalidPassword', 400);
    }
    $hash = password_hash($password, $algorithm);
    if (!is_string($hash) || $hash === '') {
        throw new RuntimeException('Password hashing failed.');
    }
    return $hash;
}

function validate_new_password(string $password): void
{
    $length = strlen($password);
    if ($length < 8 || $length > 200 || str_contains($password, "\0")) {
        throw new HttpError('invalidPassword', 400);
    }
    if (password_algorithm() === PASSWORD_BCRYPT && $length > 72) {
        throw new HttpError('invalidPassword', 400);
    }
}

function validate_admin_input_username(string $username): string
{
    $username = trim($username);
    if ($username === '' || mb_strlen($username, 'UTF-8') > 64 || str_contains($username, "\0")) {
        throw new HttpError('invalidUsername', 400);
    }
    return $username;
}

function authenticate_local(string $username, string $password): array
{
    $user = find_user_by_username($username);
    $hash = ($user !== null && $user['passwordHash'] !== null && $user['passwordHash'] !== '')
        ? $user['passwordHash']
        : DUMMY_PASSWORD_HASH;
    $valid = false;
    try {
        $valid = password_verify($password, $hash);
    } catch (Throwable) {
        $valid = false;
    }
    if ($user === null || $user['passwordHash'] === null || $user['passwordHash'] === '' || !$valid) {
        return ['ok' => false, 'reason' => 'invalid'];
    }
    if (!$user['active']) {
        return ['ok' => false, 'reason' => 'inactive'];
    }
    return ['ok' => true, 'user' => $user];
}

function create_user(array $input): array
{
    $username = validate_admin_input_username((string) ($input['username'] ?? ''));
    $displayName = trim((string) ($input['displayName'] ?? ''));
    if ($displayName === '' || mb_strlen($displayName, 'UTF-8') > 120) {
        throw new HttpError('displayNameRequired', 400);
    }
    $password = (string) ($input['password'] ?? '');
    validate_new_password($password);
    $rawRole = $input['role'] ?? 'member';
    if ($rawRole === null || $rawRole === '') {
        $rawRole = 'member';
    }
    if ($rawRole !== 'admin' && $rawRole !== 'member') {
        throw new HttpError('invalidRole', 400);
    }
    $role = $rawRole;

    if (find_user_by_username($username) !== null) {
        throw new HttpError('duplicate', 409);
    }

    $now = now_iso();
    $user = [
        'id' => unique_user_id($username),
        'username' => $username,
        'displayName' => $displayName,
        'role' => $role,
        'active' => true,
        'sessionVersion' => 1,
        'passwordHash' => hash_password_value($password),
        'createdAt' => $now,
        'updatedAt' => $now,
        'lastLoginAt' => null,
    ];

    try {
        $stmt = db()->prepare(
            'INSERT INTO users (id, username, display_name, role, active, session_version, password_hash, created_at, updated_at, last_login_at) '
            . 'VALUES (?, ?, ?, ?, 1, 1, ?, ?, ?, NULL)'
        );
        $stmt->execute([
            $user['id'],
            $user['username'],
            $user['displayName'],
            $user['role'],
            $user['passwordHash'],
            $user['createdAt'],
            $user['updatedAt'],
        ]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            throw new HttpError('duplicate', 409);
        }
        throw $e;
    }
    return $user;
}

function count_other_active_admins(string $excludeId): int
{
    $stmt = db()->prepare(
        "SELECT COUNT(*) FROM users WHERE role = 'admin' AND active = 1 AND id <> ?"
    );
    $stmt->execute([$excludeId]);
    return (int) $stmt->fetchColumn();
}

function set_user_active(string $id, bool $active): array
{
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? FOR UPDATE');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new HttpError('unknownUser', 404);
        }
        $user = map_user_row($row);
        if (!$active && $user['role'] === 'admin' && $user['active'] && count_other_active_admins($id) === 0) {
            throw new HttpError('lastAdmin', 409);
        }
        $now = now_iso();
        $update = $pdo->prepare(
            'UPDATE users SET active = ?, session_version = session_version + 1, updated_at = ? WHERE id = ?'
        );
        $update->execute([$active ? 1 : 0, $now, $id]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
    return find_user_by_id($id) ?? throw new HttpError('unknownUser', 404);
}

function set_user_role(string $id, string $role): array
{
    if ($role !== 'admin' && $role !== 'member') {
        throw new HttpError('invalidRole', 400);
    }
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? FOR UPDATE');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new HttpError('unknownUser', 404);
        }
        $user = map_user_row($row);
        if ($role === 'member' && $user['role'] === 'admin' && $user['active'] && count_other_active_admins($id) === 0) {
            throw new HttpError('lastAdmin', 409);
        }
        $update = $pdo->prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?');
        $update->execute([$role, now_iso(), $id]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
    return find_user_by_id($id) ?? throw new HttpError('unknownUser', 404);
}

function set_user_display_name(string $id, string $displayName): array
{
    $displayName = trim($displayName);
    if ($displayName === '' || mb_strlen($displayName, 'UTF-8') > 120) {
        throw new HttpError('displayNameRequired', 400);
    }
    $stmt = db()->prepare('UPDATE users SET display_name = ?, updated_at = ? WHERE id = ?');
    $stmt->execute([$displayName, now_iso(), $id]);
    if ($stmt->rowCount() === 0 && find_user_by_id($id) === null) {
        throw new HttpError('unknownUser', 404);
    }
    return find_user_by_id($id) ?? throw new HttpError('unknownUser', 404);
}

function set_user_password(string $id, string $password): array
{
    validate_new_password($password);
    $hash = hash_password_value($password);
    $stmt = db()->prepare(
        'UPDATE users SET password_hash = ?, session_version = session_version + 1, updated_at = ? WHERE id = ?'
    );
    $stmt->execute([$hash, now_iso(), $id]);
    if ($stmt->rowCount() === 0 && find_user_by_id($id) === null) {
        throw new HttpError('unknownUser', 404);
    }
    return find_user_by_id($id) ?? throw new HttpError('unknownUser', 404);
}

function revoke_user_sessions(string $id): array
{
    $stmt = db()->prepare(
        'UPDATE users SET session_version = session_version + 1, updated_at = ? WHERE id = ?'
    );
    $stmt->execute([now_iso(), $id]);
    if ($stmt->rowCount() === 0 && find_user_by_id($id) === null) {
        throw new HttpError('unknownUser', 404);
    }
    return find_user_by_id($id) ?? throw new HttpError('unknownUser', 404);
}

function delete_user(string $id): void
{
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? FOR UPDATE');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new HttpError('unknownUser', 404);
        }
        $user = map_user_row($row);
        if ($user['role'] === 'admin' && $user['active'] && count_other_active_admins($id) === 0) {
            throw new HttpError('lastAdmin', 409);
        }
        $del = $pdo->prepare('DELETE FROM users WHERE id = ?');
        $del->execute([$id]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

function record_login(string $id): void
{
    $now = now_iso();
    $stmt = db()->prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?');
    $stmt->execute([$now, $now, $id]);
}
