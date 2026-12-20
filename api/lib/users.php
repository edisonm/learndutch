<?php
declare(strict_types=1);

const DUMMY_PASSWORD_HASH = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
const USER_AI_KEY_MAX_LENGTH = 1024;
const USER_AI_MODEL_MAX_LENGTH = 200;
const USER_AI_BASE_URL_MAX_LENGTH = 2048;

function map_user_row(array $row): array
{
    $aiModel = $row['ai_model'] ?? null;
    $aiBaseUrl = $row['ai_base_url'] ?? null;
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
        'aiKeySet' => (bool) (int) ($row['ai_key_set'] ?? 0),
        'aiBaseUrl' => is_string($aiBaseUrl) && trim($aiBaseUrl) !== '' ? trim($aiBaseUrl) : null,
        'aiModel' => is_string($aiModel) && trim($aiModel) !== '' ? trim($aiModel) : null,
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
        'aiKeySet' => (bool) ($user['aiKeySet'] ?? false),
        'aiBaseUrl' => $user['aiBaseUrl'] ?? null,
        'aiModel' => $user['aiModel'] ?? null,
    ];
}

function find_user_by_id(string $id): ?array
{
    $stmt = db()->prepare(
        'SELECT u.*, CASE WHEN k.user_id IS NULL THEN 0 ELSE 1 END AS ai_key_set, '
        . 'k.base_url AS ai_base_url, k.model AS ai_model '
        . 'FROM users u LEFT JOIN user_ai_credentials k ON k.user_id = u.id WHERE u.id = ? LIMIT 1'
    );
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
    $stmt = db()->prepare(
        'SELECT u.*, CASE WHEN k.user_id IS NULL THEN 0 ELSE 1 END AS ai_key_set, '
        . 'k.base_url AS ai_base_url, k.model AS ai_model '
        . 'FROM users u LEFT JOIN user_ai_credentials k ON k.user_id = u.id WHERE u.username = ? LIMIT 1'
    );
    $stmt->execute([$username]);
    $row = $stmt->fetch();
    return $row ? map_user_row($row) : null;
}

function list_users(): array
{
    $rows = db()->query(
        'SELECT u.*, CASE WHEN k.user_id IS NULL THEN 0 ELSE 1 END AS ai_key_set, '
        . 'k.base_url AS ai_base_url, k.model AS ai_model '
        . 'FROM users u LEFT JOIN user_ai_credentials k ON k.user_id = u.id ORDER BY u.username ASC'
    )->fetchAll();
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

function validate_ai_api_key_input(mixed $value): string
{
    if (!is_string($value)) {
        throw new HttpError('invalidAiKey', 400);
    }
    $key = trim($value);
    if (
        $key === ''
        || strlen($key) > USER_AI_KEY_MAX_LENGTH
        || preg_match('/[\x00-\x20\x7f]/', $key) === 1
    ) {
        throw new HttpError('invalidAiKey', 400);
    }
    return $key;
}

/**
 * Validates the browser-facing AI server base URL for an assigned key. The app
 * is served over HTTPS, so only HTTPS URLs are accepted; credentials, query
 * strings and fragments are rejected. Returns null for an empty value.
 */
function validate_ai_base_url_input(mixed $value): ?string
{
    if (!is_string($value)) {
        throw new HttpError('invalidAiBaseUrl', 400);
    }
    $url = trim($value);
    if ($url === '') {
        return null;
    }
    if (strlen($url) > USER_AI_BASE_URL_MAX_LENGTH || preg_match('/[\x00-\x20\x7f]/', $url) === 1) {
        throw new HttpError('invalidAiBaseUrl', 400);
    }
    $parts = parse_url($url);
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        throw new HttpError('invalidAiBaseUrl', 400);
    }
    if (isset($parts['user']) || isset($parts['pass']) || isset($parts['query']) || isset($parts['fragment'])) {
        throw new HttpError('invalidAiBaseUrl', 400);
    }
    if (strtolower((string) $parts['scheme']) !== 'https') {
        throw new HttpError('invalidAiBaseUrl', 400);
    }
    $host = strtolower((string) $parts['host']);
    if ($host === '') {
        throw new HttpError('invalidAiBaseUrl', 400);
    }
    $port = isset($parts['port']) ? (int) $parts['port'] : 443;
    if ($port < 1 || $port > 65535) {
        throw new HttpError('invalidAiBaseUrl', 400);
    }
    $portPart = $port !== 443 ? ':' . $port : '';
    $path = isset($parts['path']) && is_string($parts['path']) ? rtrim($parts['path'], '/') : '';
    return 'https://' . $host . $portPart . $path;
}

