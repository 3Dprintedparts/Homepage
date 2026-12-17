/*
 * Preisrechner der Homepage – STL-Datei im Browser in Schichten schneiden (die Datei verlässt den Rechner des Kunden dafür nicht).
 * Gleiche Rechnung wie in der App (preload.js, hpStl). Ergebnis geht an /api/preis.php?rechnen.
 *
 *   const opt = await (await fetch('/api/preis.php?optionen')).json();
 *   const s = stlSchichten(await datei.arrayBuffer(), opt.schichthoehe);
 *   // s = { schichthoehe, L: [Umriss je Schicht, mm], A: [Querschnitt je Schicht, mm²], volumen_cm3, mass_mm: [x, y, z] }  oder null
 *   // an ?rechnen senden: { material, waende, boden, decke, fuellung, menge, schichthoehe: s.schichthoehe, L: s.L, A: s.A }
 */
function stlSchichten(buf, lh) {
  const dv = new DataView(buf), n0 = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0, T = [];
  if (n0 > 0 && 84 + n0 * 50 === buf.byteLength) { for (let i = 0; i < n0; i++) { const o = 84 + i * 50 + 12, t = []; for (let k = 0; k < 9; k++) t.push(dv.getFloat32(o + k * 4, true)); T.push(t); } }
  else { const s = new TextDecoder().decode(buf), re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let m, P = []; while ((m = re.exec(s))) { P.push(+m[1], +m[2], +m[3]); if (P.length === 9) { T.push(P); P = []; } } }
  if (!T.length || !(lh > 0)) return null;
  let V = 0; const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const t of T) { for (let k = 0; k < 9; k++) { const a = k % 3; if (t[k] < mn[a]) mn[a] = t[k]; if (t[k] > mx[a]) mx[a] = t[k]; } V += (t[0] * (t[4] * t[8] - t[5] * t[7]) - t[1] * (t[3] * t[8] - t[5] * t[6]) + t[2] * (t[3] * t[7] - t[4] * t[6])) / 6; }
  if (!V) return null;
  const sg = V < 0 ? -1 : 1, z0 = mn[2], n = Math.max(1, Math.round((mx[2] - z0) / lh)); if (n > 5000) return null;
  const L = new Float64Array(n), A = new Float64Array(n);
  for (const t of T) {
    const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2], wx = t[6] - t[0], wy = t[7] - t[1], wz = t[8] - t[2], nx = (uy * wz - uz * wy) * sg, ny = (uz * wx - ux * wz) * sg;
    const lo = Math.min(t[2], t[5], t[8]), hi = Math.max(t[2], t[5], t[8]), k0 = Math.max(0, Math.ceil((lo - z0) / lh - 0.5)), k1 = Math.min(n - 1, Math.floor((hi - z0) / lh - 0.5));
    for (let k = k0; k <= k1; k++) { const z = z0 + (k + 0.5) * lh, P = [];
      for (let e = 0; e < 3; e++) { const a = e * 3, b = ((e + 1) % 3) * 3, za = t[a + 2], zb = t[b + 2]; if ((za - z) * (zb - z) < 0) { const f = (z - za) / (zb - za); P.push(t[a] + f * (t[b] - t[a]), t[a + 1] + f * (t[b + 1] - t[a + 1])); } }
      if (P.length < 4) continue;
      let x1 = P[0], y1 = P[1], x2 = P[2], y2 = P[3]; const dx = x2 - x1, dy = y2 - y1; if (dy * nx - dx * ny < 0) { x1 = P[2]; y1 = P[3]; x2 = P[0]; y2 = P[1]; }
      L[k] += Math.hypot(dx, dy); A[k] += (x1 * y2 - x2 * y1) / 2; } }
  const r2 = (v) => Math.round(v * 100) / 100;
  return { schichthoehe: lh, L: Array.from(L, r2), A: Array.from(A, (a) => r2(Math.max(0, a))), volumen_cm3: Math.abs(V) / 1000, mass_mm: mx.map((v, i) => Math.round((v - mn[i]) * 10) / 10) };
}
window.stlSchichten = stlSchichten;
