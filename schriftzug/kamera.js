/* Kamera-Ansicht: Schriftzug in Originalgröße live über das Kamerabild legen (Näherung, mit A4-Blatt zum Abgleichen) */
(function () {
  'use strict';
  var knopf = document.getElementById('sz-kamera');
  if (!knopf) { return; }
  var kameraOk = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  var test = document.createElement('canvas'), okGl = false;
  try { okGl = !!(test.getContext('webgl') || test.getContext('experimental-webgl')); } catch (e) { okGl = false; }
  if (!okGl) { return; }
  knopf.hidden = false;

  var VS = 'attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;uniform vec2 uS;uniform vec2 uO;uniform float uF;uniform float uD;uniform float uSh;uniform vec2 uJ;' +
    'varying vec3 vN;varying vec3 vC;void main(){float z=aP.z;vec2 p=aP.xy;float zc=uD-z;' +
    'if(uSh>.5){p=aP.xy+vec2(z*.55,-z*.55)+uJ;zc=uD;z=0.;}' +
    'vec2 px=uO+vec2(p.x,-p.y)*uF/zc;gl_Position=vec4(px.x/uS.x*2.-1.,1.-px.y/uS.y*2.,-z*.01,1.);vN=aN;vC=aC;}';
  var FS = 'precision mediump float;uniform float uSF;varying vec3 vN;varying vec3 vC;void main(){' +
    'if(uSF>.5){gl_FragColor=vec4(0.,0.,0.,.07);return;}' +
    'vec3 N=normalize(vN);vec3 L1=normalize(vec3(-.45,.6,.65));vec3 L2=normalize(vec3(.5,-.1,.5));' +
    'float d=max(dot(N,L1),0.),d2=max(dot(N,L2),0.);vec3 al=pow(vC,vec3(2.2));' +
    'vec3 c=al*(vec3(.42,.43,.46)+vec3(.95,.92,.88)*d*.62+vec3(.4,.45,.55)*d2*.18);' +
    'c+=vec3(pow(max(dot(N,normalize(L1+vec3(0.,0.,1.))),0.),30.)*.12);' +
    'gl_FragColor=vec4(pow(min(c,vec3(1.)),vec3(1./2.2)),1.);}';

  function hex(c) { var n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  function kameraAnsicht() {
    var daten = window.SZ_KAM.daten(), ov = document.createElement('div'), strom = null, zu = false;
    ov.className = 'sz-kam'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Schriftzug an der Wand ansehen');
    ov.innerHTML = '<video playsinline autoplay muted></video><canvas></canvas><div class="sz-kam-a4"></div><div class="sz-kam-fehler" hidden></div>' +
      '<div class="sz-kam-bed"><p>Kamera auf die Wand richten und eine Bankkarte an die Wand halten. Den gestrichelten Rahmen über die Karte schieben und die Größe per Regler oder mit zwei Fingern angleichen. Dann hat der Schriftzug seine echte Größe. Den Schriftzug verschieben Sie mit einem Finger.</p>' +
      '<div class="sz-kam-zeile"><label for="sz-kam-ref">Maßstab</label><select id="sz-kam-ref"><option value="85.6x54">Bankkarte</option><option value="210x297">A4-Blatt</option><option value="80x80">Lichtschalter (ca.)</option></select></div>' +
      '<div class="sz-kam-zeile"><label for="sz-kam-d">Abstand</label><input id="sz-kam-d" type="range" min="0.4" max="6" step="0.05" value="1.5"><output for="sz-kam-d"></output></div>' +
      '<div class="sz-kam-knoepfe"><button type="button" id="sz-kam-a4">Rahmen aus</button><button type="button" id="sz-kam-foto">Foto speichern</button><button type="button" class="zu" id="sz-kam-zu">Schließen</button></div></div>';
    document.body.appendChild(ov); document.documentElement.style.overflow = 'hidden';
    var video = ov.querySelector('video'), cv = ov.querySelector('canvas'), a4 = ov.querySelector('.sz-kam-a4'), fehler = ov.querySelector('.sz-kam-fehler');
    var ref = ov.querySelector('#sz-kam-ref'), regler = ov.querySelector('#sz-kam-d'), aus = ov.querySelector('output');
    var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true, preserveDrawingBuffer: true });
    var st = { off: null, n: 0, buf: null, prog: null, U: {}, A: {} }, dpr = Math.min(window.devicePixelRatio || 1, 2);

    function schliessen() {
      if (zu) { return; } zu = true;
      if (strom) { strom.getTracks().forEach(function (t) { t.stop(); }); }
      window.removeEventListener('resize', zeichne); window.removeEventListener('keydown', taste);
      document.documentElement.style.overflow = ''; ov.remove();
      var lc = gl.getExtension('WEBGL_lose_context'); if (lc) { lc.loseContext(); }
    }
    function taste(e) { if (e.key === 'Escape') { schliessen(); } }
    window.addEventListener('keydown', taste);
    ov.querySelector('#sz-kam-zu').addEventListener('click', schliessen);

    function shader(t, q) { var s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (window.console && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('KAM', gl.getShaderInfoLog(s)); } return s; }
    st.prog = gl.createProgram(); gl.attachShader(st.prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(st.prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(st.prog); if (!gl.getProgramParameter(st.prog, gl.LINK_STATUS)) { console.warn('KAM', gl.getProgramInfoLog(st.prog)); }
    ['uS', 'uO', 'uF', 'uD', 'uSh', 'uSF', 'uJ'].forEach(function (n) { st.U[n] = gl.getUniformLocation(st.prog, n); });
    ['aP', 'aN', 'aC'].forEach(function (n) { st.A[n] = gl.getAttribLocation(st.prog, n); });

    // Buchstaben in Originalgröße (mm), Mitte des Schriftzugs im Ursprung
    function bauen(font) {
      var r = window.SZ_SZENEN.teile(font, daten.text), sk = daten.hMm / 100, sz = daten.dMm / 10, v = [], i, o;
      r.teile.forEach(function (t) {
        var col = hex(daten.farben[t.i] || '#cccccc'), bx = (t.x - r.breite / 2) * sk, m = t.m;
        for (i = 0; i < m.n; i++) { o = i * 6; v.push(m.daten[o] * sk + bx, m.daten[o + 1] * sk - daten.hMm / 2, m.daten[o + 2] * sz, m.daten[o + 3], m.daten[o + 4], m.daten[o + 5], col[0], col[1], col[2]); }
      });
      st.n = v.length / 9; st.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, st.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    }

    function brennweite(cw, ch) {            // Bildschirm-Pixel; Annahme: lange Bildseite ≈ 69° Sichtfeld (typische Hauptkamera)
      var vw = video.videoWidth || 3, vh = video.videoHeight || 4, s = Math.max(cw / vw, ch / vh);
      return (Math.max(vw, vh) / 2) / Math.tan(34.5 * Math.PI / 180) * s;
    }
    function zeichne() {
      if (zu || !st.buf) { return; }
      var cw = ov.clientWidth, ch = ov.clientHeight, D = +regler.value * 1000, F = brennweite(cw, ch), ppm = F / D;
      if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
      if (!st.off) { st.off = [cw / 2, ch * 0.4]; }
      if (!rahmenPos) { rahmenPos = [cw * 0.08, ch * 0.12]; setzeRahmen(); }
      aus.textContent = (+regler.value).toFixed(2).replace('.', ',') + ' m';
      var rm = ref.value.split('x'); a4.style.width = (+rm[0] * ppm) + 'px'; a4.style.height = (+rm[1] * ppm) + 'px'; a4.textContent = ref.options[ref.selectedIndex].text;
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(st.prog); gl.bindBuffer(gl.ARRAY_BUFFER, st.buf);
      gl.enableVertexAttribArray(st.A.aP); gl.vertexAttribPointer(st.A.aP, 3, gl.FLOAT, false, 36, 0);
      gl.enableVertexAttribArray(st.A.aN); gl.vertexAttribPointer(st.A.aN, 3, gl.FLOAT, false, 36, 12);
      gl.enableVertexAttribArray(st.A.aC); gl.vertexAttribPointer(st.A.aC, 3, gl.FLOAT, false, 36, 24);
      gl.uniform2f(st.U.uS, cw, ch); gl.uniform2f(st.U.uO, st.off[0], st.off[1]); gl.uniform1f(st.U.uF, F); gl.uniform1f(st.U.uD, D);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
      gl.uniform1f(st.U.uSh, 1); gl.uniform1f(st.U.uSF, 1);                                                     // weicher Schatten auf der Wand
      var sp = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [2.2, 2.2], [-2.2, 2.2], [2.2, -2.2], [-2.2, -2.2], [5, 5], [-5, 5], [5, -5]], k;
      for (k = 0; k < sp.length; k++) { gl.uniform2f(st.U.uJ, sp[k][0] * 1.2 + 4, sp[k][1] * 1.2 - 4); gl.drawArrays(gl.TRIANGLES, 0, st.n); }
      gl.uniform1f(st.U.uSh, 0); gl.uniform1f(st.U.uSF, 0); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.drawArrays(gl.TRIANGLES, 0, st.n);
    }
    regler.addEventListener('input', zeichne); ref.addEventListener('change', zeichne); window.addEventListener('resize', zeichne);
    video.addEventListener('loadedmetadata', zeichne);
    ov.querySelector('#sz-kam-a4').addEventListener('click', function (e) { a4.hidden = !a4.hidden; e.target.textContent = a4.hidden ? 'Rahmen an' : 'Rahmen aus'; });

    // Ziehen: Schriftzug (ein Finger), Referenzrahmen (am Rahmen), Abstand per Zwei-Finger-Geste
    var zeiger = {}, geste = null, rahmenPos = null;
    function anzahl() { return Object.keys(zeiger).length; }
    function abstand2() { var k = Object.keys(zeiger); return Math.hypot(zeiger[k[0]].x - zeiger[k[1]].x, zeiger[k[0]].y - zeiger[k[1]].y); }
    function setzeRahmen() { if (rahmenPos) { a4.style.left = rahmenPos[0] + 'px'; a4.style.top = rahmenPos[1] + 'px'; } }
    ov.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.sz-kam-bed')) { return; }
      zeiger[e.pointerId] = { x: e.clientX, y: e.clientY };
      try { ov.setPointerCapture(e.pointerId); } catch (x) { /* ignorieren */ }
      if (anzahl() === 1) {
        var r = a4.getBoundingClientRect(), imR = !a4.hidden && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        geste = imR ? { art: 'rahmen', x: e.clientX, y: e.clientY, p: [r.left, r.top] } : { art: 'text', x: e.clientX, y: e.clientY, o: st.off.slice() };
      } else if (anzahl() === 2) { geste = { art: 'zoom', d0: abstand2(), D0: +regler.value }; }
    });
    ov.addEventListener('pointermove', function (e) {
      if (!zeiger[e.pointerId] || !geste) { return; }
      zeiger[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (geste.art === 'zoom' && anzahl() >= 2) { regler.value = Math.max(0.4, Math.min(6, geste.D0 * geste.d0 / Math.max(10, abstand2()))); }
      else if (geste.art === 'rahmen') { rahmenPos = [geste.p[0] + e.clientX - geste.x, geste.p[1] + e.clientY - geste.y]; setzeRahmen(); }
      else if (geste.art === 'text') { st.off = [geste.o[0] + e.clientX - geste.x, geste.o[1] + e.clientY - geste.y]; }
      zeichne();
    });
    function ende(e) { delete zeiger[e.pointerId]; geste = anzahl() === 1 ? (function () { var k = Object.keys(zeiger)[0], p = zeiger[k]; return { art: 'text', x: p.x, y: p.y, o: st.off.slice() }; })() : null; }
    ov.addEventListener('pointerup', ende); ov.addEventListener('pointercancel', ende);

    ov.querySelector('#sz-kam-foto').addEventListener('click', function () {
      var cw = cv.width, ch = cv.height, o = document.createElement('canvas'); o.width = cw; o.height = ch;
      var c = o.getContext('2d'), vw = video.videoWidth, vh = video.videoHeight;
      if (vw) { var s = Math.max(cw / vw, ch / vh), w = vw * s, h = vh * s; c.drawImage(video, (cw - w) / 2, (ch - h) / 2, w, h); } else { c.fillStyle = '#888'; c.fillRect(0, 0, cw, ch); }
      zeichne(); c.drawImage(cv, 0, 0);
      o.toBlob(function (b) { if (!b) { return; } var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Schriftzug-Vorschau.png'; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png');
    });

    daten.font.then(bauen).then(zeichne).catch(function () { fehler.hidden = false; fehler.textContent = 'Der Schriftzug konnte nicht berechnet werden.'; });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }).then(function (s) {
      if (zu) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      strom = s; video.srcObject = s; video.play().catch(function () {});
    }).catch(function () { fehler.hidden = false; fehler.textContent = 'Die Kamera ist nicht verfügbar oder der Zugriff wurde abgelehnt. Sie sehen den Schriftzug trotzdem in Originalgröße, aber ohne Kamerabild.'; ov.style.background = '#555'; });
  }

  // ---------- AR: Schriftzug als 3D-Modell (GLB) in Originalgröße an der Wand platzieren (Android: Scene Viewer/WebXR, iPhone: AR Quick Look) ----------
  function glbBauen(daten, font) {
    var r = window.SZ_SZENEN.teile(font, daten.text), sk = daten.hMm / 100, sz = daten.dMm / 10, P = [], N = [], C = [], i, o;
    r.teile.forEach(function (t) {
      var col = hex(daten.farben[t.i] || '#cccccc').map(function (v) { return Math.pow(v, 2.2); }), bx = (t.x - r.breite / 2) * sk, m = t.m;
      for (i = 0; i < m.n; i++) {
        o = i * 6;
        P.push((m.daten[o] * sk + bx) / 1000, (m.daten[o + 1] * sk - daten.hMm / 2) / 1000, (m.daten[o + 2] * sz) / 1000);
        N.push(m.daten[o + 3], m.daten[o + 4], m.daten[o + 5]); C.push(col[0], col[1], col[2]);
      }
    });
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (i = 0; i < P.length; i += 3) { for (var k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); } }
    var bin = new Float32Array(P.length * 3); bin.set(P, 0); bin.set(N, P.length); bin.set(C, P.length * 2);
    var bytes = P.length * 4, n = P.length / 3;
    var json = {
      asset: { version: '2.0', generator: '3Dprintedparts' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'Schriftzug' }],
      meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, material: 0, mode: 4 }] }],
      materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.55 }, doubleSided: true }],
      accessors: [
        { bufferView: 0, componentType: 5126, count: n, type: 'VEC3', min: mn, max: mx },
        { bufferView: 1, componentType: 5126, count: n, type: 'VEC3' },
        { bufferView: 2, componentType: 5126, count: n, type: 'VEC3' }],
      bufferViews: [0, 1, 2].map(function (j) { return { buffer: 0, byteOffset: j * bytes, byteLength: bytes, target: 34962 }; }),
      buffers: [{ byteLength: bytes * 3 }]
    };
    var js = new TextEncoder().encode(JSON.stringify(json)), pad = (4 - js.length % 4) % 4, jb = new Uint8Array(js.length + pad).fill(32); jb.set(js);
    var total = 12 + 8 + jb.length + 8 + bin.byteLength, buf = new ArrayBuffer(total), dv = new DataView(buf), u8 = new Uint8Array(buf), p = 0;
    dv.setUint32(p, 0x46546C67, true); dv.setUint32(p + 4, 2, true); dv.setUint32(p + 8, total, true); p += 12;
    dv.setUint32(p, jb.length, true); dv.setUint32(p + 4, 0x4E4F534A, true); u8.set(jb, p + 8); p += 8 + jb.length;
    dv.setUint32(p, bin.byteLength, true); dv.setUint32(p + 4, 0x004E4942, true); u8.set(new Uint8Array(bin.buffer), p + 8);
    return new Blob([buf], { type: 'model/gltf-binary' });
  }
  var mvLaden = null;
  function modelViewerLaden() {
    if (customElements.get('model-viewer')) { return Promise.resolve(); }
    if (!mvLaden) {
      mvLaden = new Promise(function (ok, nein) {
        var s = document.createElement('script'); s.type = 'module'; s.src = 'vendor/model-viewer.min.js?v=1'; s.onload = function () { customElements.whenDefined('model-viewer').then(ok); }; s.onerror = nein; document.head.appendChild(s);
      });
    }
    return mvLaden;
  }
  function arAnsicht() {
    var daten = window.SZ_KAM.daten(), ov = document.createElement('div'), url = null;
    ov.className = 'sz-ar'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Schriftzug in Ihrem Raum ansehen');
    ov.innerHTML = '<div class="sz-ar-kopf"><b>In Ihrem Raum ansehen</b><button type="button" class="sz-ar-zu" aria-label="Schließen">✕</button></div><div class="sz-ar-ziel"><p class="sz-ar-status">Modell wird berechnet …</p></div>' +
      '<div class="sz-ar-fuss"><p class="sz-ar-text">Tippen Sie auf „In Ihrem Raum ansehen“, richten Sie die Kamera auf die Wand und bewegen Sie das Handy langsam. Der Schriftzug erscheint in Originalgröße und lässt sich verschieben.</p><button type="button" class="knopf hell sz-ar-alt" hidden>Einfache Kamera-Ansicht</button></div>';
    document.body.appendChild(ov); document.documentElement.style.overflow = 'hidden';
    var ziel = ov.querySelector('.sz-ar-ziel'), status = ov.querySelector('.sz-ar-status'), alt = ov.querySelector('.sz-ar-alt');
    function zu() { if (url) { URL.revokeObjectURL(url); } document.documentElement.style.overflow = ''; ov.remove(); window.removeEventListener('keydown', taste); }
    function taste(e) { if (e.key === 'Escape') { zu(); } }
    window.addEventListener('keydown', taste);
    ov.querySelector('.sz-ar-zu').addEventListener('click', zu);
    alt.addEventListener('click', function () { zu(); kameraAnsicht(); });
    daten.font.then(function (font) { url = URL.createObjectURL(glbBauen(daten, font)); return modelViewerLaden(); }).then(function () {
      var mv = document.createElement('model-viewer');
      mv.setAttribute('src', url); mv.setAttribute('alt', '3D-Schriftzug ' + daten.text); mv.setAttribute('ar', ''); mv.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
      mv.setAttribute('ar-placement', 'wall'); mv.setAttribute('ar-scale', 'fixed'); mv.setAttribute('camera-controls', ''); mv.setAttribute('shadow-intensity', '0.9');
      mv.setAttribute('interaction-prompt', 'none'); mv.setAttribute('exposure', '1.05'); mv.setAttribute('touch-action', 'pan-y');
      mv.innerHTML = '<button slot="ar-button" type="button" class="knopf sz-ar-start">In Ihrem Raum ansehen</button>';
      ziel.innerHTML = ''; ziel.appendChild(mv);
      window.setTimeout(function () { if (!mv.canActivateAR) { alt.hidden = !kameraOk; ov.querySelector('.sz-ar-text').textContent = 'AR wird auf diesem Gerät oder in diesem Browser nicht unterstützt (iPhone: Safari, Android: Chrome). Sie sehen den Schriftzug hier in 3D, oder nutzen die einfache Kamera-Ansicht.'; } }, 2500);
    }).catch(function () { status.textContent = 'Die AR-Ansicht konnte nicht geladen werden.'; alt.hidden = !kameraOk; });
  }
  knopf.textContent = 'In Ihrem Raum ansehen (AR)';
  knopf.addEventListener('click', arAnsicht);
})();
