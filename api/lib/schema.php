<?php
declare(strict_types=1);

function schema_table_exists(PDO $pdo, string $table): bool
{
    $stmt = $pdo->prepare(
        'SELECT 1 FROM information_schema.TABLES '
        . 'WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? LIMIT 1'
    );
    $stmt->execute([$table]);
    return (bool) $stmt->fetchColumn();
}

function schema_column_exists(PDO $pdo, string $table, string $column): bool
{
    $stmt = $pdo->prepare(
        'SELECT 1 FROM information_schema.COLUMNS '
        . 'WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1'
    );
    $stmt->execute([$table, $column]);
    return (bool) $stmt->fetchColumn();
}

/**
 * Renames the legacy user_ai_keys table to user_ai_credentials. Safe to run
 * repeatedly; skipped when the new table already exists.
 */
function schema_migrate_user_ai_table(PDO $pdo): void
{
    if (schema_table_exists($pdo, 'user_ai_keys') && !schema_table_exists($pdo, 'user_ai_credentials')) {
        $pdo->exec('RENAME TABLE `user_ai_keys` TO `user_ai_credentials`');
    }
}

function run_schema_sql(PDO $pdo): void
{
    schema_migrate_user_ai_table($pdo);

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

    // Older installs of the renamed table predate the per-user server URL.
    if (!schema_column_exists($pdo, 'user_ai_credentials', 'base_url')) {
        $pdo->exec('ALTER TABLE `user_ai_credentials` ADD COLUMN `base_url` VARCHAR(2048) NULL AFTER `user_id`');
    }
}
