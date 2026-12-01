<?php
declare(strict_types=1);
// Passwort festlegen über den Link aus der Einladungs- oder „Passwort vergessen“-Mail.
require __DIR__ . '/inc/lib.php';
try {
    sitzung();
    $t = (string) ($_POST['t'] ?? $_GET['t'] ?? '');
    $ungueltig = static function (): never {
        http_response_code(410);
        seite_kopf('Link abgelaufen', null, 'konto-schmal');
        echo '<p>Dieser Link ist abgelaufen oder wurde schon benutzt. Bitte fordern Sie auf der Anmeldeseite über „Passwort vergessen“ einen neuen Link an.</p>'
            . '<p><a class="knopf" href="/konto/vergessen.php">Neuen Link anfordern</a></p>';
        seite_fuss();
        exit;
    };
    if ($t === '' || strlen($t) > 200) { $ungueltig(); }
    $pdo = db();
    $st = $pdo->prepare('SELECT e.id AS einladung_id, k.id AS kunde_id, k.name, k.email FROM einladungen e JOIN kunden k ON k.id = e.kunde_id
        WHERE e.token_hash = :h AND e.benutzt_am IS NULL AND e.gueltig_bis > ' . sql_jetzt() . ' AND k.aktiv = 1');
    $st->execute([':h' => hash('sha256', $t)]);
    $e = $st->fetch();
    if (!$e) { $ungueltig(); }

    $fehler = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        csrf_pruefen();
        $neu = (string) ($_POST['neu'] ?? '');
        $neu2 = (string) ($_POST['neu2'] ?? '');
        if (strlen($neu) < 10) { $fehler = 'Das Passwort braucht mindestens 10 Zeichen.'; }
        elseif ($neu !== $neu2) { $fehler = 'Die beiden Passwörter sind nicht gleich.'; }
        else {
            $pdo->beginTransaction();
            $pdo->prepare('UPDATE kunden SET pw_hash = :h, muss_aendern = 0 WHERE id = :id')->execute([':h' => password_hash($neu, PASSWORD_DEFAULT), ':id' => $e['kunde_id']]);
            $pdo->prepare('UPDATE einladungen SET benutzt_am = ' . sql_jetzt() . ' WHERE kunde_id = :k AND benutzt_am IS NULL')->execute([':k' => $e['kunde_id']]);
            $pdo->prepare('DELETE FROM konto_versuche WHERE email_hash = :m')->execute([':m' => mail_hash($e['email'])]);
            $pdo->commit();
            session_regenerate_id(true);
            flash('Ihr Passwort ist gespeichert. Bitte melden Sie sich jetzt an.');
            weiter('/konto/');
        }
    }
    seite_kopf('Passwort festlegen', null, 'konto-schmal');
    echo '<p>Hallo ' . h($e['name']) . '. Bitte wählen Sie ein Passwort für Ihren Kundenbereich.</p>';
    if ($fehler) { echo '<div class="konto-meldung fehler" role="alert">' . h($fehler) . '</div>'; }
    echo '<form class="formular" method="post" action="/konto/passwort-festlegen.php">' . csrf_feld() . '<input type="hidden" name="t" value="' . h($t) . '">'
        . '<label for="p-neu">Neues Passwort (mindestens 10 Zeichen)</label><input id="p-neu" name="neu" type="password" autocomplete="new-password" required minlength="10">'
        . '<label for="p-neu2">Passwort wiederholen</label><input id="p-neu2" name="neu2" type="password" autocomplete="new-password" required minlength="10">'
        . '<button class="knopf" type="submit">Passwort speichern</button></form>';
    seite_fuss();
} catch (Throwable $e) { fehlerseite($e); }
