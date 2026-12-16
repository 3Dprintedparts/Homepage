// STL-Erzeugung für den 3D-Schriftzug-Konfigurator: Buchstabenumrisse aus der Schriftdatei (JSON) werden flach in der x/y-Ebene
// ausgeformt (Dicke in z). Die Flächen entstehen per Trapezzerlegung (Sweep), damit auch Umrisse mit Löchern und
// überlappende Konturen (Nonzero-Regel) sauber gefüllt werden. Ausgabe: binäre STL in Millimetern.
(function (root) {
  'use strict';
  var EPS = 1e-9;

  function pfadZuKonturen(d, tolUnits) {
    var konturen = [], akt = null, cx = 0, cy = 0, m, re = /([MLQZ])([^MLQZ]*)/g;
    while ((m = re.exec(d))) {
      var z = m[2].trim() ? m[2].trim().split(/\s+/).map(Number) : [];
      if (m[1] === 'M') { akt = [[z[0], z[1]]]; konturen.push(akt); cx = z[0]; cy = z[1]; }
      else if (m[1] === 'L') { akt.push([z[0], z[1]]); cx = z[0]; cy = z[1]; }
      else if (m[1] === 'Q') {
        var d2 = Math.hypot(cx - 2 * z[0] + z[2], cy - 2 * z[1] + z[3]) / 4;
        var n = Math.max(2, Math.min(40, Math.ceil(Math.sqrt(d2 / tolUnits))));
        for (var i = 1; i <= n; i++) {
          var t = i / n, u = 1 - t;
          akt.push([u * u * cx + 2 * u * t * z[0] + t * t * z[2], u * u * cy + 2 * u * t * z[1] + t * t * z[3]]);
        }
        cx = z[2]; cy = z[3];
      }
    }
    return konturen.map(function (k) {
      // doppelte Endpunkte und Nullstrecken entfernen
      var o = [];
      k.forEach(function (p) { var l = o[o.length - 1]; if (!l || Math.abs(l[0] - p[0]) > 1e-7 || Math.abs(l[1] - p[1]) > 1e-7) { o.push(p); } });
      if (o.length > 1) { var a = o[0], b = o[o.length - 1]; if (Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7) { o.pop(); } }
      return o;
    }).filter(function (k) { return k.length >= 3; });
  }

  // Segmente (gerichtet) aus Konturen; Schnittpunkte zwischen allen Segmenten einfügen
  function segmenteAufbauen(konturen) {
    var seg = [];
    konturen.forEach(function (k) {
      for (var i = 0; i < k.length; i++) { var a = k[i], b = k[(i + 1) % k.length]; seg.push({ a: a, b: b, ts: [] }); }
    });
    var n = seg.length;
    for (var i = 0; i < n; i++) {
      var s = seg[i], x1 = Math.min(s.a[0], s.b[0]), x2 = Math.max(s.a[0], s.b[0]), y1 = Math.min(s.a[1], s.b[1]), y2 = Math.max(s.a[1], s.b[1]);
      for (var j = i + 1; j < n; j++) {
        var t = seg[j];
        if (Math.max(t.a[0], t.b[0]) < x1 || Math.min(t.a[0], t.b[0]) > x2 || Math.max(t.a[1], t.b[1]) < y1 || Math.min(t.a[1], t.b[1]) > y2) { continue; }
        var r = [s.b[0] - s.a[0], s.b[1] - s.a[1]], q = [t.b[0] - t.a[0], t.b[1] - t.a[1]];
        var den = r[0] * q[1] - r[1] * q[0];
        if (Math.abs(den) < EPS) { continue; }
        var w = [t.a[0] - s.a[0], t.a[1] - s.a[1]];
        var u = (w[0] * q[1] - w[1] * q[0]) / den, v = (w[0] * r[1] - w[1] * r[0]) / den;
        if (u <= 1e-9 || u >= 1 - 1e-9 || v <= 1e-9 || v >= 1 - 1e-9) { continue; }
        var p = [s.a[0] + u * r[0], s.a[1] + u * r[1]];
        s.ts.push([u, p]); t.ts.push([v, p]);
      }
    }
    return seg;
  }

  function aufteilen(seg, extra) {
    // Stücke zwischen Schnittpunkten
    var stuecke = [];
    seg.forEach(function (s) {
      s.ts.sort(function (p, q) { return p[0] - q[0]; });
      var pts = [s.a].concat(s.ts.map(function (t) { return t[1]; }), [s.b]);
      for (var i = 0; i < pts.length - 1; i++) { stuecke.push([pts[i], pts[i + 1]]); }
    });
    // y-Ebenen
    var ys = [];
    stuecke.forEach(function (s) { ys.push(s[0][1], s[1][1]); });
    if (extra) { extra.forEach(function (y) { ys.push(y); }); }
    ys.sort(function (a, b) { return a - b; });
    var ebenen = [];
    ys.forEach(function (y) { if (!ebenen.length || y - ebenen[ebenen.length - 1] > 1e-7) { ebenen.push(y); } });
    function nahe(y) { // Index der nächsten Ebene
      var lo = 0, hi = ebenen.length - 1;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (ebenen[mid] < y) { lo = mid + 1; } else { hi = mid; } }
      if (lo > 0 && Math.abs(ebenen[lo - 1] - y) < Math.abs(ebenen[lo] - y)) { lo--; }
      return lo;
    }
    // Stücke an allen Ebenen dazwischen teilen -> Atome (liegen in genau einem Band oder sind waagerecht)
    var atome = [];
    stuecke.forEach(function (s) {
      var ia = nahe(s[0][1]), ib = nahe(s[1][1]);
      var a = [s[0][0], ebenen[ia]], b = [s[1][0], ebenen[ib]];
      if (ia === ib) { if (Math.abs(a[0] - b[0]) > 1e-9) { atome.push({ a: a, b: b, ia: ia, ib: ib }); } return; }
      var lo = Math.min(ia, ib), hi = Math.max(ia, ib), vorher = a, auf = ia < ib;
      var dx = b[0] - a[0], dy = b[1] - a[1];
      var richtung = auf ? 1 : -1;
      for (var k = ia + richtung; k !== ib + richtung; k += richtung) {
        var p = (k === ib) ? b : [a[0] + dx * (ebenen[k] - a[1]) / dy, ebenen[k]];
        atome.push({ a: vorher, b: p, ia: nahe(vorher[1]), ib: k });
        vorher = p;
      }
    });
    return { atome: atome, ebenen: ebenen };
  }

  function windung(atome, px, py) {
    var w = 0;
    for (var i = 0; i < atome.length; i++) {
      var s = atome[i], y1 = s.a[1], y2 = s.b[1];
      if (y1 === y2) { continue; }
      if ((y1 <= py && py < y2) || (y2 <= py && py < y1)) {
        var x = s.a[0] + (s.b[0] - s.a[0]) * (py - y1) / (y2 - y1);
        if (x > px) { w += y2 > y1 ? 1 : -1; }
      }
    }
    return w;
  }

  // Fläche (Nonzero) einer Konturgruppe: Trapeze und Randstücke (Innenseite jeweils links der Richtung)
  function flaeche(konturen, extra) {
    var trap = [], rand = [];
    if (!konturen.length) { return { trap: trap, rand: rand, ebenen: [] }; }
    var seg = segmenteAufbauen(konturen), er = aufteilen(seg, extra), atome = er.atome, ebenen = er.ebenen;
    var eps = Math.max(1e-4, (ebenen[ebenen.length - 1] - ebenen[0]) * 1e-5);
    var baender = [];
    atome.forEach(function (s) { if (s.a[1] !== s.b[1]) { var k = Math.min(s.ia, s.ib); (baender[k] = baender[k] || []).push(s); } });
    baender.forEach(function (liste, k) {
      if (!liste) { return; }
      var y0 = ebenen[k], y1 = ebenen[k + 1], ym = (y0 + y1) / 2;
      function xa(s, y) { return s.a[0] + (s.b[0] - s.a[0]) * (y - s.a[1]) / (s.b[1] - s.a[1]); }
      liste.sort(function (p, q) { return xa(p, ym) - xa(q, ym); });
      var w = 0, start = null;
      liste.forEach(function (s) {
        var vor = w; w += s.b[1] > s.a[1] ? 1 : -1;
        if (vor === 0 && w !== 0) { start = s; }
        else if (vor !== 0 && w === 0) { trap.push([[xa(start, y0), y0], [xa(s, y0), y0], [xa(s, y1), y1], [xa(start, y1), y1]]); }
      });
    });
    atome.forEach(function (s) {
      var dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], len = Math.hypot(dx, dy);
      if (len < 1e-9) { return; }
      var mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2, nx = -dy / len, ny = dx / len;
      var wl = windung(atome, mx + nx * eps, my + ny * eps), wr = windung(atome, mx - nx * eps, my - ny * eps);
      if ((wl !== 0) === (wr !== 0)) { return; }
      rand.push(wl !== 0 ? [s.a, s.b] : [s.b, s.a]);
    });
    return { trap: trap, rand: rand, ebenen: ebenen };
  }

  // Windungszahl eines Punktes bezüglich Konturen (Gegenuhrzeigersinn = +1)
  function windungszahl(konturen, px, py) {
    var w = 0;
    konturen.forEach(function (k) {
      for (var i = 0; i < k.length; i++) {
        var a = k[i], b = k[(i + 1) % k.length], c = (b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1]);
        if (a[1] <= py) { if (b[1] > py && c > 0) { w++; } } else if (b[1] <= py && c < 0) { w--; }
      }
    });
    return w;
  }
  function flaechenInhalt(k) { var s = 0; for (var i = 0; i < k.length; i++) { var a = k[i], b = k[(i + 1) % k.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }

  // Schlüsselloch-Aufnahme: großes Loch für den Schraubenkopf, darüber ein schmaler Schlitz (Buchstabe wird abgesenkt und hängt am Schraubenschaft)
  function halbkreisUnten(cx, cy, r) { var p = [], i; for (i = 0; i <= 24; i++) { var t = -Math.PI * i / 24; p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return p; }   // von rechts nach links über die Unterseite
  function schluesselloch(cx, cy, kopf, schlitz, laenge) {
    var r = kopf / 2, h = schlitz / 2, a0 = Math.asin(h / r), pts = [], i;
    var t0 = Math.PI / 2 - a0, t1 = Math.PI / 2 + a0 - 2 * Math.PI;           // im Uhrzeigersinn über die Unterseite
    for (i = 0; i < 8; i++) { var t = t0 * (1 - i / 8); pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
    pts = pts.concat(halbkreisUnten(cx, cy, r));                                // gleiche Eckpunkte wie der Hohlraum darunter
    for (i = 1; i <= 8; i++) { var t2 = -Math.PI + (t1 + Math.PI) * i / 8; pts.push([cx + r * Math.cos(t2), cy + r * Math.sin(t2)]); }
    var top = cy + laenge;
    pts.push([cx - h, top]);
    for (i = 1; i < 8; i++) { var u = Math.PI - Math.PI * i / 8; pts.push([cx + h * Math.cos(u), top + h * Math.sin(u)]); }
    pts.push([cx + h, top]);
    return pts;
  }

  // Sucht im Buchstaben eine Stelle, an der die Aufnahme mit Randabstand Platz hat (Abstandsfeld auf Raster)
  var AUFNAHMEN = [{ kopf: 9, schlitz: 4.4, laenge: 6 }, { kopf: 7.2, schlitz: 3.6, laenge: 5 }];
  var STEG = 1.6;   // Dicke des Stegs an der Rückseite, hinter dem der Schraubenkopf sitzt
  // Hohlraum hinter dem Steg: Kapsel in Kopfbreite über die ganze Schlitzlänge
  function kapsel(cx, cy, kopf, laenge) {
    var r = kopf / 2, pts = halbkreisUnten(cx, cy, r).reverse(), i;           // links nach rechts, gleiche Punkte wie die Öffnung
    for (i = 0; i <= 24; i++) { var u = Math.PI * i / 24; pts.push([cx + r * Math.cos(u), cy + laenge + r * Math.sin(u)]); }
    return pts;
  }
  function aufnahmeSuchen(konturen) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i, j;
    konturen.forEach(function (k) { k.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); });
    var g = Math.max(0.4, Math.max(x1 - x0, y1 - y0) / 200), nx = Math.ceil((x1 - x0) / g) + 2, ny = Math.ceil((y1 - y0) / g) + 2;
    x0 -= g; y0 -= g;
    var zeilen = []; for (j = 0; j < ny; j++) { zeilen.push([]); }
    konturen.forEach(function (k) {
      for (var q = 0; q < k.length; q++) {
        var a = k[q], b = k[(q + 1) % k.length]; if (a[1] === b[1]) { continue; }
        var lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]), dir = b[1] > a[1] ? 1 : -1;
        var j0 = Math.max(0, Math.ceil((lo - y0) / g - 0.5)), j1 = Math.min(ny - 1, Math.ceil((hi - y0) / g - 0.5) - 1);
        for (var r = j0; r <= j1; r++) { var py = y0 + (r + 0.5) * g; if (py >= lo && py < hi) { zeilen[r].push([a[0] + (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]), dir]); } }
      }
    });
    var f = new Float64Array(nx * ny), sx = 0, sn = 0, INF = 1e20;
    for (j = 0; j < ny; j++) {
      var zl = zeilen[j].sort(function (p, q) { return p[0] - q[0]; }), w = 0, st = 0;
      for (var m = 0; m < zl.length; m++) {
        var vor = w; w += zl[m][1];
        if (vor === 0 && w !== 0) { st = zl[m][0]; }
        else if (vor !== 0 && w === 0) {
          var i0 = Math.max(0, Math.ceil((st - x0) / g - 0.5)), i1 = Math.min(nx - 1, Math.ceil((zl[m][0] - x0) / g - 0.5) - 1);
          for (i = i0; i <= i1; i++) { f[j * nx + i] = INF; sx += x0 + (i + 0.5) * g; sn++; }
        }
      }
    }
    if (!sn) { return null; }
    var gx = sx / sn;
    // Abstand zum nächsten Außenpunkt (Felzenszwalb, quadratisch)
    function edt(vals, n, out) {
      var v = new Int32Array(n), z = new Float64Array(n + 1), kk = 0, q;
      v[0] = 0; z[0] = -INF; z[1] = INF;
      for (q = 1; q < n; q++) {
        var s2;
        while (true) { s2 = ((vals[q] + q * q) - (vals[v[kk]] + v[kk] * v[kk])) / (2 * q - 2 * v[kk]); if (s2 <= z[kk] && kk > 0) { kk--; } else { break; } }
        if (s2 <= z[kk]) { kk = 0; v[0] = q; z[0] = -INF; z[1] = INF; continue; }
        kk++; v[kk] = q; z[kk] = s2; z[kk + 1] = INF;
      }
      kk = 0;
      for (q = 0; q < n; q++) { while (z[kk + 1] < q) { kk++; } out[q] = (q - v[kk]) * (q - v[kk]) + vals[v[kk]]; }
    }
    var col = new Float64Array(ny), colo = new Float64Array(ny), row = new Float64Array(nx), rowo = new Float64Array(nx);
    for (i = 0; i < nx; i++) { for (j = 0; j < ny; j++) { col[j] = f[j * nx + i]; } edt(col, ny, colo); for (j = 0; j < ny; j++) { f[j * nx + i] = colo[j]; } }
    for (j = 0; j < ny; j++) { for (i = 0; i < nx; i++) { row[i] = f[j * nx + i]; } edt(row, nx, rowo); for (i = 0; i < nx; i++) { f[j * nx + i] = rowo[i]; } }
    function abstand(px, py) { var ci = Math.floor((px - x0) / g), cj = Math.floor((py - y0) / g); if (ci < 0 || cj < 0 || ci >= nx || cj >= ny) { return 0; } return Math.max(0, (Math.sqrt(f[cj * nx + ci]) - 0.5) * g); }
    var RAND = 1.6;
    for (var gi = 0; gi < AUFNAHMEN.length; gi++) {
      var A = AUFNAHMEN[gi], r = A.kopf / 2, proben = [], sp = Math.max(g * 1.5, 0.8), px, py;
      for (px = -r; px <= r; px += sp) { for (py = -r; py <= r; py += sp) { if (px * px + py * py <= r * r) { proben.push([px, py]); } } }
      for (py = 0; py <= A.laenge; py += sp) { for (px = -r; px <= r + 1e-9; px += sp) { proben.push([px, py]); } }
      for (px = -r; px <= r; px += sp) { for (py = A.laenge; py <= A.laenge + r; py += sp) { if (px * px + (py - A.laenge) * (py - A.laenge) <= r * r) { proben.push([px, py]); } } }
      var beste = null, bestWert = 1e9;
      for (j = 0; j < ny; j++) {
        for (i = 0; i < nx; i++) {
          if (f[j * nx + i] > INF / 2) { continue; }
          var cx = x0 + (i + 0.5) * g, cy = y0 + (j + 0.5) * g;
          if (abstand(cx, cy) < r + RAND) { continue; }
          var wert = Math.abs(cx - gx) * 2 - (cy + A.laenge);
          if (wert >= bestWert) { continue; }
          var ok = true;
          for (var pi = 0; pi < proben.length; pi++) { if (abstand(cx + proben[pi][0], cy + proben[pi][1]) < RAND) { ok = false; break; } }
          if (ok) { bestWert = wert; beste = [cx, cy]; }
        }
      }
      if (beste) { return { K: schluesselloch(beste[0], beste[1], A.kopf, A.schlitz, A.laenge), W: kapsel(beste[0], beste[1], A.kopf, A.laenge) }; }
    }
    return null;
  }

  function deckel(fl, z, oben, ausgabe) {
    fl.trap.forEach(function (t) { dreieck(ausgabe, t[0], t[1], t[2], z, oben); dreieck(ausgabe, t[0], t[2], t[3], z, oben); });
  }

  // Dreiecke für eine Gruppe von Konturen (ein Buchstabe); alle Koordinaten schon in mm.
  // aufnahme (optional): Umriss einer Aussparung, die von der Rückseite (z = 0) bis z = tiefe in den Buchstaben reicht.
  function buchstabeNetz(konturen, dicke, ausgabe, aufnahme, tiefe) {
    if (!konturen.length) { return; }
    if (!aufnahme) {
      var f0 = flaeche(konturen);
      deckel(f0, dicke, true, ausgabe); deckel(f0, 0, false, ausgabe);
      f0.rand.forEach(function (s) { wand(ausgabe, s[0], s[1], dicke); });
      return;
    }
    var c = aufnahme.K.reduce(function (m, p) { return [m[0] + p[0] / aufnahme.K.length, m[1] + p[1] / aufnahme.K.length]; }, [0, 0]);
    var wR = windungszahl(konturen, c[0], c[1]);
    function gleich(P, hohl) { var Q = P.slice(); if (((flaechenInhalt(Q) > 0) === (wR > 0)) === hohl) { Q.reverse(); } return Q; }
    var Kn = gleich(aufnahme.K, true), Wn = gleich(aufnahme.W, true), Wp = gleich(aufnahme.W, false);
    var lip = Math.min(STEG, tiefe / 2);
    // gleiche y-Ebenen für alle Flächen, damit alle Kanten exakt aufeinander passen
    var ys = flaeche(konturen.concat([Kn, Wn])).ebenen;
    var fR = flaeche(konturen, ys), fRK = flaeche(konturen.concat([Kn]), ys), fRW = flaeche(konturen.concat([Wn]), ys);
    var fW = flaeche([Wp], ys), fWK = flaeche([Wp, Kn], ys);
    function z2(out, A, B, z0, z1) { out.push(A[0], A[1], z0, B[0], B[1], z0, B[0], B[1], z1, A[0], A[1], z0, B[0], B[1], z1, A[0], A[1], z1); }
    function innen(seg, P) {
      var dx = seg[1][0] - seg[0][0], dy = seg[1][1] - seg[0][1], l = Math.hypot(dx, dy) || 1;
      return windungszahl([P], (seg[0][0] + seg[1][0]) / 2 + dy / l * 1e-3, (seg[0][1] + seg[1][1]) / 2 - dx / l * 1e-3) !== 0;
    }
    deckel(fR, dicke, true, ausgabe);                                          // Vorderseite
    fR.rand.forEach(function (s) { wand(ausgabe, s[0], s[1], dicke); });       // Außenwände
    deckel(fRK, 0, false, ausgabe);                                            // Rückseite mit schmaler Öffnung
    fRK.rand.forEach(function (s) { if (innen(s, Kn)) { z2(ausgabe, s[0], s[1], 0, lip); } });   // Wände der Öffnung (Steg)
    deckel(fWK, lip, true, ausgabe);                                           // Oberseite des Stegs
    fRW.rand.forEach(function (s) { if (innen(s, Wn)) { z2(ausgabe, s[0], s[1], lip, tiefe); } });   // Wände des Hohlraums
    deckel(fW, tiefe, false, ausgabe);                                         // Decke des Hohlraums
  }

  function dreieck(out, a, b, c, z, oben) {
    if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-12) { return; }
    if (oben) { out.push(a[0], a[1], z, b[0], b[1], z, c[0], c[1], z); } else { out.push(a[0], a[1], z, c[0], c[1], z, b[0], b[1], z); }
  }
  // Wand entlang A->B mit Außennormale rechts der Richtung: (A0,B0,B1),(A0,B1,A1)
  function wand(out, A, B, T) {
    out.push(A[0], A[1], 0, B[0], B[1], 0, B[0], B[1], T, A[0], A[1], 0, B[0], B[1], T, A[0], A[1], T);
  }

  function binaerSTL(dreiecke) {
    var n = dreiecke.length / 9, buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf);
    var kopf = '3Dprintedparts Schriftzug'; for (var i = 0; i < kopf.length; i++) { dv.setUint8(i, kopf.charCodeAt(i)); }
    dv.setUint32(80, n, true);
    var o = 84;
    for (var t = 0; t < n; t++) {
      var b = t * 9, ux = dreiecke[b + 3] - dreiecke[b], uy = dreiecke[b + 4] - dreiecke[b + 1], uz = dreiecke[b + 5] - dreiecke[b + 2];
      var vx = dreiecke[b + 6] - dreiecke[b], vy = dreiecke[b + 7] - dreiecke[b + 1], vz = dreiecke[b + 8] - dreiecke[b + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true); o += 12;
      for (var k = 0; k < 9; k++) { dv.setFloat32(o, dreiecke[b + k], true); o += 4; }
      dv.setUint16(o, 0, true); o += 2;
    }
    return buf;
  }

  // schrift: geladenes JSON {upm, cap, g}; Rückgabe {dreiecke: Float-Liste, breite, anzahl}
  // opt.aufnahme: true -> Schlüsselloch-Aufnahme auf der Rückseite jedes Buchstabens (soweit Platz ist)
  function erzeugeNetz(schrift, text, hoeheMm, dickeMm, opt) {
    opt = opt || {};
    var f = hoeheMm / schrift.cap, tol = 0.03 / f, x = 0, out = [], ohne = [], mit = 0;
    var teile = [], breite = 0, tiefe = Math.max(2, Math.min(6, dickeMm - 2.5));
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], g = schrift.g[ch] || schrift.g[' '] || [schrift.upm * 0.3, ''];
      if (g[1]) {
        var k = pfadZuKonturen(g[1], tol).map(function (c) { return c.map(function (p) { return [(p[0] + x) * f, p[1] * f]; }); });
        var K = null;
        if (opt.aufnahme && dickeMm >= 6) { K = aufnahmeSuchen(k); if (K) { mit++; } else { ohne.push(ch); } }
        buchstabeNetz(k, dickeMm, out, K, tiefe);
        teile.push({ i: i, ende: out.length / 9 });
      }
      x += g[0]; breite = x * f;
    }
    return { dreiecke: out, breite: breite, anzahl: out.length / 9, ohneAufnahme: ohne, mitAufnahme: mit, teile: teile };
  }

  root.SZ_STL = { erzeugeNetz: erzeugeNetz, binaerSTL: binaerSTL, _intern: { pfadZuKonturen: pfadZuKonturen } };
  if (typeof module !== 'undefined') { module.exports = root.SZ_STL; }
})(typeof window !== 'undefined' ? window : globalThis);
