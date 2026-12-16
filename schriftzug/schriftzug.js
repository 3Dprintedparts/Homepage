// 3D-Schriftzug-Konfigurator: dreht einen extrudierten Schriftzug (Einzelbuchstaben) in einer 3D-Vorschau und übergibt den Entwurf ans Kontaktformular.
(function () {
  'use strict';
  var SCHRIFTEN = [
    { id: 'anton', name: 'Anton', datei: 'anton', fam: '"SZ Anton"', gew: 400, gruppe: 'Kräftig & schmal' },
    { id: 'bebas', name: 'Bebas Neue', datei: 'bebas', fam: '"SZ Bebas Neue"', gew: 400, gruppe: 'Kräftig & schmal' },
    { id: 'oswald', name: 'Oswald', datei: 'oswald', fam: '"SZ Oswald"', gew: 400, gruppe: 'Kräftig & schmal' },
    { id: 'staatliches', name: 'Staatliches', datei: 'staatliches', fam: '"SZ Staatliches"', gew: 400, gruppe: 'Kräftig & schmal' },
    { id: 'archivo', name: 'Archivo Black', datei: 'archivo-black', fam: '"SZ Archivo Black"', gew: 400, gruppe: 'Modern' },
    { id: 'montserrat', name: 'Montserrat', datei: 'montserrat-black', fam: '"SZ Montserrat Black"', gew: 400, gruppe: 'Modern' },
    { id: 'roboto', name: 'Roboto', datei: 'roboto-black', fam: '"SZ Roboto Black"', gew: 400, gruppe: 'Modern' },
    { id: 'fira', name: 'Fira Sans', datei: 'fira-black', fam: '"SZ Fira Black"', gew: 400, gruppe: 'Modern' },
    { id: 'poppins', name: 'Poppins', datei: 'poppins', fam: '"SZ Poppins"', gew: 400, gruppe: 'Modern' },
    { id: 'nunito', name: 'Nunito', datei: 'nunito', fam: '"SZ Nunito"', gew: 400, gruppe: 'Modern' },
    { id: 'raleway', name: 'Raleway', datei: 'raleway', fam: '"SZ Raleway"', gew: 400, gruppe: 'Modern' },
    { id: 'lato', name: 'Lato', datei: 'lato', fam: '"SZ Lato"', gew: 400, gruppe: 'Modern' },
    { id: 'rubik', name: 'Rubik', datei: 'rubik', fam: '"SZ Rubik"', gew: 400, gruppe: 'Modern' },
    { id: 'josefin', name: 'Josefin Sans', datei: 'josefin', fam: '"SZ Josefin Sans"', gew: 400, gruppe: 'Modern' },
    { id: 'bitter', name: 'Bitter', datei: 'bitter-black', fam: '"SZ Bitter Black"', gew: 400, gruppe: 'Serifen' },
    { id: 'crimson', name: 'Crimson', datei: 'crimson-bold', fam: '"SZ Crimson Bold"', gew: 400, gruppe: 'Serifen' },
    { id: 'ultra', name: 'Ultra', datei: 'ultra', fam: '"SZ Ultra"', gew: 400, gruppe: 'Serifen' },
    { id: 'playfair', name: 'Playfair Display', datei: 'playfair', fam: '"SZ Playfair Display"', gew: 400, gruppe: 'Serifen' },
    { id: 'abril', name: 'Abril Fatface', datei: 'abril', fam: '"SZ Abril Fatface"', gew: 400, gruppe: 'Serifen' },
    { id: 'alfaslab', name: 'Alfa Slab One', datei: 'alfaslab', fam: '"SZ Alfa Slab One"', gew: 400, gruppe: 'Serifen' },
    { id: 'merriweather', name: 'Merriweather', datei: 'merriweather', fam: '"SZ Merriweather"', gew: 400, gruppe: 'Serifen' },
    { id: 'cinzel', name: 'Cinzel', datei: 'cinzel', fam: '"SZ Cinzel"', gew: 400, gruppe: 'Serifen' },
    { id: 'comic', name: 'Comic Relief', datei: 'comic-bold', fam: '"SZ Comic Bold"', gew: 400, gruppe: 'Rund & verspielt' },
    { id: 'fredoka', name: 'Fredoka', datei: 'fredoka', fam: '"SZ Fredoka"', gew: 400, gruppe: 'Rund & verspielt' },
    { id: 'lilita', name: 'Lilita One', datei: 'lilita', fam: '"SZ Lilita One"', gew: 400, gruppe: 'Rund & verspielt' },
    { id: 'chewy', name: 'Chewy', datei: 'chewy', fam: '"SZ Chewy"', gew: 400, gruppe: 'Rund & verspielt' },
    { id: 'bungee', name: 'Bungee', datei: 'bungee', fam: '"SZ Bungee"', gew: 400, gruppe: 'Auffällig' },
    { id: 'luckiest', name: 'Luckiest Guy', datei: 'luckiest', fam: '"SZ Luckiest Guy"', gew: 400, gruppe: 'Auffällig' },
    { id: 'bangers', name: 'Bangers', datei: 'bangers', fam: '"SZ Bangers"', gew: 400, gruppe: 'Auffällig' },
    { id: 'paytone', name: 'Paytone One', datei: 'paytone', fam: '"SZ Paytone One"', gew: 400, gruppe: 'Auffällig' },
    { id: 'blackops', name: 'Black Ops One', datei: 'blackops', fam: '"SZ Black Ops One"', gew: 400, gruppe: 'Auffällig' },
    { id: 'orbitron', name: 'Orbitron', datei: 'orbitron', fam: '"SZ Orbitron"', gew: 400, gruppe: 'Retro & Technik' },
    { id: 'pressstart', name: 'Press Start 2P', datei: 'pressstart', fam: '"SZ Press Start 2P"', gew: 400, gruppe: 'Retro & Technik' },
    { id: 'fugaz', name: 'Fugaz One', datei: 'fugaz', fam: '"SZ Fugaz One"', gew: 400, gruppe: 'Retro & Technik' },
    { id: 'lobster', name: 'Lobster', datei: 'lobster', fam: '"SZ Lobster"', gew: 400, gruppe: 'Schreibschrift' },
    { id: 'pacifico', name: 'Pacifico', datei: 'pacifico', fam: '"SZ Pacifico"', gew: 400, gruppe: 'Schreibschrift' },
    { id: 'dancing', name: 'Dancing Script', datei: 'dancing', fam: '"SZ Dancing Script"', gew: 400, gruppe: 'Schreibschrift' },
    { id: 'satisfy', name: 'Satisfy', datei: 'satisfy', fam: '"SZ Satisfy"', gew: 400, gruppe: 'Schreibschrift' },
    { id: 'kaushan', name: 'Kaushan Script', datei: 'kaushan', fam: '"SZ Kaushan Script"', gew: 400, gruppe: 'Schreibschrift' },
    { id: 'caveat', name: 'Caveat', datei: 'caveat', fam: '"SZ Caveat"', gew: 400, gruppe: 'Handschrift' },
    { id: 'marker', name: 'Permanent Marker', datei: 'marker', fam: '"SZ Permanent Marker"', gew: 400, gruppe: 'Handschrift' },
    { id: 'amatic', name: 'Amatic SC', datei: 'amatic', fam: '"SZ Amatic SC"', gew: 400, gruppe: 'Handschrift' }
  ];
  var STANDARDFARBEN = [
    ['Schwarz', '#1f2126'], ['Weiß', '#f2f2ee'], ['Grau', '#8d939c'], ['Rot', '#d93a2e'], ['Orange', '#f0801c'],
    ['Gelb', '#f2c431'], ['Grün', '#2f9e5b'], ['Hellblau', '#5fb4e0'], ['Blau', '#2f70d2'], ['Dunkelblau', '#1e3f90'], ['Violett', '#7d4fc4'], ['Pink', '#e0589a']
  ];
  var el = function (id) { return document.getElementById(id); };
  var canvas = el('sz-canvas'); if (!canvas) { return; }
  var gl = null, ctx = null;
  try { gl = canvas.getContext('webgl', { antialias: true, alpha: false }) || canvas.getContext('experimental-webgl', { antialias: true, alpha: false }); } catch (x) { gl = null; }
  if (!gl) { ctx = canvas.getContext('2d'); }
  var eingabe = el('sz-text'), hoehe = el('sz-hoehe'), dicke = el('sz-dicke'), material = el('sz-material'), menge = el('sz-menge');
  var hoeheOut = el('sz-hoehe-out'), dickeOut = el('sz-dicke-out'), befHinweis = el('sz-bef-hinweis');
  function schrauben() { var r = document.querySelector('input[name=sz-bef]:checked'); return !!r && r.value === 'Schrauben'; }
  var schriftBox = el('sz-schriften'), farbBox = el('sz-farben'), farbName = el('sz-farbname'), masseBox = el('sz-masse'), anfrage = el('sz-anfrage');
  var reduziert = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var zustand = { schrift: SCHRIFTEN[0], farbe: STANDARDFARBEN[7], farben: STANDARDFARBEN.slice(), einzel: false, ef: [], sel: 0 };
  var ansicht = { yaw: 0.45, pitch: 0.2, auto: !reduziert, t: 0, zoom: 1, hg: 'auto' };
  var geladen = {};

  function hex(c) { var n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  function schriftString(px) { return zustand.schrift.gew + ' ' + px + 'px ' + zustand.schrift.fam + ', sans-serif'; }

  // Farbe je Buchstabe (Index im Text); ohne Einzelfärbung überall die Grundfarbe
  function buchFarbe(i) { return zustand.einzel && zustand.ef[i] ? zustand.ef[i] : zustand.farbe; }
  function aktFarbe() { return zustand.einzel ? buchFarbe(zustand.sel) : zustand.farbe; }
  function helligkeit() {
    var t = (eingabe.value || '').replace(/\s+/g, ' ').trim(), s = 0, n = 0;
    for (var i = 0; i < t.length; i++) { if (t[i] !== ' ') { var c = hex(buchFarbe(i)[1]); s += (c[0] + c[1] + c[2]) / 3; n++; } }
    return n ? s / n : 0;
  }
  function farbenListe() { var t = (eingabe.value || '').replace(/\s+/g, ' ').trim(), r = []; for (var i = 0; i < t.length; i++) { r.push(buchFarbe(i)[1]); } return r; }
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
  var fontDaten = {};
  function fontJson(sch) {
    if (!fontDaten[sch.id]) {
      fontDaten[sch.id] = { p: fetch('fonts/' + sch.datei + '.json').then(function (r) { return r.json(); }).then(function (j) { fontDaten[sch.id].j = j; return j; }) };
    }
    return fontDaten[sch.id].p;
  }
  function masse() {
    var cm = +hoehe.value, fd = fontDaten[zustand.schrift.id], t = text();
    if (fd && fd.j) {
      var x = 0; for (var i = 0; i < t.length; i++) { var g = fd.j.g[t[i]] || fd.j.g[' ']; x += g ? g[0] : fd.j.upm * 0.3; }
      return { breiteCm: x * cm / fd.j.cap, hoeheCm: cm, dickeMm: +dicke.value };
    }
    var m = messen();
    return { breiteCm: m.breite * cm / m.cap, hoeheCm: cm, dickeMm: +dicke.value };
  }
  function zahl(v, n) { return v.toFixed(n).replace('.', ','); }

  function zeigeMasse() {
    var m = masse();
    hoeheOut.textContent = zahl(m.hoeheCm, 0) + ' cm';
    dickeOut.textContent = zahl(m.dickeMm, 0) + ' mm';
    masseBox.innerHTML = '<span>Gesamtbreite ca. <b>' + zahl(m.breiteCm, 1) + ' cm</b></span><span>Höhe <b>' + zahl(m.hoeheCm, 0) + ' cm</b></span><span>Dicke <b>' + zahl(m.dickeMm, 0) + ' mm</b></span>';
    anfrage.href = anfrageLink(m);
    beispielePlanen();
  }

  var stlText = function (t) { return (t || 'Schriftzug').replace(/[^A-Za-z0-9ÄÖÜäöüß]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'Schriftzug'; };
  // STL erzeugen und für das Kontaktformular zwischenspeichern, dann weiter zur Anfrage
  anfrage.addEventListener('click', function (e) {
    if (!window.SZ_STL || !window.fetch) { return; }
    e.preventDefault();
    var ziel = anfrage.href, m = masse(), t = text();
    try { sessionStorage.removeItem('sz-stl'); } catch (x) { /* ignorieren */ }
    anfrage.classList.add('laeuft');
    fontJson(zustand.schrift).then(function (font) {
      var sraub = schrauben(), netz = window.SZ_STL.erzeugeNetz(font, t, m.hoeheCm * 10, m.dickeMm, { aufnahme: sraub });
      if (sraub && netz.ohneAufnahme.length) { var u = new URL(ziel, location.href); u.searchParams.set('ohneauf', netz.ohneAufnahme.filter(function (c, i, a) { return a.indexOf(c) === i; }).join('')); ziel = u.href; }
      var bytes = new Uint8Array(window.SZ_STL.binaerSTL(netz.dreiecke)), bin = '';
      for (var i = 0; i < bytes.length; i += 8192) { bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); }
      sessionStorage.setItem('sz-stl', JSON.stringify({ name: 'Schriftzug_' + stlText(t) + '_' + zahl(m.hoeheCm, 0) + 'cm' + (sraub ? '_Schrauben' : '') + '.stl', daten: btoa(bin) }));
    }).catch(function () { /* ohne STL weiter */ }).then(function () { location.href = ziel; });
  });

  function anfrageLink(m) {
    var p = new URLSearchParams({
      schriftzug: '1', text: text(), schrift: zustand.schrift.name, hoehe: zahl(m.hoeheCm, 0), dicke: zahl(m.dickeMm, 0),
      breite: zahl(m.breiteCm, 1), material: material.value, farbe: zustand.farbe[0], menge: menge.value || '1',
      befestigung: schrauben() ? 'Schrauben' : 'Klebepunkte'
    });
    if (zustand.einzel && zustand.ef.some(Boolean)) {
      var tt = text(), lst = [];
      for (var bi = 0; bi < tt.length; bi++) { if (tt[bi] !== ' ') { lst.push(tt[bi] + ' = ' + buchFarbe(bi)[0]); } }
      p.set('bf', lst.join(', '));
    }
    if (schrauben() && netz && netz.ohne && netz.ohne.length) { p.set('ohneauf', netz.ohne.filter(function (c, i, a) { return a.indexOf(c) === i; }).join('')); }
    return '../kontakt/index.html?' + p.toString();
  }

  function groesse() {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(320, Math.round(r.width * dpr)), h = Math.max(240, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  function zeichne2d() {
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

  // ---------- Echte 3D-Darstellung (WebGL) mit dem gleichen Netz wie die STL-Datei ----------
  var M4 = {
    persp: function (fov, a, n, f) { var t = 1 / Math.tan(fov / 2), r = 1 / (n - f); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (n + f) * r, -1, 0, 0, 2 * n * f * r, 0]; },
    blick: function (e, c, u) {
      var z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(z[0], z[1], z[2]); z = [z[0] / l, z[1] / l, z[2] / l];
      var x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; l = Math.hypot(x[0], x[1], x[2]); x = [x[0] / l, x[1] / l, x[2] / l];
      var y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
    },
    mal: function (a, b) { var o = new Array(16); for (var c = 0; c < 4; c++) { for (var r = 0; r < 4; r++) { o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; } } return o; }
  };
  var G = null, netz = null;

  function shader(typ, quelle) {
    var sh = gl.createShader(typ); gl.shaderSource(sh, quelle); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(sh)); }
    return sh;
  }
  function programm(vs, fs) {
    var pr = gl.createProgram(); gl.attachShader(pr, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { throw new Error(gl.getProgramInfoLog(pr)); }
    return pr;
  }
  function glStart() {
    var vsL = 'attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP;uniform vec3 uS;uniform vec3 uC;varying vec3 vN;varying vec3 vW;' +
      'void main(){vec3 w=(aP-uC)*uS;vW=w;vN=aN;gl_Position=uVP*vec4(w,1.0);}';
    var fsL = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec3 uCol;uniform vec3 uCam;varying vec3 vN;varying vec3 vW;' +
      'void main(){vec3 N=normalize(vN);if(!gl_FrontFacing){N=-N;}vec3 V=normalize(uCam-vW);' +
      'vec3 L1=normalize(vec3(.45,.85,.55));vec3 L2=normalize(vec3(-.8,.25,.45));vec3 L3=normalize(vec3(.2,.3,-.9));' +
      'float hemi=.5+.5*N.y;vec3 amb=mix(vec3(.26,.27,.3),vec3(.6,.63,.68),hemi);' +
      'float d1=max(dot(N,L1),0.);float d2=max(dot(N,L2),0.);float d3=max(dot(N,L3),0.);' +
      'vec3 lit=amb+vec3(.95,.93,.9)*d1*.78+vec3(.5,.58,.75)*d2*.38+vec3(.4)*d3*.25;' +
      'vec3 c=uCol*lit;' +
      'vec3 H=normalize(L1+V);float sp=pow(max(dot(N,H),0.),48.)*.38;float fr=pow(1.-max(dot(N,V),0.),3.)*.14;' +
      'c+=vec3(sp)+vec3(.55,.62,.75)*fr;gl_FragColor=vec4(pow(min(c*.9,vec3(1.)),vec3(1./2.2)),1.);}';
    var vsB = 'attribute vec2 aP;uniform mat4 uVP;uniform float uR;varying vec2 vP;void main(){vP=aP*uR;gl_Position=uVP*vec4(vP.x,0.,vP.y,1.);}';
    var fsB = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 vP;uniform vec2 uHalf;uniform float uSoft;uniform float uStep;uniform float uR;uniform vec3 uBg;uniform vec3 uCam;' +
      'uniform vec3 uBase;uniform float uLn;uniform float uSh;void main(){vec3 base=uBase;' +
      'vec2 g=abs(fract(vP/uStep-.5)-.5)*uStep;float w=uStep*.012+length(uCam-vec3(vP.x,0.,vP.y))*.0006;float line=1.-smoothstep(w*.5,w,min(g.x,g.y));' +
      'base+=vec3(uLn)*line;' +
      'vec2 q=abs(vP-vec2(0.,uSoft*.15))-uHalf;float dd=length(max(q,0.));float sh=1.-smoothstep(0.,uSoft,dd);base*=1.-uSh*sh*sh;' +
      'float far=smoothstep(uR*.18,uR*.98,length(vP));gl_FragColor=vec4(mix(base,uBg,far),1.);}';
    var pl = programm(vsL, fsL), pb = programm(vsB, fsB);
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
    G = { pl: pl, pb: pb, quad: quad, buf: gl.createBuffer(),
      ul: { vp: gl.getUniformLocation(pl, 'uVP'), s: gl.getUniformLocation(pl, 'uS'), c: gl.getUniformLocation(pl, 'uC'), col: gl.getUniformLocation(pl, 'uCol'), cam: gl.getUniformLocation(pl, 'uCam') },
      ub: { vp: gl.getUniformLocation(pb, 'uVP'), r: gl.getUniformLocation(pb, 'uR'), half: gl.getUniformLocation(pb, 'uHalf'), soft: gl.getUniformLocation(pb, 'uSoft'), step: gl.getUniformLocation(pb, 'uStep'), bg: gl.getUniformLocation(pb, 'uBg'), base: gl.getUniformLocation(pb, 'uBase'), ln: gl.getUniformLocation(pb, 'uLn'), sh: gl.getUniformLocation(pb, 'uSh'), cam: gl.getUniformLocation(pb, 'uCam') } };
  }

  // Netz bei Text-/Schriftwechsel (Höhe 100 mm, Dicke 10 mm; später nur skaliert) mit geglätteten Seitenwänden
  function netzBauen(font, t, echt) {
    var r = echt ? window.SZ_STL.erzeugeNetz(font, t, echt.h, echt.d, { aufnahme: true }) : window.SZ_STL.erzeugeNetz(font, t, 100, 10), d = r.dreiecke, n = d.length / 9, fn = new Float32Array(n * 3), karte = {};
    function key(i) { return Math.round(d[i] * 400) + ',' + Math.round(d[i + 1] * 400) + ',' + Math.round(d[i + 2] * 400); }
    var keys = new Array(n * 3);
    for (var f = 0; f < n; f++) {
      var b = f * 9, ux = d[b + 3] - d[b], uy = d[b + 4] - d[b + 1], uz = d[b + 5] - d[b + 2], vx = d[b + 6] - d[b], vy = d[b + 7] - d[b + 1], vz = d[b + 8] - d[b + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      fn[f * 3] = nx / l; fn[f * 3 + 1] = ny / l; fn[f * 3 + 2] = nz / l;
      for (var k = 0; k < 3; k++) { var kk = key(b + k * 3); keys[f * 3 + k] = kk; (karte[kk] = karte[kk] || []).push(f); }
    }
    var out = new Float32Array(n * 3 * 6), minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (var f2 = 0; f2 < n; f2++) {
      for (var k2 = 0; k2 < 3; k2++) {
        var lst = karte[keys[f2 * 3 + k2]], sx = 0, sy = 0, sz = 0, ox = fn[f2 * 3], oy = fn[f2 * 3 + 1], oz = fn[f2 * 3 + 2];
        for (var q = 0; q < lst.length; q++) { var g = lst[q], dt = fn[g * 3] * ox + fn[g * 3 + 1] * oy + fn[g * 3 + 2] * oz; if (dt > 0.77) { sx += fn[g * 3]; sy += fn[g * 3 + 1]; sz += fn[g * 3 + 2]; } }
        var ln = Math.hypot(sx, sy, sz) || 1, o = (f2 * 3 + k2) * 6, px = d[f2 * 9 + k2 * 3], py = d[f2 * 9 + k2 * 3 + 1];
        out[o] = px; out[o + 1] = py; out[o + 2] = d[f2 * 9 + k2 * 3 + 2]; out[o + 3] = sx / ln; out[o + 4] = sy / ln; out[o + 5] = sz / ln;
        if (px < minx) { minx = px; } if (px > maxx) { maxx = px; } if (py < miny) { miny = py; } if (py > maxy) { maxy = py; }
      }
    }
    return { daten: out, anzahl: n * 3, minx: minx, maxx: maxx, miny: miny, maxy: maxy, echt: !!echt, ohne: r.ohneAufnahme || [], teile: r.teile || [] };
  }
  function netzPruefen() {
    var fd = fontDaten[zustand.schrift.id], t = text();
    if (!fd || !fd.j) { return false; }
    var echt = schrauben() ? { h: +hoehe.value * 10, d: +dicke.value } : null;
    var k = zustand.schrift.id + '|' + t + (echt ? '|' + echt.h + '|' + echt.d : '');
    if (!netz || netz.key !== k) {
      netz = netzBauen(fd.j, t, echt); netz.key = k; hinweisSetzen();
      gl.bindBuffer(gl.ARRAY_BUFFER, G.buf); gl.bufferData(gl.ARRAY_BUFFER, netz.daten, gl.STATIC_DRAW);
    }
    return true;
  }

  function hinweisSetzen() {
    if (!befHinweis) { return; }
    var txt = '';
    if (schrauben()) {
      if (netz && netz.ohne && netz.ohne.length) { txt = 'Bei den Buchstaben „' + netz.ohne.filter(function (c, i, a) { return a.indexOf(c) === i; }).join('“, „') + '“ ist in dieser Größe kein Platz für die Aufnahme. Wir sprechen die Befestigung dann mit Ihnen ab. Mit größeren Buchstaben passt sie meist.'; }
      else { txt = 'Die Schlüsselloch-Aufnahmen sind in der Vorschau auf der Rückseite zu sehen: einfach den Schriftzug um 180° drehen.'; }
    }
    befHinweis.textContent = txt; befHinweis.hidden = !txt;
    anfrage.href = anfrageLink(masse());
  }

  function zeichneGL() {
    groesse();
    var W = canvas.width, H = canvas.height;
    gl.viewport(0, 0, W, H);
    var hell = helligkeit() > 200, dunkelModus = ansicht.hg === 'auto' ? hell : ansicht.hg === 'dunkel';
    var bg = dunkelModus ? [.2, .23, .27] : [.93, .94, .955];
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!G) { glStart(); }
    if (!netzPruefen()) { return; }
    var hMm = +hoehe.value * 10, dMm = +dicke.value, sk = netz.echt ? 1 : hMm / 100, sz = netz.echt ? 1 : dMm / 10;
    var breite = (netz.maxx - netz.minx) * sk, hoch = (netz.maxy - netz.miny) * sk;
    var cx = (netz.minx + netz.maxx) / 2, cy = netz.miny, cz = 5;
    var fov = 0.55, asp = W / H, tn = Math.tan(fov / 2);
    var dist = Math.max((hoch * 0.5) / tn, (breite * 0.5) / (tn * asp)) * 1.0 + breite * 0.14 + dMm * 1.2 + 10;
    dist /= ansicht.zoom;
    var yaw = ansicht.yaw, pit = ansicht.pitch, tgt = [0, hoch * 0.38, 0];
    var eye = [tgt[0] + dist * Math.sin(yaw) * Math.cos(pit), tgt[1] + dist * Math.sin(pit), tgt[2] + dist * Math.cos(yaw) * Math.cos(pit)];
    var vp = M4.mal(M4.persp(fov, asp, dist * 0.05, dist * 12), M4.blick(eye, tgt, [0, 1, 0]));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);

    // Boden mit weichem Schatten und Raster
    var R = Math.max(breite, hoch) * 4 + 400;
    gl.useProgram(G.pb);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.quad);
    var aP = gl.getAttribLocation(G.pb, 'aP'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 8, 0);
    gl.uniformMatrix4fv(G.ub.vp, false, new Float32Array(vp)); gl.uniform1f(G.ub.r, R);
    gl.uniform2f(G.ub.half, breite / 2, dMm / 2); gl.uniform1f(G.ub.soft, Math.max(hoch * 0.28, 25));
    gl.uniform1f(G.ub.step, hMm >= 200 ? 100 : hMm >= 60 ? 50 : 20); gl.uniform3f(G.ub.bg, bg[0], bg[1], bg[2]);
    if (dunkelModus) { gl.uniform3f(G.ub.base, .24, .27, .32); gl.uniform1f(G.ub.ln, .05); gl.uniform1f(G.ub.sh, .62); } else { gl.uniform3f(G.ub.base, .9, .915, .935); gl.uniform1f(G.ub.ln, -.075); gl.uniform1f(G.ub.sh, .5); } gl.uniform3f(G.ub.cam, eye[0], eye[1], eye[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disableVertexAttribArray(aP);

    // Buchstaben
    var c = hex(zustand.farbe[1]);
    gl.useProgram(G.pl);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.buf);
    var aPos = gl.getAttribLocation(G.pl, 'aP'), aN = gl.getAttribLocation(G.pl, 'aN');
    gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
    gl.uniformMatrix4fv(G.ul.vp, false, new Float32Array(vp)); gl.uniform3f(G.ul.s, sk, sk, sz); gl.uniform3f(G.ul.c, cx, cy, cz);
    gl.uniform3f(G.ul.cam, eye[0], eye[1], eye[2]);
    function farbSetzen(c) { gl.uniform3f(G.ul.col, Math.pow(c[0] / 255, 2.2), Math.pow(c[1] / 255, 2.2), Math.pow(c[2] / 255, 2.2)); }
    if (zustand.einzel && netz.teile.length) {
      var von = 0;
      netz.teile.forEach(function (tl) { farbSetzen(hex(buchFarbe(tl.i)[1])); gl.drawArrays(gl.TRIANGLES, von * 3, (tl.ende - von) * 3); von = tl.ende; });
    } else { farbSetzen(c); gl.drawArrays(gl.TRIANGLES, 0, netz.anzahl); }
    gl.disableVertexAttribArray(aPos); gl.disableVertexAttribArray(aN);
  }
  function zeichne() { if (gl) { zeichneGL(); } else { zeichne2d(); } }

  function schleife(ts) {
    if (ansicht.auto) { ansicht.t = ts / 1000; ansicht.yaw = Math.sin(ansicht.t * 0.7) * 0.75; ansicht.pitch = 0.2 + Math.sin(ansicht.t * 0.5) * 0.05; }
    zeichne();
    if (ansicht.auto) { requestAnimationFrame(schleife); }
  }
  function neu() { if (ansicht.auto) { return; } requestAnimationFrame(zeichne); }

  // Schriften und Farben aufbauen
  function waehleSchrift(s) {
    zustand.schrift = s;
    knopfText.textContent = s.name; knopfText.style.fontFamily = s.fam + ', sans-serif';
    [].forEach.call(liste.querySelectorAll('[role=option]'), function (o) { o.setAttribute('aria-selected', o.getAttribute('data-id') === s.id ? 'true' : 'false'); });
    laden(s).then(function () { zeigeMasse(); neu(); });
  }
  var knopf = document.createElement('button'), knopfText = document.createElement('span'), liste = document.createElement('ul'), aktiv = -1;
  knopf.type = 'button'; knopf.className = 'sz-wahl-knopf'; knopf.setAttribute('aria-haspopup', 'listbox'); knopf.setAttribute('aria-expanded', 'false'); knopf.setAttribute('aria-labelledby', 'sz-schrift-l sz-wahl-text');
  knopfText.id = 'sz-wahl-text'; knopf.appendChild(knopfText); knopf.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>');
  liste.className = 'sz-wahl-liste'; liste.setAttribute('role', 'listbox'); liste.setAttribute('aria-labelledby', 'sz-schrift-l'); liste.tabIndex = -1; liste.hidden = true;
  var gruppe = '';
  SCHRIFTEN.forEach(function (s) {
    if (s.gruppe !== gruppe) { gruppe = s.gruppe; var h = document.createElement('li'); h.setAttribute('role', 'presentation'); h.className = 'sz-wahl-gruppe'; h.textContent = gruppe; liste.appendChild(h); }
    var o = document.createElement('li'); o.setAttribute('role', 'option'); o.setAttribute('data-id', s.id); o.setAttribute('aria-selected', 'false'); o.id = 'sz-opt-' + s.id;
    o.textContent = s.name; o.style.fontFamily = s.fam + ', sans-serif';
    o.addEventListener('click', function () { waehleSchrift(s); schliessen(true); });
    liste.appendChild(o);
  });
  schriftBox.appendChild(knopf); schriftBox.appendChild(liste);
  function optionen() { return [].slice.call(liste.querySelectorAll('[role=option]')); }
  function markiere(i) {
    var o = optionen(); if (!o.length) { return; }
    aktiv = Math.max(0, Math.min(o.length - 1, i));
    o.forEach(function (x, k) { x.classList.toggle('aktiv', k === aktiv); });
    liste.setAttribute('aria-activedescendant', o[aktiv].id); o[aktiv].scrollIntoView({ block: 'nearest' });
  }
  function oeffnen() {
    liste.hidden = false; knopf.setAttribute('aria-expanded', 'true');
    var o = optionen(), cur = 0; o.forEach(function (x, k) { if (x.getAttribute('data-id') === zustand.schrift.id) { cur = k; } });
    liste.focus(); markiere(cur);
  }
  function schliessen(fokus) { liste.hidden = true; knopf.setAttribute('aria-expanded', 'false'); if (fokus) { knopf.focus(); } }
  knopf.addEventListener('click', function () { if (liste.hidden) { oeffnen(); } else { schliessen(true); } });
  knopf.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); oeffnen(); } });
  liste.addEventListener('keydown', function (e) {
    var o = optionen();
    if (e.key === 'ArrowDown') { e.preventDefault(); markiere(aktiv + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); markiere(aktiv - 1); }
    else if (e.key === 'Home') { e.preventDefault(); markiere(0); }
    else if (e.key === 'End') { e.preventDefault(); markiere(o.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o[aktiv].click(); }
    else if (e.key === 'Escape' || e.key === 'Tab') { schliessen(e.key === 'Escape'); }
  });
  document.addEventListener('click', function (e) { if (!liste.hidden && !schriftBox.contains(e.target)) { schliessen(false); } });
  knopfText.textContent = zustand.schrift.name; knopfText.style.fontFamily = zustand.schrift.fam + ', sans-serif';
  liste.querySelector('[data-id="' + zustand.schrift.id + '"]').setAttribute('aria-selected', 'true');
  var einzelBox = el('sz-einzel-box'), chips = el('sz-buchstaben'), einzelPruef = el('sz-einzel');
  function chipsZeichnen() {
    if (!einzelBox) { return; }
    var t = (eingabe.value || '').replace(/\s+/g, ' ').trim();
    if (!t || t[zustand.sel] === ' ' || zustand.sel >= t.length) { zustand.sel = Math.max(0, t.search(/\S/)); }
    chips.innerHTML = '';
    for (var i = 0; i < t.length; i++) {
      if (t[i] === ' ') { var sp = document.createElement('span'); sp.style.width = '.6rem'; chips.appendChild(sp); continue; }
      (function (idx) {
        var f = buchFarbe(idx), c = hex(f[1]), b = document.createElement('button');
        b.type = 'button'; b.textContent = t[idx]; b.style.background = f[1]; b.style.color = (c[0] + c[1] + c[2]) / 3 > 150 ? '#111' : '#fff';
        b.title = f[0]; b.setAttribute('aria-label', 'Buchstabe ' + t[idx] + ', Farbe ' + f[0]); b.setAttribute('aria-pressed', idx === zustand.sel ? 'true' : 'false');
        b.addEventListener('click', function () { zustand.sel = idx; chipsZeichnen(); farbenZeichnen(); });
        chips.appendChild(b);
      })(i);
    }
    zeigeMasse(); neu();
  }
  if (einzelPruef) {
    einzelPruef.addEventListener('change', function () {
      zustand.einzel = einzelPruef.checked; einzelBox.hidden = !zustand.einzel;
      if (zustand.einzel) { chipsZeichnen(); }
      farbenZeichnen(); zeigeMasse(); neu();
    });
    el('sz-alle').addEventListener('click', function () { zustand.farbe = buchFarbe(zustand.sel); zustand.ef = []; chipsZeichnen(); farbenZeichnen(); });
    eingabe.addEventListener('input', function () { if (zustand.einzel) { chipsZeichnen(); } });
  }
  function farbenZeichnen() {
    farbBox.innerHTML = '';
    zustand.farben.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button'; b.style.background = f[1]; b.title = f[0]; b.setAttribute('aria-label', f[0]);
      var af = aktFarbe();
      b.setAttribute('aria-pressed', f[1] === af[1] && f[0] === af[0] ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (zustand.einzel) { zustand.ef[zustand.sel] = f; chipsZeichnen(); } else { zustand.farbe = f; }
        farbName.textContent = f[0];
        [].forEach.call(farbBox.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
        zeigeMasse(); neu();
      });
      farbBox.appendChild(b);
    });
    farbName.textContent = aktFarbe()[0];
  }
  function laden(s) {
    if (geladen[s.id]) { return geladen[s.id]; }
    var p = document.fonts && document.fonts.load ? document.fonts.load(s.gew + ' 100px ' + s.fam, 'ÄÖÜäöüßAaBbHh').catch(function () {}) : Promise.resolve();
    if (gl) { p = Promise.all([p, fontJson(s).catch(function () {})]); }
    geladen[s.id] = p; return p;
  }

  // Material und Farben live aus den verfügbaren Verkaufsfilamenten (wie im Shop), sonst Standardwerte
  var lager = [];
  function farbenFuerMaterial() {
    var typ = material.value, gesehen = {}, liste = [];
    lager.forEach(function (f) { if (f.typ === typ && !gesehen[f.hex + f.name]) { gesehen[f.hex + f.name] = 1; liste.push([f.name, f.hex]); } });
    if (!liste.length) { return; }
    var alt = zustand.farbe && zustand.farbe[1];
    zustand.farben = liste.slice(0, 60);
    zustand.farbe = zustand.farben.filter(function (f) { return f[1] === alt; })[0] ||
      zustand.farben.filter(function (f) { var c = hex(f[1]); return (c[0] + c[1] + c[2]) / 3 > 90; })[0] || zustand.farben[0];
    zustand.ef = zustand.ef.map(function (f) { return f && zustand.farben.some(function (g) { return g[1] === f[1]; }) ? f : null; });
    if (zustand.einzel) { chipsZeichnen(); }
    farbenZeichnen(); zeigeMasse(); neu();
  }
  function hexNorm(h) {
    h = String(h || '').trim(); if (!/^#[0-9a-f]{3,8}$/i.test(h)) { return ''; }
    if (h.length === 4 || h.length === 5) { h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; }
    return h.length >= 7 ? h.slice(0, 7).toLowerCase() : '';
  }
  function sortiment() {
    // gleiche Quelle und gleiche Auswahl wie der Filament-Shop: Artikel mit Bestand und Preis
    fetch('/api/filament-bestand.php?liste', { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) { throw new Error('HTTP'); } return r.json(); }).then(function (d) {
      if (!d || d.ok !== true || !Array.isArray(d.filamente)) { return; }
      d.filamente.forEach(function (f) {
        if (!f || !f.nr || (parseInt(f.bestand, 10) || 0) <= 0 || !(Number(f.preis) > 0)) { return; }
        var farbwert = hexNorm(f.farbwert), typ = String(f.typ || '').trim() || 'Filament';
        if (!farbwert) { return; }
        var roh = String(f.farbe || '').trim() || String(f.name || '').split('|')[0].trim();
        var name = roh.replace(/^(Eco)?(PLA|PETG|ABS|ASA|TPU)\+?\s*(Filament)?\s*/i, '').replace(/^Filament\s+/i, '').trim() || roh || 'Farbe';
        lager.push({ typ: typ, hex: farbwert, name: name });
      });
      var zaehl = {}; lager.forEach(function (f) { zaehl[f.typ] = (zaehl[f.typ] || 0) + 1; });
      var typen = Object.keys(zaehl).sort(function (a, b) { return zaehl[b] - zaehl[a] || a.localeCompare(b, 'de'); });
      if (!typen.length) { return; }
      material.innerHTML = '';
      typen.forEach(function (t) { var o = document.createElement('option'); o.textContent = t; material.appendChild(o); });
      farbenFuerMaterial(); zeigeMasse();
    }).catch(function () {});
  }

  // Bedienung
  [eingabe, hoehe, dicke].forEach(function (f) { f.addEventListener('input', function () { zeigeMasse(); neu(); }); });
  menge.addEventListener('input', zeigeMasse);
  [].forEach.call(document.querySelectorAll('input[name=sz-bef]'), function (r) {
    r.addEventListener('change', function () {
      dicke.min = schrauben() ? '8' : '3';
      if (schrauben() && +dicke.value < 8) { dicke.value = '8'; }
      zeigeMasse(); hinweisSetzen(); neu();
    });
  });
  material.addEventListener('input', function () { if (lager.length) { farbenFuerMaterial(); } zeigeMasse(); });
  var zieht = false, x0 = 0, y0 = 0, yaw0 = 0, pitch0 = 0, zeiger = {}, pinch0 = 0, zoom0 = 1;
  function zeigerAnzahl() { return Object.keys(zeiger).length; }
  function pinchAbstand() { var k = Object.keys(zeiger); return Math.hypot(zeiger[k[0]][0] - zeiger[k[1]][0], zeiger[k[0]][1] - zeiger[k[1]][1]) || 1; }
  function zoomSetzen(z) { ansicht.zoom = Math.max(0.35, Math.min(4, z)); ansicht.auto = false; requestAnimationFrame(zeichne); }
  canvas.addEventListener('pointerdown', function (e) {
    zeiger[e.pointerId] = [e.clientX, e.clientY];
    ansicht.auto = false;
    if (zeigerAnzahl() === 2) { zieht = false; pinch0 = pinchAbstand(); zoom0 = ansicht.zoom; }
    else { zieht = true; x0 = e.clientX; y0 = e.clientY; yaw0 = ansicht.yaw; pitch0 = ansicht.pitch; }
    try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (zeiger[e.pointerId]) { zeiger[e.pointerId] = [e.clientX, e.clientY]; }
    if (zeigerAnzahl() === 2) { if (gl) { zoomSetzen(zoom0 * pinchAbstand() / pinch0); } return; }
    if (!zieht) { return; }
    ansicht.yaw = gl ? yaw0 - (e.clientX - x0) / 140 : Math.max(-1.15, Math.min(1.15, yaw0 + (e.clientX - x0) / 160));
    if (e.pointerType === 'mouse') { ansicht.pitch = Math.max(-.2, Math.min(1.2, pitch0 + (e.clientY - y0) / 200)); }
    requestAnimationFrame(zeichne);
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function (e) {
    delete zeiger[e.pointerId];
    if (zeigerAnzahl() === 1) { var k = Object.keys(zeiger)[0]; zieht = true; x0 = zeiger[k][0]; y0 = zeiger[k][1]; yaw0 = ansicht.yaw; pitch0 = ansicht.pitch; } else { zieht = false; }
  }); });
  canvas.addEventListener('wheel', function (e) { if (!gl) { return; } e.preventDefault(); zoomSetzen(ansicht.zoom * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  // Werkzeugleiste: Zoom, Zurücksetzen, Hintergrund, Vollbild
  var wz = function (id, f) { var b = el(id); if (b) { b.addEventListener('click', f); } return b; };
  wz('sz-plus', function () { zoomSetzen(ansicht.zoom * 1.25); });
  wz('sz-minus', function () { zoomSetzen(ansicht.zoom / 1.25); });
  wz('sz-reset', function () { ansicht.zoom = 1; ansicht.yaw = 0.45; ansicht.pitch = 0.2; ansicht.auto = false; requestAnimationFrame(zeichne); });
  wz('sz-hg', function () {
    var aktuellDunkel = ansicht.hg === 'auto' ? helligkeit() > 200 : ansicht.hg === 'dunkel';
    ansicht.hg = aktuellDunkel ? 'hell' : 'dunkel'; if (!ansicht.auto) { requestAnimationFrame(zeichne); }
  });
  var leinwand = canvas.parentNode, vollKnopf = wz('sz-voll', function () {
    if (document.fullscreenElement) { document.exitFullscreen(); }
    else if (leinwand.requestFullscreen) { leinwand.requestFullscreen(); }
  });
  if (vollKnopf && !leinwand.requestFullscreen) { vollKnopf.hidden = true; }
  if (!gl) { ['sz-plus', 'sz-minus', 'sz-hg'].forEach(function (i) { var b = el(i); if (b) { b.hidden = true; } }); }
  document.addEventListener('fullscreenchange', function () { window.setTimeout(neu, 50); window.setTimeout(neu, 300); });
  window.addEventListener('resize', neu);

  // Beispielbilder mit dem eingegebenen Text: gleiche Buchstaben wie in der Vorschau, in Szenen gerendert (nur mit WebGL)
  var bsp = { figs: [].slice.call(document.querySelectorAll('.sz-beispiele figure[data-szene]')), schluessel: '', timer: 0, nr: 0, sichtbar: false };
  window.SZ_KAM = { daten: function () { return { text: text(), hMm: +hoehe.value * 10, dMm: +dicke.value, farben: farbenListe(), font: fontJson(zustand.schrift) }; } };
  function beispielePlanen() {
    if (!gl || !window.SZ_SZENEN || !bsp.figs.length || !bsp.sichtbar) { return; }
    var t = (eingabe.value || '').replace(/\s+/g, ' ').trim();
    var fl = farbenListe(), key = [t, zustand.schrift.id, fl.join(','), Math.min(+dicke.value, 20), +hoehe.value].join('|');
    if (!t || key === bsp.schluessel) { return; }
    window.clearTimeout(bsp.timer);
    bsp.timer = window.setTimeout(function () {
      bsp.schluessel = key; var nr = ++bsp.nr;
      fontJson(zustand.schrift).then(function (font) {
        var o = { text: t, fnt: font, farbe: zustand.farbe[1], farben: fl, h: +hoehe.value * 10, d: Math.min(+dicke.value, 20), hell: helligkeit() > 150 };
        var breit = window.innerWidth < 700 ? 900 : 1200, ss = window.innerWidth < 700 ? 1 : 1.5;
        return bsp.figs.reduce(function (p, fig) {
          return p.then(function () {
            if (nr !== bsp.nr) { return; }
            return new Promise(function (ok) { window.setTimeout(ok, 30); }).then(function () {
              var url = window.SZ_SZENEN.rendern(fig.getAttribute('data-szene'), o, breit, ss);
              return url;
            }).then(function (url) { if (nr === bsp.nr) { fig.querySelector('img').src = url; fig.classList.add('sz-live'); } });
          });
        }, Promise.resolve());
      }).catch(function () { bsp.schluessel = ''; });
    }, 700);
  }
  if (gl && window.IntersectionObserver && bsp.figs.length) {
    new IntersectionObserver(function (e, ob) {
      if (e.some(function (x) { return x.isIntersecting; })) { bsp.sichtbar = true; ob.disconnect(); beispielePlanen(); }
    }, { rootMargin: '200px' }).observe(bsp.figs[0].parentNode);
  }

  farbenZeichnen();
  laden(zustand.schrift).then(function () {
    zeigeMasse();
    if (ansicht.auto) { requestAnimationFrame(schleife); } else { ansicht.yaw = 0.45; zeichne(); }
  });
  sortiment();
})();
