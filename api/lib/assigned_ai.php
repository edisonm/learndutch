<?php
declare(strict_types=1);

const MAX_ASSIGNED_AI_RAW_BYTES = 4 * 1024 * 1024;
const MAX_ASSIGNED_AI_COMPLETE_BYTES = MAX_ASSIGNED_AI_RAW_BYTES + 512 * 1024;
const ASSIGNED_AI_ROUTES = [
    'chat',
    'generate',
    'generate-grammar',
    'generate-reading',
    'generate-prepositions',
    'ai-test',
];

function assigned_ai_require_enabled(): void
{
    $mode = ai_settings()['mode'];
    if ($mode === 'off') {
        throw new HttpError('AI is disabled on this server.', 503);
    }
    if (!in_array($mode, ['byok', 'both'], true)) {
        throw new HttpError('Assigned AI is not enabled on this server.', 403);
    }
}

/**
 * Returns the per-user direct LiteLLM connection when assigned AI is usable,
 * otherwise null. Never logs or exposes the key outside this response.
 */
function assigned_ai_connection(string $userId): ?array
{
    $cfg = ai_settings();
    if (!in_array($cfg['mode'], ['byok', 'both'], true)) {
        return null;
    }
    $baseUrl = trim((string) ($cfg['intranet_base_url'] ?? ''));
    if ($baseUrl === '') {
        return null;
    }
    $credentials = user_ai_credentials($userId);
    if ($credentials === null || trim($credentials['apiKey']) === '') {
        return null;
    }
    $model = trim((string) ($credentials['model'] ?? ''));
    if ($model === '') {
        $model = trim((string) ($cfg['intranet_model'] ?? ''));
    }
    if ($model === '') {
        return null;
    }
    return [
        'baseUrl' => rtrim($baseUrl, '/'),
        'apiKey' => $credentials['apiKey'],
        'model' => $model,
        'reasoning_effort' => trim((string) ($cfg['reasoning_effort'] ?? '')),
    ];
}

function assigned_ai_require_connection(string $userId): array
{
    assigned_ai_require_enabled();
    $cfg = ai_settings();
    if (trim((string) ($cfg['intranet_base_url'] ?? '')) === '') {
        throw new HttpError('AI is not configured on this server.', 503);
    }
    $credentials = user_ai_credentials($userId);
    if ($credentials === null || trim($credentials['apiKey']) === '') {
        throw new HttpError('No AI key is assigned to this account.', 403);
    }
    $model = trim((string) ($credentials['model'] ?? ''));
    if ($model === '') {
        $model = trim((string) ($cfg['intranet_model'] ?? ''));
    }
    if ($model === '') {
        throw new HttpError('No AI model is configured for this account.', 503);
    }
    return [
        'baseUrl' => rtrim((string) $cfg['intranet_base_url'], '/'),
        'apiKey' => $credentials['apiKey'],
        'model' => $model,
        'reasoning_effort' => trim((string) ($cfg['reasoning_effort'] ?? '')),
    ];
}

function assigned_ai_route_from_body(stdClass $body): string
{
    $route = $body->route ?? null;
    if (!is_string($route) || !in_array($route, ASSIGNED_AI_ROUTES, true)) {
        throw new HttpError('Unknown AI route.', 400);
    }
    return $route;
}

function assigned_ai_payload_from_body(stdClass $body): stdClass
{
    $payload = $body->body ?? null;
    if ($payload === null) {
        return new stdClass();
    }
    if (!($payload instanceof stdClass)) {
        throw new HttpError('Invalid AI request.', 400);
    }
    return $payload;
}

function assigned_ai_request_payload(
    array $connection,
    array $messages,
    int $maxTokens,
    float $temperature,
    bool $json
): array {
    $payload = [
        'model' => $connection['model'],
        'messages' => $messages,
        'max_tokens' => $maxTokens,
        'temperature' => $temperature,
    ];
    if (($connection['reasoning_effort'] ?? '') !== '') {
        $payload['reasoning_effort'] = $connection['reasoning_effort'];
    }
    if ($json) {
        $payload['response_format'] = ['type' => 'json_object'];
    }
    return $payload;
}

function assigned_ai_chat_prepare(stdClass $body, array $connection): array
{
    $parsed = ai_chat_messages($body);
    return assigned_ai_request_payload(
        $connection,
        array_merge(
            [['role' => 'system', 'content' => $parsed['system']]],
            $parsed['messages']
        ),
        $parsed['mode'] === 'correct' ? 3000 : 600,
        0.4,
        false
    );
}

function assigned_ai_generate_prepare(stdClass $body, array $connection): array
{
    $input = ai_generate_input($body);
    return assigned_ai_request_payload(
        $connection,
        [
            ['role' => 'system', 'content' => $input['system']],
            ['role' => 'user', 'content' => 'Generate the cards now.'],
        ],
        6000,
        0.7,
        true
    );
}

