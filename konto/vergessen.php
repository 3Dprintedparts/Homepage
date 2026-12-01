<?php
declare(strict_types=1);
// „Passwort vergessen“: schickt bei einem aktiven Kunden einen Link zum Passwort-Festlegen. Die Antwort ist immer gleich.
require __DIR__ . '/inc/lib.php';
try {
    sitzung();
    if (kunde()) { weiter('/konto/dateien.php'); }
    $fertig = false;
    $fehler = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        csrf_pruefen();
        $email = strtolower(trim((string) ($_POST['email'] ?? '')));
        $pdo = db();
        $pdo->prepare('DELETE FROM konto_versuche WHERE zeit < :z')->execute([':z' => time() - 86400]);
        $kennung = 'v' . substr(mail_hash($email), 0, 40);   // eigene Kennung, damit Anfragen nicht mit Login-Fehlversuchen vermischt werden
        $ipk = 'v' . substr(ip_hash(), 0, 40);
        $z = $pdo->prepare('SELECT COUNT(*) FROM konto_versuche WHERE zeit > :z AND email_hash = :e'); $z->execute([':z' => time() - 900, ':e' => $kennung]); $je_mail = (int) $z->fetchColumn();
        $z = $pdo->prepare('SELECT COUNT(*) FROM konto_versuche WHERE zeit > :z AND email_hash = :e'); $z->execute([':z' => time() - 900, ':e' => $ipk]); $je_ip = (int) $z->fetchColumn();
        if ($je_mail >= 3 || $je_ip >= 10) {
            $fehler = 'Zu viele Anfragen. Bitte warten Sie 15 Minuten und versuchen Sie es dann noch einmal.';
        } else {
            $ins = $pdo->prepare('INSERT INTO konto_versuche (zeit, email_hash, ip_hash) VALUES (:z, :e, :i)');
            $ins->execute([':z' => time(), ':e' => $kennung, ':i' => ip_hash()]);
            $ins->execute([':z' => time(), ':e' => $ipk, ':i' => ip_hash()]);
            if (filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $st = $pdo->prepare('SELECT id, name, email FROM kunden WHERE email = :e AND aktiv = 1');
                $st->execute([':e' => $email]);
                if ($k = $st->fetch()) {
                    $token = einladung_erzeugen((int) $k['id']);
                    [$mt, $mh] = mail_vorlage([
                        'titel' => 'Passwort festlegen',
                        'anrede' => 'Guten Tag ' . $k['name'],
                        'absaetze' => ['über den folgenden Button können Sie ein Passwort für Ihren Kundenbereich festlegen. Der Link ist 7 Tage gültig und kann nur einmal benutzt werden.'],
                        'knopf_text' => 'Passwort festlegen',
                        'knopf_url' => SEITE . '/konto/passwort-festlegen.php?t=' . $token,
                        'hinweis' => 'Wenn Sie das nicht angefordert haben, können Sie diese E-Mail ignorieren.',
                    ]);
                    mail_senden($k['email'], 'Passwort für Ihren Kundenbereich festlegen', $mt, $mh);
                }
            }
            $fertig = true;
        }
    }
    seite_kopf('Passwort vergessen', null, 'konto-schmal');
    if ($fertig) {
        echo '<div class="konto-meldung" role="status">Falls die Adresse bekannt ist, kommt in Kürze eine E-Mail mit einem Link. Bitte prüfen Sie auch den Spam-Ordner.</div><p><a href="/konto/">Zur Anmeldung</a></p>';
    } else {
        echo '<p>Geben Sie die E-Mail-Adresse Ihres Kundenzugangs ein. Wir schicken Ihnen einen Link, mit dem Sie ein Passwort festlegen.</p>';
        if ($fehler) { echo '<div class="konto-meldung fehler" role="alert">' . h($fehler) . '</div>'; }
        echo '<form class="formular" method="post" action="/konto/vergessen.php">' . csrf_feld()
            . '<label for="v-mail">E-Mail</label><input id="v-mail" name="email" type="email" autocomplete="username" required maxlength="150">'
            . '<button class="knopf" type="submit">Link anfordern</button></form><p><a href="/konto/">Zurück zur Anmeldung</a></p>';
    }
    seite_fuss();
} catch (Throwable $e) { fehlerseite($e); }
