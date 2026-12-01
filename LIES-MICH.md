# 3Dprintedparts: neue Website, Upload-Anleitung

Das ist eine fertige statische Seite (reines HTML und CSS, ohne Datenbank). Sie läuft auf jedem Webhosting.

## Was du noch tun musst (vor dem Veröffentlichen)

1. **Logo:** Lege dein Logo als `img/logo.png` ab (Höhe ca. 84 px reicht, PNG mit transparentem Hintergrund). Bis dahin zeigt die Seite den Namen als Text.
2. **Fotos:** Lege deine Fotos in den Ordner `img/` ab. Seitenverhältnis 4:3, Breite ca. 1200 px, JPG, möglichst unter 300 KB.
   - Startseite: `foto-1.jpg` bis `foto-6.jpg` (`foto-1.jpg` wird groß dargestellt)
   - Produktseite: `produkt-1.jpg` bis `produkt-3.jpg`
   - Die Alt-Texte und Bildunterschriften stehen noch allgemein da (z. B. „Funktionsteil aus dem 3D-Drucker"). Passe sie an das jeweilige Foto an. Das hilft Google und KI.
3. **Jotform:** Öffne `kontakt/index.html` und ersetze `FORMULAR-ID-HIER` bei `data-src` durch die Adresse deines Formulars (z. B. `https://form.jotform.com/123456789`). Das Formular lädt erst nach Klick (Datenschutz).
4. **Rechtstexte:** In `datenschutz/`, `agb/` und `widerruf/` steht ein roter Platzhalter-Kasten. Füge die Texte ein und lösche den Kasten. Das **Impressum** habe ich aus den bekannten Angaben gefüllt. Prüfe es gegen dein bisheriges Impressum und lösche danach den roten Kasten. Die Datenschutzerklärung muss zur neuen Seite passen (kein Tracking, keine Karte, Jotform nach Klick).
5. **Inhalte prüfen:** Alle Texte stammen aus deiner alten Seite und dem Entwurf. Prüfe vor allem Werkstoffe, Temperaturen, Referenzliste, die Filamentpreise (Stand November 2026) und die Produkttexte.
6. **Optional:** Bei den Produkten fehlt noch ein PayPal-Button. Die „Anfragen"-Links führen zum Kontakt.

## Hochladen bei STRATO

1. Buche ein STRATO Webhosting und ziehe deine Domain dort hinein (Kundenservice hilft).
2. Lade den **gesamten Inhalt dieses Ordners** per SFTP oder FTP in das Hauptverzeichnis der Domain hoch. Wichtig: auch die versteckte Datei `.htaccess`.
3. Teste: `http://3dprintedparts.de`, `https://3dprintedparts.de` und `https://www.3dprintedparts.de` müssen alle auf `https://www.3dprintedparts.de/` landen. Teste auch eine alte Adresse wie `/faq/` und `/filamentshop/`.
4. Erst wenn alles läuft: Baukasten-Vertrag kündigen. E-Mail-Postfächer vorher prüfen.

## Danach

- Sitemap `https://www.3dprintedparts.de/sitemap.xml` in der Google Search Console und bei Bing Webmaster Tools einreichen.
- Google-Unternehmensprofil anlegen oder pflegen.
- Kontrolle mit PageSpeed Insights und dem Rich-Results-Test (FAQ und Unternehmensdaten sind als Schema.org-Markup eingebaut).

## Aufbau

- `index.html` Startseite, `3d-druck/`, `3d-scan/`, `cad-konstruktion/`, `produkte/`, `filament/`, `faq/`, `kontakt/`, `impressum/`, `datenschutz/`, `agb/`, `widerruf/`, `404.html`
- `css/style.css`: Farben und Schriften stehen oben in `:root`
- `robots.txt`, `llms.txt`, `sitemap.xml`, `.htaccess` (Umleitung auf https und www, alte Adressen auf neue)
- Schriften: Es werden nur Systemschriften genutzt, es werden keine Daten an Dritte übertragen.

## Kundenbereich (konto/)
Einmalig einrichten:
1. Im STRATO Kunden-Login die MySQL-Datenbank anlegen und `konfig/db.beispiel.php` als `konfig/db.php` ausfüllen (wie für den Shop, gleiche Datei).
2. `konfig/konto.beispiel.php` als `konfig/konto.php` kopieren und einen langen eigenen Schlüssel eintragen.
3. `https://www.3dprintedparts.de/konto/einrichten.php` aufrufen und das Verwaltungskonto anlegen. Danach `konto/einrichten.php` vom Server löschen.
4. Unter `/konto/admin.php` Kunden anlegen und Dateien bereitstellen. Das vorläufige Passwort wird nur einmal angezeigt und muss vom Kunden beim ersten Login geändert werden.

Die Dateien liegen in `konfig/kundendateien/` (für Besucher gesperrt) und werden nur über den Login ausgeliefert. Die maximale Dateigröße je Upload hängt von den PHP-Einstellungen bei STRATO ab (Anzeige in der Verwaltung).
