<?php
declare(strict_types=1);

const ADMIN_AI_MAX_RESPONSE_BYTES = 1024 * 1024;
const ADMIN_AI_MAX_MODELS = 500;
const ADMIN_AI_TIMEOUT_SECONDS = 30;
const ADMIN_AI_CONNECT_TIMEOUT_SECONDS = 10;

function admin_ai_input_base_url(stdClass $body): string
{
    if (!property_exists($body, 'aiBaseUrl')) {
        throw new HttpError('aiBaseUrlRequired', 400);
    }
    $baseUrl = validate_ai_base_url_input($body->aiBaseUrl);
    if ($baseUrl === null) {
        throw new HttpError('aiBaseUrlRequired', 400);
    }
    return $baseUrl;
}

/**
 * Resolves the API key for an admin AI request: use an explicitly entered key,
 * or fall back to the stored key of the supplied user only when the submitted
 * URL exactly matches that user's saved URL. A stored key is never sent to a
 * different server.
 */
function admin_ai_input_api_key(stdClass $body, string $baseUrl): string
{
    $explicitKey = null;
    if (property_exists($body, 'aiApiKey')) {
        if (!is_string($body->aiApiKey)) {
            throw new HttpError('invalidAiKey', 400);
        }
        if (trim($body->aiApiKey) !== '') {
            $explicitKey = validate_ai_api_key_input($body->aiApiKey);
        }
    }
    if ($explicitKey !== null) {
        return $explicitKey;
    }

    $rawUserId = $body->userId ?? null;
    if ($rawUserId === null) {
        throw new HttpError('aiKeyRequired', 400);
    }
    if (!is_string($rawUserId) || trim($rawUserId) === '') {
        throw new HttpError('unknownUser', 404);
    }
    $userId = trim($rawUserId);
    if (find_user_by_id($userId) === null) {
        throw new HttpError('unknownUser', 404);
    }
    $stored = user_ai_credentials($userId);
    if ($stored !== null && is_string($stored['baseUrl'])) {
        $storedBaseUrl = '';
        try {
            $storedBaseUrl = validate_ai_base_url_input($stored['baseUrl']) ?? '';
        } catch (HttpError) {
            $storedBaseUrl = '';
        }
        if ($storedBaseUrl !== '' && hash_equals($storedBaseUrl, $baseUrl)) {
            return $stored['apiKey'];
        }
    }
    throw new HttpError('aiKeyRequired', 400);
}

function admin_ai_input_model(stdClass $body): string
{
    if (!property_exists($body, 'aiModel')) {
        throw new HttpError('aiModelRequired', 400);
    }
    $model = validate_ai_model_input($body->aiModel);
    if ($model === null) {
        throw new HttpError('aiModelRequired', 400);
    }
    return $model;
}

/**
 * Validates and resolves the AI server connection for an admin request.
 * URLs use the same HTTPS-only rules as per-user assignments, while private
 * intranet hosts are allowed because admins configure them deliberately.
 */
function admin_ai_resolve_connection(stdClass $body, bool $requireModel): array
{
    $inputBaseUrl = admin_ai_input_base_url($body);
    $apiKey = admin_ai_input_api_key($body, $inputBaseUrl);
    $model = $requireModel ? admin_ai_input_model($body) : null;
    $validated = validate_ai_base_url($inputBaseUrl, true, 502, 'aiUnreachable');
    return [
        'baseUrl' => $validated['url'],
        'resolve' => $validated['resolve'],
        'apiKey' => $apiKey,
        'model' => $model,
    ];
}

/**
 * Performs a bounded JSON request to an AI server. Redirects are never
 * followed, TLS verification is required and the API key is never logged or
 * included in errors. $allowHttp is only for the test suite's local mock.
 */
