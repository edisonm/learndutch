<?php
declare(strict_types=1);

const AI_MAX_TEXT = 300;
const AI_MAX_OPTION = 80;
const AI_MAX_EXPLANATION = 300;
const AI_EXERCISES_PER_LESSON = 5;
const AI_READING_QUESTIONS = 3;
const AI_MAX_WORD_CHARS = 80;
const AI_MAX_GLOSS_CHARS = 200;
const AI_MAX_EXAMPLE_CHARS = 300;
const AI_MAX_COUNT = 20;
const AI_MAX_AVOID = 500;
const AI_MAX_PREPOSITION = 40;
const AI_MIN_SENTENCES = 3;
const AI_MAX_SENTENCES = 12;

function ai_language_names(): array
{
    return ['en' => 'English', 'es' => 'Spanish', 'nl' => 'Dutch'];
}

function ai_correction_labels(): array
{
    return [
        'en' => ['corrected' => 'Corrected', 'notes' => 'Notes'],
        'es' => ['corrected' => 'Corregido', 'notes' => 'Notas'],
        'nl' => ['corrected' => 'Gecorrigeerd', 'notes' => 'Opmerkingen'],
    ];
}

function ai_level_line(?array $unit): string
{
    $base = 'The learner is an adult learning Dutch as a second language.';
    if ($unit === null) {
        return $base;
    }
    $grammarList = $unit['grammar'] ?? [];
    $grammar = is_array($grammarList) && count($grammarList) > 0
        ? ' Grammar in this unit: ' . implode(', ', $grammarList) . '.'
        : '';
    $titleEn = (string) ($unit['title']['en'] ?? '');
    return $base
        . ' The learner is working at CEFR level ' . (string) $unit['level'] . '.'
        . ' The current unit is "' . $titleEn . '".'
        . $grammar
        . ' Prefer vocabulary and grammar from this unit.';
}

function ai_chat_system_prompt(string $mode, string $locale, ?array $unit): string
{
    $language = ai_language_names()[$locale] ?? 'English';
    $level = ai_level_line($unit);
    if ($mode === 'correct') {
        $labels = ai_correction_labels()[$locale] ?? ai_correction_labels()['en'];
        return implode("\n", [
            'You are a Dutch teacher.',
            $level,
            "The learner's Dutch text follows. Reply in {$language} using exactly this format:",
            "{$labels['corrected']}: <the corrected Dutch text, or 'Already correct.'>",
            "{$labels['notes']}:",
            '- up to 5 short bullet points explaining the main mistakes',
            'Keep it concise. Your corrections are suggestions.',
        ]);
    }
    return implode("\n", [
        'You are a friendly Dutch conversation partner.',
        $level,
        'Reply in Dutch with clear sentences. Keep replies to 2-4 sentences and end with one follow-up question.',
        "If the learner makes a clear mistake, add one line starting with 'Tip:' in {$language} after your reply.",
        "Never write anything else in {$language}; the only {$language} text is the Tip line.",
    ]);
}

function ai_chat_messages(stdClass $body): array
{
    $mode = $body->mode ?? null;
    if ($mode !== 'correct' && $mode !== 'chat') {
        throw new HttpError('Unknown mode.', 400);
    }
    $rawLocale = $body->locale ?? null;
    $locale = is_string($rawLocale) && in_array($rawLocale, ['en', 'es', 'nl'], true) ? $rawLocale : 'en';
    $unit = unit_by_id(is_string($body->unit ?? null) ? $body->unit : null);
    $system = ai_chat_system_prompt($mode, $locale, $unit);

    $rawMessages = $body->messages ?? null;
    if (!is_array($rawMessages) || count($rawMessages) === 0) {
        throw new HttpError('No messages.', 400);
    }

    $messages = [];
    foreach (array_slice($rawMessages, -12) as $item) {
        $role = $item instanceof stdClass ? ($item->role ?? null) : null;
        $content = $item instanceof stdClass ? ($item->content ?? null) : null;
        if (($role !== 'user' && $role !== 'assistant') || !is_string($content)) {
            throw new HttpError('Invalid message.', 400);
        }
        if (mb_strlen($content) > 2000) {
            throw new HttpError('Message too long.', 413);
        }
        $messages[] = ['role' => $role, 'content' => $content];
    }
    return [
        'mode' => $mode,
        'messages' => $messages,
        'system' => $system,
    ];
}

