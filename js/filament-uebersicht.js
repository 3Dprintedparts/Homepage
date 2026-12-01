// 3Dprintedparts: Filament-Übersicht. Zeigt je Hersteller und Typ, wie viele Farben lagernd sind und ab welchem Preis.
// Die Daten kommen live von /api/filament-bestand.php?liste (von der Desktop-App gepflegt).
(function () {
  var box = document.getElementById('uebersicht');
  if (!box) { return; }
  var euro = function (x) { return x.toFixed(2).replace('.', ',') + ' €'; };
  function el(tag, text) { var e = document.createElement(tag); if (text !== undefined) { e.textContent = text; } return e; }
  fetch('/api/filament-bestand.php?liste', { headers: { Accept: 'application/json' } })
    .then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
    .then(function (d) {
      if (!d || d.ok !== true || !Array.isArray(d.filamente)) { throw new Error('Format'); }
      var map = {};
      d.filamente.forEach(function (p) {
        if (!p || !p.nr) { return; }
        var key = (p.hersteller || 'Sonstige') + '||' + (p.typ || 'Filament');
        var g = map[key] = map[key] || { hersteller: p.hersteller || 'Sonstige', typ: p.typ || 'Filament', farben: 0, min: Infinity, max: 0, gesamt: 0 };
        g.gesamt++;
        if ((parseInt(p.bestand, 10) || 0) > 0) {
          var preis = Number(p.preis) || 0;
          g.farben++; g.min = Math.min(g.min, preis); g.max = Math.max(g.max, preis);
        }
      });
      var zeilen = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
        return a.hersteller.localeCompare(b.hersteller, 'de') || a.typ.localeCompare(b.typ, 'de');
      });
      if (!zeilen.length) { throw new Error('leer'); }
      var tab = el('table'); tab.className = 'tabelle';
      var cap = el('caption', 'Aktuell lagernd, Preis je 1-kg-Rolle'); tab.appendChild(cap);
      var kopf = el('thead'), tr = el('tr');
      ['Hersteller', 'Typ', 'Farben lagernd', 'Preis'].forEach(function (t) { var th = el('th', t); th.scope = 'col'; tr.appendChild(th); });
      kopf.appendChild(tr); tab.appendChild(kopf);
      var body = el('tbody');
      zeilen.forEach(function (g) {
        var r = el('tr'), th = el('th', g.hersteller); th.scope = 'row'; r.appendChild(th);
        var t1 = el('td', g.typ); t1.setAttribute('data-label', 'Typ'); r.appendChild(t1);
        var t2 = el('td', g.farben > 0 ? String(g.farben) : 'derzeit nicht vorrätig'); t2.setAttribute('data-label', 'Farben lagernd'); r.appendChild(t2);
        var td = el('td'); td.setAttribute('data-label', 'Preis je Rolle'); var s = el('strong', g.farben === 0 ? '–' : (g.min === g.max ? euro(g.min) : 'ab ' + euro(g.min))); td.appendChild(s); r.appendChild(td);
        body.appendChild(r);
      });
      tab.appendChild(body);
      box.textContent = '';
      box.appendChild(tab);
      if (d.stand) {
        var st = new Date(d.stand);
        if (!isNaN(st)) { var p = el('p', 'Bestand Stand ' + st.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })); p.className = 'klein-text'; box.appendChild(p); }
      }
    })
    .catch(function () {
      box.innerHTML = '<p>Den aktuellen Bestand zeigen wir im <a href="bestellen/index.html">Filament-Shop</a>. Er konnte gerade nicht geladen werden, bitte versuchen Sie es später noch einmal.</p>';
    });
})();
