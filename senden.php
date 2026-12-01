<?php
// 3Dprintedparts: Anfrageformular. Schickt die Anfrage samt Dateien per E-Mail.
// Speichert nichts auf dem Server und setzt keine Cookies.
declare(strict_types=1);

const MAIL_AN       = 'kontakt@3dprintedparts.de';   // Empfänger
const MAIL_VON      = 'kontakt@3dprintedparts.de';   // muss ein Postfach Ihrer Domain bei STRATO sein
const MAX_DATEI     = 10 * 1024 * 1024;              // je Datei 10 MB
const MAX_GESAMT    = 24 * 1024 * 1024;              // alle Dateien zusammen
const MAX_DATEIEN   = 5;
const PRO_STUNDE    = 5;                             // Anfragen je Absender und Stunde
const ERLAUBT       = ['stl','step','stp','3mf','obj','iges','igs','dxf','dwg','pdf','png','jpg','jpeg','zip'];

function seite(string $titel, string $text, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: text/html; charset=utf-8');
    header('X-Robots-Tag: noindex');
    $t = htmlspecialchars($titel, ENT_QUOTES); $x = htmlspecialchars($text, ENT_QUOTES);
    echo "<!DOCTYPE html><html lang=\"de\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><meta name=\"robots\" content=\"noindex\"><title>$t | 3DPrintedParts</title><link rel=\"stylesheet\" href=\"/css/style.css\"></head><body><main><section class=\"abschnitt\"><div class=\"huelle\"><h1 style=\"font-size:clamp(2rem,4vw,3rem)\">$t</h1><p class=\"lead\">$x</p><p><a class=\"knopf\" href=\"/kontakt/\">Zurück zum Formular</a></p><p>Oder direkt: <a href=\"tel:+497143959011\">07143 959011</a>, <a href=\"mailto:" . MAIL_AN . "\">" . MAIL_AN . "</a></p></div></section></main></body></html>";
    exit;
}
function feld(string $k, int $max): string {
    $v = isset($_POST[$k]) && is_string($_POST[$k]) ? trim($_POST[$k]) : '';
    return mb_substr($v, 0, $max);
}
function kopf(string $s): string { return trim(preg_replace('/[\r\n]+/', ' ', $s)); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { header('Location: /kontakt/', true, 303); exit; }

// Spamschutz: verstecktes Feld und zu schnelles Absenden
if (feld('web', 100) !== '') { header('Location: /kontakt/danke/?b=1', true, 303); exit; }
$zeit = (int) feld('t', 20);
if ($zeit > 0 && time() - $zeit < 3) { seite('Bitte kurz warten', 'Das Formular wurde zu schnell abgeschickt. Bitte versuchen Sie es in ein paar Sekunden erneut.', 429); }

// Begrenzung je Absender (nur ein Hash der IP-Adresse, nach einer Stunde gelöscht)
$dir = sys_get_temp_dir() . '/3dpp_form';
@mkdir($dir, 0700, true);
$datei = $dir . '/' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . date('YmdH'));
$zahl = is_file($datei) ? (int) file_get_contents($datei) : 0;
if ($zahl >= PRO_STUNDE) { seite('Zu viele Anfragen', 'Von Ihrem Anschluss kamen in der letzten Stunde schon mehrere Anfragen. Bitte rufen Sie uns an oder schreiben Sie eine E-Mail.', 429); }
foreach (glob($dir . '/*') ?: [] as $alt) { if (filemtime($alt) < time() - 7200) { @unlink($alt); } }

$name = kopf(feld('name', 100));
$mail = kopf(feld('email', 150));
$tel  = kopf(feld('telefon', 40));
$art  = kopf(feld('leistung', 40));
$mat  = kopf(feld('material', 40));
$farbe = kopf(feld('farbe', 60));
$text = feld('nachricht', 5000);
if ($name === '' || $text === '' || !filter_var($mail, FILTER_VALIDATE_EMAIL)) {
    seite('Angaben fehlen', 'Bitte tragen Sie Name, eine gültige E-Mail-Adresse und Ihre Nachricht ein.', 422);
}
if (feld('datenschutz', 5) !== 'ja') { seite('Zustimmung fehlt', 'Bitte bestätigen Sie den Hinweis zum Datenschutz.', 422); }

