<?php
declare(strict_types=1);

const MAX_STATE_BYTES = 32 * 1024 * 1024;
const MAX_SMALL_JSON_BYTES = 128 * 1024;

function decode_object_body(int $maxBytes, string $invalidJsonMessage = 'Invalid JSON.'): stdClass
{
    $raw = read_raw_body($maxBytes);
    $decoded = decode_json($raw, $invalidJsonMessage);
    return $decoded instanceof stdClass ? $decoded : new stdClass();
}

function handle_login(): void
{
    $config = load_config();
    if ($config['auth']['secret'] === '') {
        throw new HttpError('Login is not configured.', 500, ['error' => 'config']);
    }

    $body = decode_object_body(16 * 1024);
    $username = is_string($body->username ?? null) ? trim($body->username) : '';
    $password = is_string($body->password ?? null) ? $body->password : '';
    if ($username === '' || mb_strlen($password) > 200) {
        throw new HttpError('Invalid username or password.', 401, ['error' => 'invalid']);
    }

    $ip = client_ip();
    $ipKey = 'ip:' . $ip;
    $userKey = 'user:' . mb_strtolower($username, 'UTF-8');
    $now = time();

    try {
        rate_limit_prune($now);
        if (rate_limit_is_limited($ipKey, $now) || rate_limit_is_limited($userKey, $now)) {
            throw new HttpError('Too many attempts. Try again in a few minutes.', 429, ['error' => 'rate']);
        }
        $outcome = authenticate_local($username, $password);
        if (!$outcome['ok']) {
            if ($outcome['reason'] === 'inactive') {
                throw new HttpError('Account disabled.', 403, ['error' => 'inactive']);
            }
            rate_limit_record_failure($ipKey, $now);
            rate_limit_record_failure($userKey, $now);
            throw new HttpError('Invalid username or password.', 401, ['error' => 'invalid']);
        }
        rate_limit_clear($ipKey);
        rate_limit_clear($userKey);
        $user = $outcome['user'];
        start_session($user['id'], $user['sessionVersion']);
        try {
            record_login($user['id']);
        } catch (Throwable $e) {
            error_log('record_login failed: ' . $e->getMessage());
        }
    } catch (PDOException $e) {
        error_log('Login database error: ' . $e->getMessage());
        throw new HttpError('Login is unavailable.', 503, ['error' => 'unavailable']);
    }

    send_json(['ok' => true]);
}

function handle_logout(): void
{
    header('Location: /', true, 303);
    header('Cache-Control: no-store');
    clear_session_cookie();
    exit;
}

function handle_me(): array
{
    $auth = require_auth();
    $user = $auth['user'];
    return [
        'id' => $user['id'],
        'username' => $user['username'],
        'displayName' => $user['displayName'],
        'role' => $user['role'],
        'ai' => ai_capability(assigned_ai_connection($user['id']) !== null),
    ];
}

function handle_state_get(): array
{
    $auth = require_auth();
    $state = get_state($auth['user']['id']);
    return [
        'rev' => $state['rev'],
        'updatedAt' => $state['updatedAt'],
        'data' => $state['data'],
    ];
}

function handle_state_put(): array
{
    $auth = require_auth();
    $raw = read_raw_body(MAX_STATE_BYTES);
    $body = decode_json($raw, 'Invalid JSON');
    if (!($body instanceof stdClass)) {
        // JS arrays/scalars reach the baseRev check and fail with Invalid revision.
        if (is_array($body)) {
            throw new HttpError('Invalid revision', 400);
        }
        throw new HttpError('Invalid body', 400);
    }

    $baseRev = json_integer($body->baseRev ?? null);
    if ($baseRev === null || $baseRev < 0) {
        throw new HttpError('Invalid revision', 400);
    }
    $snapshot = sanitize_snapshot($body->data ?? null);
    if ($snapshot === null) {
        throw new HttpError('Invalid state', 400);
    }

    $result = put_state($auth['user']['id'], $baseRev, $snapshot);
    if (!$result['ok']) {
        $state = $result['state'];
        send_json([
            'error' => 'conflict',
            'rev' => $state['rev'],
            'updatedAt' => $state['updatedAt'],
            'data' => $state['data'],
        ], 409);
    }
    return ['rev' => $result['rev'], 'updatedAt' => $result['updatedAt']];
}

function handle_users_list(): array
{
    require_admin();
    $users = array_map('public_user', list_users());
    return ['users' => $users];
}