function validate_ai_model_input(mixed $value): ?string
{
    if (!is_string($value)) {
        throw new HttpError('invalidAiModel', 400);
    }
    $model = trim($value);
    if ($model === '') {
        return null;
    }
    if (strlen($model) > USER_AI_MODEL_MAX_LENGTH || preg_match('/[\x00-\x1f\x7f]/', $model) === 1) {
        throw new HttpError('invalidAiModel', 400);
    }
    return $model;
}

/**
 * Returns the user's assigned AI server credentials. A row is usable only when
 * the base URL, API key and model are all present; partial rows (for example
 * after migration) return null.
 */
function user_ai_credentials(string $userId): ?array
{
    $stmt = db()->prepare('SELECT base_url, api_key, model FROM user_ai_credentials WHERE user_id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    $key = trim((string) $row['api_key']);
    if ($key === '') {
        return null;
    }
    $baseUrl = isset($row['base_url']) && is_string($row['base_url']) ? trim($row['base_url']) : '';
    $model = isset($row['model']) && is_string($row['model']) ? trim($row['model']) : '';
    return [
        'baseUrl' => $baseUrl !== '' ? $baseUrl : null,
        'apiKey' => $key,
        'model' => $model !== '' ? $model : null,
    ];
}

/**
 * Validates a credential change against the existing row and returns the next
 * complete assignment, or null when the assignment should be removed. Clearing
 * the key removes the whole assignment; URL, key and model must otherwise all
 * be present together.
 */
function resolve_user_ai_credentials_update(
    ?array $existing,
    bool $baseUrlProvided,
    ?string $baseUrl,
    bool $keyProvided,
    ?string $apiKey,
    bool $modelProvided,
    ?string $model
): ?array {
    if ($keyProvided && $apiKey === null) {
        if (($baseUrlProvided && $baseUrl !== null) || ($modelProvided && $model !== null)) {
            throw new HttpError('aiKeyRequired', 400);
        }
        return null;
    }

    $nextKey = $keyProvided ? $apiKey : ($existing['apiKey'] ?? null);
    $nextBaseUrl = $baseUrlProvided ? $baseUrl : ($existing['baseUrl'] ?? null);
    $nextModel = $modelProvided ? $model : ($existing['model'] ?? null);

    if ($nextKey === null) {
        if ($nextBaseUrl !== null || $nextModel !== null) {
            throw new HttpError('aiKeyRequired', 400);
        }
        return null;
    }
    if ($nextBaseUrl === null) {
        throw new HttpError('aiBaseUrlRequired', 400);
    }
    if ($nextModel === null) {
        throw new HttpError('aiModelRequired', 400);
    }
    return [
        'baseUrl' => $nextBaseUrl,
        'apiKey' => $nextKey,
        'model' => $nextModel,
    ];
}

/**
 * Applies validated AI server credential changes. Clearing the API key with
 * $keyProvided removes the whole assignment; omitting a field leaves it
 * unchanged.
 */
function update_user_ai_credentials(
    string $userId,
    bool $baseUrlProvided,
    ?string $baseUrl,
    bool $keyProvided,
    ?string $apiKey,
    bool $modelProvided,
    ?string $model
): void {
    $next = resolve_user_ai_credentials_update(
        user_ai_credentials($userId),
        $baseUrlProvided,
        $baseUrl,
        $keyProvided,
        $apiKey,
        $modelProvided,
        $model
    );

    if ($next === null) {
        $stmt = db()->prepare('DELETE FROM user_ai_credentials WHERE user_id = ?');
        $stmt->execute([$userId]);
    } else {
        $stmt = db()->prepare(
            'INSERT INTO user_ai_credentials (user_id, base_url, api_key, model, updated_at) VALUES (?, ?, ?, ?, ?) '
            . 'ON DUPLICATE KEY UPDATE base_url = VALUES(base_url), api_key = VALUES(api_key), '
            . 'model = VALUES(model), updated_at = VALUES(updated_at)'
        );
        $stmt->execute([$userId, $next['baseUrl'], $next['apiKey'], $next['model'], now_iso()]);
    }
    $touch = db()->prepare('UPDATE users SET updated_at = ? WHERE id = ?');
    $touch->execute([now_iso(), $userId]);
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
