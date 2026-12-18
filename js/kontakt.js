// Kontaktformular: Bei „Kundenbereich: Zugang anfragen“ entfallen Material, Farbe und Dateien.
// Außerdem füllt der Link aus dem Kundenbereich (?thema=zugang) Thema und Nachricht vor.
(function () {
  var art = document.getElementById('f-art');
  var text = document.getElementById('f-text');
  if (!art) { return; }
  var ZUGANG = 'Kundenbereich: Zugang anfragen';
  var VORLAGE = 'Bitte richten Sie mir einen Zugang zum Kundenbereich ein.\nMeine Kundennummer (falls bekannt): ';
  var teile = document.querySelectorAll('[data-nur-projekt]');
  function umschalten() {
    var zugang = art.value === ZUGANG;
    teile.forEach(function (t) {
      t.hidden = zugang;
      t.querySelectorAll('input, select').forEach(function (f) { f.disabled = zugang; });
    });
    if (zugang && text && !text.value) { text.value = VORLAGE; }
    else if (!zugang && text && text.value === VORLAGE) { text.value = ''; }
  }
  if (/[?&]thema=zugang(&|$)/.test(location.search)) { art.value = ZUGANG; }

  // Entwurf aus dem 3D-Schriftzug-Konfigurator (?schriftzug=1&text=...): Thema, Material, Farbe und Nachricht vorbelegen
  (function () {
    if (!/[?&]schriftzug=1(&|$)/.test(location.search)) { return; }
    var q = new URLSearchParams(location.search), g = function (k) { return (q.get(k) || '').slice(0, 80); };
    art.value = '3D-Druck';
    var mat = document.getElementById('f-mat'), farbe = document.getElementById('f-farbe');
    if (mat) {
      var wunsch = g('material').toLowerCase(), best = -1, bl = 0;
      for (var i = 0; i < mat.options.length; i++) {
        var ot = mat.options[i].text.toLowerCase();
        if (ot === wunsch) { best = i; break; }
        if (ot && wunsch.indexOf(ot) !== -1 && ot.length > bl) { best = i; bl = ot.length; }
      }
      if (best >= 0) { mat.selectedIndex = best; }
    }
    if (farbe) { farbe.value = g('farbe'); }
    if (text && !text.value && g('step')) {
      text.value = 'Anfrage aus dem 3D-Druck-Preisrechner\n\nDatei: ' + g('datei') + ' (STEP, Preis bitte im Angebot)\n\nGewünschte Menge, Material und Wünsche: ';
    } else if (text && !text.value) {
      text.value = 'Anfrage aus dem 3D-Schriftzug-Konfigurator (freistehende 3D-gedruckte Buchstaben)\n\n' +
        'Text: ' + g('text') + '\nSchrift: ' + g('schrift') + '\nBuchstabenhöhe: ' + g('hoehe') + ' cm\nDicke: ' + g('dicke') + ' mm\n' +
        'Gesamtbreite ca.: ' + g('breite') + ' cm\nMaterial: ' + g('material') + '\nFarbe: ' + g('farbe') + (g('bf') ? '\nFarben je Buchstabe: ' + g('bf') : '') + '\nStückzahl: ' + g('menge') + '\n' +
        'Befestigung: ' + (g('befestigung') === 'Schrauben' ? 'Aufhängen an Schrauben (Schlüsselloch-Aufnahme hinten in jedem Buchstaben)' : 'Klebepunkte') + '\n' +
        (g('ohneauf') ? 'Hinweis: Bei den Buchstaben „' + g('ohneauf').split('').join('“, „') + '“ war im Entwurf kein Platz für die Aufnahme, Befestigung bitte abstimmen.\n' : '') + '\nWeitere Wünsche: ';
    }
    // die im 3D-Schriftzug-Konfigurator erzeugte STL-Datei automatisch anhängen
    try {
      var roh = sessionStorage.getItem('sz-stl'), eingabe = document.getElementById('f-dat');
      if (roh && eingabe && typeof DataTransfer !== 'undefined') {
        var d = JSON.parse(roh), bin = atob(d.daten), bytes = new Uint8Array(bin.length);
        for (var k = 0; k < bin.length; k++) { bytes[k] = bin.charCodeAt(k); }
        var dt = new DataTransfer(); dt.items.add(new File([bytes], d.name, { type: 'model/stl' }));
        eingabe.files = dt.files;
        eingabe.dispatchEvent(new Event('change'));
        sessionStorage.removeItem('sz-stl');
      }
    } catch (x) { /* ohne Anhang weiter */ }
  })();

  // Anfrage aus dem 3D-Druck-Preisrechner (?preis=1&...): Thema, Material und Nachricht vorbelegen, STL aus dem Browser anhängen
  (function () {
    if (!/[?&]preis=1(&|$)/.test(location.search)) { return; }
    var q = new URLSearchParams(location.search), g = function (k) { return (q.get(k) || '').slice(0, 120); };
    art.value = '3D-Druck';
    var mat = document.getElementById('f-mat');
    if (mat) {
      var wunsch = g('material').toLowerCase();
      for (var i = 0; i < mat.options.length; i++) { if (mat.options[i].text.toLowerCase() === wunsch) { mat.selectedIndex = i; break; } }
    }
    if (text && !text.value && g('step')) {
      text.value = 'Anfrage aus dem 3D-Druck-Preisrechner\n\nDatei: ' + g('datei') + ' (STEP, Preis bitte im Angebot)\n\nGewünschte Menge, Material und Wünsche: ';
    } else if (text && !text.value) {
      text.value = 'Anfrage aus dem 3D-Druck-Preisrechner\n\nDatei: ' + g('datei') + '\nTeil: ' + g('mass') + '\nMaterial: ' + g('material') + '\nFüllung: ' + g('fuellung') +
        '\nWände: ' + g('waende') + ', Bodenschichten: ' + g('boden') + ', Deckenschichten: ' + g('decke') + '\nMenge: ' + g('menge') +
        '\nAngezeigter Richtpreis: ' + g('stueck') + ' € pro Stück, ' + g('gesamt') + ' € gesamt\n\nWeitere Wünsche: ';
    }
    try {
      var rq = indexedDB.open('sz-datei', 1), eingabe = document.getElementById('f-dat');
      rq.onupgradeneeded = function () { rq.result.createObjectStore('d'); };
      rq.onsuccess = function () {
        var db = rq.result, get = db.transaction('d', 'readonly').objectStore('d').get('letzte');
        get.onsuccess = function () {
          var f = get.result;
          if (f && eingabe && typeof DataTransfer !== 'undefined') {
            var dt = new DataTransfer(); dt.items.add(new File([f], f.name || 'Datei.stl', { type: f.type || 'model/stl' }));
            eingabe.files = dt.files; eingabe.dispatchEvent(new Event('change'));
            db.transaction('d', 'readwrite').objectStore('d').delete('letzte');
          }
        };
      };
    } catch (x) { /* ohne Anhang weiter */ }
  })();
  art.addEventListener('change', umschalten);
  umschalten();
})();

