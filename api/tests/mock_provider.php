<?php
declare(strict_types=1);

/**
 * Tiny OpenAI-compatible mock used by api/tests/run.php.
 * Run with: php -S 127.0.0.1:PORT api/tests/mock_provider.php
 */

header('Content-Type: application/json; charset=utf-8');

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$path = (string) (parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?? '/');

$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if ($auth === '' && function_exists('getallheaders')) {
    foreach (getallheaders() as $name => $value) {
        if (strcasecmp((string) $name, 'Authorization') === 0) {
            $auth = (string) $value;
            break;
        }
    }
}

if ($method === 'GET' && str_ends_with(rtrim($path, '/'), '/models')) {
    if ($auth !== 'Bearer mock-models-key') {
        http_response_code(401);
        echo json_encode(['error' => 'bad models key']);
        return;
    }
    echo json_encode([
        'object' => 'list',
        'data' => [
            ['id' => 'Mock-Model'],
            ['id' => 'mock-a'],
            ['id' => 'mock-a'],
            ['id' => ''],
            ['id' => 123],
            ['id' => 'mock-b'],
        ],
    ]);
    return;
}

$raw = file_get_contents('php://input');
$body = is_string($raw) ? json_decode($raw, true) : null;
if (!is_array($body)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid request body']);
    return;
}

$model = (string) ($body['model'] ?? 'mock-model');
$messages = is_array($body['messages'] ?? null) ? $body['messages'] : [];
$system = '';
$lastUser = '';
foreach ($messages as $message) {
    if (!is_array($message)) {
        continue;
    }
    if (($message['role'] ?? '') === 'system') {
        $system .= (string) ($message['content'] ?? '');
    }
    if (($message['role'] ?? '') === 'user') {
        $lastUser = (string) ($message['content'] ?? '');
    }
}

if ($model === 'mock-server-auth' && $auth !== 'Bearer server-key') {
    http_response_code(401);
    echo json_encode(['error' => 'bad server key']);
    return;
}
if ($model === 'mock-user-auth' && $auth !== 'Bearer user-key') {
    http_response_code(401);
    echo json_encode(['error' => 'bad user key']);
    return;
}
if ($model === 'mock-error') {
    http_response_code(500);
    echo json_encode(['error' => 'mock provider failure']);
    return;
}
if ($model === 'mock-redirect') {
    http_response_code(302);
    header('Location: https://example.com/redirected');
    return;
}

$content = 'OK';
$finish = 'stop';

if ($model === 'mock-invalid-json') {
    $content = 'this is not json';
} elseif ($model === 'mock-length') {
    $content = 'partial';
    $finish = 'length';
} elseif ($model === 'mock-empty') {
    $content = '';
} elseif (str_contains($system, 'Dutch conversation partner')) {
    $content = 'Hallo! Hoe gaat het vandaag met je? Wat heb je gisteren gedaan?';
} elseif (str_contains($system, 'You are a Dutch teacher')) {
    $content = "Corrected: Ik ga naar de winkel.\nNotes:\n- Use 'naar de winkel' with gaan.";
} elseif (str_contains($system, 'vocabulary flashcards')) {
    $content = json_encode([
        'cards' => [
            ['nl' => 'de fiets', 'gloss' => ['en' => 'bicycle', 'es' => 'bicicleta', 'nl' => 'tweewieler'], 'example' => 'Ik ga met de fiets naar school.'],
            ['nl' => 'de fiets', 'gloss' => ['en' => 'bicycle', 'es' => 'bicicleta', 'nl' => 'tweewieler'], 'example' => 'Duplicate card.'],
            ['nl' => 'huis', 'gloss' => ['en' => 'house', 'es' => 'casa', 'nl' => 'woning'], 'example' => 'Dit moet weg.'],
            ['nl' => 'het brood', 'gloss' => ['en' => 'bread', 'es' => 'pan', 'nl' => 'voedsel'], 'example' => 'Ik koop brood bij de bakker.'],
        ],
    ]);
} elseif (str_contains($system, 'grammar lessons')) {
    $exercise = [
        'prompt' => 'Ik weet dat hij morgen ___.',
        'options' => ['komt', 'komen'],
        'answer' => 0,
        'explanation' => ['en' => 'The verb goes to the end.', 'es' => 'El verbo va al final.', 'nl' => 'Het werkwoord gaat naar het eind.'],
    ];
    $exercises = [];
    for ($i = 0; $i < 5; $i++) {
        $exercises[] = $exercise;
        $exercises[$i]['prompt'] = 'Oefening ' . ($i + 1) . ': Ik weet dat hij morgen ___.';
    }
    $content = json_encode([
        'title' => ['en' => 'Verb at the end', 'es' => 'El verbo al final', 'nl' => 'Werkwoord aan het eind'],
        'rules' => [
            'en' => ['The verb goes at the end.', 'Use komt with hij.', 'Use komen with plural subjects.'],
            'es' => ['El verbo va al final.', 'Usa komt con hij.', 'Usa komen con sujetos plurales.'],
            'nl' => ['Het werkwoord gaat naar het eind.', 'Gebruik komt bij hij.', 'Gebruik komen bij meervoud.'],
        ],
        'exercises' => $exercises,
    ]);
} elseif (str_contains($system, 'reading texts')) {
    $question = [
        'question' => 'Waar gaat de schrijver naartoe?',
        'options' => ['Naar de markt', 'Naar school'],
        'answer' => 0,
        'explanation' => ['en' => 'The text says the market.', 'es' => 'El texto dice el mercado.', 'nl' => 'De tekst zegt de markt.'],
    ];
    $content = json_encode([
        'title' => 'Een dag op de markt',
        'text' => 'Elke zaterdag ga ik naar de markt in het centrum van de stad.',
        'questions' => [$question, $question, $question],
    ]);
} elseif (str_contains($system, 'fill-in-the-blank sentences')) {
    $content = json_encode([
        'sentences' => [
            ['combination' => 'wachten op', 'prompt' => 'Ik wacht ___ de bus.', 'answer' => 'op'],
            ['combination' => 'houden van', 'prompt' => 'Ik hou ___ mijn familie.', 'answer' => 'van'],
            ['combination' => 'denken aan', 'prompt' => 'Ik denk ___ morgen.', 'answer' => 'aan'],
            ['combination' => 'onbekend combinatie', 'prompt' => 'Dit is ___ fout.', 'answer' => 'op'],
        ],
    ]);
} elseif ($lastUser === 'Reply with OK.') {
    $content = 'OK';
}

echo json_encode([
    'id' => 'mock-completion',
    'choices' => [
        [
            'index' => 0,
            'message' => ['role' => 'assistant', 'content' => $content],
            'finish_reason' => $finish,
        ],
    ],
]);