function handle_ai_chat(stdClass $body, ?string $userId): array
{
    $parsed = ai_chat_messages($body);
    $ai = resolve_ai_for_user($userId);
    $messages = array_merge(
        [['role' => 'system', 'content' => $parsed['system']]],
        $parsed['messages']
    );
    $maxTokens = $parsed['mode'] === 'correct' ? 3000 : 600;
    $reply = complete_ai($ai, $messages, $maxTokens, 0.4, false);
    return ['reply' => $reply];
}

function ai_generate_system_prompt(array $unit, int $count, array $avoid): string
{
    $grammarList = $unit['grammar'] ?? [];
    $grammar = is_array($grammarList) && count($grammarList) > 0 ? implode(', ', $grammarList) : 'none';
    $level = (string) $unit['level'];
    $titleEn = (string) ($unit['title']['en'] ?? '');
    $avoidList = count($avoid) > 0 ? implode(', ', $avoid) : '(none)';
    return implode("\n", [
        'You create Dutch vocabulary flashcards for an adult learner.',
        "The learner is working at CEFR level {$level}.",
        "The current unit is \"{$titleEn}\". Grammar topics in this unit: {$grammar}.",
        "Choose {$count} useful Dutch words or short fixed phrases on this theme, at {$level} level.",
        'For nouns, include the article (de or het).',
        "Do not use any of these words: {$avoidList}.",
        'Write original example sentences. Do not reproduce text from any textbook.',
        'Reply with only a JSON object, no markdown, in this shape:',
        '{"cards":[{"nl":"het brood","gloss":{"en":"bread","es":"pan","nl":"voedsel van gebakken deeg"},"example":"Ik koop brood bij de bakker."}]}',
        'gloss.nl is a short, simple Dutch explanation. example is one short Dutch sentence that uses the word.',
    ]);
}

function ai_to_card(mixed $item, string $deck): ?array
{
    if (!($item instanceof stdClass)) {
        return null;
    }
    $nl = $item->nl ?? null;
    $gloss = $item->gloss ?? null;
    $example = $item->example ?? null;
    if (!ai_is_text($nl, AI_MAX_WORD_CHARS) || !($gloss instanceof stdClass)) {
        return null;
    }
    $en = $gloss->en ?? null;
    $es = $gloss->es ?? null;
    $glossNl = $gloss->nl ?? null;
    if (
        !ai_is_text($en, AI_MAX_GLOSS_CHARS)
        || !ai_is_text($es, AI_MAX_GLOSS_CHARS)
        || !ai_is_text($glossNl, AI_MAX_GLOSS_CHARS)
    ) {
        return null;
    }
    $slug = ai_slug($nl);
    if ($slug === '') {
        return null;
    }
    $card = [
        'id' => "gen-{$deck}-{$slug}",
        'deck' => $deck,
        'nl' => trim($nl),
        'gloss' => [
            'en' => trim($en),
            'es' => trim($es),
            'nl' => trim($glossNl),
        ],
        'source' => 'ai',
    ];
    if (ai_is_text($example, AI_MAX_EXAMPLE_CHARS)) {
        $card['example'] = trim($example);
    }
    return $card;
}

function ai_parse_cards(string $raw, string $deck, int $count, array $avoid): array
{
    $data = parse_ai_json_reply($raw);
    $list = $data instanceof stdClass ? ($data->cards ?? null) : null;
    if (!is_array($list)) {
        throw new HttpError('The AI returned no cards. Try again.', 502);
    }
    $seen = [];
    foreach ($avoid as $word) {
        $seen[ai_normalize_word((string) $word)] = true;
    }
    $cards = [];
    foreach ($list as $item) {
        if (count($cards) >= $count) {
            break;
        }
        $card = ai_to_card($item, $deck);
        if ($card === null) {
            continue;
        }
        $key = ai_normalize_word($card['nl']);
        if (isset($seen[$key])) {
            continue;
        }
        $seen[$key] = true;
        $cards[] = $card;
    }
    if (count($cards) === 0) {
        throw new HttpError('The AI returned no usable cards. Try again.', 502);
    }
    return $cards;
}

