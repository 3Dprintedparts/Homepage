<?php
declare(strict_types=1);
require __DIR__ . '/inc/lib.php';

function dateien_normalisieren(array $f): array {
    $r = [];
    if (!isset($f['name'])) { return $r; }
    if (!is_array($f['name'])) { return [$f]; }
    foreach (array_keys($f['name']) as $i) { $r[] = ['name' => $f['name'][$i], 'tmp_name' => $f['tmp_name'][$i], 'error' => $f['error'][$i], 'size' => $f['size'][$i]]; }
    return $r;
}
function anzeigename(string $n): string {
    $n = basename(str_replace('\\', '/', $n));
    $n = preg_replace('/[^\p{L}\p{N} ._()\-+]+/u', '_', $n) ?? 'datei';
    $n = trim($n, " .");
    return mb_substr($n !== '' ? $n : 'datei', 0, 150);
}
function upload_text(int $code): string {
    return match ($code) {
        UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'ist größer als der Server erlaubt (upload_max_filesize ' . ini_get('upload_max_filesize') . ')',
        UPLOAD_ERR_PARTIAL => 'wurde nur teilweise übertragen',
        UPLOAD_ERR_NO_FILE => 'fehlt',
        default => 'konnte nicht gespeichert werden',
    };
}

try {
    sitzung();
    $k = anmeldung_verlangen(true);
    $pdo = db();

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Bei zu großen Uploads verwirft PHP das gesamte Formular, auch den Schutz-Token.
        if (empty($_POST) && empty($_FILES) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
            flash('Die Übertragung war größer als der Server erlaubt (post_max_size ' . ini_get('post_max_size') . '). Bitte weniger oder kleinere Dateien auf einmal hochladen.', 'fehler');
            weiter('/konto/admin.php');
        }
        csrf_pruefen();
        $aktion = (string) ($_POST['aktion'] ?? '');

        if ($aktion === 'kunde_neu') {
            $email = strtolower(trim((string) ($_POST['email'] ?? '')));
            $name = trim((string) ($_POST['name'] ?? ''));
            $firma = trim((string) ($_POST['firma'] ?? ''));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $name === '') { flash('Bitte Name und eine gültige E-Mail eintragen.', 'fehler'); weiter('/konto/admin.php'); }
            $da = $pdo->prepare('SELECT COUNT(*) FROM kunden WHERE email = :e'); $da->execute([':e' => $email]);
            if ((int) $da->fetchColumn() > 0) { flash('Diese E-Mail hat schon ein Konto.', 'fehler'); weiter('/konto/admin.php'); }
            $pw = zufalls_passwort();
            $pdo->prepare('INSERT INTO kunden (email, name, firma, pw_hash, ist_admin, aktiv, muss_aendern, angelegt_am) VALUES (:e, :n, :f, :h, 0, 1, 1, :t)')
                ->execute([':e' => $email, ':n' => mb_substr($name, 0, 100), ':f' => mb_substr($firma, 0, 150), ':h' => password_hash($pw, PASSWORD_DEFAULT), ':t' => date('Y-m-d H:i:s')]);
            if (!empty($_POST['einladung'])) {
                $kid = (int) $pdo->lastInsertId();
                $token = einladung_erzeugen($kid);
                $link = SEITE . '/konto/passwort-festlegen.php?t=' . $token;
                [$mt, $mh] = mail_vorlage([
                    'titel' => 'Zugang zu Ihrem Kundenbereich',
                    'anrede' => 'Guten Tag ' . mb_substr($name, 0, 100),
                    'absaetze' => ['für Sie wurde ein Zugang zum Kundenbereich von 3Dprintedparts eingerichtet. Dort finden Sie Ihre Dateien zum Download.', 'Bitte legen Sie über den folgenden Button Ihr Passwort fest. Der Link ist 7 Tage gültig und kann nur einmal benutzt werden.'],
                    'knopf_text' => 'Passwort festlegen',
                    'knopf_url' => $link,
                    'hinweis' => 'Danach melden Sie sich unter ' . SEITE . '/konto/ mit dieser E-Mail-Adresse und Ihrem Passwort an. Ist der Link abgelaufen, können Sie dort über „Passwort vergessen?“ einen neuen anfordern.',
                ]);
                $mh = mail_vorlage_datei('einladung', ['ANREDE' => h('Guten Tag ' . mb_substr($name, 0, 100)), 'LINK' => h($link), 'EMAIL' => h($email)]) ?? $mh;
                if (mail_senden($email, 'Ihr Zugang zum Kundenbereich von 3Dprintedparts', $mt, $mh)) {
                    flash('Konto angelegt. Die Einladung mit dem Link zum Passwortfestlegen wurde an ' . $email . ' gesendet.');
                } else {
                    flash('<strong>Konto angelegt, aber die E-Mail konnte nicht gesendet werden.</strong> Geben Sie dem Kunden diesen Link (7 Tage gültig, nur einmal nutzbar) selbst weiter:<br><code>' . h($link) . '</code>', 'zugang');
                }
            } else {
                flash('<strong>Konto angelegt.</strong> Diese Zugangsdaten werden nur jetzt angezeigt:<br>Adresse: ' . h(SEITE . '/konto/') . '<br>E-Mail: ' . h($email) . '<br>Vorläufiges Passwort: <code>' . h($pw) . '</code><br>Der Kunde muss es bei der ersten Anmeldung ändern.', 'zugang');
            }
        }
        elseif ($aktion === 'passwort_neu') {
            $id = (int) ($_POST['id'] ?? 0);
            $st = $pdo->prepare('SELECT * FROM kunden WHERE id = :id'); $st->execute([':id' => $id]); $z = $st->fetch();
            if ($z) {
                $pw = zufalls_passwort();
                $pdo->prepare('UPDATE kunden SET pw_hash = :h, muss_aendern = 1 WHERE id = :id')->execute([':h' => password_hash($pw, PASSWORD_DEFAULT), ':id' => $id]);
                $pdo->prepare('DELETE FROM konto_versuche WHERE email_hash = :e')->execute([':e' => mail_hash($z['email'])]);
                flash('<strong>Neues Passwort für ' . h($z['email']) . ':</strong> <code>' . h($pw) . '</code><br>Wird nur jetzt angezeigt. Es muss bei der nächsten Anmeldung geändert werden.', 'zugang');
            }
        }
        elseif ($aktion === 'sperren' || $aktion === 'entsperren') {
            $id = (int) ($_POST['id'] ?? 0);
            if ($id === (int) $k['id']) { flash('Das eigene Konto kann nicht gesperrt werden.', 'fehler'); }
            else { $pdo->prepare('UPDATE kunden SET aktiv = :a WHERE id = :id')->execute([':a' => $aktion === 'sperren' ? 0 : 1, ':id' => $id]); flash($aktion === 'sperren' ? 'Konto gesperrt.' : 'Konto wieder freigegeben.'); }
        }
        elseif ($aktion === 'kunde_loeschen') {
            $id = (int) ($_POST['id'] ?? 0);
            if ($id === (int) $k['id']) { flash('Das eigene Konto kann nicht gelöscht werden.', 'fehler'); }
            else {
                $st = $pdo->prepare('SELECT speichername FROM kunden_dateien WHERE kunde_id = :id'); $st->execute([':id' => $id]);
                foreach ($st->fetchAll() as $d) { if (preg_match('/^[a-f0-9]{32}$/', $d['speichername'])) { @unlink(DATEI_ORDNER . '/' . $d['speichername']); } }
                $pdo->prepare('DELETE FROM kunden_dateien WHERE kunde_id = :id')->execute([':id' => $id]);
                $pdo->prepare('DELETE FROM einladungen WHERE kunde_id = :id')->execute([':id' => $id]);
                $pdo->prepare('DELETE FROM kunden WHERE id = :id AND ist_admin = 0')->execute([':id' => $id]);
                flash('Kunde und alle seine Dateien wurden gelöscht.');
            }
        }
        elseif ($aktion === 'datei_loeschen') {
            $id = (int) ($_POST['id'] ?? 0);
            $st = $pdo->prepare('SELECT speichername FROM kunden_dateien WHERE id = :id'); $st->execute([':id' => $id]); $d = $st->fetch();
            if ($d) {
                if (preg_match('/^[a-f0-9]{32}$/', $d['speichername'])) { @unlink(DATEI_ORDNER . '/' . $d['speichername']); }
                $pdo->prepare('DELETE FROM kunden_dateien WHERE id = :id')->execute([':id' => $id]);
                flash('Datei gelöscht.');
            }
        }
        elseif ($aktion === 'hochladen') {
            $kid = (int) ($_POST['kunde'] ?? 0);
            $st = $pdo->prepare('SELECT * FROM kunden WHERE id = :id AND ist_admin = 0'); $st->execute([':id' => $kid]); $ziel = $st->fetch();
            if (!$ziel) { flash('Bitte einen Kunden auswählen.', 'fehler'); weiter('/konto/admin.php'); }
            if (!is_dir(DATEI_ORDNER)) { @mkdir(DATEI_ORDNER, 0750, true); }
            $gespeichert = [];
            foreach (dateien_normalisieren($_FILES['dateien'] ?? []) as $f) {
                $name = anzeigename((string) $f['name']);
                if ((int) $f['error'] === UPLOAD_ERR_NO_FILE) { continue; }
                if ((int) $f['error'] !== UPLOAD_ERR_OK) { flash('„' . $name . '“ ' . upload_text((int) $f['error']) . '.', 'fehler'); continue; }
                $endung = strtolower(pathinfo($name, PATHINFO_EXTENSION));
                if (!in_array($endung, ERLAUBTE_ENDUNGEN, true)) { flash('„' . $name . '“: Dieser Dateityp ist nicht erlaubt (erlaubt: ' . implode(', ', ERLAUBTE_ENDUNGEN) . ').', 'fehler'); continue; }
                if ((int) $f['size'] > MAX_DATEI) { flash('„' . $name . '“ ist größer als 200 MB.', 'fehler'); continue; }
                $sp = bin2hex(random_bytes(16));
                if (!is_uploaded_file((string) $f['tmp_name']) || !move_uploaded_file((string) $f['tmp_name'], DATEI_ORDNER . '/' . $sp)) { flash('„' . $name . '“ konnte nicht gespeichert werden.', 'fehler'); continue; }
                $pdo->prepare('INSERT INTO kunden_dateien (kunde_id, anzeigename, speichername, endung, groesse, hochgeladen_am) VALUES (:k, :n, :s, :e, :g, :t)')
                    ->execute([':k' => $kid, ':n' => $name, ':s' => $sp, ':e' => $endung, ':g' => (int) $f['size'], ':t' => date('Y-m-d H:i:s')]);
                $gespeichert[] = $name;
            }
            if ($gespeichert) {
                $info = '';
                if (!empty($_POST['mail'])) {
                    $n = count($gespeichert);
                    [$mt, $mh] = mail_vorlage([
                        'titel' => 'Daten bereit zum Download',
                        'anrede' => 'Guten Tag ' . $ziel['name'],
                        'absaetze' => [$n === 1 ? 'in Ihrem Kundenbereich liegt eine neue Datei zum Download bereit:' : 'in Ihrem Kundenbereich liegen ' . $n . ' neue Dateien zum Download bereit:'],
                        'liste' => $gespeichert,
                        'knopf_text' => 'Zum Kundenbereich',
                        'knopf_url' => SEITE . '/konto/',
                        'hinweis' => 'Zum Herunterladen melden Sie sich mit Ihrer E-Mail-Adresse und Ihrem Passwort an.',
                    ]);
                    $mh = mail_vorlage_datei('neue-datei', ['ANREDE' => h('Guten Tag ' . $ziel['name']), 'DATEINAME' => implode('<br>', array_map('h', $gespeichert))]) ?? $mh;
                    $ok = mail_senden($ziel['email'], 'Neue Datei in Ihrem Kundenbereich', $mt, $mh);
                    $info = $ok ? ' Der Kunde wurde per E-Mail informiert.' : ' Die E-Mail an den Kunden konnte nicht gesendet werden.';
                }
                flash(count($gespeichert) . ' Datei(en) für ' . $ziel['name'] . ' bereitgestellt.' . $info);
            }
        }
        weiter('/konto/admin.php');
    }

    $kunden = $pdo->query('SELECT k.*, (SELECT COUNT(*) FROM kunden_dateien d WHERE d.kunde_id = k.id) AS anzahl FROM kunden k ORDER BY k.ist_admin DESC, k.name')->fetchAll();
    $dateien = $pdo->query('SELECT d.*, k.name AS kunde_name, k.firma AS kunde_firma FROM kunden_dateien d JOIN kunden k ON k.id = d.kunde_id ORDER BY d.hochgeladen_am DESC, d.id DESC')->fetchAll();

    seite_kopf('Verwaltung', $k);
    $kunden_nur = array_filter($kunden, fn($x) => !(int) $x['ist_admin']);

    echo '<h2 class="konto-h2">Dateien für einen Kunden bereitstellen</h2>';
    if (!$kunden_nur) { echo '<p class="klein-text">Legen Sie zuerst unten einen Kunden an.</p>'; }
    else {
        echo '<form class="formular konto-form-breit" method="post" action="/konto/admin.php" enctype="multipart/form-data">' . csrf_feld() . '<input type="hidden" name="aktion" value="hochladen">'
            . '<label for="a-kunde">Kunde</label><select id="a-kunde" name="kunde" required><option value="">Bitte wählen</option>';
        foreach ($kunden_nur as $x) { echo '<option value="' . (int) $x['id'] . '">' . h($x['name'] . ($x['firma'] ? ' (' . $x['firma'] . ')' : '')) . '</option>'; }
        echo '</select><label for="a-dat">Dateien</label><input id="a-dat" name="dateien[]" type="file" multiple required>'
            . '<p class="klein-text">Erlaubt: ' . h(implode(', ', ERLAUBTE_ENDUNGEN)) . '. Pro Datei höchstens ' . h(ini_get('upload_max_filesize')) . ', insgesamt ' . h(ini_get('post_max_size')) . ' je Vorgang.</p>'
            . '<label class="haken"><input type="checkbox" name="mail" value="1" checked><span>Kunden per E-Mail informieren</span></label>'
            . '<button class="knopf" type="submit">Hochladen</button></form>';
    }

    echo '<h2 class="konto-h2">Bereitgestellte Dateien</h2>';
    if (!$dateien) { echo '<p class="klein-text">Noch keine Dateien.</p>'; }
    else {
        echo '<div class="tabelle-rahmen"><table class="tabelle-konto"><thead><tr><th>Kunde</th><th>Datei</th><th>Größe</th><th>Bereitgestellt</th><th>Geladen</th><th></th></tr></thead><tbody>';
        foreach ($dateien as $d) {
            echo '<tr><td>' . h($d['kunde_name']) . '</td><td><a href="/konto/download.php?id=' . (int) $d['id'] . '">' . h($d['anzeigename']) . '</a></td><td>' . h(groesse_text((int) $d['groesse'])) . '</td><td>' . h(datum_text($d['hochgeladen_am'])) . '</td>'
                . '<td>' . ((int) $d['downloads'] ? (int) $d['downloads'] . '× zuletzt ' . h(datum_text($d['zuletzt_geladen'])) : 'noch nicht') . '</td>'
                . '<td><form method="post" action="/konto/admin.php" onsubmit="return confirm(\'Diese Datei wirklich löschen?\')">' . csrf_feld() . '<input type="hidden" name="aktion" value="datei_loeschen"><input type="hidden" name="id" value="' . (int) $d['id'] . '"><button class="konto-link" type="submit">Löschen</button></form></td></tr>';
        }
        echo '</tbody></table></div>';
    }

    echo '<h2 class="konto-h2">Kunden</h2><div class="tabelle-rahmen"><table class="tabelle-konto"><thead><tr><th>Name</th><th>Kundennr.</th><th>E-Mail</th><th>Status</th><th>Letzte Anmeldung</th><th>Dateien</th><th>Aktionen</th></tr></thead><tbody>';
    foreach ($kunden as $x) {
        echo '<tr><td>' . h($x['name']) . ($x['firma'] ? '<br><span class="klein-text">' . h($x['firma']) . '</span>' : '') . ((int) $x['ist_admin'] ? ' <span class="klein-text">(Verwaltung)</span>' : '') . '</td><td>' . (((string) ($x['kundennr'] ?? '')) === '' ? '–' : h((string) $x['kundennr'])) . '</td><td>' . h($x['email']) . '</td>'
            . '<td>' . ((int) $x['aktiv'] ? ((int) $x['muss_aendern'] ? 'wartet auf erste Anmeldung' : 'aktiv') : 'gesperrt') . '</td><td>' . h(datum_text($x['letzter_login'])) . '</td><td>' . (int) $x['anzahl'] . '</td><td>';
        if (!(int) $x['ist_admin']) {
            $form = fn(string $aktion, string $text, string $confirm = '') => '<form method="post" action="/konto/admin.php" class="konto-inline"' . ($confirm ? ' onsubmit="return confirm(\'' . $confirm . '\')"' : '') . '>' . csrf_feld() . '<input type="hidden" name="aktion" value="' . $aktion . '"><input type="hidden" name="id" value="' . (int) $x['id'] . '"><button class="konto-link" type="submit">' . $text . '</button></form>';
            echo $form('passwort_neu', 'Neues Passwort', 'Ein neues vorläufiges Passwort erzeugen? Das bisherige wird ungültig.')
                . ((int) $x['aktiv'] ? $form('sperren', 'Sperren') : $form('entsperren', 'Freigeben'))
                . $form('kunde_loeschen', 'Löschen', 'Kunde und ALLE seine Dateien endgültig löschen?');
        }
        echo '</td></tr>';
    }
    echo '</tbody></table></div>';

    echo '<h2 class="konto-h2">Neuen Kunden anlegen</h2><form class="formular konto-form-breit" method="post" action="/konto/admin.php">' . csrf_feld() . '<input type="hidden" name="aktion" value="kunde_neu">'
        . '<label for="n-name">Name</label><input id="n-name" name="name" type="text" required maxlength="100">'
        . '<label for="n-firma">Firma (optional)</label><input id="n-firma" name="firma" type="text" maxlength="150">'
        . '<label for="n-mail">E-Mail</label><input id="n-mail" name="email" type="email" required maxlength="150">'
        . '<label class="haken"><input type="checkbox" name="einladung" value="1" checked><span>Einladung per E-Mail senden (Kunde legt sein Passwort selbst fest)</span></label>'
        . '<button class="knopf" type="submit">Konto anlegen</button></form>';
    seite_fuss();
} catch (Throwable $e) { fehlerseite($e); }
