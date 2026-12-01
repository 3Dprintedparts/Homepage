<?php
declare(strict_types=1);
require __DIR__ . '/inc/lib.php';
sitzung();
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $t = $_POST['csrf'] ?? '';
    if (is_string($t) && hash_equals(csrf(), $t)) {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) { $p = session_get_cookie_params(); setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Lax']); }
        session_destroy();
    }
}
weiter('/konto/');