function ai_generate_input(stdClass $body): array
{
    $unit = unit_by_id(is_string($body->unit ?? null) ? $body->unit : null);
    if ($unit === null) {
        throw new HttpError('Unknown unit.', 400);
    }
    $count = json_integer($body->count ?? null);
    if ($count === null || $count < 1 || $count > AI_MAX_COUNT) {
        throw new HttpError('Count must be between 1 and ' . AI_MAX_COUNT . '.', 400);
    }
    $avoid = [];
    $rawAvoid = $body->avoid ?? null;
    if (is_array($rawAvoid)) {
        $filtered = [];
        foreach ($rawAvoid as $word) {
            if (is_string($word) && mb_strlen($word) <= AI_MAX_WORD_CHARS) {
                $filtered[] = $word;
            }
        }
        $filtered = array_slice($filtered, 0, AI_MAX_AVOID);
        foreach ($filtered as $word) {
            $avoid[] = ai_normalize_word($word);
        }
    }

    return [
        'unit' => $unit,
        'count' => $count,
        'avoid' => $avoid,
        'system' => ai_generate_system_prompt($unit, $count, $avoid),
    ];
}

function handle_ai_generate(stdClass $body, ?string $userId): array
{
    $input = ai_generate_input($body);
    $ai = resolve_ai_for_user($userId);
    $raw = complete_ai(
        $ai,
        [
            ['role' => 'system', 'content' => $input['system']],
            ['role' => 'user', 'content' => 'Generate the cards now.'],
        ],
        6000,
        0.7,
        true
    );
    return ['cards' => ai_parse_cards($raw, (string) $input['unit']['id'], $input['count'], $input['avoid'])];
}

function ai_localized_rules(mixed $value): ?array
{
    if (!($value instanceof stdClass)) {
        return null;
    }
    $out = [];
    foreach (['en', 'es', 'nl'] as $locale) {
        $list = $value->{$locale} ?? null;
        if (!is_array($list) || count($list) < 1 || count($list) > 4) {
            return null;
        }
        $rules = [];
        foreach ($list as $rule) {
            if (!ai_is_text($rule, AI_MAX_TEXT)) {
                return null;
            }
            $rules[] = trim($rule);
        }
        $out[$locale] = $rules;
    }
    return $out;
}

function ai_to_exercise(mixed $item): ?array
{
    if (!($item instanceof stdClass)) {
        return null;
    }
    $prompt = $item->prompt ?? null;
    $options = $item->options ?? null;
    $answer = $item->answer ?? null;
    $explanation = $item->explanation ?? null;
    if (!ai_is_text($prompt, AI_MAX_TEXT) || !is_array($options)) {
        return null;
    }
    if (count($options) < 2 || count($options) > 4) {
        return null;
    }
    $texts = [];
    foreach ($options as $option) {
        if (!ai_is_text($option, AI_MAX_OPTION)) {
            return null;
        }
        $texts[] = trim($option);
    }
    if (count(array_unique($texts)) !== count($texts)) {
        return null;
    }
    $answerIndex = json_integer($answer);
    if ($answerIndex === null || $answerIndex < 0 || $answerIndex >= count($texts)) {
        return null;
    }
    $expl = ai_localized($explanation, AI_MAX_EXPLANATION);
    if ($expl === null) {
        return null;
    }
    return [
        'prompt' => trim($prompt),
        'options' => $texts,
        'answer' => $answerIndex,
        'explanation' => $expl,
    ];
}

function ai_grammar_system_prompt(array $unit, string $topic): string
{
    $level = (string) $unit['level'];
    $titleEn = (string) ($unit['title']['en'] ?? '');
    return implode("\n", [
        'You write short Dutch grammar lessons with multiple-choice exercises for an adult learner.',
        "The learner is working at CEFR level {$level}.",
        "The current unit is \"{$titleEn}\". The grammar topic for this lesson is: {$topic}.",
        'Write a short title, 3 rules explaining the topic, and ' . AI_EXERCISES_PER_LESSON . ' exercises.',
        'Each exercise is one Dutch sentence with a blank (___), with 2 to 4 options. Exactly one option is correct. Options must be different from each other.',
        'Give a one-sentence explanation of the correct answer.',
        'Write the title, the rules and the explanations in English (en), Spanish (es) and Dutch (nl). Exercise prompts and options are Dutch only.',
        'Write original sentences. Do not reproduce exercises or text from any textbook.',
        'Reply with only a JSON object, no markdown, in this shape:',
        '{"title":{"en":"Verb at the end","es":"El verbo al final","nl":"Werkwoord aan het eind"},"rules":{"en":["..."],"es":["..."],"nl":["..."]},"exercises":[{"prompt":"Ik weet dat hij ___.","options":["morgen komt","komt morgen"],"answer":0,"explanation":{"en":"After dat, the verb goes to the end.","es":"Después de dat, el verbo va al final.","nl":"Na dat gaat het werkwoord naar het eind."}}]}',
    ]);
}

