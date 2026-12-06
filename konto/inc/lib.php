<?php
declare(strict_types=1);
// Gemeinsamer Code für den Kundenbereich: Datenbank, Sitzung, Schutz vor Missbrauch, Seitenrahmen.

const DB_KONFIG = __DIR__ . '/../../konfig/db.php';
const KONTO_KONFIG = __DIR__ . '/../../konfig/konto.php';
const DATEI_ORDNER = __DIR__ . '/../../konfig/kundendateien';
const MAX_DATEI = 200 * 1024 * 1024;
const ERLAUBTE_ENDUNGEN = ['stl', 'step', 'stp', '3mf', 'obj', 'iges', 'igs', 'dxf', 'pdf', 'zip', 'png', 'jpg', 'jpeg', 'gcode'];
const MAIL_VON = 'kontakt@3dprintedparts.de';
const SEITE = 'https://www.3dprintedparts.de';

function h(?string $s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

function db(): PDO {
    static $pdo = null;
    if ($pdo) { return $pdo; }
    if (!is_file(DB_KONFIG)) { throw new RuntimeException('konfig/db.php fehlt'); }
    $k = require DB_KONFIG;
    $dsn = $k['dsn'] ?? ('mysql:host=' . ($k['host'] ?? 'localhost') . ';dbname=' . ($k['name'] ?? '') . ';charset=utf8mb4');
    $pdo = new PDO($dsn, $k['user'] ?? null, $k['pass'] ?? null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_TIMEOUT => 5]);
    $sqlite = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite';   // nur für lokale Tests
    $id = $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY';
    $ende = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
    $pdo->exec("CREATE TABLE IF NOT EXISTS kunden (
        id $id,
        email VARCHAR(150) NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        firma VARCHAR(150) NOT NULL DEFAULT '',
        pw_hash VARCHAR(255) NOT NULL,
        ist_admin TINYINT NOT NULL DEFAULT 0,
        aktiv TINYINT NOT NULL DEFAULT 1,
        muss_aendern TINYINT NOT NULL DEFAULT 1,
        angelegt_am DATETIME NOT NULL,
        letzter_login DATETIME NULL
    )$ende");
    $pdo->exec("CREATE TABLE IF NOT EXISTS kunden_dateien (
        id $id,
        kunde_id INT NOT NULL,
        anzeigename VARCHAR(200) NOT NULL,
        speichername VARCHAR(32) NOT NULL,
        endung VARCHAR(10) NOT NULL,
        groesse BIGINT NOT NULL,
        hochgeladen_am DATETIME NOT NULL,
        zuletzt_geladen DATETIME NULL,
        downloads INT NOT NULL DEFAULT 0
    )$ende");
    $pdo->exec("CREATE TABLE IF NOT EXISTS konto_versuche (
        id $id,
        zeit INT NOT NULL,
        email_hash VARCHAR(64) NOT NULL,
        ip_hash VARCHAR(64) NOT NULL
    )$ende");
    $pdo->exec("CREATE TABLE IF NOT EXISTS einladungen (
        id $id,
        kunde_id INT NOT NULL,
        token_hash CHAR(64) NOT NULL UNIQUE,
        gueltig_bis DATETIME NOT NULL,
        benutzt_am DATETIME NULL,
        angelegt_am DATETIME NOT NULL
    )$ende");
    return $pdo;
}

