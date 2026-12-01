<?php
declare(strict_types=1);
require __DIR__ . '/inc/lib.php';
try {
    sitzung();
    if (kunde()) { weiter('/konto/dateien.php'); }
    $fehler = '';
    $email = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        csrf_pruefen();
        $email = strtolower(trim((string) ($_POST['email'] ?? '')));
        $pw = (string) ($_POST['passwort'] ?? '');
        $pdo = db();
        $pdo->prepare('DELETE FROM konto_versuche WHERE zeit < :z')->execute([':z' => time() - 86400]);
        $z = $pdo->prepare('SELECT COUNT(*) FROM konto_versuche WHERE zeit > :z AND email_hash = :e');
        $z->execute([':z' => time() - 900, ':e' => mail_hash($email)]);
        $je_mail = (int) $z->fetchColumn();
        $z = $pdo->prepare('SELECT COUNT(*) FROM konto_versuche WHERE zeit > :z AND ip_hash = :i');
        $z->execute([':z' => time() - 900, ':i' => ip_hash()]);
        $je_ip = (int) $z->fetchColumn();
        if ($je_mail >= 5 || $je_ip >= 30) {
            $fehler = 'Zu viele Anmeldeversuche. Bitte warten Sie 15 Minuten und versuchen Sie es dann noch einmal.';
        } else {
            $st = $pdo->prepare('SELECT * FROM kunden WHERE email = :e AND aktiv = 1');
            $st->execute([':e' => $email]);
            $k = $st->fetch();
            $ok = password_verify($pw, $k ? $k['pw_hash'] : '$2y$10$f3j94VJMXq7DwKzkxS2d/./7QKDs5kXIOLp8GsHcxy2KRZf1awx4i');   // gleiche Rechenzeit, auch wenn die E-Mail unbekannt ist
            if ($k && $ok) {
                session_regenerate_id(true);
                $_SESSION['kid'] = (int) $k['id'];
                $_SESSION['zuletzt'] = time();
                $pdo->prepare('UPDATE kunden SET letzter_login = :t WHERE id = :id')->execute([':t' => date('Y-m-d H:i:s'), ':id' => $k['id']]);
                $pdo->prepare('DELETE FROM konto_versuche WHERE email_hash = :e')->execute([':e' => mail_hash($email)]);
                weiter('/konto/dateien.php');
            }
            $pdo->prepare('INSERT INTO konto_versuche (zeit, email_hash, ip_hash) VALUES (:z, :e, :i)')->execute([':z' => time(), ':e' => mail_hash($email), ':i' => ip_hash()]);
            $fehler = 'E-Mail oder Passwort stimmt nicht.';
        }
    }
    seite_kopf('Anmelden', null, 'konto-schmal');
    echo '<p>In Ihrem Kundenbereich finden Sie die Daten, die wir für Sie bereitgestellt haben.</p>';
    if ($fehler) { echo '<div class="konto-meldung fehler" role="alert">' . h($fehler) . '</div>'; }
    echo '<form class="formular" method="post" action="/konto/">' . csrf_feld()
        . '<label for="k-mail">E-Mail</label><input id="k-mail" name="email" type="email" autocomplete="username" required maxlength="150" value="' . h($email) . '">'
        . '<label for="k-pw">Passwort</label><input id="k-pw" name="passwort" type="password" autocomplete="current-password" required maxlength="200">'
        . '<button class="knopf" type="submit">Anmelden</button></form><p><a href="/konto/vergessen.php">Passwort vergessen?</a></p><p class="konto-neu">Noch keinen Login? <a href="/kontakt/?thema=zugang">Jetzt Registrieren</a></p>';
    seite_fuss();
} catch (Throwable $e) { fehlerseite($e); }
