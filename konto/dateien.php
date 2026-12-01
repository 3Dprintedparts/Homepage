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
    $n = count($dateien);
    echo '<div class="konto-willkommen"><p class="konto-hallo">Hallo ' . h($k['name']) . '</p><p>' . ($n === 0 ? 'Aktuell liegen keine Dateien für Sie bereit.' : ($n === 1 ? 'Für Sie liegt <strong>1 Datei</strong> zum Download bereit.' : 'Für Sie liegen <strong>' . $n . ' Dateien</strong> zum Download bereit.')) . '</p></div>';
    if (!$dateien) {
        echo '<div class="konto-leer"><svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><path d="M10 6h20l8 8v28H10z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M30 6v8h8M17 26h14M17 33h9" fill="none" stroke="currentColor" stroke-width="2"/></svg><p>Sobald wir etwas für Sie bereitstellen, informieren wir Sie per E-Mail und Sie finden die Dateien hier.</p></div>';
    } else {
        echo '<ul class="datei-liste">';
        foreach ($dateien as $d) {
            echo '<li class="datei"><span class="datei-art" aria-hidden="true">' . h(strtoupper((string) $d['endung'])) . '</span>'
                . '<span class="datei-info"><span class="datei-name">' . h($d['anzeigename']) . '</span><span class="datei-meta">' . h(groesse_text((int) $d['groesse'])) . ' · bereitgestellt am ' . h(datum_text($d['hochgeladen_am'])) . '</span></span>'
                . '<a class="knopf klein" href="/konto/download.php?id=' . (int) $d['id'] . '">Herunterladen</a></li>';
        }
        echo '</ul>';
    }
    seite_fuss();
} catch (Throwable $e) { fehlerseite($e); }