function ai_parse_lesson(string $raw, array $unit): array
{
    $data = parse_ai_json_reply($raw);
    $record = $data instanceof stdClass ? $data : new stdClass();
    $title = ai_localized($record->title ?? null, AI_MAX_TEXT);
    $rules = ai_localized_rules($record->rules ?? null);
    $exercises = [];
    $rawExercises = $record->exercises ?? null;
    if (is_array($rawExercises)) {
        foreach ($rawExercises as $item) {
            $exercise = ai_to_exercise($item);
            if ($exercise !== null) {
                $exercises[] = $exercise;
            }
        }
    }
    if ($title === null || $rules === null || count($exercises) !== AI_EXERCISES_PER_LESSON) {
        throw new HttpError('The AI returned an incomplete lesson. Try again.', 502);
    }
    $ms = (int) floor(microtime(true) * 1000);
    $suffix = substr(bin2hex(random_bytes(4)), 0, 6);
    return [
        'id' => 'gen-lesson-' . (string) $unit['id'] . '-' . $ms . '-' . $suffix,
        'unit' => (string) $unit['id'],
        'title' => $title,
        'rules' => $rules,
        'exercises' => $exercises,
    ];
}

function ai_grammar_input(stdClass $body): array
{
    $unit = unit_by_id(is_string($body->unit ?? null) ? $body->unit : null);
    if ($unit === null) {
        throw new HttpError('Unknown unit.', 400);
    }
    $grammar = $unit['grammar'] ?? [];
    if (!is_array($grammar) || count($grammar) === 0) {
        throw new HttpError('This unit has no grammar topics yet.', 400);
    }
    $topic = (string) $grammar[random_int(0, count($grammar) - 1)];
    return [
        'unit' => $unit,
        'topic' => $topic,
        'system' => ai_grammar_system_prompt($unit, $topic),
    ];
}

function handle_ai_generate_grammar(stdClass $body, ?string $userId): array
{
    $input = ai_grammar_input($body);
    $ai = resolve_ai_for_user($userId);
    $raw = complete_ai(
        $ai,
        [
            ['role' => 'system', 'content' => $input['system']],
            ['role' => 'user', 'content' => 'Write the lesson now.'],
        ],
        8000,
        0.7,
        true
    );
    return ['lesson' => ai_parse_lesson($raw, $input['unit'])];
}

function ai_reading_system_prompt(array $unit, string $situation, array $avoidTitles): string
{
    $level = (string) $unit['level'];
    $titleEn = (string) ($unit['title']['en'] ?? '');
    $lines = [
        'You write short Dutch reading texts for an adult learner.',
        "The learner is working at CEFR level {$level}.",
        "The current unit is \"{$titleEn}\".",
        "Write one realistic Dutch text of 80 to 120 words about this situation: \"{$situation}\". Use common vocabulary at {$level} level, and give it a short title.",
    ];
    if (count($avoidTitles) > 0) {
        $quoted = array_map(static fn (string $t): string => '"' . $t . '"', $avoidTitles);
        $lines[] = 'Do not reuse these earlier titles or their topics: ' . implode(', ', $quoted) . '.';
    }
    $lines[] = 'Then write exactly ' . AI_READING_QUESTIONS . ' multiple-choice comprehension questions about the text. Each has 2 to 4 distinct options in Dutch, exactly one correct, and a one-sentence explanation of the answer in English (en), Spanish (es) and Dutch (nl).';
    $lines[] = 'The text and the questions and options are in Dutch. The title is in Dutch.';
    $lines[] = 'The text must be original. Do not reproduce passages from any textbook.';
    $lines[] = 'Reply with only a JSON object, no markdown, in this shape:';
    $lines[] = '{"title":"Een dag op de markt","text":"Elke zaterdag ga ik naar de markt...","questions":[{"question":"Waar gaat de schrijver naartoe?","options":["Naar de markt","Naar school"],"answer":0,"explanation":{"en":"The text says the writer goes to the market.","es":"El texto dice que la persona va al mercado.","nl":"In de tekst gaat de schrijver naar de markt."}}]}';
    return implode("\n", $lines);
}

