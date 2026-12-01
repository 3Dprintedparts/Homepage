<?php
declare(strict_types=1);
require __DIR__ . '/inc/lib.php';
try {
    sitzung();
    $k = anmeldung_verlangen();
    $st = db()->prepare('SELECT * FROM kunden_dateien WHERE kunde_id = :k ORDER BY hochgeladen_am DESC, id DESC');
    $st->execute([':k' => $k['id']]);
    $dateien = $st->fetchAll();
    seite_kopf('Ihre Dateien', $k);
    echo '<p>Hallo ' . h($k['name']) . '. Hier liegen die Dateien, die wir für Sie bereitgestellt haben.</p>';
    if (!$dateien) {
        echo '<p class="klein-text">Aktuell sind noch keine Dateien für Sie bereitgestellt. Wir informieren Sie per E-Mail, sobald etwas bereitliegt.</p>';
    } else {
        echo '<div class="tabelle-rahmen"><table class="tabelle-konto"><thead><tr><th>Datei</th><th>Größe</th><th>Bereitgestellt am</th><th><span class="nur-lesegeraet">Download</span></th></tr></thead><tbody>';
        foreach ($dateien as $d) {
            echo '<tr><td>' . h($d['anzeigename']) . '</td><td>' . h(groesse_text((int) $d['groesse'])) . '</td><td>' . h(datum_text($d['hochgeladen_am'])) . '</td>'
                . '<td><a class="knopf klein" href="/konto/download.php?id=' . (int) $d['id'] . '">Herunterladen</a></td></tr>';
        }
        echo '</tbody></table></div>';
    }
    seite_fuss();
} catch (Throwable $e) { fehlerseite($e); }