function handle_users_create(): array
{
    require_admin();
    $body = decode_object_body(MAX_SMALL_JSON_BYTES);
    $aiKeyProvided = property_exists($body, 'aiApiKey');
    $aiKey = null;
    if ($aiKeyProvided) {
        if (!is_string($body->aiApiKey)) {
            throw new HttpError('invalidAiKey', 400);
        }
        if (trim($body->aiApiKey) !== '') {
            $aiKey = validate_ai_api_key_input($body->aiApiKey);
        }
    }
    $aiBaseUrlProvided = property_exists($body, 'aiBaseUrl');
    $aiBaseUrl = $aiBaseUrlProvided ? validate_ai_base_url_input($body->aiBaseUrl) : null;
    $aiModelProvided = property_exists($body, 'aiModel');
    $aiModel = $aiModelProvided ? validate_ai_model_input($body->aiModel) : null;
    $nextAi = resolve_user_ai_credentials_update(
        null,
        $aiBaseUrlProvided,
        $aiBaseUrl,
        $aiKeyProvided,
        $aiKey,
        $aiModelProvided,
        $aiModel
    );
    $user = create_user([
        'username' => $body->username ?? null,
        'displayName' => $body->displayName ?? null,
        'password' => $body->password ?? null,
        'role' => $body->role ?? null,
    ]);
    if ($nextAi !== null) {
        update_user_ai_credentials(
            $user['id'],
            true,
            $nextAi['baseUrl'],
            true,
            $nextAi['apiKey'],
            true,
            $nextAi['model']
        );
        $user = find_user_by_id($user['id']) ?? $user;
    }
    return ['user' => public_user($user)];
}

function handle_user_update(string $id): array
{
    require_admin();
    $body = decode_object_body(MAX_SMALL_JSON_BYTES);

    // Validate every supplied field before applying any change.
    $active = null;
    if (property_exists($body, 'active')) {
        if (!is_bool($body->active)) {
            throw new HttpError('invalidRequest', 400);
        }
        $active = $body->active;
    }
    $role = null;
    if (property_exists($body, 'role')) {
        if (!is_string($body->role) || !in_array($body->role, ['admin', 'member'], true)) {
            throw new HttpError('invalidRole', 400);
        }
        $role = $body->role;
    }
    $password = null;
    if (property_exists($body, 'password')) {
        if (!is_string($body->password)) {
            throw new HttpError('invalidPassword', 400);
        }
        validate_new_password($body->password);
        $password = $body->password;
    }
    $displayName = null;
    if (property_exists($body, 'displayName')) {
        if (!is_string($body->displayName)) {
            throw new HttpError('displayNameRequired', 400);
        }
        $displayName = $body->displayName;
        $trimmed = trim($displayName);
        if ($trimmed === '' || mb_strlen($trimmed, 'UTF-8') > 120) {
            throw new HttpError('displayNameRequired', 400);
        }
    }
    $revoke = property_exists($body, 'revoke') && filter_var($body->revoke, FILTER_VALIDATE_BOOLEAN);

    $aiKeyProvided = property_exists($body, 'aiApiKey');
    $aiKey = null;
    if ($aiKeyProvided) {
        if (!is_string($body->aiApiKey)) {
            throw new HttpError('invalidAiKey', 400);
        }
        if (trim($body->aiApiKey) !== '') {
            $aiKey = validate_ai_api_key_input($body->aiApiKey);
        }
    }
    $aiBaseUrlProvided = property_exists($body, 'aiBaseUrl');
    $aiBaseUrl = $aiBaseUrlProvided ? validate_ai_base_url_input($body->aiBaseUrl) : null;
    $aiModelProvided = property_exists($body, 'aiModel');
    $aiModel = $aiModelProvided ? validate_ai_model_input($body->aiModel) : null;
    $aiFieldsProvided = $aiKeyProvided || $aiBaseUrlProvided || $aiModelProvided;

    if (find_user_by_id($id) === null) {
        throw new HttpError('unknownUser', 404);
    }
    if ($aiFieldsProvided) {
        resolve_user_ai_credentials_update( // validate before applying any other field
            user_ai_credentials($id),
            $aiBaseUrlProvided,
            $aiBaseUrl,
            $aiKeyProvided,
            $aiKey,
            $aiModelProvided,
            $aiModel
        );
    }
    if ($active !== null) {
        set_user_active($id, $active);
    }
    if ($role !== null) {
        set_user_role($id, $role);
    }
    if ($password !== null) {
        set_user_password($id, $password);
    }
    if ($displayName !== null) {
        set_user_display_name($id, $displayName);
    }
    if ($revoke) {
        revoke_user_sessions($id);
    }
    if ($aiFieldsProvided) {
        update_user_ai_credentials(
            $id,
            $aiBaseUrlProvided,
            $aiBaseUrl,
            $aiKeyProvided,
            $aiKey,
            $aiModelProvided,
            $aiModel
        );
    }
    $user = find_user_by_id($id);
    if ($user === null) {
        throw new HttpError('unknownUser', 404);
    }
    return ['user' => public_user($user)];
}

function handle_user_delete(string $id): array
{
    require_admin();
    delete_user($id);
    return ['ok' => true];
}

function handle_ai_route(string $route, string $method): array
{
    $auth = current_auth();
    $userId = $auth !== null ? (string) $auth['user']['id'] : null;
    if ($userId === null) {
        guest_ai_rate_limit();
    }
    $body = $method === 'POST' ? decode_object_body(MAX_SMALL_JSON_BYTES) : new stdClass();
    return match ($route) {
        'chat' => handle_ai_chat($body, $userId),
        'generate' => handle_ai_generate($body, $userId),
        'generate-grammar' => handle_ai_generate_grammar($body, $userId),
        'generate-reading' => handle_ai_generate_reading($body, $userId),
        'generate-prepositions' => handle_ai_generate_prepositions($body, $userId),
        'ai-test' => handle_ai_test($body, $userId),
        default => throw new HttpError('Not found', 404),
    };
}