function ai_to_question(mixed $item): ?array
{
    if (!($item instanceof stdClass)) {
        return null;
    }
    $question = $item->question ?? null;
    $options = $item->options ?? null;
    $answer = $item->answer ?? null;
    $explanation = $item->explanation ?? null;
    if (!ai_is_text($question, AI_MAX_TEXT) || !is_array($options)) {
        return null;
    }
    if (count($options) < 2 || count($options) > 4) {
        return null;
    }
    $maxOption = 160;
    $texts = [];
    foreach ($options as $option) {
        if (!ai_is_text($option, $maxOption)) {
            return null;
        }
        $texts[] = trim($option);
    }
    if (count(array_unique($texts)) !== count($texts)) {
        return null;
    }
    $answerIndex = json_integer($answer);
    if ($answerIndex === null || $answerIndex < 0 || $answerIndex >= count($texts)) {
        return null;
    }
    $expl = ai_localized($explanation, AI_MAX_TEXT);
    if ($expl === null) {
        return null;
    }
    return [
        'question' => trim($question),
        'options' => $texts,
        'answer' => $answerIndex,
        'explanation' => $expl,
    ];
}

function ai_parse_reading(string $raw, array $unit): array
{
    $data = parse_ai_json_reply($raw);
    $record = $data instanceof stdClass ? $data : new stdClass();
    $questions = [];
    $rawQuestions = $record->questions ?? null;
    if (is_array($rawQuestions)) {
        foreach ($rawQuestions as $item) {
            $question = ai_to_question($item);
            if ($question !== null) {
                $questions[] = $question;
            }
        }
    }
    $title = $record->title ?? null;
    $text = $record->text ?? null;
    if (
        !ai_is_text($title, AI_MAX_TEXT)
        || !ai_is_text($text, 1500)
        || count($questions) < AI_READING_QUESTIONS
    ) {
        throw new HttpError('The AI returned an incomplete reading. Try again.', 502);
    }
    $ms = (int) floor(microtime(true) * 1000);
    $suffix = substr(bin2hex(random_bytes(4)), 0, 6);
    return [
        'id' => 'gen-reading-' . (string) $unit['id'] . '-' . $ms . '-' . $suffix,
        'unit' => (string) $unit['id'],
        'title' => trim((string) $title),
        'text' => trim((string) $text),
        'questions' => array_slice($questions, 0, AI_READING_QUESTIONS),
    ];
}

function ai_reading_input(stdClass $body): array
{
    $unit = unit_by_id(is_string($body->unit ?? null) ? $body->unit : null);
    if ($unit === null) {
        throw new HttpError('Unknown unit.', 400);
    }
    $avoidTitles = [];
    $rawAvoid = $body->avoid ?? null;
    if (is_array($rawAvoid)) {
        foreach ($rawAvoid as $title) {
            if (is_string($title) && trim($title) !== '') {
                $avoidTitles[] = $title;
            }
            if (count($avoidTitles) >= 30) {
                break;
            }
        }
    }
    $situations = $unit['situations'] ?? [];
    $situation = (is_array($situations) && count($situations) > 0)
        ? (string) $situations[random_int(0, count($situations) - 1)]
        : '';
    return [
        'unit' => $unit,
        'situation' => $situation,
        'system' => ai_reading_system_prompt($unit, $situation, $avoidTitles),
    ];
}

function handle_ai_generate_reading(stdClass $body, ?string $userId): array
{
    $input = ai_reading_input($body);
    $ai = resolve_ai_for_user($userId);
    $raw = complete_ai(
        $ai,
        [
            ['role' => 'system', 'content' => $input['system']],
            ['role' => 'user', 'content' => 'Write the reading now.'],
        ],
        8000,
        0.7,
        true
    );
    return ['reading' => ai_parse_reading($raw, $input['unit'])];
}

