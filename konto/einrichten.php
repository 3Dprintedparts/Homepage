<?php
declare(strict_types=1);
// Einmalige Einrichtung des Verwaltungskontos. Funktioniert nur, solange es noch kein Verwaltungskonto gibt,
// und nur mit dem Schlüssel aus konfig/konto.php. Danach diese Datei bitte vom Server löschen.
require __DIR__ . '/inc/lib.php';
try {
    sitzung();
    $schluessel = '';
    if (is_file(KONTO_KONFIG)) { $c = require KONTO_KONFIG; $schluessel = is_array($c) ? (string) ($c['setup_schluessel'] ?? '') : ''; }
    $pdo = db();
    $hat_admin = (int) $pdo->query('SELECT COUNT(*) FROM kunden WHERE ist_admin = 1')->fetchColumn() > 0;
    seite_kopf('Einrichtung', null, 'konto-schmal');
    if ($hat_admin) {
        echo '<p>Das Verwaltungskonto ist schon eingerichtet. Bitte löschen Sie die Datei <code>konto/einrichten.php</code> vom Server.</p>';
    } elseif (strlen($schluessel) < 12 || str_starts_with($schluessel, 'HIER-')) {
        echo '<p>Bitte legen Sie zuerst die Datei <code>konfig/konto.php</code> an (Vorlage: <code>konfig/konto.beispiel.php</code>) und tragen Sie dort einen langen eigenen Schlüssel ein.</p>';
    } else {
        $fehler = '';
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            csrf_pruefen();
            $e = strtolower(trim((string) ($_POST['email'] ?? '')));
            $n = trim((string) ($_POST['name'] ?? ''));
            $p = (string) ($_POST['pw'] ?? '');
            if (!hash_equals($schluessel, (string) ($_POST['schluessel'] ?? ''))) { $fehler = 'Der Schlüssel stimmt nicht.'; }
            elseif (!filter_var($e, FILTER_VALIDATE_EMAIL) || $n === '') { $fehler = 'Bitte Name und gültige E-Mail eintragen.'; }
            elseif (strlen($p) < 12) { $fehler = 'Das Passwort braucht mindestens 12 Zeichen.'; }
            else {
                $pdo->prepare('INSERT INTO kunden (email, name, firma, pw_hash, ist_admin, aktiv, muss_aendern, angelegt_am) VALUES (:e, :n, \'\', :h, 1, 1, 0, :t)')
                    ->execute([':e' => $e, ':n' => $n, ':h' => password_hash($p, PASSWORD_DEFAULT), ':t' => date('Y-m-d H:i:s')]);
                flash('Das Verwaltungskonto ist angelegt. Melden Sie sich jetzt an und löschen Sie danach die Datei konto/einrichten.php vom Server.');
                weiter('/konto/');
            }
        }
        if ($fehler) { echo '<div class="konto-meldung fehler" role="alert">' . h($fehler) . '</div>'; }
        echo '<form class="formular" method="post" action="/konto/einrichten.php">' . csrf_feld()
            . '<label for="e-s">Einrichtungsschlüssel (aus konfig/konto.php)</label><input id="e-s" name="schluessel" type="password" required autocomplete="off">'
            . '<label for="e-n">Ihr Name</label><input id="e-n" name="name" type="text" required maxlength="100">'
            . '<label for="e-m">Ihre E-Mail</label><input id="e-m" name="email" type="email" required maxlength="150" autocomplete="username">'
            . '<label for="e-p">Passwort (mindestens 12 Zeichen)</label><input id="e-p" name="pw" type="password" required minlength="12" autocomplete="new-password">'
            . '<button class="knopf" type="submit">Verwaltungskonto anlegen</button></form>';
    }
    seite_fuss();
} catch (Throwable $e) { fehlerseite($e); }
