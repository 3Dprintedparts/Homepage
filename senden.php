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

// reCAPTCHA (nur aktiv, wenn konfig/recaptcha.php existiert). Zwei Wege:
//  - Enterprise-Schlüssel (Google Cloud): 'project_id', 'api_key', 'site_key' → Prüfung über die Bewertungs-Schnittstelle
//  - klassischer Schlüssel: 'secret' → Prüfung über siteverify
$rcDatei = __DIR__ . '/konfig/recaptcha.php';
if (is_file($rcDatei)) {
    $rc = require $rcDatei;
    $rc = is_array($rc) ? $rc : [];
    $enterprise = !empty($rc['project_id']) && !empty($rc['api_key']) && !empty($rc['site_key']);
    $klassisch = !empty($rc['secret']);
    if ($enterprise || $klassisch) {
        $token = feld('g-recaptcha-response', 4000);
        if ($token === '') { seite('Spam-Schutz fehlt', 'Bitte bestätigen Sie im Formular „Ich bin kein Roboter“. Alternativ erreichen Sie uns per Telefon oder E-Mail.', 422); }
        if ($enterprise) {
            $url = 'https://recaptchaenterprise.googleapis.com/v1/projects/' . rawurlencode((string) $rc['project_id']) . '/assessments?key=' . rawurlencode((string) $rc['api_key']);
            $ctx = stream_context_create(['http' => ['method' => 'POST', 'timeout' => 6, 'ignore_errors' => true, 'header' => "Content-Type: application/json\r\n",
                'content' => json_encode(['event' => ['token' => $token, 'siteKey' => (string) $rc['site_key'], 'userIpAddress' => $_SERVER['REMOTE_ADDR'] ?? '']])]]);
            $antwort = @file_get_contents($url, false, $ctx);
            $j = $antwort !== false ? json_decode($antwort, true) : null;
            // Nur sperren, wenn Google das Token ausdrücklich als ungültig meldet. Fehler der Schnittstelle (z. B. falscher API-Schlüssel) sperren Kunden nicht aus.
            if (is_array($j) && isset($j['tokenProperties']['valid']) && $j['tokenProperties']['valid'] !== true) {
                seite('Spam-Schutz nicht bestanden', 'Die Prüfung „Ich bin kein Roboter“ war nicht erfolgreich. Bitte laden Sie das Formular neu und versuchen Sie es erneut.', 422);
            }
        } else {
            $ctx = stream_context_create(['http' => ['method' => 'POST', 'timeout' => 6, 'header' => "Content-Type: application/x-www-form-urlencoded\r\n",
                'content' => http_build_query(['secret' => (string) $rc['secret'], 'response' => $token, 'remoteip' => $_SERVER['REMOTE_ADDR'] ?? ''])]]);
            $antwort = @file_get_contents('https://www.google.com/recaptcha/api/siteverify', false, $ctx);
            $j = $antwort !== false ? json_decode($antwort, true) : null;
            if (is_array($j) && empty($j['success'])) { seite('Spam-Schutz nicht bestanden', 'Die Prüfung „Ich bin kein Roboter“ war nicht erfolgreich. Bitte laden Sie das Formular neu und versuchen Sie es erneut.', 422); }
        }
    }
}

$name = kopf(feld('name', 100));
$mail = kopf(feld('email', 150));
$tel  = kopf(feld('telefon', 40));
$art  = kopf(feld('leistung', 40));
$mat  = kopf(feld('material', 40));
$farbe = kopf(feld('farbe', 60));
$knr  = kopf(feld('kundennummer', 40));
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
$zeilen = "Neue Anfrage über www.3dprintedparts.de\n\nName: $name\nE-Mail: $mail\nTelefon: " . ($tel ?: '-') . "\nKundennummer: " . ($knr ?: '-') . "\nThema: " . ($art ?: '-') . "\nMaterial: " . ($mat ?: 'noch offen') . "\nFarbe: " . ($farbe ?: '-') . "\n\n$text\n";
if ($anhaenge) { $zeilen .= "\nAnhänge: " . implode(', ', array_column($anhaenge, 0)) . "\n"; }
$grenze = 'b' . bin2hex(random_bytes(12));
// Name in Reply-To gegen Sonderzeichen absichern
$kopf = "From: 3Dprintedparts Webseite <" . MAIL_VON . ">\r\nReply-To: $mail\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=\"$grenze\"";
// Gestaltete HTML-Mail (wie die Kundenbereich-Mails) mit Text-Alternative
$e = fn (string $x): string => htmlspecialchars($x, ENT_QUOTES, 'UTF-8');
$f = 'font-family:Arial,Helvetica,sans-serif;';
$fakten = ['Name' => $name, 'E-Mail' => $mail, 'Telefon' => ($tel ?: '-'), 'Kundennummer' => ($knr ?: '-'), 'Thema' => ($art ?: '-'), 'Material' => ($mat ?: 'noch offen'), 'Farbe' => ($farbe ?: '-')];
$html = '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Neue Anfrage</title></head>'
    . '<body style="margin:0;padding:0;background:#dde0e4;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#dde0e4;"><tr><td align="center" style="padding:24px 12px;">'
    . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;">'
    . '<tr><td style="background:#ffffff;padding:20px 28px;border-bottom:4px solid #010080;"><a href="https://www.3dprintedparts.de/" style="text-decoration:none;"><img src="https://www.3dprintedparts.de/img/logo.png?v=5" width="150" alt="3Dprintedparts" style="display:block;border:0;"></a></td></tr>'
    . '<tr><td style="padding:28px 28px 8px 28px;' . $f . 'color:#14171b;font-size:16px;line-height:1.55;">'
    . '<h1 style="margin:0 0 6px 0;font-size:22px;line-height:1.25;color:#14171b;' . $f . '">Neue Anfrage über die Webseite</h1>'
    . '<p style="margin:0 0 18px 0;font-size:14px;color:#565c64;">von ' . $e($name) . ($art !== '' ? ' · ' . $e($art) : '') . '</p>'
    . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px 0;border-top:1px solid #d5d8dc;">';
