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
  var leiste = document.getElementById('summenleiste');
  var auswahlBox = document.getElementById('auswahl');
  var hinweis = document.getElementById('ladehinweis');
  var keine = document.getElementById('keine');
  var aktivTyp = 'Alle';
  var aktivHersteller = 'Alle';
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
    suche.addEventListener('input', filtere);
    nurLager.addEventListener('change', filtere);
    sortierung.addEventListener('change', sortiere);

    hinweis.hidden = true;
    sortiere(); filtere(); rechne();
  }

  function karte(p) {
    var li = el('li', 'artikel' + (p.bestand > 0 ? '' : ' aus'));
    li.dataset.typ = p.typ;
    li.dataset.hersteller = p.hersteller;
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

    var label = el('label', 'menge');
    label.appendChild(el('span', '', 'Menge'));
    var sel = document.createElement('select');
    sel.setAttribute('name', 'menge[' + p.nr + ']');
    sel.setAttribute('form', 'bestellform');
    var max = verfuegbar ? Math.min(p.bestand, MAX_JE_ARTIKEL) : 0;
    for (var i = 0; i <= max; i++) { var o = document.createElement('option'); o.value = i; o.textContent = i; sel.appendChild(o); }
    sel.disabled = !verfuegbar;
    sel.addEventListener('change', rechne);
    label.appendChild(sel);

    var zw = el('p', 'zwischen'); zw.setAttribute('aria-live', 'polite');
    li.appendChild(bild); li.appendChild(info); li.appendChild(label); li.appendChild(zw);
    li._p = p; li._sel = sel; li._zw = zw;
    karten.push(li);
    return li;
  }

  function filtere() {
    var q = suche.value.trim().toLowerCase();
    var sichtbar = 0;
    karten.forEach(function (k) {
      var zeigen = (aktivTyp === 'Alle' || k.dataset.typ === aktivTyp) &&
        (aktivHersteller === 'Alle' || k.dataset.hersteller === aktivHersteller) &&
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
  function rechne() {
    var rollen = 0, summe = 0, gewaehlt = [];
    karten.forEach(function (k) {
      var m = parseInt(k._sel.value, 10) || 0;
      rollen += m; summe += m * k._p.preis;
      k.classList.toggle('gewaehlt', m > 0);
      k._zw.textContent = m > 0 ? 'Zwischensumme: ' + euro(m * k._p.preis) : '';
      if (m > 0) { gewaehlt.push({ k: k, m: m }); }
    });
    document.getElementById('s-rollen').textContent = rollen + (rollen === 1 ? ' Rolle' : ' Rollen');
    document.getElementById('s-summe').textContent = euro(summe);
    leiste.hidden = rollen === 0;
    document.getElementById('absenden').disabled = rollen === 0;

    // Übersicht der Auswahl direkt über dem Formular
    auswahlBox.textContent = '';
    if (!gewaehlt.length) {
      auswahlBox.appendChild(el('p', 'klein-text', 'Noch nichts ausgewählt. Wählen Sie oben bei den Artikeln die Menge.'));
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
