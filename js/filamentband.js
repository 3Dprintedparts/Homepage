/* Startseite: Shop-Band mit Filament-Karten aus dem Lagerbestand */
(function () {
  'use strict';
  var box = document.getElementById('shopband-karten');
  if (!box) { return; }
  var zusatz = document.getElementById('shopband-ab');
  function euro(n) { return n.toFixed(2).replace('.', ',') + ' €'; }
  function titel(p) {
    var t = String(p.name || '').split('|')[0].trim();
    return t || [p.typ, p.farbe].filter(Boolean).join(' ') || p.nr;
  }
  function farbe(hex) { return /^#[0-9a-f]{3,8}$/i.test(hex || '') ? hex : '#c9ccd6'; }
  // Virtuelles Regal auf der Startseite: Farben der lieferbaren Rollen
  function regalFuellen(lager) {
    var regal = document.getElementById('regal');
    if (!regal) { return; }
    var spulen = regal.querySelectorAll('.sp'), benutzt = {}, farben = [];
    lager.slice().sort(function (a, b) { return (parseInt(b.bestand, 10) || 0) - (parseInt(a.bestand, 10) || 0); }).forEach(function (p) {
      var f = /^#[0-9a-f]{3,8}$/i.test(p.farbwert || '') ? p.farbwert.toLowerCase() : '';
      if (f && !benutzt[f] && farben.length < spulen.length) { benutzt[f] = 1; farben.push(f); }
    });
    // helle und dunkle Farben abwechselnd verteilen, damit das Regal ausgewogen wirkt
    for (var i = 0; i < farben.length; i++) { spulen[i].style.setProperty('--f', farben[i]); }
    regal.setAttribute('aria-label', 'Virtuelles Filament-Regal mit Spulen aus dem aktuellen Sortiment');
  }
  fetch('/api/filament-bestand.php?liste', { headers: { Accept: 'application/json' } })
    .then(function (r) { if (!r.ok) { throw new Error('HTTP'); } return r.json(); })
    .then(function (d) {
      if (!d || d.ok !== true || !Array.isArray(d.filamente)) { throw new Error('Format'); }
      var lager = d.filamente.filter(function (p) { return p && p.nr && (parseInt(p.bestand, 10) || 0) > 0 && Number(p.preis) > 0; });
      if (!lager.length) { return; }
      regalFuellen(lager);
      var min = Math.min.apply(null, lager.map(function (p) { return Number(p.preis); }));
      if (zusatz) { zusatz.textContent = ' · ab ' + euro(min) + ' je Rolle'; }
      // verschiedene Typen mischen, Artikel mit Foto zuerst
      var gesehen = {}, wahl = [];
      lager.sort(function (a, b) { return (b.bild ? 1 : 0) - (a.bild ? 1 : 0); });
      lager.forEach(function (p) { var k = p.typ || ''; if (wahl.length < 4 && !gesehen[k + (p.farbe || '')]) { gesehen[k + (p.farbe || '')] = 1; wahl.push(p); } });
      wahl.forEach(function (p) {
        var a = document.createElement('a'); a.className = 'sb-karte'; a.href = 'filament/bestellen/index.html';
        var bild = document.createElement('span'); bild.className = 'sb-bild';
        if (p.bild) {
          var im = document.createElement('img'); im.src = p.bild; im.alt = ''; im.width = 240; im.height = 240; im.loading = 'lazy';
          im.addEventListener('error', function () { im.remove(); bild.style.setProperty('--f', farbe(p.farbwert)); bild.classList.add('spule'); });
          bild.appendChild(im);
        } else { bild.style.setProperty('--f', farbe(p.farbwert)); bild.classList.add('spule'); }
        var n = document.createElement('span'); n.className = 'sb-name'; n.textContent = titel(p);
        var pr = document.createElement('span'); pr.className = 'sb-preis'; pr.textContent = euro(Number(p.preis));
        a.appendChild(bild); a.appendChild(n); a.appendChild(pr);
        box.insertBefore(a, box.lastElementChild);
      });
      box.closest('.shopband').classList.add('bereit');
    })
    .catch(function () {});
})();
