<?php
declare(strict_types=1);

function run_schema_sql(PDO $pdo): void
{
    $file = dirname(__DIR__) . '/schema.sql';
    $sql = file_get_contents($file);
    if ($sql === false) {
        throw new RuntimeException('schema.sql is missing.');
    }
    $lines = preg_split('/\r?\n/', $sql) ?: [];
    $filtered = [];
    foreach ($lines as $line) {
        if (str_starts_with(ltrim($line), '--')) {
            continue;
        }
        $filtered[] = $line;
    }
    $statements = preg_split('/;\s*(?:\r?\n|$)/', implode("\n", $filtered)) ?: [];
    foreach ($statements as $statement) {
        $statement = trim($statement);
        if ($statement !== '') {
            $pdo->exec($statement);
        }
    }
}
