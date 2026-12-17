/* Zusätzliche Dateiformate für den Preisrechner: 3MF (ZIP + XML, ohne Fremdbibliothek) und STEP (occt-import-js als WebAssembly, wird erst bei einer STEP-Datei geladen).
   Beides liefert eine binäre STL (ArrayBuffer) für stlSchichten(). Alles läuft im Browser. */
(function () {
  'use strict';
  // --- ZIP lesen (Zentralverzeichnis, Methode 0 = gespeichert, 8 = deflate) ---
  function zipEintrag(buf, passt) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), e = -1, i;
    for (i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65600); i--) { if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; } }
    if (e < 0) { throw new Error('kein ZIP'); }
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true);
    for (i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) { break; }
      var meth = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      var name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      if (passt(name)) {
        var ln = dv.getUint16(lo + 26, true), lx = dv.getUint16(lo + 28, true), start = lo + 30 + ln + lx, roh = u8.subarray(start, start + csize);
        if (meth === 0) { return Promise.resolve(roh); }
        if (meth === 8 && typeof DecompressionStream !== 'undefined') {
          var ds = new DecompressionStream('deflate-raw');
          return new Response(new Blob([roh]).stream().pipeThrough(ds)).arrayBuffer().then(function (b) { return new Uint8Array(b); });
        }
        return Promise.reject(new Error('ZIP-Methode nicht unterstützt'));
      }
      p += 46 + nl + xl + cl;
    }
    return Promise.reject(new Error('Eintrag fehlt'));
  }
  var EINHEIT = { micron: 0.001, millimeter: 1, centimeter: 10, meter: 1000, inch: 25.4, foot: 304.8 };
  function matrix(s) { // 3MF: 12 Zahlen, Zeilenvektor-Schreibweise
    if (!s) { return null; }
    var m = s.trim().split(/\s+/).map(Number); return m.length === 12 && m.every(isFinite) ? m : null;
  }
  function mal(a, b) { // erst a, dann b
    if (!a) { return b; } if (!b) { return a; }
    var r = [], i, j;
    for (i = 0; i < 4; i++) { for (j = 0; j < 3; j++) {
      var ai = i < 3 ? [a[i * 3], a[i * 3 + 1], a[i * 3 + 2], 0] : [a[9], a[10], a[11], 1];
      r.push(ai[0] * b[j] + ai[1] * b[3 + j] + ai[2] * b[6 + j] + ai[3] * b[9 + j]);
    } }
    return r;
  }
  function modellZuDreiecken(xml) {
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) { throw new Error('XML fehlerhaft'); }
    var model = doc.documentElement, skala = EINHEIT[(model.getAttribute('unit') || 'millimeter')] || 1, obj = {}, out = [];
    var objekte = doc.getElementsByTagName('object'), i;
    for (i = 0; i < objekte.length; i++) {
      var o = objekte[i], id = o.getAttribute('id'), mesh = o.getElementsByTagName('mesh')[0], d = { teile: [], mesh: null };
      if (mesh) {
        var vs = mesh.getElementsByTagName('vertex'), V = new Float64Array(vs.length * 3), j;
        for (j = 0; j < vs.length; j++) { V[j * 3] = +vs[j].getAttribute('x'); V[j * 3 + 1] = +vs[j].getAttribute('y'); V[j * 3 + 2] = +vs[j].getAttribute('z'); }
        var ts = mesh.getElementsByTagName('triangle'), I = new Uint32Array(ts.length * 3);
        for (j = 0; j < ts.length; j++) { I[j * 3] = +ts[j].getAttribute('v1'); I[j * 3 + 1] = +ts[j].getAttribute('v2'); I[j * 3 + 2] = +ts[j].getAttribute('v3'); }
        d.mesh = { V: V, I: I };
      }
      var cs = o.getElementsByTagName('component');
      for (j = 0; j < cs.length; j++) { d.teile.push({ id: cs[j].getAttribute('objectid'), m: matrix(cs[j].getAttribute('transform')) }); }
      obj[id] = d;
    }
    function ausgeben(id, m, tiefe) {
      var d = obj[id]; if (!d || tiefe > 8) { return; }
      if (d.mesh) {
        var V = d.mesh.V, I = d.mesh.I, k, c;
        for (k = 0; k < I.length; k++) {
          var x = V[I[k] * 3], y = V[I[k] * 3 + 1], z = V[I[k] * 3 + 2];
          if (m) { out.push((x * m[0] + y * m[3] + z * m[6] + m[9]) * skala, (x * m[1] + y * m[4] + z * m[7] + m[10]) * skala, (x * m[2] + y * m[5] + z * m[8] + m[11]) * skala); }
          else { out.push(x * skala, y * skala, z * skala); }
        }
      }
      d.teile.forEach(function (t) { ausgeben(t.id, mal(t.m, m), tiefe + 1); });
    }
    var items = doc.getElementsByTagName('item');
    if (items.length) { for (i = 0; i < items.length; i++) { ausgeben(items[i].getAttribute('objectid'), matrix(items[i].getAttribute('transform')), 0); } }
    else { Object.keys(obj).forEach(function (id) { ausgeben(id, null, 0); }); }
    return out;
  }
  function von3mf(buf) {
    return zipEintrag(buf, function (n) { return /(^|\/)3dmodel\.model$/i.test(n); }).then(function (u8) {
      var T = modellZuDreiecken(new TextDecoder().decode(u8));
      if (!T.length) { throw new Error('leer'); }
      return window.netzeZuStl([{ pos: T, idx: null }]);
    });
  }
  // --- STEP über occt-import-js (liegt unter /preisrechner/vendor/) ---
  var occt = null;
  function ladeOcct() {
    if (occt) { return occt; }
    occt = new Promise(function (ok, nein) {
      var s = document.createElement('script'); s.src = 'vendor/occt-import-js.js';
      s.onload = function () { if (typeof window.occtimportjs !== 'function') { nein(new Error('occt fehlt')); return; } window.occtimportjs({ locateFile: function (f) { return 'vendor/' + f; } }).then(ok, nein); };
      s.onerror = function () { nein(new Error('occt fehlt')); };
      document.head.appendChild(s);
    });
    occt.catch(function () { occt = null; });
    return occt;
  }
  function vonStep(buf) {
    return ladeOcct().then(function (o) {
      var r = o.ReadStepFile(new Uint8Array(buf), null);
      if (!r || !r.success) { throw new Error('STEP nicht lesbar'); }
      if (!r.meshes || !r.meshes.length) { throw new Error('STEP leer'); }
      // occt-import-js liefert Millimeter (Einheit der Datei wird umgerechnet, mit cube-m/-in/-mm geprüft)
      return window.netzeZuStl(r.meshes.map(function (m) { return { pos: m.attributes.position.array, idx: m.index && m.index.array }; }));
    });
  }
  window.PR_FORMATE = { von3mf: von3mf, vonStep: vonStep, stepVorhanden: function () { return ladeOcct().then(function () { return true; }, function () { return false; }); } };
})();