foreach ($fakten as $k => $v) {
    $wert = $k === 'E-Mail' ? '<a href="mailto:' . $e($v) . '" style="color:#010080;">' . $e($v) . '</a>' : $e($v);
    $html .= '<tr><td style="padding:9px 0;border-bottom:1px solid #d5d8dc;width:110px;' . $f . 'font-size:14px;color:#565c64;">' . $e($k) . '</td><td style="padding:9px 0;border-bottom:1px solid #d5d8dc;' . $f . 'font-size:15px;color:#14171b;">' . $wert . '</td></tr>';
}
$html .= '</table><p style="margin:0 0 6px 0;font-size:14px;color:#565c64;">Nachricht</p>'
    . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px 0;background:#eceef1;border-left:4px solid #010080;"><tr><td style="padding:14px 16px;' . $f . 'font-size:15px;line-height:1.55;color:#14171b;">' . nl2br($e($text)) . '</td></tr></table>';
if ($anhaenge) {
    $html .= '<p style="margin:0 0 6px 0;font-size:14px;color:#565c64;">Anhänge (' . count($anhaenge) . ')</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px 0;background:#eceef1;border-left:4px solid #565c64;">';
    foreach ($anhaenge as [$fn, $inhalt]) {
        $n = strlen($inhalt);
        $gr = $n >= 1048576 ? number_format($n / 1048576, 1, ',', '.') . ' MB' : number_format(max(1, $n / 1024), 0, ',', '.') . ' KB';
        $html .= '<tr><td style="padding:9px 14px;' . $f . 'font-size:15px;color:#14171b;">' . $e($fn) . ' <span style="color:#565c64;font-size:13px;">· ' . $gr . '</span></td></tr>';
    }
    $html .= '</table>';
}
$html .= '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 24px 0;"><tr><td style="background:#010080;border-radius:6px;"><a href="mailto:' . $e($mail) . '?subject=' . rawurlencode('Ihre Anfrage bei 3Dprintedparts') . '" style="display:inline-block;padding:13px 26px;' . $f . 'font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">Antworten</a></td></tr></table>'
    . '</td></tr><tr><td style="background:#1c1f24;padding:16px 28px;' . $f . 'font-size:12px;line-height:1.6;color:#d6d9de;">Diese Nachricht kommt vom Anfrageformular auf www.3dprintedparts.de. Antworten geht direkt an den Absender.</td></tr>'
    . '</table></td></tr></table></body></html>';
$alt = 'a' . bin2hex(random_bytes(12));
$body = "--$grenze\r\nContent-Type: multipart/alternative; boundary=\"$alt\"\r\n\r\n"
    . "--$alt\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($zeilen))
    . "--$alt\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html))
    . "--$alt--\r\n";
foreach ($anhaenge as [$fn, $inhalt]) {
    $body .= "--$grenze\r\nContent-Type: application/octet-stream; name=\"$fn\"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename=\"$fn\"\r\n\r\n" . chunk_split(base64_encode($inhalt));
}
$body .= "--$grenze--";
$ok = mail(MAIL_AN, '=?UTF-8?B?' . base64_encode($betreff) . '?=', $body, $kopf, '-f' . MAIL_VON);
if (!$ok) { seite('Senden fehlgeschlagen', 'Ihre Anfrage konnte nicht zugestellt werden. Bitte rufen Sie uns an oder schreiben Sie direkt eine E-Mail.', 500); }
file_put_contents($datei, (string) ($zahl + 1));
header('Location: /kontakt/danke/', true, 303);
