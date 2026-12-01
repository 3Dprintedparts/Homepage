<?php
// Datenbank-Zugang für bestellen.php.
// So geht es: Datei kopieren, die Kopie "db.php" nennen und die Werte unten aus dem STRATO Kunden-Login eintragen
// (Datenbanken → MySQL). Die Datei db.php gehört NICHT ins ZIP und wird beim Hochladen der Seite nicht überschrieben.
return [
    'host' => 'localhost',          // bei STRATO steht der Datenbankserver im Kunden-Login (z. B. database-xxxxx.webspace-host.com)
    'name' => 'DATENBANKNAME',
    'user' => 'BENUTZERNAME',
    'pass' => 'PASSWORT',
];