// Dateien prüfen
$anhaenge = []; $gesamt = 0;
if (!empty($_FILES['dateien']['name'][0])) {
    $n = count($_FILES['dateien']['name']);
    if ($n > MAX_DATEIEN) { seite('Zu viele Dateien', 'Bitte höchstens ' . MAX_DATEIEN . ' Dateien anhängen oder mehrere Dateien als ZIP bündeln.', 422); }
    for ($i = 0; $i < $n; $i++) {
        if ($_FILES['dateien']['error'][$i] === UPLOAD_ERR_NO_FILE) { continue; }
        if ($_FILES['dateien']['error'][$i] !== UPLOAD_ERR_OK) { seite('Datei nicht angekommen', 'Eine Datei konnte nicht hochgeladen werden. Sie darf höchstens 10 MB groß sein.', 422); }
        $orig = basename($_FILES['dateien']['name'][$i]);
        $ext = strtolower(pathinfo($orig, PATHINFO_EXTENSION));
        $groesse = (int) $_FILES['dateien']['size'][$i];
        if (!in_array($ext, ERLAUBT, true)) { seite('Dateityp nicht möglich', 'Erlaubt sind: ' . implode(', ', ERLAUBT) . '.', 422); }
        $gesamt += $groesse;
        if ($groesse > MAX_DATEI || $gesamt > MAX_GESAMT) { seite('Dateien zu groß', 'Je Datei sind 10 MB möglich, zusammen 24 MB. Größere Dateien bitte per E-Mail ankündigen, dann vereinbaren wir einen Übertragungsweg.', 422); }
        $anhaenge[] = [preg_replace('/[^A-Za-z0-9._-]+/', '_', $orig), file_get_contents($_FILES['dateien']['tmp_name'][$i])];
    }
}

// Mail aufbauen
$betreff = 'Anfrage über die Webseite: ' . ($art !== '' ? $art : 'allgemein') . ' (' . $name . ')';
$zeilen = "Neue Anfrage über www.3dprintedparts.de\n\nName: $name\nE-Mail: $mail\nTelefon: " . ($tel ?: '-') . "\nThema: " . ($art ?: '-') . "\nMaterial: " . ($mat ?: 'noch offen') . "\nFarbe: " . ($farbe ?: '-') . "\n\n$text\n";
if ($anhaenge) { $zeilen .= "\nAnhänge: " . implode(', ', array_column($anhaenge, 0)) . "\n"; }
$grenze = 'b' . bin2hex(random_bytes(12));
// Name in Reply-To gegen Sonderzeichen absichern
$kopf = "From: 3Dprintedparts Webseite <" . MAIL_VON . ">\r\nReply-To: $mail\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=\"$grenze\"";
$body = "--$grenze\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($zeilen));
foreach ($anhaenge as [$fn, $inhalt]) {
    $body .= "--$grenze\r\nContent-Type: application/octet-stream; name=\"$fn\"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename=\"$fn\"\r\n\r\n" . chunk_split(base64_encode($inhalt));
}
$body .= "--$grenze--";
$ok = mail(MAIL_AN, '=?UTF-8?B?' . base64_encode($betreff) . '?=', $body, $kopf, '-f' . MAIL_VON);
if (!$ok) { seite('Senden fehlgeschlagen', 'Ihre Anfrage konnte nicht zugestellt werden. Bitte rufen Sie uns an oder schreiben Sie direkt eine E-Mail.', 500); }
file_put_contents($datei, (string) ($zahl + 1));
header('Location: /kontakt/danke/', true, 303);
