<?php
declare(strict_types=1);

ini_set('display_errors', '0');
error_reporting(E_ALL);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/http.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/users.php';
require_once __DIR__ . '/rate_limit.php';
require_once __DIR__ . '/snapshot.php';
require_once __DIR__ . '/state_store.php';
require_once __DIR__ . '/content.php';
require_once __DIR__ . '/ai.php';
require_once __DIR__ . '/ai_routes.php';
require_once __DIR__ . '/routes.php';
require_once __DIR__ . '/assigned_ai.php';
require_once __DIR__ . '/admin_ai.php';