function ai_prepositions_system_prompt(array $unit): string
{
    $list = [];
    foreach (prepositions_data() as $preposition) {
        $list[] = '- ' . $preposition['combination']
            . ' (valid prepositions: ' . implode(' / ', $preposition['prepositions']) . ')';
    }
    $level = (string) $unit['level'];
    return implode("\n", array_merge([
        'You write Dutch fill-in-the-blank sentences to practise prepositions in fixed verb combinations.',
        "The learner is working at CEFR level {$level}.",
        'Write original sentences. Do not reproduce exercises or text from any textbook.',
        'Here is the list of combinations you must use:',
        implode("\n", $list),
        'Write 8 sentences. Each sentence is one Dutch sentence with a blank (___) exactly where a preposition of one of these combinations belongs.',
        "Every sentence must be natural, at {$level} level, and use one of the valid prepositions of the combination it practises.",
        'Vary the combinations and the contexts. Do not repeat the same combination twice.',
        'Reply with only a JSON object, no markdown, in this shape:',
        '{"sentences":[{"combination":"benieuwd zijn naar","prompt":"Ik ben benieuwd ___ het antwoord.","answer":"naar"}]}',
    ]));
}

function ai_to_generated_sentence(mixed $item): ?array
{
    if (!($item instanceof stdClass)) {
        return null;
    }
    $combination = $item->combination ?? null;
    $prompt = $item->prompt ?? null;
    $answer = $item->answer ?? null;
    if (
        !ai_is_text($combination, AI_MAX_TEXT)
        || !ai_is_text($prompt, AI_MAX_TEXT)
        || !ai_is_text($answer, AI_MAX_PREPOSITION)
    ) {
        return null;
    }
    return [
        'combination' => trim($combination),
        'prompt' => trim($prompt),
        'answer' => strtolower(trim($answer)),
    ];
}

function ai_parse_preposition_sentences(string $raw): array
{
    $data = parse_ai_json_reply($raw);
    $record = $data instanceof stdClass ? $data : new stdClass();
    $items = $record->sentences ?? null;
    $sentences = [];
    if (is_array($items)) {
        foreach ($items as $item) {
            $sentence = ai_to_generated_sentence($item);
            if ($sentence !== null) {
                $sentences[] = $sentence;
            }
        }
    }
    $comboMap = [];
    foreach (prepositions_data() as $preposition) {
        $comboMap[$preposition['combination']] = $preposition['prepositions'];
    }
    $valid = [];
    foreach ($sentences as $sentence) {
        $combo = $comboMap[$sentence['combination']] ?? null;
        if ($combo !== null && in_array($sentence['answer'], $combo, true)) {
            $valid[] = $sentence;
        }
    }
    if (count($valid) < AI_MIN_SENTENCES) {
        throw new HttpError('The AI returned too few valid sentences. Try again.', 502);
    }
    return array_slice($valid, 0, AI_MAX_SENTENCES);
}

function ai_prepositions_input(stdClass $body): array
{
    $unit = unit_by_id(is_string($body->unit ?? null) ? $body->unit : null);
    if ($unit === null) {
        throw new HttpError('Unknown unit.', 400);
    }
    return [
        'unit' => $unit,
        'system' => ai_prepositions_system_prompt($unit),
    ];
}

function handle_ai_generate_prepositions(stdClass $body, ?string $userId): array
{
    $input = ai_prepositions_input($body);
    $ai = resolve_ai_for_user($userId);
    $raw = complete_ai(
        $ai,
        [
            ['role' => 'system', 'content' => $input['system']],
            ['role' => 'user', 'content' => 'Write the sentences now.'],
        ],
        4000,
        0.8,
        true
    );
    return ['sentences' => ai_parse_preposition_sentences($raw)];
}

function handle_ai_test(stdClass $body, ?string $userId): array
{
    unset($body, $userId);
    $capability = ai_capability();
    if ($capability['mode'] === 'off') {
        throw new HttpError('AI is disabled on this server.', 503);
    }
    $ai = resolve_ai_for_user($userId, false);
    $reply = complete_ai(
        $ai,
        [['role' => 'user', 'content' => 'Reply with OK.']],
        16,
        0.0,
        false
    );
    return ['ok' => true, 'reply' => $reply];
}