// Spam-Schutz: Google reCAPTCHA (Kontrollkästchen). Wird geladen, wenn im Cookie-Banner „Externe Inhalte“ erlaubt ist.
// Wer abgelehnt hat, kann es hier einmalig per Knopf „Spam-Schutz laden“ erlauben. Ohne Website-Schlüssel bleibt alles aus.
(function () {
  var RECAPTCHA_SITEKEY = ''; // Website-Schlüssel (öffentlich) aus der reCAPTCHA-Verwaltung eintragen
  var box = document.getElementById('recaptcha'), form = document.querySelector('form.formular');
  if (!box || !form || !RECAPTCHA_SITEKEY) { return; }
  var KEY = 'einwilligung-v2', geladen = false, widget = null;
  var btn = document.getElementById('rc-laden'), feld = document.getElementById('rc-feld'), hinweis = document.getElementById('rc-hinweis');
  function gespeichert() { try { var w = JSON.parse(localStorage.getItem(KEY)) || {}; return !!(w.recaptcha || w.extern); } catch (e) { return false; } }
  function merken() { try { var w = JSON.parse(localStorage.getItem(KEY)) || { notwendig: true }; w.recaptcha = true; localStorage.setItem(KEY, JSON.stringify(w)); } catch (e) {} }
  window.rcBereit = function () {
    widget = window.grecaptcha.enterprise.render(feld, { sitekey: RECAPTCHA_SITEKEY, action: 'KONTAKT', hl: 'de' });
    btn.hidden = true; hinweis.hidden = true; box.classList.add('rc-aktiv');
  };
  function laden(eigene) {
    if (geladen) { return; }
    geladen = true; if (eigene === true) { merken(); }
    box.hidden = false; btn.hidden = true;
    var sc = document.createElement('script');
    sc.src = 'https://www.google.com/recaptcha/enterprise.js?onload=rcBereit&render=explicit&hl=de'; sc.async = true; sc.defer = true;
    sc.onerror = function () { geladen = false; btn.hidden = false; hinweis.hidden = false; hinweis.textContent = 'Der Spam-Schutz konnte nicht geladen werden. Bitte versuchen Sie es erneut oder rufen Sie uns an.'; };
    document.head.appendChild(sc);
  }
  btn.addEventListener('click', function () { laden(true); });
  if (gespeichert()) { laden(); } else { box.hidden = false; }
  // Cookie-Banner erst jetzt bestätigt: Kästchen sofort nachladen
  document.addEventListener('einwilligung-geaendert', function () { if (gespeichert()) { laden(); } });
  form.addEventListener('submit', function (e) {
    if (widget === null || !window.grecaptcha || !window.grecaptcha.enterprise || !window.grecaptcha.enterprise.getResponse(widget)) {
      e.preventDefault();
      hinweis.hidden = false;
      hinweis.textContent = widget === null ? 'Bitte laden Sie den Spam-Schutz und bestätigen Sie „Ich bin kein Roboter“, bevor Sie die Anfrage senden.' : 'Bitte bestätigen Sie „Ich bin kein Roboter“, bevor Sie die Anfrage senden.';
      box.scrollIntoView({ block: 'center' });
    }
  });
})();
