<?php
// 3Dprintedparts: Filament-Bestellung.
// Preise und Bestand kommen nur vom Server (api/daten/filament-bestand.json, von der Desktop-App gepflegt), nie aus dem Formular.
// Die Bestellung wird in MySQL gespeichert (damit die App sie abholen kann) und zusätzlich per E-Mail gemeldet.
// Der Bestand wird hier NICHT verändert, das macht nur die App. Es werden keine Cookies gesetzt.
declare(strict_types=1);
date_default_timezone_set('Europe/Berlin');

const MAIL_AN     = 'kontakt@3dprintedparts.de';
const MAIL_VON    = 'kontakt@3dprintedparts.de';   // muss ein Postfach Ihrer Domain bei STRATO sein
const MAX_MENGE   = 20;                            // je Artikel
const PRO_STUNDE  = 5;
const API_DATEI   = __DIR__ . '/api/daten/filament-bestand.json';
const API_URL     = 'https://www.3dprintedparts.de/api/filament-bestand.php?liste';   // nur Ersatz, falls die Datei nicht lesbar ist
const DB_KONFIG   = __DIR__ . '/konfig/db.php';    // Zugangsdaten, siehe konfig/db.beispiel.php

function seite(string $titel, string $text, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: text/html; charset=utf-8');
    header('X-Robots-Tag: noindex');
    $t = htmlspecialchars($titel, ENT_QUOTES); $x = htmlspecialchars($text, ENT_QUOTES);
    echo "<!DOCTYPE html><html lang=\"de\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><meta name=\"robots\" content=\"noindex\"><title>$t | 3DPrintedParts</title><link rel=\"stylesheet\" href=\"/css/style.css\"></head><body><main><section class=\"abschnitt\"><div class=\"huelle\"><h1 style=\"font-size:clamp(2rem,4vw,3rem)\">$t</h1><p class=\"lead\">$x</p><p><a class=\"knopf\" href=\"/filament/bestellen/\">Zurück zur Bestellung</a></p><p>Oder direkt: <a href=\"tel:+497143959011\">07143 959011</a>, <a href=\"mailto:" . MAIL_AN . "\">" . MAIL_AN . "</a></p></div></section></main></body></html>";
    exit;
}
function feld(string $k, int $max): string {
    $v = isset($_POST[$k]) && is_string($_POST[$k]) ? trim($_POST[$k]) : '';
    return mb_substr($v, 0, $max);
}
function eine(string $s): string { return trim(preg_replace('/[\r\n]+/', ' ', $s)); }
function euro(float $x): string { return number_format($x, 2, ',', '.') . ' €'; }

// Liste aus dem JSON der App lesen: {"filamente":[...]} oder direkt eine Liste. Inaktive Artikel (aktiv = false) werden übersprungen.
function sortiment_lesen(mixed $roh): array {
    if (!is_string($roh) || $roh === '') { return []; }
    $d = json_decode($roh, true);
    if (!is_array($d)) { return []; }
    $liste = isset($d['filamente']) && is_array($d['filamente']) ? $d['filamente'] : $d;
    $aus = [];
    foreach ($liste as $k => $p) {
        if (!is_array($p)) { continue; }
        if (!isset($p['nr']) && is_string($k)) { $p['nr'] = $k; }
        if (!isset($p['nr']) || (string) $p['nr'] === '') { continue; }
        if (array_key_exists('aktiv', $p) && !$p['aktiv']) { continue; }
        $aus[(string) $p['nr']] = $p;
    }
    return $aus;
}
function sortiment_laden(): array {
    $liste = sortiment_lesen(is_file(API_DATEI) ? @file_get_contents(API_DATEI) : false);
    if (!$liste) {
        $ctx = stream_context_create(['http' => ['timeout' => 5]]);
        $liste = sortiment_lesen(@file_get_contents(API_URL, false, $ctx));
    }
    return $liste;
}

