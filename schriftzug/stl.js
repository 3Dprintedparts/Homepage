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

  function aufteilen(seg) {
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

  // Dreiecke für eine Gruppe von Konturen (ein Buchstabe); alle Koordinaten schon in mm
  function buchstabeNetz(konturen, dicke, ausgabe) {
    if (!konturen.length) { return; }
    var seg = segmenteAufbauen(konturen), er = aufteilen(seg), atome = er.atome, ebenen = er.ebenen;
    var eps = Math.max(1e-4, (ebenen[ebenen.length - 1] - ebenen[0]) * 1e-5);
    // Bänder: nicht waagerechte Atome je Band
    var baender = [];
    atome.forEach(function (s) { if (s.a[1] !== s.b[1]) { var k = Math.min(s.ia, s.ib); (baender[k] = baender[k] || []).push(s); } });
    // Flächen oben (z = dicke) und unten (z = 0)
    baender.forEach(function (liste, k) {
      if (!liste) { return; }
      var y0 = ebenen[k], y1 = ebenen[k + 1], ym = (y0 + y1) / 2;
      function xa(s, y) { return s.a[0] + (s.b[0] - s.a[0]) * (y - s.a[1]) / (s.b[1] - s.a[1]); }
      liste.sort(function (p, q) { return xa(p, ym) - xa(q, ym); });
      var w = 0, start = null;
      liste.forEach(function (s) {
        var vor = w; w += s.b[1] > s.a[1] ? 1 : -1;
        if (vor === 0 && w !== 0) { start = s; }
        else if (vor !== 0 && w === 0) {
          var p0 = [xa(start, y0), y0], p1 = [xa(s, y0), y0], p2 = [xa(s, y1), y1], p3 = [xa(start, y1), y1];
          dreieck(ausgabe, p0, p1, p2, dicke, true); dreieck(ausgabe, p0, p2, p3, dicke, true);
          dreieck(ausgabe, p0, p1, p2, 0, false); dreieck(ausgabe, p0, p2, p3, 0, false);
        }
      });
    });
    // Seitenwände an allen Randstücken
    atome.forEach(function (s) {
      var dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], len = Math.hypot(dx, dy);
      if (len < 1e-9) { return; }
      var mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2, nx = -dy / len, ny = dx / len; // linke Normale
      var wl = windung(atome, mx + nx * eps, my + ny * eps), wr = windung(atome, mx - nx * eps, my - ny * eps);
      if ((wl !== 0) === (wr !== 0)) { return; }
      var innenLinks = wl !== 0;
      // Außennormale = rechte Seite, wenn innen links
      var A = s.a, B = s.b;
      if (innenLinks) { wand(ausgabe, A, B, dicke); } else { wand(ausgabe, B, A, dicke); }
    });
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
  function erzeugeNetz(schrift, text, hoeheMm, dickeMm) {
    var f = hoeheMm / schrift.cap, tol = 0.03 / f, x = 0, out = [];
    var breite = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], g = schrift.g[ch] || schrift.g[' '] || [schrift.upm * 0.3, ''];
      if (g[1]) {
        var k = pfadZuKonturen(g[1], tol).map(function (c) { return c.map(function (p) { return [(p[0] + x) * f, p[1] * f]; }); });
        buchstabeNetz(k, dickeMm, out);
      }
      x += g[0]; breite = x * f;
    }
    return { dreiecke: out, breite: breite, anzahl: out.length / 9 };
  }

  root.SZ_STL = { erzeugeNetz: erzeugeNetz, binaerSTL: binaerSTL, _intern: { pfadZuKonturen: pfadZuKonturen } };
  if (typeof module !== 'undefined') { module.exports = root.SZ_STL; }
})(typeof window !== 'undefined' ? window : globalThis);