function sql_jetzt(): string { return db()->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite' ? "datetime('now')" : 'NOW()'; }
function sql_in_tagen(int $n): string { return db()->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite' ? "datetime('now','+$n days')" : "DATE_ADD(NOW(), INTERVAL $n DAY)"; }

// Neuer Einmal-Link zum Passwort-Festlegen (Einladung und „Passwort vergessen“). In der Datenbank steht nur der SHA-256 des Tokens.
function einladung_erzeugen(int $kunde_id): string {
    $pdo = db();
    $pdo->prepare('UPDATE einladungen SET benutzt_am = ' . sql_jetzt() . ' WHERE kunde_id = :k AND benutzt_am IS NULL')->execute([':k' => $kunde_id]);
    $token = bin2hex(random_bytes(32));
    $pdo->prepare('INSERT INTO einladungen (kunde_id, token_hash, gueltig_bis, angelegt_am) VALUES (:k, :h, ' . sql_in_tagen(7) . ', ' . sql_jetzt() . ')')
        ->execute([':k' => $kunde_id, ':h' => hash('sha256', $token)]);
    return $token;
}

function kopfzeilen(): void {
    header('X-Robots-Tag: noindex, nofollow');
    header('Cache-Control: no-store');
    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: same-origin');
}

function sitzung(): void {
    if (session_status() === PHP_SESSION_ACTIVE) { return; }
    $https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    ini_set('session.use_strict_mode', '1');
    session_name('dpp_konto');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/konto/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
    if (isset($_SESSION['zuletzt']) && time() - (int) $_SESSION['zuletzt'] > 7200) { $_SESSION = []; }   // nach 2 Stunden ohne Aktion abmelden
    $_SESSION['zuletzt'] = time();
}

function csrf(): string {
    if (empty($_SESSION['csrf'])) { $_SESSION['csrf'] = bin2hex(random_bytes(24)); }
    return $_SESSION['csrf'];
}
function csrf_feld(): string { return '<input type="hidden" name="csrf" value="' . h(csrf()) . '">'; }
function csrf_pruefen(): void {
    $t = $_POST['csrf'] ?? '';
    if (!is_string($t) || !hash_equals(csrf(), $t)) { http_response_code(400); seite_kopf('Fehler', null); echo '<p>Die Sitzung ist abgelaufen. Bitte laden Sie die Seite neu und versuchen Sie es noch einmal.</p>'; seite_fuss(); exit; }
}

function flash(string $text, string $art = 'ok'): void { $_SESSION['flash'][] = [$art, $text]; }
function flash_ausgeben(): void {
    foreach ($_SESSION['flash'] ?? [] as [$art, $text]) {
        echo '<div class="konto-meldung ' . h($art) . '" role="status">' . ($art === 'zugang' ? $text : h($text)) . '</div>';
    }
    unset($_SESSION['flash']);
}

function weiter(string $ziel): never { header('Location: ' . $ziel, true, 303); exit; }

function kunde(): ?array {
    static $k = false;
    if ($k !== false) { return $k; }
    $k = null;
    if (!empty($_SESSION['kid'])) {
        $st = db()->prepare('SELECT * FROM kunden WHERE id = :id AND aktiv = 1');
        $st->execute([':id' => (int) $_SESSION['kid']]);
        $k = $st->fetch() ?: null;
        if (!$k) { $_SESSION = []; }
    }
    return $k;
}

// Seiten für angemeldete Nutzer. Wer das Passwort noch ändern muss, wird dorthin geschickt.
function anmeldung_verlangen(bool $admin = false, bool $passwort_seite = false): array {
    $k = kunde();
    if (!$k) { weiter('/konto/'); }
    if ($admin && !(int) $k['ist_admin']) { http_response_code(403); seite_kopf('Kein Zugriff', $k); echo '<p>Dafür fehlt die Berechtigung.</p>'; seite_fuss(); exit; }
    if ((int) $k['muss_aendern'] && !$passwort_seite) { weiter('/konto/passwort.php'); }
    return $k;
}

function zufalls_passwort(int $laenge = 14): string {
    $z = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $p = '';
    for ($i = 0; $i < $laenge; $i++) { $p .= $z[random_int(0, strlen($z) - 1)]; }
    return $p;
}

function ip_hash(): string { return hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|3dpp-konto'); }
function mail_hash(string $m): string { return hash('sha256', strtolower($m) . '|3dpp-konto'); }

function betreff(string $s): string { return '=?UTF-8?B?' . base64_encode($s) . '?='; }
function mail_senden(string $an, string $betreff, string $text, ?string $html = null): bool {
    $kopf = "From: 3Dprintedparts <" . MAIL_VON . ">\r\nReply-To: " . MAIL_VON . "\r\nMIME-Version: 1.0\r\n";
    if ($html === null) {
        $kopf .= "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit";
        return @mail($an, betreff($betreff), $text, $kopf, '-f' . MAIL_VON);
    }
    $g = '=_dpp_' . bin2hex(random_bytes(12));
    $kopf .= "Content-Type: multipart/alternative; boundary=\"" . $g . "\"";
    $body = "--" . $g . "\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text))
        . "--" . $g . "\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html))
        . "--" . $g . "--\r\n";
    return @mail($an, betreff($betreff), $body, $kopf, '-f' . MAIL_VON);
}

/**
 * Liest eine HTML-Vorlage aus /konfig/mail-vorlage-<name>.html und setzt die Platzhalter ein ({{ANREDE}} usw.).
 * $werte: Platzhalter => bereits HTML-sicherer Text. Gibt null zurück, wenn es die Vorlage nicht gibt (dann gilt die eingebaute).
 * Dieselben Dateien nutzt auch /api/kunden.php (App), damit beide Wege gleich aussehen.
 */
function mail_vorlage_datei(string $name, array $werte): ?string {
    $pfad = __DIR__ . '/../../konfig/mail-vorlage-' . $name . '.html';
    if (!is_file($pfad)) { return null; }
    $t = @file_get_contents($pfad);
    if (!is_string($t) || trim($t) === '') { return null; }
    $ers = [];
    foreach ($werte as $k => $v) { $ers['{{' . $k . '}}'] = $v; }
    return strtr($t, $ers);
}

/**
 * Gestaltete E-Mail (HTML + Text-Alternative).
 * $d: titel, anrede, absaetze[] (Text), liste[] (optional, Dateinamen o. ä.), knopf_text, knopf_url, hinweis (optional, klein)
 * Gibt [text, html] zurück.
 */
function mail_vorlage(array $d): array {
    $absaetze = $d['absaetze'] ?? [];
    $liste = $d['liste'] ?? [];
    $kt = (string) ($d['knopf_text'] ?? '');
    $ku = (string) ($d['knopf_url'] ?? '');
    $hinweis = (string) ($d['hinweis'] ?? '');
    $text = $d['anrede'] . ",\n\n";
    foreach ($absaetze as $x) { $text .= $x . "\n\n"; }
    foreach ($liste as $x) { $text .= "- " . $x . "\n"; }
    if ($liste) { $text .= "\n"; }
    if ($ku !== '') { $text .= $kt . ":\n" . $ku . "\n\n"; }
    if ($hinweis !== '') { $text .= $hinweis . "\n\n"; }
    $text .= "Mit freundlichen Grüßen\nSascha Priwall\n3Dprintedparts\nTel. 07143 959011 · kontakt@3dprintedparts.de\n" . SEITE . "\n";
    $f = 'font-family:Arial,Helvetica,sans-serif;';
    $h = '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' . h((string) $d['titel']) . '</title></head>'
        . '<body style="margin:0;padding:0;background:#dde0e4;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#dde0e4;"><tr><td align="center" style="padding:24px 12px;">'
        . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;">'
        . '<tr><td style="background:#ffffff;padding:20px 28px;border-bottom:4px solid #010080;"><a href="' . h(SEITE) . '/" style="text-decoration:none;"><img src="' . h(SEITE) . '/img/logo.png?v=5" width="150" alt="3Dprintedparts" style="display:block;border:0;color:#010080;' . $f . 'font-size:20px;font-weight:bold;"></a></td></tr>'
        . '<tr><td style="padding:28px 28px 8px 28px;' . $f . 'color:#14171b;font-size:16px;line-height:1.55;">'
        . '<h1 style="margin:0 0 18px 0;font-size:22px;line-height:1.25;color:#14171b;' . $f . '">' . h((string) $d['titel']) . '</h1>'
        . '<p style="margin:0 0 16px 0;">' . h((string) $d['anrede']) . ',</p>';
    foreach ($absaetze as $x) { $h .= '<p style="margin:0 0 16px 0;">' . nl2br(h((string) $x)) . '</p>'; }
    if ($liste) {
        $h .= '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px 0;background:#eceef1;border-left:4px solid #565c64;">';
        foreach ($liste as $x) { $h .= '<tr><td style="padding:10px 14px;' . $f . 'font-size:15px;color:#14171b;">' . h((string) $x) . '</td></tr>'; }
        $h .= '</table>';
    }
    if ($ku !== '') {
        $h .= '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 22px 0;"><tr><td style="background:#010080;border-radius:6px;"><a href="' . h($ku) . '" style="display:inline-block;padding:13px 26px;' . $f . 'font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">' . h($kt) . '</a></td></tr></table>'
            . '<p style="margin:0 0 16px 0;font-size:13px;color:#565c64;">Falls der Button nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:<br><a href="' . h($ku) . '" style="color:#010080;word-break:break-all;">' . h($ku) . '</a></p>';
    }
    if ($hinweis !== '') { $h .= '<p style="margin:0 0 16px 0;font-size:13px;color:#565c64;">' . h($hinweis) . '</p>'; }
    $h .= '<p style="margin:8px 0 24px 0;">Mit freundlichen Grüßen<br><strong>Sascha Priwall</strong></p></td></tr>'
        . '<tr><td style="background:#1c1f24;padding:18px 28px;' . $f . 'font-size:13px;line-height:1.6;color:#d6d9de;">3Dprintedparts · Sascha Priwall · Walheim<br>Tel. 07143 959011 · <a href="mailto:kontakt@3dprintedparts.de" style="color:#ffffff;">kontakt@3dprintedparts.de</a> · <a href="' . h(SEITE) . '/" style="color:#ffffff;">www.3dprintedparts.de</a></td></tr>'
        . '</table></td></tr></table></body></html>';
    return [$text, $h];
}

function groesse_text(int $b): string {
    if ($b >= 1048576) { return number_format($b / 1048576, 1, ',', '.') . ' MB'; }
    return number_format(max(1, $b / 1024), 0, ',', '.') . ' KB';
}
function datum_text(?string $d): string { return $d ? date('d.m.Y H:i', strtotime($d)) : '–'; }

function seite_kopf(string $titel, ?array $k, string $klasse = ''): void {
    kopfzeilen();
    echo '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<meta name="robots" content="noindex, nofollow"><title>' . h($titel) . ' – Kundenbereich 3Dprintedparts</title>'
        . '<link rel="icon" href="/favicon.png"><script src="/js/design.js?v=4"></script>
<link rel="stylesheet" href="/css/style.css?v=' . (int) @filemtime(dirname(__DIR__, 2) . '/css/style.css') . '"></head><body>'
        . '<header class="kopf"><div class="huelle"><a class="logo" href="/" aria-label="Zur Startseite"><img src="/img/logo.png?v=5" alt="3Dprintedparts" width="185" height="67"></a>'
        . '<nav class="nav konto-nav" aria-label="Kundenbereich">';
    if ($k) {
        echo '<a href="/konto/dateien.php">Meine Dateien</a>';
        if ((int) $k['ist_admin']) { echo '<a href="/konto/admin.php">Verwaltung</a>'; }
        echo '<a href="/konto/passwort.php">Passwort</a>'
            . '<form method="post" action="/konto/abmelden.php" class="konto-abmelden">' . csrf_feld() . '<button type="submit" class="konto-link">Abmelden</button></form>';
    } else {
        echo '<a href="/">Zur Website</a>';
    }
    echo '</nav></div></header><main id="inhalt" class="konto-main"><section class="seitenkopf schichten konto-band"><div class="huelle"><p class="krumen">Kundenbereich</p><h1 class="konto-titel">' . h($titel) . '</h1></div></section>'
        . '<section class="abschnitt konto-inhalt"><div class="huelle ' . h($klasse) . '">';
    flash_ausgeben();
}
function seite_fuss(): void {
    echo '</div></section></main><footer class="fuss"><div class="huelle"><p class="klein-text">© 2026 3Dprintedparts – Sascha Priwall · <a href="/impressum/">Impressum</a> · <a href="/datenschutz/">Datenschutz</a></p></div></footer></body></html>';
}

function fehlerseite(Throwable $e): never {
    error_log('Kundenbereich: ' . $e->getMessage());
    http_response_code(500);
    seite_kopf('Kundenbereich nicht erreichbar', null);
    echo '<p>Der Kundenbereich ist gerade nicht verfügbar. Bitte versuchen Sie es später noch einmal oder rufen Sie uns an: <a href="tel:+497143959011">07143 959011</a>.</p>';
    seite_fuss();
    exit;
}
