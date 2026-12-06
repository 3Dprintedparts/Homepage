// 3Dprintedparts: Filament-Bestellung.
// Die Artikelliste (Preis, Bestand, Bilder) kommt live von /api/filament-bestand.php?liste, gepflegt von der Desktop-App.
// Auswahl, Filter und Summe laufen im Browser. Preise und Bestand prüft der Server beim Absenden erneut.
(function () {
  var wurzel = document.getElementById('sortiment');
  if (!wurzel) { return; }
  var API = '/api/filament-bestand.php?liste';
  var MAX_JE_ARTIKEL = 10;
  var euro = function (x) { return x.toFixed(2).replace('.', ',') + ' €'; };
  var suche = document.getElementById('f-suche');
  var sortierung = document.getElementById('f-sort');
  var nurLager = document.getElementById('f-lager');
  var chipsTyp = document.getElementById('serien');
  var chipsHersteller = document.getElementById('f-hersteller');
  var chipsFarbe = document.getElementById('f-farbe');
  var leiste = document.getElementById('summenleiste');
  var auswahlBox = document.getElementById('auswahl');
  var hinweis = document.getElementById('ladehinweis');
  var keine = document.getElementById('keine');
  var aktivTyp = 'Alle';
  var aktivHersteller = 'Alle';
  var aktivFarbe = 'Alle';
  var karten = [];
  var gruppen = [];

  function el(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) { e.className = klasse; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }
  function farbe(hex) { return /^#[0-9a-f]{3,8}$/i.test(hex || '') ? hex : '#c9ccd6'; }
  function spule(hex) {
    return '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#2b2f45"/><circle cx="60" cy="60" r="46" fill="' + farbe(hex) + '" stroke="rgba(0,0,0,.25)" stroke-width="1"/><circle cx="60" cy="60" r="36" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="2"/><circle cx="60" cy="60" r="22" fill="#2b2f45"/><circle cx="60" cy="60" r="12" fill="#fff"/></svg>';
  }
  function titel(p) {
    var t = String(p.name || '').split('|')[0].trim();
    return t || [p.typ, p.farbe].filter(Boolean).join(' ') || p.nr;
  }
  function fehler() {
    hinweis.hidden = false;
    hinweis.className = 'todo';
    hinweis.style.maxWidth = 'none';
    hinweis.innerHTML = 'Der Lagerbestand kann gerade nicht geladen werden. Bitte versuchen Sie es später noch einmal oder bestellen Sie per <a href="../../kontakt/index.html">Anfrage</a>, telefonisch unter <a href="tel:+497143959011">07143 959011</a> oder per E-Mail an <a href="mailto:kontakt@3dprintedparts.de">kontakt@3dprintedparts.de</a>.';
  }
  function chipReihe(box, werte, setze) {
    ['Alle'].concat(werte).forEach(function (w) {
      var b = el('button', '', w); b.type = 'button'; b.setAttribute('aria-pressed', w === 'Alle' ? 'true' : 'false'); box.appendChild(b);
    });
    box.addEventListener('click', function (e) {
      if (e.target.tagName !== 'BUTTON') { return; }
      setze(e.target.textContent);
      box.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === e.target ? 'true' : 'false'); });
      filtere();
    });
  }
  // Farbfamilie aus dem Farbwert (Hex) bestimmen, damit die Auswahl wenige, klare Kästen zeigt
  var FAMILIEN = [
    ['Schwarz', '#14171b'], ['Grau', '#8a9099'], ['Weiß', '#ffffff'], ['Rot', '#d32f2f'], ['Orange', '#f57c00'],
    ['Gelb', '#fbc02d'], ['Grün', '#2e9e4f'], ['Türkis', '#1fb5ad'], ['Blau', '#1e5fc2'], ['Violett', '#7b3fb0'],
    ['Rosa', '#ec7fb0'], ['Braun', '#7a4a2b'], ['Beige', '#d9c3a0']
  ];
  var NAMEN = [
    ['Schwarz', /schwarz|black/i], ['Weiß', /wei(ß|ss)|white|natur|transparent/i], ['Grau', /grau|grey|gray|silber|silver/i],
    ['Rosa', /rosa|pink|magenta/i], ['Rot', /\brot|red\b|bordeaux/i], ['Orange', /orange/i], ['Gelb', /gelb|yellow|gold/i],
    ['Türkis', /türkis|tuerkis|cyan|teal/i], ['Grün', /gr(ü|ue)n|green|oliv/i], ['Blau', /blau|blue|navy/i],
    ['Violett', /violett|lila|purple|viol/i], ['Braun', /braun|brown|kaffee|holz/i], ['Beige', /beige|sand|creme|elfenbein/i]
  ];
  function familieName(text) {
    for (var i = 0; i < NAMEN.length; i++) { if (NAMEN[i][1].test(text || '')) { return NAMEN[i][0]; } }
    return '';
  }
  function hexNormal(v) {
    v = String(v || '').trim();
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
    if (m) { var h = m[1]; if (h.length === 3) { h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; } return '#' + h.toLowerCase(); }
    m = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(v);
    if (m) { return '#' + [m[1], m[2], m[3]].map(function (n) { return ('0' + Math.min(255, +n).toString(16)).slice(-2); }).join(''); }
    return '';
  }
  function familie(hex) {
    hex = hexNormal(hex);
    if (!hex) { return ''; }
    var r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    var sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (l < 0.14) { return 'Schwarz'; }
    if (l > 0.92 && sat < 0.5) { return 'Weiß'; }
    if (sat < 0.14) { return l > 0.8 ? 'Weiß' : 'Grau'; }
    var h;
    if (mx === r) { h = ((g - b) / d + 6) % 6; } else if (mx === g) { h = (b - r) / d + 2; } else { h = (r - g) / d + 4; }
    h *= 60;
    if ((h < 50 || h >= 345) && l > 0.72 && sat < 0.95 && (h >= 345 || h < 30)) { return 'Rosa'; }
    if (h < 20 || h >= 345) { return l < 0.34 ? 'Braun' : 'Rot'; }
    if (h < 45) { return l < 0.4 ? 'Braun' : (sat < 0.5 && l > 0.7 ? 'Beige' : 'Orange'); }
    if (h < 70) { return l < 0.3 ? 'Braun' : (sat < 0.5 && l > 0.7 ? 'Beige' : 'Gelb'); }
    if (h < 165) { return 'Grün'; }
    if (h < 200) { return 'Türkis'; }
    if (h < 255) { return 'Blau'; }
    if (h < 300) { return 'Violett'; }
    return 'Rosa';
  }
  function farbReihe(box, namen, setze) {
    function knopf(name, hex) {
      var b = el('button', 'farbkasten' + (name === 'Alle' ? ' alle' : ''), name === 'Alle' ? 'Alle' : '');
      b.type = 'button'; b.setAttribute('aria-pressed', name === 'Alle' ? 'true' : 'false'); b.dataset.farbe = name;
      if (name !== 'Alle') { b.title = name; b.setAttribute('aria-label', name); b.style.setProperty('--f', hex); if (name === 'Weiß') { b.classList.add('hellkasten'); } }
      box.appendChild(b);
    }
    knopf('Alle');
    FAMILIEN.forEach(function (f) { if (namen.indexOf(f[0]) !== -1) { knopf(f[0], f[1]); } });
    box.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('button') : null;
      if (!t) { return; }
      setze(t.dataset.farbe);
      box.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === t ? 'true' : 'false'); });
      filtere();
    });
  }
  function eindeutig(artikel, feld, standard) {
    var w = [];
    artikel.forEach(function (p) { var v = p[feld] || standard; if (w.indexOf(v) === -1) { w.push(v); } });
    return w.sort(function (a, b) { return a.localeCompare(b, 'de'); });
  }

  function bauen(d) {
    var artikel = d.filamente.filter(function (p) { return p && p.nr; }).map(function (p) {
      p.preis = Number(p.preis) || 0;
      p.bestand = parseInt(p.bestand, 10) || 0;
      p.hersteller = p.hersteller || 'Sonstige';
      p.typ = p.typ || 'Filament';
      p.familie = familie(p.farbwert) || familieName(p.farbe || p.name);
      return p;
    });
    if (!artikel.length) { fehler(); return; }

    // Gruppen nach Hersteller und Typ, jede Gruppe zum Auf- und Zuklappen
    var map = {};
    artikel.forEach(function (p) {
      var key = p.hersteller + '||' + p.typ;
      (map[key] = map[key] || { hersteller: p.hersteller, typ: p.typ, artikel: [] }).artikel.push(p);
    });
    gruppen = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
      return a.hersteller.localeCompare(b.hersteller, 'de') || a.typ.localeCompare(b.typ, 'de');
    });
    gruppen.forEach(function (g) {
      g.sektion = el('details', 'gruppe'); g.sektion.open = true;
      var kopf = el('summary', 'gruppen-kopf');
      kopf.appendChild(el('span', 'g-name', g.hersteller + ' · ' + g.typ));
      g.info = el('span', 'g-info'); kopf.appendChild(g.info);
      g.sektion.appendChild(kopf);
      g.ul = el('ul', 'sortiment');
      g.sektion.appendChild(g.ul);
      g.artikel.forEach(function (p) { g.ul.appendChild(karte(p)); });
      wurzel.appendChild(g.sektion);
    });

    chipReihe(chipsHersteller, eindeutig(artikel, 'hersteller'), function (w) { aktivHersteller = w; });
    chipReihe(chipsTyp, eindeutig(artikel, 'typ'), function (w) { aktivTyp = w; });
    var famWerte = []; artikel.forEach(function (p) { if (p.familie && famWerte.indexOf(p.familie) === -1) { famWerte.push(p.familie); } });
    if (chipsFarbe && famWerte.length) { farbReihe(chipsFarbe, famWerte, function (w) { aktivFarbe = w; }); } else if (chipsFarbe) { chipsFarbe.parentNode.hidden = true; }
    suche.addEventListener('input', filtere);
    nurLager.addEventListener('change', filtere);
    sortierung.addEventListener('change', sortiere);

    hinweis.hidden = true;
    try {
      var alt = JSON.parse(sessionStorage.getItem('warenkorb-filament') || '{}');
      karten.forEach(function (k) {
        var n = parseInt(alt[k._p.nr], 10) || 0;
        if (n > 0 && k._sel.options.length > n) { k._sel.value = String(n); }
      });
    } catch (e) {}
    sortiere(); filtere(); rechne();
  }

  function karte(p) {
    var li = el('li', 'artikel' + (p.bestand > 0 ? '' : ' aus'));
    li.dataset.typ = p.typ;
    li.dataset.hersteller = p.hersteller;
    li.dataset.farbe = p.familie || '';
    li.dataset.text = [p.nr, p.name, p.hersteller, p.typ, p.serie, p.farbe, p.ral].join(' ').toLowerCase();

    var bild = el('div', 'spule' + (p.bild ? ' foto' : ''));
    if (p.bild) {
      var im = document.createElement('img');
      im.src = p.bild; im.alt = titel(p) + ', ' + (p.gewicht || '1 kg') + '-Rolle'; im.width = 480; im.height = 480; im.loading = 'lazy';
      im.addEventListener('error', function () { bild.classList.remove('foto'); bild.innerHTML = spule(p.farbwert); });
      bild.appendChild(im);
    } else {
      bild.innerHTML = spule(p.farbwert);
    }
    var info = el('div', 'info');
    info.appendChild(el('h3', '', titel(p)));
    info.appendChild(el('p', 'ral', p.ral ? 'ähnlich ' + p.ral : (p.serie || '')));
    var verfuegbar = p.bestand > 0;
    info.appendChild(el('p', 'preis', verfuegbar ? euro(p.preis) + ' je Rolle (' + [p.gewicht, p.durchmesser].filter(Boolean).join(', ') + ')' : 'Derzeit nicht vorrätig'));
    if (verfuegbar && p.bestand <= 3) { info.appendChild(el('p', 'ral', 'Nur noch ' + p.bestand + ' auf Lager')); }

    // Menge bleibt als verstecktes Feld erhalten (wird mit dem Formular gesendet), bedient wird über den Warenkorb
    var sel = document.createElement('select');
    sel.setAttribute('name', 'menge[' + p.nr + ']');
    sel.setAttribute('form', 'bestellform');
    sel.hidden = true; sel.setAttribute('aria-hidden', 'true'); sel.tabIndex = -1;
    var max = verfuegbar ? Math.min(p.bestand, MAX_JE_ARTIKEL) : 0;
    for (var i = 0; i <= max; i++) { var o = document.createElement('option'); o.value = i; o.textContent = i; sel.appendChild(o); }
    sel.disabled = !verfuegbar;
    function setze(n) { n = Math.max(0, Math.min(max, n)); sel.value = String(n); rechne(); }

    var label = el('div', 'menge warenkorb-knoepfe');
    var hinein = el('button', 'knopf klein in-korb'); hinein.type = 'button';
    hinein.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h3l2.6 12.2a1 1 0 0 0 1 .8h9.3a1 1 0 0 0 1-.8L21 7H6"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/></svg>';
    hinein.title = 'In den Warenkorb';
    hinein.setAttribute('aria-label', titel(p) + ' in den Warenkorb legen');
    hinein.addEventListener('click', function () { setze((parseInt(sel.value, 10) || 0) + 1); });
    var zaehler = el('div', 'zaehler'); zaehler.hidden = true;
    var minus = el('button', 'z-knopf', '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'Eine Rolle weniger');
    var anzahl = el('span', 'z-anzahl', '0'); anzahl.setAttribute('aria-live', 'polite');
    var plus = el('button', 'z-knopf', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Eine Rolle mehr');
    minus.addEventListener('click', function () { setze((parseInt(sel.value, 10) || 0) - 1); });
    plus.addEventListener('click', function () { setze((parseInt(sel.value, 10) || 0) + 1); });
    zaehler.appendChild(minus); zaehler.appendChild(anzahl); zaehler.appendChild(plus);
    label.appendChild(sel);
    if (verfuegbar) { label.appendChild(hinein); label.appendChild(zaehler); }

    var zw = el('p', 'zwischen'); zw.setAttribute('aria-live', 'polite');
    li.appendChild(bild); li.appendChild(info); li.appendChild(label); li.appendChild(zw);
    li._p = p; li._sel = sel; li._zw = zw; li._hinein = hinein; li._zaehler = zaehler; li._anzahl = anzahl; li._plus = plus;
    karten.push(li);
    return li;
  }

  function filtere() {
    var q = suche.value.trim().toLowerCase();
    var sichtbar = 0;
    karten.forEach(function (k) {
      var zeigen = (aktivTyp === 'Alle' || k.dataset.typ === aktivTyp) &&
        (aktivHersteller === 'Alle' || k.dataset.hersteller === aktivHersteller) &&
        (aktivFarbe === 'Alle' || k.dataset.farbe === aktivFarbe) &&
        (!nurLager.checked || k._p.bestand > 0) &&
        (!q || k.dataset.text.indexOf(q) !== -1);
      k.hidden = !zeigen; if (zeigen) { sichtbar++; }
    });
    gruppen.forEach(function (g) {
      var zeigen = Array.prototype.filter.call(g.ul.children, function (li) { return !li.hidden; });
      g.sektion.hidden = zeigen.length === 0;
      var lager = zeigen.filter(function (li) { return li._p.bestand > 0; });
      var preise = lager.map(function (li) { return li._p.preis; });
      var text = zeigen.length + ' Artikel';
      if (lager.length) { text += ', ab ' + euro(Math.min.apply(null, preise)); }
      else { text += ', derzeit nicht vorrätig'; }
      g.info.textContent = text;
    });
    keine.hidden = sichtbar !== 0;
  }
  function sortiere() {
    var m = sortierung.value;
    gruppen.forEach(function (g) {
      var kopie = Array.prototype.slice.call(g.ul.children).sort(function (a, b) {
        var aus = (a._p.bestand > 0 ? 0 : 1) - (b._p.bestand > 0 ? 0 : 1);
        if (aus) { return aus; }
        if (m === 'preis-auf') { return a._p.preis - b._p.preis || titel(a._p).localeCompare(titel(b._p), 'de'); }
        if (m === 'preis-ab') { return b._p.preis - a._p.preis || titel(a._p).localeCompare(titel(b._p), 'de'); }
        return titel(a._p).localeCompare(titel(b._p), 'de');
      });
      kopie.forEach(function (k) { g.ul.appendChild(k); });
    });
  }
  var korbLeiste = el('div', 'korb-leiste'); korbLeiste.hidden = true;
  var korbText = el('span', 'korb-text', '');
  var korbLink = el('a', 'knopf klein', 'Zur Bestellung'); korbLink.href = '#bestellung';
  var korbListe = el('div', 'korb-liste'); korbListe.hidden = true;
  korbListe.setAttribute('aria-label', 'Gewählte Filamente');
  korbLeiste.appendChild(korbText); korbLeiste.appendChild(korbListe); korbLeiste.appendChild(korbLink);
  document.body.appendChild(korbLeiste);
  // Bei mehreren Filamenten läuft die Liste automatisch durch; per Wischen oder Scrollen geht es auch von Hand
  var korbIdx = 0, korbPause = false;
  var reduziert = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  ['mouseenter', 'focusin', 'touchstart'].forEach(function (ev) { korbListe.addEventListener(ev, function () { korbPause = true; }, { passive: true }); });
  ['mouseleave', 'focusout'].forEach(function (ev) { korbListe.addEventListener(ev, function () { korbPause = false; }); });
  korbListe.addEventListener('touchend', function () { window.setTimeout(function () { korbPause = false; }, 4000); }, { passive: true });
  window.setInterval(function () {
    var n = korbListe.children.length;
    if (korbListe.hidden || n < 2 || korbPause || reduziert) { return; }
    var h = korbListe.firstChild.offsetHeight || 1;
    korbIdx = Math.round(korbListe.scrollTop / h) + 1;
    if (korbIdx >= n) { korbIdx = 0; }
    korbListe.scrollTo({ top: korbIdx * h, behavior: 'smooth' });
  }, 2600);
  function rechne() {
    var rollen = 0, summe = 0, gewaehlt = [];
    karten.forEach(function (k) {
      var m = parseInt(k._sel.value, 10) || 0;
      rollen += m; summe += m * k._p.preis;
      k.classList.toggle('gewaehlt', m > 0);
      k._zw.textContent = m > 0 ? 'Zwischensumme: ' + euro(m * k._p.preis) : '';
      if (k._zaehler) {
        k._hinein.hidden = m > 0; k._zaehler.hidden = m === 0; k._anzahl.textContent = String(m);
        k._plus.disabled = m >= k._sel.options.length - 1;
      }
      if (m > 0) { gewaehlt.push({ k: k, m: m }); }
    });
    document.getElementById('s-rollen').textContent = rollen + (rollen === 1 ? ' Rolle' : ' Rollen');
    document.getElementById('s-summe').textContent = euro(summe);
    leiste.hidden = rollen === 0;
    if (korbLeiste) {
      korbLeiste.hidden = rollen === 0;
      korbText.textContent = 'Warenkorb: ' + rollen + (rollen === 1 ? ' Rolle' : ' Rollen') + ' · ' + euro(summe);
      korbListe.textContent = '';
      gewaehlt.forEach(function (g) { korbListe.appendChild(el('span', 'korb-pos', g.m + ' × ' + titel(g.k._p) + ' · ' + euro(g.m * g.k._p.preis))); });
      korbListe.hidden = gewaehlt.length < 2;
      korbListe.scrollTop = 0;
    }
    try {
      var stand = {}; gewaehlt.forEach(function (g) { stand[g.k._p.nr] = g.m; });
      sessionStorage.setItem('warenkorb-filament', JSON.stringify(stand));
    } catch (e) {}
    document.getElementById('absenden').disabled = rollen === 0;

    // Übersicht der Auswahl direkt über dem Formular
    auswahlBox.textContent = '';
    if (!gewaehlt.length) {
      auswahlBox.appendChild(el('p', 'klein-text', 'Der Warenkorb ist leer. Legen Sie oben Filamente in den Warenkorb.'));
      return;
    }
    var ul = el('ul', 'auswahl-liste');
    gewaehlt.forEach(function (g) {
      var p = g.k._p, li = el('li');
      li.appendChild(el('span', 'a-text', g.m + ' × ' + titel(p) + ' (' + p.hersteller + ')'));
      li.appendChild(el('span', 'a-preis', euro(g.m * p.preis)));
      var weg = el('button', 'a-weg', 'Entfernen'); weg.type = 'button';
      weg.setAttribute('aria-label', titel(p) + ' aus der Bestellung entfernen');
      weg.addEventListener('click', function () { g.k._sel.value = '0'; rechne(); });
      li.appendChild(weg);
      ul.appendChild(li);
    });
    auswahlBox.appendChild(ul);
  }

  var lief = document.getElementById('lieferung');
  lief.addEventListener('change', function () {
    var versand = lief.querySelector('input[value=versand]').checked;
    document.getElementById('adresse').hidden = !versand;
    ['strasse', 'plz', 'ort'].forEach(function (n) { document.getElementsByName(n)[0].required = versand; });
  });

  hinweis.textContent = 'Lagerbestand wird geladen …';
  fetch(API, { headers: { Accept: 'application/json' } })
    .then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
    .then(function (d) { if (!d || d.ok !== true || !Array.isArray(d.filamente)) { throw new Error('Format'); } bauen(d); })
    .catch(fehler);
})();
