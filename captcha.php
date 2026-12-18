<?php
// Gibt eine neue Spam-Schutz-Aufgabe aus (siehe konfig/captcha-lib.php). Setzt keine Cookies, speichert nichts.
declare(strict_types=1);
require __DIR__ . '/konfig/captcha-lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
echo json_encode(captcha_aufgabe());
