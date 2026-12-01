<?php
declare(strict_types=1);
require __DIR__ . '/inc/lib.php';
try {
    sitzung();
    $k = anmeldung_verlangen(false, true);
    $fehler = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        csrf_pruefen();
        $alt = (string) ($_POST['alt'] ?? '');
        $neu = (string) ($_POST['neu'] ?? '');
        $neu2 = (string) ($_POST['neu2'] ?? '');
        if (!password_verify($alt, $k['pw_hash'])) { $fehler = 'Das bisherige Passwort stimmt nicht.'; }
        elseif (strlen($neu) < 10) { $fehler = 'Das neue Passwort braucht mindestens 10 Zeichen.'; }
        elseif ($neu !== $neu2) { $fehler = 'Die beiden neuen Passwörter sind nicht gleich.'; }
        elseif ($neu === $alt) { $fehler = 'Das neue Passwort muss sich vom bisherigen unterscheiden.'; }
        else {
            db()->prepare('UPDATE kunden SET pw_hash = :h, muss_aendern = 0 WHERE id = :id')->execute([':h' => password_hash($neu, PASSWORD_DEFAULT), ':id' => $k['id']]);
            session_regenerate_id(true);
            flash('Das Passwort wurde geändert.');
            weiter('/konto/dateien.php');
        }
    }
    seite_kopf('Passwort ändern', $k, 'konto-schmal');
    if ((int) $k['muss_aendern']) { echo '<p>Bitte wählen Sie jetzt ein eigenes Passwort. Danach haben Sie Zugriff auf Ihre Dateien.</p>'; }
    if ($fehler) { echo '<div class="konto-meldung fehler" role="alert">' . h($fehler) . '</div>'; }
    echo '<form class="formular" method="post" action="/konto/passwort.php">' . csrf_feld()
        . '<label for="p-alt">Bisheriges Passwort</label><input id="p-alt" name="alt" type="password" autocomplete="current-password" required>'
        . '<label for="p-neu">Neues Passwort (mindestens 10 Zeichen)</label><input id="p-neu" name="neu" type="password" autocomplete="new-password" required minlength="10">'
        . '<label for="p-neu2">Neues Passwort wiederholen</label><input id="p-neu2" name="neu2" type="password" autocomplete="new-password" required minlength="10">'
        . '<button class="knopf" type="submit">Passwort speichern</button></form>';
    seite_fuss();
} catch (Throwable $e) { fehlerseite($e); }
