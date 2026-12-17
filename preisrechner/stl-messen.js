/* STL im Browser auswerten (nichts wird hochgeladen): Volumen und Flächen für den Preisrechner.
   stlMessen(arrayBuffer) → { volumen_cm3, flaeche_unten_cm2, flaeche_oben_cm2, flaeche_seite_cm2, mass_mm:[x,y,z], dreiecke }
   Flächen = tatsächliche Dreiecksflächen nach Richtung der Fläche (Z = oben beim Druck):
   unten: zeigt mehr als 45° nach unten, oben: mehr als 45° nach oben, seite: alles andere. */
(function (global) {
  'use strict';
  function dreiecke(buf) {
    var out = [], n, dv, i, o;
    var kopf = new Uint8Array(buf, 0, Math.min(80, buf.byteLength));
    var binaer = buf.byteLength >= 84 && (84 + 50 * new DataView(buf).getUint32(80, true) === buf.byteLength);
    if (!binaer) {   // ASCII-STL (oder Binär-STL mit „solid“ im Kopf und abweichender Länge)
      var text = new TextDecoder('utf-8').decode(buf), re = /vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g, m, v = [];
      while ((m = re.exec(text))) { v.push(+m[1], +m[2], +m[3]); }
      if (v.length >= 9 && /^\s*solid/i.test(String.fromCharCode.apply(null, kopf))) { return new Float64Array(v.slice(0, v.length - v.length % 9)); }
      if (!(buf.byteLength >= 84)) { return new Float64Array(0); }
    }
    dv = new DataView(buf); n = Math.min(dv.getUint32(80, true), Math.floor((buf.byteLength - 84) / 50));
    out = new Float64Array(n * 9);
    for (i = 0; i < n; i++) {
      o = 84 + i * 50 + 12;
      for (var k = 0; k < 9; k++) { out[i * 9 + k] = dv.getFloat32(o + k * 4, true); }
    }
    return out;
  }
  global.stlMessen = function (buf) {
    var d = dreiecke(buf), n = d.length / 9, vol = 0, au = 0, ao = 0, as = 0, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity], i, k;
    if (n < 4) { throw new Error('Die STL-Datei enthält keine auswertbare Geometrie.'); }
    for (i = 0; i < n; i++) {
      var b = i * 9, ax = d[b], ay = d[b + 1], az = d[b + 2], bx = d[b + 3], by = d[b + 4], bz = d[b + 5], cx = d[b + 6], cy = d[b + 7], cz = d[b + 8];
      for (k = 0; k < 3; k++) { var x = d[b + k * 3], y = d[b + k * 3 + 1], z = d[b + k * 3 + 2]; if (x < mn[0]) { mn[0] = x; } if (y < mn[1]) { mn[1] = y; } if (z < mn[2]) { mn[2] = z; } if (x > mx[0]) { mx[0] = x; } if (y > mx[1]) { mx[1] = y; } if (z > mx[2]) { mx[2] = z; } }
      vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
      var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-12) { continue; }
      var fl = l / 2, c = nz / l;
      if (c < -0.7071) { au += fl; } else if (c > 0.7071) { ao += fl; } else { as += fl; }
    }
    vol = Math.abs(vol);
    if (!isFinite(vol) || vol < 1) { throw new Error('Das Volumen der STL-Datei konnte nicht bestimmt werden. Ist das Modell geschlossen?'); }
    var r = function (x) { return Math.round(x * 1000) / 1000; };
    return { volumen_cm3: r(vol / 1000), flaeche_unten_cm2: r(au / 100), flaeche_oben_cm2: r(ao / 100), flaeche_seite_cm2: r(as / 100), mass_mm: [r(mx[0] - mn[0]), r(mx[1] - mn[1]), r(mx[2] - mn[2])], dreiecke: n };
  };
})(typeof window !== 'undefined' ? window : globalThis);
