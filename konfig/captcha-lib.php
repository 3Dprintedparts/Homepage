<?php
// 3Dprintedparts: eigener Spam-Schutz ohne Google und ohne Cookies (Rechenaufgabe im Browser, "Proof of Work").
// Der Server gibt eine Aufgabe aus (captcha.php). Der Browser des Besuchers löst sie im Hintergrund,
// während das Formular ausgefüllt wird. senden.php prüft die Lösung. Es werden keine Daten an Dritte übertragen.
declare(strict_types=1);

const CAPTCHA_MAX   = 60000;  // größte mögliche Zahl (Browser braucht im Schnitt ca. 1-3 Sekunden)
const CAPTCHA_GUELTIG = 3600; // eine Aufgabe gilt eine Stunde

function captcha_schluessel(): string {
    $datei = __DIR__ . '/captcha.key';
    $k = is_file($datei) ? trim((string) @file_get_contents($datei)) : '';
    if (strlen($k) >= 32) { return $k; }
    $k = bin2hex(random_bytes(32));
    if (@file_put_contents($datei, $k, LOCK_EX) === false) {
        // konfig/ nicht beschreibbar: Ersatz im temporären Ordner
        $datei = sys_get_temp_dir() . '/3dpp_captcha.key';
        $alt = is_file($datei) ? trim((string) @file_get_contents($datei)) : '';
        if (strlen($alt) >= 32) { return $alt; }
        @file_put_contents($datei, $k, LOCK_EX);
        @chmod($datei, 0600);
    } else {
        @chmod($datei, 0600);
    }
    return $k;
}

function captcha_aufgabe(): array {
    $salt = bin2hex(random_bytes(10)) . '?e=' . (time() + CAPTCHA_GUELTIG);
    $zahl = random_int(CAPTCHA_MAX / 4, CAPTCHA_MAX);
    $challenge = hash('sha256', $salt . $zahl);
    return [
        'algorithm' => 'SHA-256',
        'challenge' => $challenge,
        'salt' => $salt,
        'maxnumber' => CAPTCHA_MAX,
        'signature' => hash_hmac('sha256', $challenge, captcha_schluessel()),
    ];
}

// Prüft die Lösung (Base64-JSON aus dem Formular). Jede Aufgabe gilt nur einmal.
function captcha_pruefen(string $payload): bool {
    $d = json_decode((string) base64_decode($payload, true), true);
    if (!is_array($d)) { return false; }
    foreach (['challenge', 'salt', 'signature'] as $f) { if (!isset($d[$f]) || !is_string($d[$f])) { return false; } }
    if (!isset($d['number']) || !is_int($d['number']) || $d['number'] < 0 || $d['number'] > CAPTCHA_MAX) { return false; }
    if (!preg_match('/^[0-9a-f]{64}$/', $d['challenge']) || !preg_match('/^[0-9a-f]{20}\?e=\d{9,12}$/', $d['salt'])) { return false; }
    if (!hash_equals(hash_hmac('sha256', $d['challenge'], captcha_schluessel()), $d['signature'])) { return false; }
    if (!hash_equals($d['challenge'], hash('sha256', $d['salt'] . $d['number']))) { return false; }
    $ablauf = (int) substr($d['salt'], strpos($d['salt'], '=') + 1);
    if ($ablauf < time()) { return false; }
    // Einmalig: bereits benutzte Aufgaben merken (nur ein Hash, nach 2 Stunden gelöscht)
    $dir = sys_get_temp_dir() . '/3dpp_captcha';
    @mkdir($dir, 0700, true);
    $marke = $dir . '/' . $d['challenge'];
    if (is_file($marke)) { return false; }
    @file_put_contents($marke, '1');
    foreach (glob($dir . '/*') ?: [] as $alt) { if (filemtime($alt) < time() - 7200) { @unlink($alt); } }
    return true;
}
