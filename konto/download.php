<?php
declare(strict_types=1);
require __DIR__ . '/inc/lib.php';
try {
    sitzung();
    $k = anmeldung_verlangen();
    $id = (int) ($_GET['id'] ?? 0);
    $st = db()->prepare('SELECT * FROM kunden_dateien WHERE id = :id');
    $st->execute([':id' => $id]);
    $d = $st->fetch();
    // Nur die eigene Datei, die Verwaltung darf alle laden. Bei fremden Dateien wird nichts verraten.
    if (!$d || ((int) $d['kunde_id'] !== (int) $k['id'] && !(int) $k['ist_admin']) || !preg_match('/^[a-f0-9]{32}$/', $d['speichername'])) {
        http_response_code(404); seite_kopf('Nicht gefunden', $k); echo '<p>Diese Datei gibt es nicht.</p>'; seite_fuss(); exit;
    }
    $pfad = DATEI_ORDNER . '/' . $d['speichername'];
    if (!is_file($pfad)) { http_response_code(404); seite_kopf('Nicht gefunden', $k); echo '<p>Diese Datei ist nicht mehr vorhanden. Bitte melden Sie sich bei uns.</p>'; seite_fuss(); exit; }
    if ((int) $d['kunde_id'] === (int) $k['id']) {
        db()->prepare('UPDATE kunden_dateien SET downloads = downloads + 1, zuletzt_geladen = :t WHERE id = :id')->execute([':t' => date('Y-m-d H:i:s'), ':id' => $id]);
    }
    session_write_close();
    kopfzeilen();
    $name = $d['anzeigename'];
    $ascii = preg_replace('/[^A-Za-z0-9._-]+/', '_', $name) ?: 'datei';
    while (ob_get_level()) { ob_end_clean(); }
    header('Content-Type: application/octet-stream');
    header('Content-Disposition: attachment; filename="' . $ascii . '"; filename*=UTF-8\'\'' . rawurlencode($name));
    header('Content-Length: ' . filesize($pfad));
    @set_time_limit(0);
    readfile($pfad);
} catch (Throwable $e) { fehlerseite($e); }