// Bestellung in MySQL schreiben. Legt die Tabelle beim ersten Mal an. Gibt die Bestellnummer zurück.
function bestellung_speichern(array $b): int {
    if (!is_file(DB_KONFIG)) { throw new RuntimeException('konfig/db.php fehlt'); }
    $k = require DB_KONFIG;
    if (!is_array($k)) { throw new RuntimeException('konfig/db.php ungültig'); }
    $dsn = $k['dsn'] ?? ('mysql:host=' . ($k['host'] ?? 'localhost') . ';dbname=' . ($k['name'] ?? '') . ';charset=utf8mb4');
    $pdo = new PDO($dsn, $k['user'] ?? null, $k['pass'] ?? null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5]);
    $sqlite = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite';   // nur für lokale Tests
    $pdo->exec('CREATE TABLE IF NOT EXISTS filament_bestellungen (
        id ' . ($sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY') . ',
        eingegangen_am DATETIME NOT NULL,
        name VARCHAR(100) NOT NULL,
        firma VARCHAR(150) NOT NULL DEFAULT \'\',
        email VARCHAR(150) NOT NULL,
        telefon VARCHAR(40) NOT NULL DEFAULT \'\',
        uebergabe VARCHAR(20) NOT NULL,
        adresse VARCHAR(300) NOT NULL DEFAULT \'\',
        positionen TEXT NOT NULL,
        warenwert DECIMAL(10,2) NOT NULL,
        nachricht TEXT NULL,
        status VARCHAR(20) NOT NULL DEFAULT \'neu\'
    )' . ($sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'));
    $st = $pdo->prepare('INSERT INTO filament_bestellungen (eingegangen_am, name, firma, email, telefon, uebergabe, adresse, positionen, warenwert, nachricht, status)
        VALUES (:zeit, :name, :firma, :email, :telefon, :uebergabe, :adresse, :positionen, :warenwert, :nachricht, \'neu\')');
    $st->execute([
        ':zeit' => date('Y-m-d H:i:s'), ':name' => $b['name'], ':firma' => $b['firma'], ':email' => $b['email'], ':telefon' => $b['telefon'],
        ':uebergabe' => $b['uebergabe'], ':adresse' => $b['adresse'],
        ':positionen' => json_encode($b['positionen'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ':warenwert' => number_format($b['warenwert'], 2, '.', ''), ':nachricht' => $b['nachricht'],
    ]);
    return (int) $pdo->lastInsertId();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { header('Location: /filament/bestellen/', true, 303); exit; }
if (feld('web', 100) !== '') { header('Location: /filament/bestellen/danke/', true, 303); exit; }
$zeit = (int) feld('t', 20);
if ($zeit > 0 && time() - $zeit < 5) { seite('Bitte kurz warten', 'Das Formular wurde zu schnell abgeschickt. Bitte versuchen Sie es in ein paar Sekunden erneut.', 429); }

$dir = sys_get_temp_dir() . '/3dpp_form';
@mkdir($dir, 0700, true);
$datei = $dir . '/b' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . date('YmdH'));
$zahl = is_file($datei) ? (int) file_get_contents($datei) : 0;
if ($zahl >= PRO_STUNDE) { seite('Zu viele Bestellungen', 'Von Ihrem Anschluss kamen in der letzten Stunde schon mehrere Bestellungen. Bitte rufen Sie uns an.', 429); }
foreach (glob($dir . '/*') ?: [] as $alt) { if (filemtime($alt) < time() - 7200) { @unlink($alt); } }

// Sortiment laden, Preise und Bestand kommen nur von hier und nie aus dem Formular
$sortiment = sortiment_laden();
if (!$sortiment) { seite('Bestellung gerade nicht möglich', 'Das Sortiment konnte nicht geladen werden. Bitte rufen Sie uns an.', 500); }

$zeilen = []; $positionen = []; $summe = 0.0; $rollen = 0;
$mengen = isset($_POST['menge']) && is_array($_POST['menge']) ? $_POST['menge'] : [];
foreach ($mengen as $id => $m) {
    $m = (int) $m;
    if ($m <= 0) { continue; }
    $nr = (string) $id;
    if (!isset($sortiment[$nr])) { seite('Artikel unbekannt', 'Ein Artikel in Ihrer Bestellung gibt es nicht mehr. Bitte laden Sie die Seite neu.', 422); }
    $p = $sortiment[$nr];
    $name = trim(explode('|', (string) ($p['name'] ?? $nr))[0]);
    $bestand = (int) ($p['bestand'] ?? 0);
    $preis = (float) ($p['preis'] ?? 0);
    if ($bestand <= 0) { seite('Artikel nicht vorrätig', $name . ' ist gerade nicht vorrätig. Bitte entfernen Sie den Artikel oder rufen Sie an.', 422); }
    if ($m > $bestand) { seite('Nicht genug auf Lager', 'Von ' . $name . ' sind gerade nur noch ' . $bestand . ' Rolle(n) auf Lager. Bitte passen Sie die Menge an oder rufen Sie an.', 422); }
    if ($m > MAX_MENGE) { seite('Menge zu groß', 'Je Artikel sind bis zu ' . MAX_MENGE . ' Rollen online möglich. Für mehr rufen Sie uns bitte an.', 422); }
    $rollen += $m; $summe += $m * $preis;
    $positionen[] = ['nr' => $nr, 'menge' => $m, 'preis' => $preis];
    $zeilen[] = sprintf("%2d x %s (%s) à %s = %s", $m, $name, $nr, euro($preis), euro($m * $preis));
}
if (!$zeilen) { seite('Warenkorb leer', 'Bitte wählen Sie mindestens eine Rolle aus.', 422); }

$name = eine(feld('name', 100)); $firma = eine(feld('firma', 150)); $mail = eine(feld('email', 150)); $tel = eine(feld('telefon', 40));
$art = feld('lieferung', 10) === 'versand' ? 'Versand' : 'Abholung in Walheim';
$strasse = eine(feld('strasse', 100)); $plz = eine(feld('plz', 10)); $ort = eine(feld('ort', 80));
$anm = feld('anmerkung', 2000);
if ($name === '' || !filter_var($mail, FILTER_VALIDATE_EMAIL)) { seite('Angaben fehlen', 'Bitte tragen Sie Name und eine gültige E-Mail-Adresse ein.', 422); }
if ($art === 'Versand' && ($strasse === '' || $plz === '' || $ort === '')) { seite('Lieferadresse fehlt', 'Für den Versand brauchen wir Straße, Postleitzahl und Ort.', 422); }
if (feld('zustimmung', 5) !== 'ja') { seite('Zustimmung fehlt', 'Bitte bestätigen Sie die AGB, die Widerrufsbelehrung und die Datenschutzerklärung.', 422); }
$adresse = $art === 'Versand' ? "$strasse, $plz $ort" : '';

// 1) In die Datenbank schreiben. Schlägt das fehl, geht die Bestellung trotzdem per E-Mail raus.
$dbNr = null; $dbFehler = null;
try {
    $dbNr = bestellung_speichern(['name' => $name, 'firma' => $firma, 'email' => $mail, 'telefon' => $tel, 'uebergabe' => $art, 'adresse' => $adresse,
        'positionen' => $positionen, 'warenwert' => $summe, 'nachricht' => $anm]);
} catch (Throwable $e) {
    $dbFehler = mb_substr($e->getMessage(), 0, 200);
    error_log('3dpp Bestellung DB: ' . $dbFehler);
}

// 2) Meldung per E-Mail an Sie
$text = ($dbNr === null ? "ACHTUNG: Diese Bestellung wurde NICHT in der Datenbank gespeichert ($dbFehler). Bitte von Hand in die App übernehmen.\n\n" : '')
  . "Neue Filament-Bestellanfrage über www.3dprintedparts.de" . ($dbNr !== null ? " (Bestellnr. $dbNr)" : '') . "\n\n" . implode("\n", $zeilen)
  . "\n\nRollen: $rollen\nWarenwert: " . euro($summe) . " (Preise laut Bestandsliste, ohne Versandkosten, gemäß § 19 UStG ohne Umsatzsteuer)\n\n"
  . "Name: $name\n" . ($firma !== '' ? "Firma: $firma\n" : '') . "E-Mail: $mail\nTelefon: " . ($tel ?: '-') . "\nÜbergabe: $art\n"
  . ($art === 'Versand' ? "Adresse: $adresse\n" : '')
  . ($anm !== '' ? "\nAnmerkung:\n$anm\n" : '');
$betreff = 'Filament-Bestellanfrage: ' . $rollen . ' Rolle(n), ' . euro($summe) . ' (' . $name . ')';
$kopf = "From: 3Dprintedparts Webseite <" . MAIL_VON . ">\r\nReply-To: $mail\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64";
$ok = mail(MAIL_AN, '=?UTF-8?B?' . base64_encode($betreff) . '?=', chunk_split(base64_encode($text)), $kopf, '-f' . MAIL_VON);

// Nur wenn weder Datenbank noch Mail geklappt haben, ist die Bestellung verloren
if (!$ok && $dbNr === null) { seite('Senden fehlgeschlagen', 'Ihre Bestellung konnte nicht zugestellt werden. Bitte rufen Sie uns an oder schreiben Sie eine E-Mail.', 500); }
file_put_contents($datei, (string) ($zahl + 1));
header('Location: /filament/bestellen/danke/', true, 303);
