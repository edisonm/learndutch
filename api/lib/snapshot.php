<?php
declare(strict_types=1);

const SNAPSHOT_ARRAY_KEYS = [
    'cards',
    'activity',
    'quizResults',
    'writings',
    'conversations',
    'generatedCards',
    'generatedLessons',
    'lessonProgress',
    'readings',
    'readingProgress',
    'customLists',
    'deletedCustomLists',
];

function empty_snapshot(): array
{
    return [
        'cards' => [],
        'activity' => [],
        'quizResults' => [],
        'writings' => [],
        'conversations' => [],
        'generatedCards' => [],
        'generatedLessons' => [],
        'lessonProgress' => [],
        'readings' => [],
        'readingProgress' => [],
        'customLists' => [],
        'deletedCustomLists' => [],
    ];
}

function new_snapshot_id(): string
{
    $bytes = random_bytes(16);
    $hex = bin2hex($bytes);
    return sprintf(
        '%s-%s-%s-%s-%s',
        substr($hex, 0, 8),
        substr($hex, 8, 4),
        substr($hex, 12, 4),
        substr($hex, 16, 4),
        substr($hex, 20, 12)
    );
}

function is_snapshot_number(mixed $value): bool
{
    return is_int($value) || is_float($value);
}

function is_snapshot_string(mixed $value): bool
{
    return is_string($value);
}

function sanitize_snapshot(mixed $value): ?array
{
    if (!($value instanceof stdClass)) {
        return null;
    }

    $snapshot = empty_snapshot();
    foreach (SNAPSHOT_ARRAY_KEYS as $key) {
        if (!property_exists($value, $key)) {
            continue;
        }
        $list = $value->{$key};
        if (!is_array($list)) {
            return null;
        }
        $rows = [];
        foreach ($list as $row) {
            if ($row instanceof stdClass) {
                $rows[] = $row;
            }
        }
        $snapshot[$key] = $rows;
    }

    foreach (['quizResults', 'writings', 'conversations'] as $key) {
        foreach ($snapshot[$key] as $row) {
            if (!isset($row->uid) || !$row->uid) {
                $row->uid = new_snapshot_id();
            }
        }
    }

    $snapshot['customLists'] = array_values(array_filter(
        $snapshot['customLists'],
        static function (stdClass $row): bool {
            return is_snapshot_string($row->id ?? null)
                && mb_strlen($row->id, 'UTF-8') > 0
                && mb_strlen($row->id, 'UTF-8') <= 100
                && is_snapshot_string($row->name ?? null)
                && trim($row->name) !== ''
                && mb_strlen($row->name, 'UTF-8') <= 120
                && in_array($row->kind ?? null, ['verbs', 'prepositions'], true)
                && property_exists($row, 'items')
                && is_array($row->items)
                && is_snapshot_number($row->createdAt ?? null)
                && is_snapshot_number($row->updatedAt ?? null);
        }
    ));

    $snapshot['deletedCustomLists'] = array_values(array_filter(
        $snapshot['deletedCustomLists'],
        static function (stdClass $row): bool {
            return is_snapshot_string($row->id ?? null)
                && mb_strlen($row->id, 'UTF-8') > 0
                && is_snapshot_number($row->deletedAt ?? null);
        }
    ));

    if (property_exists($value, 'locale') && is_string($value->locale) && in_array($value->locale, ['en', 'es', 'nl'], true)) {
        $snapshot['locale'] = $value->locale;
    }
    return $snapshot;
}

function sanitize_snapshot_json(?string $raw): ?array
{
    if ($raw === null || $raw === '') {
        return null;
    }
    try {
        $decoded = json_decode($raw, false, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return null;
    }
    return sanitize_snapshot($decoded);
}
