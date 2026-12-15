// 3D-Schriftzug-Konfigurator: dreht einen extrudierten Schriftzug (Einzelbuchstaben) in einer 3D-Vorschau und übergibt den Entwurf ans Kontaktformular.
(function () {
  'use strict';
  var SCHRIFTEN = [
    { id: 'anton', name: 'Anton', fam: '"SZ Anton"', gew: 400 },
    { id: 'archivo', name: 'Archivo Black', fam: '"SZ Archivo Black"', gew: 400 },
    { id: 'montserrat', name: 'Montserrat', fam: '"SZ Montserrat Black"', gew: 400 },
    { id: 'roboto', name: 'Roboto', fam: '"SZ Roboto Black"', gew: 400 },
    { id: 'fira', name: 'Fira Sans', fam: '"SZ Fira Black"', gew: 400 },
    { id: 'bitter', name: 'Bitter (Serife)', fam: '"SZ Bitter Black"', gew: 400 },
    { id: 'crimson', name: 'Crimson (Serife)', fam: '"SZ Crimson Bold"', gew: 400 },
    { id: 'comic', name: 'Comic Relief', fam: '"SZ Comic Bold"', gew: 400 }
  ];
  var STANDARDFARBEN = [
    ['Schwarz', '#1f2126'], ['Weiß', '#f2f2ee'], ['Grau', '#8d939c'], ['Rot', '#d93a2e'], ['Orange', '#f0801c'],
    ['Gelb', '#f2c431'], ['Grün', '#2f9e5b'], ['Hellblau', '#5fb4e0'], ['Blau', '#2f70d2'], ['Dunkelblau', '#1e3f90'], ['Violett', '#7d4fc4'], ['Pink', '#e0589a']
  ];
  var el = function (id) { return document.getElementById(id); };
  var canvas = el('sz-canvas'); if (!canvas) { return; }
  var ctx = canvas.getContext('2d');
  var eingabe = el('sz-text'), hoehe = el('sz-hoehe'), dicke = el('sz-dicke'), material = el('sz-material'), menge = el('sz-menge');
  var hoeheOut = el('sz-hoehe-out'), dickeOut = el('sz-dicke-out');
  var schriftBox = el('sz-schriften'), farbBox = el('sz-farben'), farbName = el('sz-farbname'), masseBox = el('sz-masse'), anfrage = el('sz-anfrage');
  var reduziert = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var zustand = { schrift: SCHRIFTEN[0], farbe: STANDARDFARBEN[7], farben: STANDARDFARBEN.slice() };
  var ansicht = { yaw: 0.45, pitch: 0.2, auto: !reduziert, t: 0 };
  var geladen = {};

  function hex(c) { var n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  function schriftString(px) { return zustand.schrift.gew + ' ' + px + 'px ' + zustand.schrift.fam + ', sans-serif'; }

  function text() { return (eingabe.value || '').replace(/\s+/g, ' ').trim() || ' '; }

  // Maße: Buchstabenhöhe = Höhe der Versalien (H) in cm
  function messen() {
    var m = document.createElement('canvas').getContext('2d');
    m.font = schriftString(200);
    var h = m.measureText('H');
    var cap = h.actualBoundingBoxAscent || 140;
    var breite = m.measureText(text()).width;
    return { cap: cap, breite: breite, f: 200 };
  }
  function masse() {
    var m = messen(), cm = +hoehe.value;
    return { breiteCm: m.breite * cm / m.cap, hoeheCm: cm, dickeMm: +dicke.value };
  }
  function zahl(v, n) { return v.toFixed(n).replace('.', ','); }

  function zeigeMasse() {
    var m = masse();
    hoeheOut.textContent = zahl(m.hoeheCm, 0) + ' cm';
    dickeOut.textContent = zahl(m.dickeMm, 0) + ' mm';
    masseBox.innerHTML = '<span>Gesamtbreite ca. <b>' + zahl(m.breiteCm, 1) + ' cm</b></span><span>Höhe <b>' + zahl(m.hoeheCm, 0) + ' cm</b></span><span>Dicke <b>' + zahl(m.dickeMm, 0) + ' mm</b></span>';
    anfrage.href = anfrageLink(m);
  }

  var DATEI = { anton: 'anton', archivo: 'archivo-black', montserrat: 'montserrat-black', roboto: 'roboto-black', fira: 'fira-black', bitter: 'bitter-black', crimson: 'crimson-bold', comic: 'comic-bold' };
  var stlText = function (t) { return (t || 'Schriftzug').replace(/[^A-Za-z0-9ÄÖÜäöüß]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'Schriftzug'; };
  // STL erzeugen und für das Kontaktformular zwischenspeichern, dann weiter zur Anfrage
  anfrage.addEventListener('click', function (e) {
    if (!window.SZ_STL || !window.fetch) { return; }
    e.preventDefault();
    var ziel = anfrage.href, m = masse(), t = text();
    try { sessionStorage.removeItem('sz-stl'); } catch (x) { /* ignorieren */ }
    anfrage.classList.add('laeuft');
    fetch('fonts/' + DATEI[zustand.schrift.id] + '.json').then(function (r) { return r.json(); }).then(function (font) {
      var netz = window.SZ_STL.erzeugeNetz(font, t, m.hoeheCm * 10, m.dickeMm);
      var bytes = new Uint8Array(window.SZ_STL.binaerSTL(netz.dreiecke)), bin = '';
      for (var i = 0; i < bytes.length; i += 8192) { bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); }
      sessionStorage.setItem('sz-stl', JSON.stringify({ name: 'Schriftzug_' + stlText(t) + '_' + zahl(m.hoeheCm, 0) + 'cm.stl', daten: btoa(bin) }));
    }).catch(function () { /* ohne STL weiter */ }).then(function () { location.href = ziel; });
  });

  function anfrageLink(m) {
    var p = new URLSearchParams({
      schriftzug: '1', text: text(), schrift: zustand.schrift.name, hoehe: zahl(m.hoeheCm, 0), dicke: zahl(m.dickeMm, 0),
      breite: zahl(m.breiteCm, 1), material: material.value, farbe: zustand.farbe[0], menge: menge.value || '1'
    });
    return '../kontakt/index.html?' + p.toString();
  }

  function groesse() {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(320, Math.round(r.width * dpr)), h = Math.round(w * 10 / 16);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  function zeichne() {
    groesse();
    var W = canvas.width, H = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Bühne
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#454c57'); g.addColorStop(1, '#262b33');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Druckbett-Raster
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
    var step = Math.round(W / 24);
    for (var x = 0; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (var y = 0; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }

    var t = text(), m = messen();
    var dMm = +dicke.value, cm = +hoehe.value;
    var tiefe = dMm / 10 / cm * m.cap;             // Tiefe in Schrift-Pixeln (bei f = 200)
    var s = Math.min((W * 0.84) / (m.breite + tiefe * 0.6), (H * 0.46) / m.cap);
    var cy = ansicht.pitch, cyaw = Math.cos(ansicht.yaw), syaw = Math.sin(ansicht.yaw), cp = Math.cos(cy), sp = Math.sin(cy);
    var ox = W / 2 - (m.breite * s * cyaw) / 2, oy = H * 0.56 + (m.cap * s * cp) / 2;
    var n = Math.max(6, Math.min(70, Math.round(tiefe * s / 1.4)));
    var basis = hex(zustand.farbe[1]);

    // Schatten
    var sw = m.breite * s * Math.max(.35, Math.abs(cyaw)) + tiefe * s * Math.abs(syaw), sr = sw * .62;
    ctx.save(); ctx.translate(W / 2, oy + H * 0.05); ctx.scale(1, .2);
    var sg = ctx.createRadialGradient(0, 0, 2, 0, 0, sr);
    sg.addColorStop(0, 'rgba(0,0,0,.6)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, sr, 0, 7); ctx.fill(); ctx.restore();

    ctx.font = schriftString(m.f);
    ctx.textBaseline = 'alphabetic';
    // Seitenflächen: von hinten nach vorn
    for (var i = n; i >= 1; i--) {
      var z = -tiefe * s * (i / n);
      ctx.setTransform(s * cyaw, 0, 0, s * cp, ox + z * syaw, oy + z * sp);
      ctx.fillStyle = mix([46, 50, 58], basis, .5 + .22 * (1 - i / n));
      ctx.fillText(t, 0, 0);
    }
    // Vorderseite
    ctx.setTransform(s * cyaw, 0, 0, s * cp, ox, oy);
    var fg = ctx.createLinearGradient(0, -m.cap, 0, 0);
    fg.addColorStop(0, mix(basis, [255, 255, 255], .22)); fg.addColorStop(1, mix(basis, [0, 0, 0], .04));
    ctx.fillStyle = fg; ctx.fillText(t, 0, 0);
    ctx.lineWidth = 2.2 / s; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineJoin = 'round'; ctx.strokeText(t, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function schleife(ts) {
    if (ansicht.auto) { ansicht.t = ts / 1000; ansicht.yaw = Math.sin(ansicht.t * 0.7) * 0.75; ansicht.pitch = 0.2 + Math.sin(ansicht.t * 0.5) * 0.05; }
    zeichne();
    if (ansicht.auto) { requestAnimationFrame(schleife); }
  }
  function neu() { if (ansicht.auto) { return; } requestAnimationFrame(zeichne); }

  // Schriften und Farben aufbauen
  SCHRIFTEN.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = s.name; b.style.fontFamily = s.fam + ', sans-serif'; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    b.addEventListener('click', function () {
      zustand.schrift = s;
      [].forEach.call(schriftBox.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
      laden(s).then(function () { zeigeMasse(); neu(); });
    });
    schriftBox.appendChild(b);
  });
  function farbenZeichnen() {
    farbBox.innerHTML = '';
    zustand.farben.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button'; b.style.background = f[1]; b.title = f[0]; b.setAttribute('aria-label', f[0]);
      b.setAttribute('aria-pressed', f[1] === zustand.farbe[1] && f[0] === zustand.farbe[0] ? 'true' : 'false');
      b.addEventListener('click', function () {
        zustand.farbe = f; farbName.textContent = f[0];
        [].forEach.call(farbBox.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
        zeigeMasse(); neu();
      });
      farbBox.appendChild(b);
    });
    farbName.textContent = zustand.farbe[0];
  }
  function laden(s) {
    if (geladen[s.id]) { return geladen[s.id]; }
    var p = document.fonts && document.fonts.load ? document.fonts.load(s.gew + ' 100px ' + s.fam, 'ÄÖÜäöüßAaBbHh').catch(function () {}) : Promise.resolve();
    geladen[s.id] = p; return p;
  }

  // Filament-Farben live aus dem Sortiment (wie im Shop), sonst Standardfarben
  function sortiment() {
    fetch('../api/filament-bestand.php', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok || !d.filamente) { return; }
      var gesehen = {}, liste = [];
      d.filamente.forEach(function (f) {
        if (!f.farbwert || !/^#[0-9a-f]{6}$/i.test(f.farbwert) || +f.bestand <= 0) { return; }
        var k = f.farbwert.toLowerCase(); if (gesehen[k]) { return; }
        gesehen[k] = 1; liste.push([(f.farbe || f.name || 'Farbe').replace(/^EcoPLA\s+Filament\s*/i, ''), k]);
      });
      if (liste.length < 3) { return; }
      zustand.farben = liste.slice(0, 40);
      zustand.farbe = zustand.farben.filter(function (f) { var c = hex(f[1]); return (c[0] + c[1] + c[2]) / 3 > 90; })[0] || zustand.farben[0]; farbenZeichnen(); zeigeMasse(); neu();
    }).catch(function () {});
  }

  // Bedienung
  [eingabe, hoehe, dicke].forEach(function (f) { f.addEventListener('input', function () { zeigeMasse(); neu(); }); });
  [material, menge].forEach(function (f) { f.addEventListener('input', zeigeMasse); });
  var zieht = false, x0 = 0, y0 = 0, yaw0 = 0, pitch0 = 0;
  canvas.addEventListener('pointerdown', function (e) {
    zieht = true; x0 = e.clientX; y0 = e.clientY; yaw0 = ansicht.yaw; pitch0 = ansicht.pitch; ansicht.auto = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!zieht) { return; }
    ansicht.yaw = Math.max(-1.15, Math.min(1.15, yaw0 + (e.clientX - x0) / 160));
    if (e.pointerType === 'mouse') { ansicht.pitch = Math.max(-.45, Math.min(.6, pitch0 + (e.clientY - y0) / 220)); }
    requestAnimationFrame(zeichne);
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { zieht = false; }); });
  window.addEventListener('resize', neu);

  farbenZeichnen();
  laden(zustand.schrift).then(function () {
    zeigeMasse();
    if (ansicht.auto) { requestAnimationFrame(schleife); } else { ansicht.yaw = 0.45; zeichne(); }
  });
  sortiment();
})();