function admin_ai_http_json(
    string $method,
    string $url,
    string $apiKey,
    ?array $payload,
    ?string $resolve,
    bool $allowHttp = false
): array {
    $headers = [
        'Accept: application/json',
        'Authorization: Bearer ' . $apiKey,
        'Expect:',
    ];
    $body = null;
    if ($payload !== null) {
        $body = json_encode_throw($payload);
        $headers[] = 'Content-Type: application/json';
    }

    $responseBody = '';
    $tooLarge = false;
    $ch = curl_init($url);
    if ($ch === false) {
        throw new HttpError('aiUnreachable', 502);
    }
    $options = [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_RETURNTRANSFER => false,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_MAXREDIRS => 0,
        CURLOPT_CONNECTTIMEOUT => ADMIN_AI_CONNECT_TIMEOUT_SECONDS,
        CURLOPT_TIMEOUT => ADMIN_AI_TIMEOUT_SECONDS,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_PROTOCOLS => $allowHttp ? (CURLPROTO_HTTP | CURLPROTO_HTTPS) : CURLPROTO_HTTPS,
        CURLOPT_REDIR_PROTOCOLS => 0,
        CURLOPT_WRITEFUNCTION => static function ($curl, string $chunk) use (&$responseBody, &$tooLarge): int {
            if (strlen($responseBody) + strlen($chunk) > ADMIN_AI_MAX_RESPONSE_BYTES) {
                $tooLarge = true;
                return 0;
            }
            $responseBody .= $chunk;
            return strlen($chunk);
        },
    ];
    if ($body !== null) {
        $options[CURLOPT_POSTFIELDS] = $body;
    }
    if ($resolve !== null && $resolve !== '') {
        $options[CURLOPT_RESOLVE] = [$resolve];
    }
    curl_setopt_array($ch, $options);
    $result = curl_exec($ch);
    $errno = curl_errno($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);

    if ($tooLarge) {
        throw new HttpError('aiInvalidResponse', 502);
    }
    if ($result === false) {
        error_log('Admin AI server request failed with cURL error ' . $errno . '.');
        throw new HttpError('aiUnreachable', 502);
    }
    return ['status' => $status, 'body' => $responseBody];
}

function admin_ai_decode_object(string $body): stdClass
{
    try {
        $decoded = json_decode($body, false, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        throw new HttpError('aiInvalidResponse', 502);
    }
    if (!($decoded instanceof stdClass)) {
        throw new HttpError('aiInvalidResponse', 502);
    }
    return $decoded;
}

function admin_ai_assert_success(int $status): void
{
    if ($status === 401 || $status === 403) {
        throw new HttpError('aiAuthFailed', 400);
    }
    if ($status < 200 || $status >= 300) {
        throw new HttpError('aiProviderError', 502);
    }
}

function admin_ai_parse_models(string $body): array
{
    $decoded = admin_ai_decode_object($body);
    $data = $decoded->data ?? null;
    if (!is_array($data)) {
        throw new HttpError('aiInvalidResponse', 502);
    }
    $models = [];
    foreach ($data as $item) {
        $id = $item instanceof stdClass ? ($item->id ?? null) : null;
        if (!is_string($id)) {
            continue;
        }
        $id = trim($id);
        if (
            $id === ''
            || strlen($id) > USER_AI_MODEL_MAX_LENGTH
            || preg_match('/[\x00-\x1f\x7f]/', $id) === 1
        ) {
            continue;
        }
        $models[] = $id;
    }
    $list = array_values(array_unique($models, SORT_STRING));
    sort($list, SORT_NATURAL | SORT_FLAG_CASE);
    return array_slice($list, 0, ADMIN_AI_MAX_MODELS);
}

function admin_ai_assert_test_reply(string $body): void
{
    $decoded = admin_ai_decode_object($body);
    $choices = $decoded->choices ?? null;
    $choice = is_array($choices) && isset($choices[0]) && $choices[0] instanceof stdClass
        ? $choices[0]
        : null;
    $message = $choice !== null ? ($choice->message ?? null) : null;
    $content = $message instanceof stdClass ? ($message->content ?? null) : null;
    if (!is_string($content) || trim($content) === '') {
        throw new HttpError('aiInvalidResponse', 502);
    }
}

function handle_admin_ai_models(): array
{
    require_admin();
    $body = decode_object_body(MAX_SMALL_JSON_BYTES);
    $connection = admin_ai_resolve_connection($body, false);
    $response = admin_ai_http_json(
        'GET',
        $connection['baseUrl'] . '/models',
        $connection['apiKey'],
        null,
        $connection['resolve']
    );
    admin_ai_assert_success($response['status']);
    return ['models' => admin_ai_parse_models($response['body'])];
}

function handle_admin_ai_test(): array
{
    require_admin();
    $body = decode_object_body(MAX_SMALL_JSON_BYTES);
    $connection = admin_ai_resolve_connection($body, true);
    $response = admin_ai_http_json(
        'POST',
        $connection['baseUrl'] . '/chat/completions',
        $connection['apiKey'],
        [
            'model' => $connection['model'],
            'messages' => [['role' => 'user', 'content' => 'Reply with OK.']],
            'max_tokens' => 16,
            'temperature' => 0.0,
        ],
        $connection['resolve']
    );
    admin_ai_assert_success($response['status']);
    admin_ai_assert_test_reply($response['body']);
    return ['ok' => true];
}
