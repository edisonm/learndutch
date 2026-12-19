<?php
declare(strict_types=1);

function get_state(string $userId): array
{
    $stmt = db()->prepare('SELECT rev, updated_at, data FROM user_state WHERE user_id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    if (!$row) {
        return ['rev' => 0, 'updatedAt' => null, 'data' => empty_snapshot()];
    }
    $data = sanitize_snapshot_json((string) $row['data']) ?? empty_snapshot();
    return [
        'rev' => (int) $row['rev'],
        'updatedAt' => $row['updated_at'] !== null ? (string) $row['updated_at'] : null,
        'data' => $data,
    ];
}

function put_state(string $userId, int $baseRev, array $snapshot): array
{
    $pdo = db();
    $encoded = json_encode_throw($snapshot);
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT rev, updated_at, data FROM user_state WHERE user_id = ? FOR UPDATE');
        $stmt->execute([$userId]);
        $row = $stmt->fetch();

        if (!$row) {
            if ($baseRev !== 0) {
                $pdo->rollBack();
                return ['ok' => false, 'state' => ['rev' => 0, 'updatedAt' => null, 'data' => empty_snapshot()]];
            }
            $updatedAt = now_iso();
            try {
                $insert = $pdo->prepare(
                    'INSERT INTO user_state (user_id, rev, updated_at, data) VALUES (?, 1, ?, ?)'
                );
                $insert->execute([$userId, $updatedAt, $encoded]);
            } catch (PDOException $e) {
                if ($e->getCode() === '23000') {
                    $pdo->rollBack();
                    $current = get_state($userId);
                    return ['ok' => false, 'state' => $current];
                }
                throw $e;
            }
            $pdo->commit();
            return ['ok' => true, 'rev' => 1, 'updatedAt' => $updatedAt];
        }

        $currentRev = (int) $row['rev'];
        if ($currentRev !== $baseRev) {
            $pdo->rollBack();
            $currentData = sanitize_snapshot_json((string) $row['data']) ?? empty_snapshot();
            return [
                'ok' => false,
                'state' => [
                    'rev' => $currentRev,
                    'updatedAt' => $row['updated_at'] !== null ? (string) $row['updated_at'] : null,
                    'data' => $currentData,
                ],
            ];
        }

        $updatedAt = now_iso();
        $nextRev = $currentRev + 1;
        $update = $pdo->prepare(
            'UPDATE user_state SET rev = ?, updated_at = ?, data = ? WHERE user_id = ?'
        );
        $update->execute([$nextRev, $updatedAt, $encoded, $userId]);
        $pdo->commit();
        return ['ok' => true, 'rev' => $nextRev, 'updatedAt' => $updatedAt];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}
