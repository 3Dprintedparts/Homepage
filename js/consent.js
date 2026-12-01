// Einwilligungs-Popup mit Auswahl der Kategorien.
// Notwendig: immer an. Externe Inhalte (Google-Bewertungen über Featurable) und Marketing (Google Ads, AW-17115413606)
// werden erst nach Zustimmung geladen. Vorher gehen keine Daten an Dritte.
(function () {
  var ADS_ID = 'AW-17115413606';
  var KEY = 'einwilligung-v2';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function lesen() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function speichern(w) { try { localStorage.setItem(KEY, JSON.stringify(w)); } catch (e) {} }

  window.einwilligung = function () { return lesen() || { extern: false, marketing: false }; };

  function adsLaden() {
    if (document.getElementById('gtag-js')) { return; }
    gtag('consent', 'default', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'denied' });
    var s = document.createElement('script');
    s.id = 'gtag-js'; s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ADS_ID;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', ADS_ID);
  }

  // Conversion melden (nur mit Marketing-Einwilligung). label = Teil nach dem Schrägstrich aus Google Ads.
  window.dppConversion = function (label) {
    var w = lesen();
    if (!w || !w.marketing) { return false; }
    adsLaden();
    gtag('event', 'conversion', { send_to: ADS_ID + '/' + label });
    return true;
  };

  function anwenden(w, vorher) {
    if (w.marketing) { adsLaden(); document.dispatchEvent(new CustomEvent('dpp-marketing-erlaubt')); }
    else if (vorher && vorher.marketing) { location.reload(); return; } // Widerruf: Seite neu laden, damit das Tag verschwindet
    if (w.extern || (vorher && vorher.extern)) { document.dispatchEvent(new CustomEvent('einwilligung-geaendert', { detail: w })); }
  }

  var popup = null;
  function schliessen() {
    if (popup) { popup.remove(); popup = null; document.documentElement.classList.remove('cookie-offen'); }
  }

  function oeffnen(mitDetails) {
    if (popup) { return; }
    var jetzt = lesen() || { extern: false, marketing: false };
    var url = window.DATENSCHUTZ_URL || '/datenschutz/index.html';
    popup = document.createElement('div');
    popup.className = 'cookie-popup';
    popup.innerHTML =
      '<div class="cookie-box" role="dialog" aria-modal="true" aria-labelledby="cookie-titel">' +
      '<h2 id="cookie-titel">Datenschutz-Einstellungen</h2>' +
      '<p>Wir verwenden Dienste von Dritten nur mit Ihrer Einwilligung. Sie können Ihre Auswahl jederzeit über „Cookie-Einstellungen“ in der Fußzeile ändern. Mehr in der <a href="' + url + '">Datenschutzerklärung</a>.</p>' +
      '<div class="cookie-details"' + (mitDetails ? '' : ' hidden') + '>' +
      '<label class="cookie-zeile"><input type="checkbox" checked disabled><span><strong>Notwendig</strong>Für den Betrieb der Seite, zum Beispiel Formulare, die Anmeldung im Kundenbereich und Ihre Auswahl hier. Immer aktiv.</span></label>' +
      '<label class="cookie-zeile"><input type="checkbox" id="c-extern"' + (jetzt.extern ? ' checked' : '') + '><span><strong>Externe Inhalte</strong>Google-Bewertungen (Featurable) und Google Maps. Dabei wird Ihre IP-Adresse an die Anbieter übertragen.</span></label>' +
      '<label class="cookie-zeile"><input type="checkbox" id="c-marketing"' + (jetzt.marketing ? ' checked' : '') + '><span><strong>Marketing</strong>Google Ads: Messung, ob unsere Anzeigen zu Anfragen führen. Dabei werden Cookies gesetzt und Daten an Google übertragen.</span></label>' +
      '</div>' +
      '<div class="cookie-knoepfe">' +
      '<button type="button" class="knopf" data-wahl="alle">Alle akzeptieren</button>' +
      '<button type="button" class="knopf hell-rand" data-wahl="notwendig">Nur notwendige</button>' +
      '<button type="button" class="knopf hell-rand" data-wahl="auswahl"' + (mitDetails ? '' : ' hidden') + '>Auswahl speichern</button>' +
      '<button type="button" class="cookie-link" data-wahl="einstellungen"' + (mitDetails ? ' hidden' : '') + '>Einstellungen</button>' +
      '</div></div>';
    popup.addEventListener('click', function (e) {
      var w = e.target.getAttribute && e.target.getAttribute('data-wahl');
      if (!w) { return; }
      if (w === 'einstellungen') {
        popup.querySelector('.cookie-details').hidden = false;
        popup.querySelector('[data-wahl=auswahl]').hidden = false;
        e.target.hidden = true;
        return;
      }
      var neu;
      if (w === 'alle') { neu = { extern: true, marketing: true }; }
      else if (w === 'notwendig') { neu = { extern: false, marketing: false }; }
      else { neu = { extern: popup.querySelector('#c-extern').checked, marketing: popup.querySelector('#c-marketing').checked }; }
      var vorher = lesen();
      speichern(neu);
      schliessen();
      anwenden(neu, vorher);
    });
    document.addEventListener('keydown', function tab(e) {
      if (!popup) { document.removeEventListener('keydown', tab); return; }
      if (e.key !== 'Tab') { return; }
      var f = popup.querySelectorAll('button:not([hidden]), input:not([disabled]), a[href]');
      if (!f.length) { return; }
      var erst = f[0], letzt = f[f.length - 1];
      if (e.shiftKey && document.activeElement === erst) { e.preventDefault(); letzt.focus(); }
      else if (!e.shiftKey && document.activeElement === letzt) { e.preventDefault(); erst.focus(); }
    });
    document.body.appendChild(popup);
    document.documentElement.classList.add('cookie-offen');
    popup.querySelector('button:not([hidden])').focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cookie-einstellungen]');
    if (!a) { return; }
    e.preventDefault();
    oeffnen(true);
  });

  var w = lesen();
  if (!w) { oeffnen(false); }
  else { anwenden(w, null); }
})();
