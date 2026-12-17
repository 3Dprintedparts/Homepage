/*
 * Preisrechner der Homepage – STL-Datei im Browser auswerten (die Datei verlässt den Rechner des Kunden dafür nicht).
 * Gleiche Rechnung wie in der App (preload.js, hpStl). Ergebnis geht an /api/preis.php?rechnen.
 *
 *   const m = stlMessen(await datei.arrayBuffer());
 *   // m = { volumen_cm3, flaeche_unten_cm2, flaeche_oben_cm2, flaeche_seite_cm2, mass_mm: [x, y, z] }  oder null
 *
 * Waagrechte Flächen (Neigung der Flächennormalen |nz| ≥ 0,7): nach unten = Boden, nach oben = Decke; alle anderen = Wände.
 */
function stlMessen(buf) {
  const dv = new DataView(buf), n0 = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0;
  let V = 0, Au = 0, Ao = 0, As = 0;
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  const tri = (a, b, c) => {
    for (const p of [a, b, c]) for (let i = 0; i < 3; i++) { if (p[i] < mn[i]) mn[i] = p[i]; if (p[i] > mx[i]) mx[i] = p[i]; }
    V += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(x[0], x[1], x[2]);
    if (!l) return;
    const ar = l / 2, nz = x[2] / l;
    if (nz <= -0.7) Au += ar; else if (nz >= 0.7) Ao += ar; else As += ar;
  };
  if (n0 > 0 && 84 + n0 * 50 === buf.byteLength) { // binär
    for (let i = 0; i < n0; i++) {
      const o = 84 + i * 50 + 12, p = (k) => [dv.getFloat32(o + k * 12, true), dv.getFloat32(o + k * 12 + 4, true), dv.getFloat32(o + k * 12 + 8, true)];
      tri(p(0), p(1), p(2));
    }
  } else { // Text
    const t = new TextDecoder().decode(buf), re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let m, P = [];
    while ((m = re.exec(t))) { P.push([+m[1], +m[2], +m[3]]); if (P.length === 3) { tri(P[0], P[1], P[2]); P = []; } }
  }
  V = Math.abs(V);
  if (!(V > 0)) return null;
  return { volumen_cm3: V / 1000, flaeche_unten_cm2: Au / 100, flaeche_oben_cm2: Ao / 100, flaeche_seite_cm2: As / 100, mass_mm: mx.map((v, i) => Math.round((v - mn[i]) * 10) / 10) };
}
window.stlMessen = stlMessen;
