<?php
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

require_once __DIR__ . '/lib/bootstrap.php';

function api_relative_path(): string
{
    $uriPath = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
    $path = is_string($uriPath) ? $uriPath : '/';
    $scriptName = str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? '/api/index.php'));
    $base = rtrim(str_replace('\\', '/', dirname($scriptName)), '/');

    if ($base !== '' && ($path === $base || str_starts_with($path, $base . '/'))) {
        $path = substr($path, strlen($base));
    }
    $path = rtrim($path, '/');
    return $path === '' ? '/' : $path;
}

try {
    $method = request_method();
    $path = api_relative_path();

    if (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        check_same_origin();
    }

    if ($path === '/logout') {
        if ($method !== 'GET') {
            throw new HttpError('Method Not Allowed', 405);
        }
        handle_logout();
    }
    if ($path === '/login') {
        if ($method !== 'POST') {
            throw new HttpError('Method Not Allowed', 405);
        }
        handle_login();
    }
    if ($path === '/me') {
        if ($method !== 'GET') {
            throw new HttpError('Method Not Allowed', 405);
        }
        send_json(handle_me());
    }
    if ($path === '/ai-capability') {
        if ($method !== 'GET') {
            throw new HttpError('Method Not Allowed', 405);
        }
        send_json(ai_capability());
    }
    if ($path === '/state') {
        if ($method === 'GET') {
            send_json(handle_state_get());
        }
        if ($method === 'PUT') {
            send_json(handle_state_put());
        }
        throw new HttpError('Method Not Allowed', 405);
    }
    if ($path === '/users') {
        if ($method === 'GET') {
            send_json(handle_users_list());
        }
        if ($method === 'POST') {
            send_json(handle_users_create(), 201);
        }
        throw new HttpError('Method Not Allowed', 405);
    }
    if ($path === '/users/ai-models' || $path === '/users/ai-test') {
        if ($method !== 'POST') {
            throw new HttpError('Method Not Allowed', 405);
        }
        send_json($path === '/users/ai-models' ? handle_admin_ai_models() : handle_admin_ai_test());
    }
    if (preg_match('#^/users/([^/]+)$#', $path, $matches) === 1) {
        $id = rawurldecode($matches[1]);
        if ($id === '') {
            throw new HttpError('Not found', 404);
        }
        if ($method === 'PATCH') {
            send_json(handle_user_update($id));
        }
        if ($method === 'DELETE') {
            send_json(handle_user_delete($id));
        }
        throw new HttpError('Method Not Allowed', 405);
    }

    $aiRoutes = [
        '/chat' => 'chat',
        '/generate' => 'generate',
        '/generate-grammar' => 'generate-grammar',
        '/generate-reading' => 'generate-reading',
        '/generate-prepositions' => 'generate-prepositions',
        '/ai-test' => 'ai-test',
    ];
    if (isset($aiRoutes[$path])) {
        if ($method !== 'POST') {
            throw new HttpError('Method Not Allowed', 405);
        }
        send_json(handle_ai_route($aiRoutes[$path], $method));
    }
    $assignedAiRoutes = [
        '/ai-prepare' => 'prepare',
        '/ai-complete' => 'complete',
    ];
    if (isset($assignedAiRoutes[$path])) {
        if ($method !== 'POST') {
            throw new HttpError('Method Not Allowed', 405);
        }
        send_json(handle_assigned_ai_route($assignedAiRoutes[$path]));
    }

    throw new HttpError('Not found', 404);
} catch (HttpError $e) {
    send_json($e->payload, $e->status);
} catch (Throwable $e) {
    error_log('Unhandled API error: ' . $e->getMessage());
    send_json(['error' => 'Internal server error'], 500);
}
