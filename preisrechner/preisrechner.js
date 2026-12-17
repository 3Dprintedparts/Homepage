/* 3D-Druck-Preisrechner: STL im Browser messen, Richtpreis von /api/preis.php holen. Nur der Preis wird angezeigt. */
(function () {
  'use strict';
  var el = function (id) { return document.getElementById(id); };
  var API = '/api/preis.php';
  var datei = el('pr-datei'), zone = el('pr-zone'), meldung = el('pr-meldung'), felder = el('pr-felder'), erg = el('pr-ergebnis');
  if (!datei) { return; }
  var opt = null, messung = null, dateiObj = null, nr = 0, timer = 0, letzter = null, merk = {}, dateiNr = 0;

  function fehler(t) { meldung.textContent = t || ''; meldung.hidden = !t; }
  function euro(x) { return Number(x).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }); }
  function auswahl(id, a) {
    var s = el(id); s.innerHTML = '';
    for (var i = a.min; i <= a.max; i++) { var o = document.createElement('option'); o.value = i; o.textContent = i; if (i === a.std) { o.selected = true; } s.appendChild(o); }
  }

  function optionenLaden() {
    return fetch(API + '?optionen', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); }).then(function (j) {
      if (!j || !j.ok) { throw new Error('nicht verfügbar'); }
      opt = j;
      var m = el('pr-material'); m.innerHTML = '';
      j.materialien.forEach(function (x, i) { var o = document.createElement('option'); o.value = x.id; o.textContent = x.name; m.appendChild(o); });
      var f = el('pr-fuellung'); f.innerHTML = '';
      j.fuellung.stufen.forEach(function (s) {
        var l = document.createElement('label'); l.className = 'pr-stufe';
        l.innerHTML = '<input type="radio" name="pr-fuell" value="' + s.id + '"><span><b></b><small></small></span>';
        l.querySelector('b').textContent = s.name; l.querySelector('small').textContent = s.text || '';
        if (s.id === j.fuellung.std) { l.querySelector('input').checked = true; }
        f.appendChild(l);
      });
      auswahl('pr-waende', j.waende); auswahl('pr-boden', j.boden); auswahl('pr-decke', j.decke);
      var mg = el('pr-menge'); mg.max = j.menge_max || 1000;
      zone.hidden = false; el('pr-nichtda').hidden = true;
    }).catch(function () {
      zone.hidden = true; felder.hidden = true; el('pr-nichtda').hidden = false;
    });
  }

  function gewaehlt() {
    var f = document.querySelector('input[name="pr-fuell"]:checked');
    var menge = Math.max(1, Math.min(opt ? opt.menge_max : 1000, parseInt(el('pr-menge').value, 10) || 1));
    return { material: el('pr-material').value, waende: +el('pr-waende').value, boden: +el('pr-boden').value, decke: +el('pr-decke').value, fuellung: f ? f.value : opt.fuellung.std, menge: menge };
  }

  function rechnen() {
    if (!messung || !opt) { return; }
    var a = gewaehlt(), id = ++nr;
    var koerper = Object.assign({}, a, { schichthoehe: messung.schichthoehe, L: messung.L, A: messung.A, stuetzen_mm3: messung.stuetzen_mm3 });
    erg.hidden = false; erg.classList.add('pr-laedt');
    var schluessel = dateiNr + JSON.stringify(a), bekannt = merk[schluessel];   // gleiche Angaben nicht erneut anfragen (die Schnittstelle begrenzt die Anfragen je Stunde)
    (bekannt ? Promise.resolve({ ok: true, json: function () { return Promise.resolve(bekannt); }, status: 200 }) : fetch(API + '?rechnen', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(koerper) }))
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: r.status === 429 ? 'Zu viele Anfragen. Bitte versuchen Sie es in einigen Minuten noch einmal.' : 'Der Preis konnte gerade nicht berechnet werden.' }; }).then(function (j) { if (r.status === 429 && j && !j.error) { j.error = 'Zu viele Anfragen. Bitte versuchen Sie es in einigen Minuten noch einmal.'; } return j; }); })
      .then(function (j) {
        if (id !== nr) { return; }
        erg.classList.remove('pr-laedt');
        if (j && j.ok) { merk[schluessel] = j; }
        if (!j || !j.ok) { fehler((j && j.error) || 'Der Preis konnte gerade nicht berechnet werden.'); el('pr-preise').hidden = true; el('pr-anfragen').hidden = true; letzter = null; return; }
        fehler('');
        letzter = { stueck: j.preis_stueck, gesamt: j.preis_gesamt, a: a };
        el('pr-stueck').textContent = euro(j.preis_stueck);
        el('pr-gesamt').textContent = euro(j.preis_gesamt);
        el('pr-menge-out').textContent = a.menge === 1 ? '1 Stück' : a.menge + ' Stück';
        el('pr-preise').hidden = false; el('pr-anfragen').hidden = false;
      }).catch(function () { if (id !== nr) { return; } erg.classList.remove('pr-laedt'); fehler('Der Preis konnte gerade nicht berechnet werden. Bitte versuchen Sie es noch einmal.'); });
  }
  function verzoegert() { window.clearTimeout(timer); timer = window.setTimeout(rechnen, 600); }

  function stepOhnePreis(f) {
    // occt-import-js liegt (noch) nicht auf dem Server: Anfrage mit Datei, Preis im Angebot
    dateiObj = f; dateiNr++;
    el('pr-name').textContent = f.name; el('pr-teil').hidden = true; el('pr-gewaehlt').hidden = false;
    erg.hidden = false; el('pr-preise').hidden = true; felder.hidden = true;
    el('pr-anfragen').hidden = false; el('pr-step').hidden = false; letzter = { step: true, a: {} };
  }
  function dateiWaehlen(f) {
    fehler(''); erg.hidden = true; el('pr-preise').hidden = true; el('pr-anfragen').hidden = true; el('pr-step').hidden = true; messung = null; dateiObj = null; felder.hidden = true; el('pr-gewaehlt').hidden = true; el('pr-vorschau').hidden = true; letzter = null;
    if (!f) { return; }
    var art = /\.stl$/i.test(f.name) ? 'stl' : /\.(step|stp)$/i.test(f.name) ? 'step' : /\.3mf$/i.test(f.name) ? '3mf' : '';
    if (!art) { fehler('Bitte eine STL-, STEP- oder 3MF-Datei wählen.'); datei.value = ''; return; }
    if (f.size > 10 * 1024 * 1024) { fehler('Die Datei ist größer als 10 MB. Bitte senden Sie uns die Datei direkt über die Anfrage.'); datei.value = ''; return; }
    var meine = ++dateiNr;
    if (art !== 'stl') { fehler(''); meldung.textContent = 'Datei wird ausgewertet …'; meldung.hidden = false; meldung.classList.add('pr-info'); }
    f.arrayBuffer().then(function (buf) {
      if (art === 'stl') { return buf; }
      if (art === '3mf') { return window.PR_FORMATE.von3mf(buf); }
      return window.PR_FORMATE.vonStep(buf).catch(function (e) { if (e && /occt fehlt/.test(e.message)) { e.ohneOcct = true; } throw e; });
    }).then(function (buf) {
      if (meine !== dateiNr) { return; }
      meldung.classList.remove('pr-info'); fehler('');
      var m;
      try { m = stlSchichten(buf, opt.schichthoehe, opt.stuetzwinkel); } catch (e) { m = null; }
      if (!m) { fehler('Die Datei konnte nicht ausgewertet werden. Bitte prüfen Sie, ob das Modell geschlossen ist und nicht höher als 1000 mm ist.'); datei.value = ''; return; }
      messung = m; dateiObj = f; el('pr-teil').hidden = false;
      el('pr-name').textContent = f.name;
      el('pr-mass').textContent = m.mass_mm.map(function (x) { return x.toLocaleString('de-DE', { maximumFractionDigits: 1 }); }).join(' × ') + ' mm';
      el('pr-gewaehlt').hidden = false; felder.hidden = false;
      try { el('pr-vorschau').hidden = false; if (!window.stlVorschau(el('pr-canvas'), buf)) { el('pr-vorschau').hidden = true; } } catch (e) { el('pr-vorschau').hidden = true; }
      rechnen();
    }).catch(function (e) {
      if (meine !== dateiNr) { return; }
      meldung.classList.remove('pr-info'); fehler('');
      if (art === 'step' && e && e.ohneOcct) { stepOhnePreis(f); return; }
      fehler(art === 'step' ? 'Die STEP-Datei konnte nicht ausgewertet werden. Sie können sie trotzdem mit der Anfrage senden.' : art === '3mf' ? 'Die 3MF-Datei konnte nicht gelesen werden.' : 'Die Datei konnte nicht gelesen werden.');
      if (art !== 'stl') { stepOhnePreis(f); } else { datei.value = ''; }
    });
  }

  datei.addEventListener('change', function () { dateiWaehlen(datei.files[0]); });
  ['dragover', 'dragenter'].forEach(function (n) { zone.addEventListener(n, function (e) { e.preventDefault(); zone.classList.add('pr-drop'); }); });
  ['dragleave', 'drop'].forEach(function (n) { zone.addEventListener(n, function (e) { e.preventDefault(); zone.classList.remove('pr-drop'); }); });
  zone.addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files[0]; if (f) { dateiWaehlen(f); } });
  felder.addEventListener('change', verzoegert); el('pr-menge').addEventListener('input', verzoegert);

  // „Angebot anfragen“: Datei kurz im Browser (IndexedDB) ablegen, das Kontaktformular hängt sie an
  el('pr-anfrage').addEventListener('click', function () {
    if (!letzter || !dateiObj) { return; }
    if (letzter.step) { weiterMit(new URLSearchParams({ preis: '1', datei: dateiObj.name, step: '1' })); return; }
    var a = letzter.a, p = new URLSearchParams({ preis: '1', datei: dateiObj.name, material: el('pr-material').selectedOptions[0].text, fuellung: (opt.fuellung.stufen.filter(function (s) { return s.id === a.fuellung; })[0] || {}).name || a.fuellung,
      waende: a.waende, boden: a.boden, decke: a.decke, menge: a.menge, stueck: letzter.stueck, gesamt: letzter.gesamt, mass: el('pr-mass').textContent });
    weiterMit(p);
  });
  function weiterMit(p) {
    var weiter = function () { location.href = '../kontakt/index.html?' + p.toString(); };
    try {
      var rq = indexedDB.open('sz-datei', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('d'); };
      rq.onsuccess = function () { var tx = rq.result.transaction('d', 'readwrite'); tx.objectStore('d').put(dateiObj, 'letzte'); tx.oncomplete = weiter; tx.onerror = weiter; };
      rq.onerror = weiter;
    } catch (e) { weiter(); }
  }

  optionenLaden();
})();
