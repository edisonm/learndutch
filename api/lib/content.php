<?php
declare(strict_types=1);

function content_data(): array
{
    static $data = null;
    if ($data !== null) {
        return $data;
    }
    $file = dirname(__DIR__) . '/content.json';
    $raw = @file_get_contents($file);
    if ($raw === false) {
        throw new RuntimeException('content.json is missing. Run npm run export:content.');
    }
    try {
        $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $e) {
        throw new RuntimeException('content.json is invalid: ' . $e->getMessage(), 0, $e);
    }
    if (!is_array($decoded) || !isset($decoded['units']) || !isset($decoded['prepositions'])) {
        throw new RuntimeException('content.json has an unexpected shape.');
    }
    $units = [];
    foreach ($decoded['units'] as $unit) {
        if (is_array($unit) && isset($unit['id']) && is_string($unit['id'])) {
            $units[$unit['id']] = $unit;
        }
    }
    $data = [
        'units' => $units,
        'prepositions' => array_values(array_filter(
            $decoded['prepositions'],
            static fn ($item): bool => is_array($item)
                && isset($item['combination'], $item['prepositions'])
                && is_string($item['combination'])
                && is_array($item['prepositions'])
        )),
    ];
    return $data;
}

function unit_by_id(mixed $id): ?array
{
    if (!is_string($id) || $id === '') {
        return null;
    }
    return content_data()['units'][$id] ?? null;
}

function prepositions_data(): array
{
    return content_data()['prepositions'];
}
