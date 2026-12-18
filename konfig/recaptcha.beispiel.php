<?php
// Zugangsdaten für Google reCAPTCHA (Enterprise-Schlüssel aus der Google Cloud Console).
// So geht es: Datei kopieren, die Kopie "recaptcha.php" nennen und die drei Werte eintragen.
// Die Datei recaptcha.php gehört NICHT ins Repository und wird beim Hochladen der Seite nicht überschrieben.
// Der öffentliche Website-Schlüssel steht außerdem in js/kontakt.js (RECAPTCHA_SITEKEY).
return [
    'site_key'   => 'HIER-DIE-SCHLUESSEL-ID-EINTRAGEN',
    'project_id' => 'HIER-DIE-GOOGLE-CLOUD-PROJEKT-ID-EINTRAGEN',
    'api_key'    => 'HIER-DEN-API-SCHLUESSEL-EINTRAGEN',
    // Nur bei einem klassischen Schlüssel statt der drei Werte oben:
    // 'secret'  => 'GEHEIMER-SCHLUESSEL',
];
