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

// Spam-Schutz ohne Google: Der Browser löst im Hintergrund eine kleine Rechenaufgabe (captcha.php), während das Formular
// ausgefüllt wird. Keine Cookies, keine Daten an Dritte. Beim Absenden geht die Lösung im Feld „captcha“ mit.
(function () {
  var form = document.querySelector('form.formular'), feld = document.getElementById('f-captcha'), status = document.getElementById('sp-status');
  if (!form || !feld || !status) { return; }
  var fertig = false, laeuft = false, wartet = false;
  function zeige(t, fehler) { status.textContent = t; status.classList.toggle('sp-fehler', !!fehler); }
  function hex(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) { s += (a[i] < 16 ? '0' : '') + a[i].toString(16); } return s; }
  function loesen() {
    if (laeuft || fertig) { return; }
    if (!window.crypto || !window.crypto.subtle || !window.fetch) { zeige('Dieser Browser kann den Spam-Schutz nicht ausführen. Bitte rufen Sie uns an oder schreiben Sie eine E-Mail.', true); return; }
    laeuft = true; zeige('Spam-Schutz wird vorbereitet …');
    var enc = new TextEncoder();
    fetch('../captcha.php', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (c) {
      var n = 0, max = c.maxnumber;
      function runde() {
        var pakete = [], ende = Math.min(n + 400, max + 1), start = n;
        for (var i = start; i < ende; i++) { pakete.push(crypto.subtle.digest('SHA-256', enc.encode(c.salt + i))); }
        return Promise.all(pakete).then(function (h) {
          for (var j = 0; j < h.length; j++) {
            if (hex(h[j]) === c.challenge) {
              feld.value = btoa(JSON.stringify({ algorithm: c.algorithm, challenge: c.challenge, number: start + j, salt: c.salt, signature: c.signature }));
              fertig = true; laeuft = false; zeige('Spam-Schutz: bestätigt ✓');
              if (wartet) { form.requestSubmit(); }
              return;
            }
          }
          n = ende;
          if (n > max) { throw new Error('keine Lösung'); }
          return runde();
        });
      }
      return runde();
    }).catch(function () {
      laeuft = false; wartet = false;
      zeige('Der Spam-Schutz konnte nicht ausgeführt werden. Bitte laden Sie die Seite neu oder rufen Sie uns an.', true);
    });
  }
  // Start, sobald jemand mit dem Formular beginnt (oder nach kurzer Zeit)
  form.addEventListener('focusin', loesen);
  form.addEventListener('input', loesen);
  setTimeout(loesen, 4000);
  form.addEventListener('submit', function (e) {
    if (fertig) { return; }
    e.preventDefault();
    wartet = true;
    if (!laeuft) { loesen(); }
    zeige('Einen Moment, der Spam-Schutz wird abgeschlossen …');
  });
})();