function assigned_ai_grammar_prepare(stdClass $body, array $connection): array
{
    $input = ai_grammar_input($body);
    return assigned_ai_request_payload(
        $connection,
        [
            ['role' => 'system', 'content' => $input['system']],
            ['role' => 'user', 'content' => 'Write the lesson now.'],
        ],
        8000,
        0.7,
        true
    );
}

function assigned_ai_reading_prepare(stdClass $body, array $connection): array
{
    $input = ai_reading_input($body);
    return assigned_ai_request_payload(
        $connection,
        [
            ['role' => 'system', 'content' => $input['system']],
            ['role' => 'user', 'content' => 'Write the reading now.'],
        ],
        8000,
        0.7,
        true
    );
}

function assigned_ai_prepositions_prepare(stdClass $body, array $connection): array
{
    $input = ai_prepositions_input($body);
    return assigned_ai_request_payload(
        $connection,
        [
            ['role' => 'system', 'content' => $input['system']],
            ['role' => 'user', 'content' => 'Write the sentences now.'],
        ],
        4000,
        0.8,
        true
    );
}

function assigned_ai_prepare(string $route, stdClass $body, array $connection): array
{
    return match ($route) {
        'chat' => assigned_ai_chat_prepare($body, $connection),
        'generate' => assigned_ai_generate_prepare($body, $connection),
        'generate-grammar' => assigned_ai_grammar_prepare($body, $connection),
        'generate-reading' => assigned_ai_reading_prepare($body, $connection),
        'generate-prepositions' => assigned_ai_prepositions_prepare($body, $connection),
        'ai-test' => assigned_ai_request_payload(
            $connection,
            [['role' => 'user', 'content' => 'Reply with OK.']],
            16,
            0.0,
            false
        ),
        default => throw new HttpError('Unknown AI route.', 400),
    };
}

function assigned_ai_clean_reply(mixed $raw): string
{
    if (!is_string($raw)) {
        throw new HttpError('Invalid AI reply.', 400);
    }
    if (strlen($raw) > MAX_ASSIGNED_AI_RAW_BYTES) {
        throw new HttpError('AI reply too large.', 413);
    }
    $reply = trim($raw);
    if ($reply === '') {
        throw new HttpError('The AI returned an empty reply.', 502);
    }
    return $reply;
}

function assigned_ai_complete(string $route, stdClass $body, string $raw): array
{
    $reply = assigned_ai_clean_reply($raw);
    return match ($route) {
        'chat' => (static function () use ($body, $reply): array {
            ai_chat_messages($body);
            return ['reply' => $reply];
        })(),
        'generate' => (static function () use ($body, $reply): array {
            $input = ai_generate_input($body);
            return [
                'cards' => ai_parse_cards(
                    $reply,
                    (string) $input['unit']['id'],
                    $input['count'],
                    $input['avoid']
                ),
            ];
        })(),
        'generate-grammar' => (static function () use ($body, $reply): array {
            $input = ai_grammar_input($body);
            return ['lesson' => ai_parse_lesson($reply, $input['unit'])];
        })(),
        'generate-reading' => (static function () use ($body, $reply): array {
            $input = ai_reading_input($body);
            return ['reading' => ai_parse_reading($reply, $input['unit'])];
        })(),
        'generate-prepositions' => (static function () use ($body, $reply): array {
            ai_prepositions_input($body);
            return ['sentences' => ai_parse_preposition_sentences($reply)];
        })(),
        'ai-test' => ['ok' => true, 'reply' => $reply],
        default => throw new HttpError('Unknown AI route.', 400),
    };
}

/**
 * Prepare/complete halves of the assigned-key AI flow. The browser calls the
 * configured LiteLLM router directly with the user's assigned virtual key; this
 * server builds prompts, counts quota and parses replies.
 */
function handle_assigned_ai_route(string $action): array
{
    $auth = require_auth();
    $userId = (string) $auth['user']['id'];

    if ($action === 'prepare') {
        $body = decode_object_body(MAX_SMALL_JSON_BYTES);
        assigned_ai_require_enabled();
        $route = assigned_ai_route_from_body($body);
        $payload = assigned_ai_payload_from_body($body);
        $connection = assigned_ai_require_connection($userId);
        $request = assigned_ai_prepare($route, $payload, $connection);
        if ($route !== 'ai-test') {
            consume_ai_quota($userId);
        }
        return [
            'request' => $request,
            'connection' => [
                'baseUrl' => $connection['baseUrl'],
                'apiKey' => $connection['apiKey'],
            ],
        ];
    }

    if ($action === 'complete') {
        $body = decode_object_body(MAX_ASSIGNED_AI_COMPLETE_BYTES);
        assigned_ai_require_enabled();
        $route = assigned_ai_route_from_body($body);
        $payload = assigned_ai_payload_from_body($body);
        $raw = $body->raw ?? null;
        if (!is_string($raw)) {
            throw new HttpError('Invalid AI reply.', 400);
        }
        return assigned_ai_complete($route, $payload, $raw);
    }

    throw new HttpError('Not found', 404);
}
