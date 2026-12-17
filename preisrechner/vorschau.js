/* 3D-Vorschau einer STL-Datei (WebGL, ohne Fremdbibliothek): Ziehen = drehen, Mausrad / Zwei-Finger = zoomen. Die Datei bleibt im Browser. */
(function () {
  'use strict';
  function dreiecke(buf) {
    var dv = new DataView(buf), n0 = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0, P;
    if (n0 > 0 && 84 + n0 * 50 === buf.byteLength) {
      P = new Float32Array(n0 * 9);
      for (var i = 0; i < n0; i++) { var o = 84 + i * 50 + 12; for (var k = 0; k < 9; k++) { P[i * 9 + k] = dv.getFloat32(o + k * 4, true); } }
      return P;
    }
    var s = new TextDecoder().decode(buf), re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g, m, L = [];
    while ((m = re.exec(s))) { L.push(+m[1], +m[2], +m[3]); }
    return new Float32Array(L.slice(0, Math.floor(L.length / 9) * 9));
  }
  function mat4(a) { return a; }
  window.stlVorschau = function (canvas, buf) {
    var gl = null;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true }); } catch (e) { gl = null; }
    if (!gl) { return false; }
    var P = dreiecke(buf), n = P.length / 3;
    if (!n) { return false; }
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], i, k;
    for (i = 0; i < n; i++) { for (k = 0; k < 3; k++) { var v = P[i * 3 + k]; if (v < mn[k]) { mn[k] = v; } if (v > mx[k]) { mx[k] = v; } } }
    var c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], rad = Math.max(1e-6, Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2);
    var D = new Float32Array(n * 6);   // Position (auf Radius 1 normiert) + Flächennormale
    for (i = 0; i < n / 3; i++) {
      var a = i * 9, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], wx = P[a + 6] - P[a], wy = P[a + 7] - P[a + 1], wz = P[a + 8] - P[a + 2];
      var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz) || 1;
      for (k = 0; k < 3; k++) { var o = (i * 3 + k) * 6; D[o] = (P[a + k * 3] - c[0]) / rad; D[o + 1] = (P[a + k * 3 + 1] - c[1]) / rad; D[o + 2] = (P[a + k * 3 + 2] - c[2]) / rad; D[o + 3] = nx / l; D[o + 4] = ny / l; D[o + 5] = nz / l; }
    }
    function sh(t, q) { var s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec3 nn;uniform mat3 R;uniform float z;uniform float asp;varying vec3 vn;void main(){vec3 q=R*p;vn=R*nn;gl_Position=vec4(q.x*z/asp,q.z*z,-q.y*0.4*z,1.0);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 vn;void main(){vec3 N=normalize(vn);if(!gl.frontFacing){}float d=abs(dot(N,normalize(vec3(-0.4,-0.6,0.7))));float f=0.28+0.62*d+0.12*abs(N.z);gl_FragColor=vec4(vec3(0.30,0.40,0.85)*f,1.0);}'.replace('if(!gl.frontFacing){}', '')));
    gl.linkProgram(pr); gl.useProgram(pr);
    var bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(pr, 'p'), ln = gl.getAttribLocation(pr, 'nn');
    gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(ln); gl.vertexAttribPointer(ln, 3, gl.FLOAT, false, 24, 12);
    var uR = gl.getUniformLocation(pr, 'R'), uz = gl.getUniformLocation(pr, 'z'), ua = gl.getUniformLocation(pr, 'asp');
    gl.enable(gl.DEPTH_TEST);
    var yaw = -0.6, pit = 0.5, zoom = 0.62, ptr = {}, abstand = 0, zeich = 0;
    function zeichne() {
      zeich = 0;
      var dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // Z ist oben: erst um Z drehen (yaw), dann um X kippen (pit)
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
      var Rz = [cy, sy, 0, -sy, cy, 0, 0, 0, 1], Rx = [1, 0, 0, 0, cp, sp, 0, -sp, cp], R = new Float32Array(9), r, q, t;
      for (r = 0; r < 3; r++) { for (q = 0; q < 3; q++) { t = 0; for (var m = 0; m < 3; m++) { t += Rx[m * 3 + r] * Rz[q * 3 + m]; } R[q * 3 + r] = t; } }
      gl.uniformMatrix3fv(uR, false, R); gl.uniform1f(uz, zoom); gl.uniform1f(ua, w / h);
      gl.drawArrays(gl.TRIANGLES, 0, n);
    }
    function neu() { if (!zeich) { zeich = requestAnimationFrame(zeichne); } }
    canvas.style.touchAction = 'none';
    canvas.onpointerdown = function (e) { canvas.setPointerCapture(e.pointerId); ptr[e.pointerId] = [e.clientX, e.clientY]; };
    canvas.onpointerup = canvas.onpointercancel = function (e) { delete ptr[e.pointerId]; abstand = 0; };
    canvas.onpointermove = function (e) {
      var ids = Object.keys(ptr); if (!ptr[e.pointerId]) { return; }
      if (ids.length >= 2) {
        ptr[e.pointerId] = [e.clientX, e.clientY]; var A = ptr[ids[0]], B = ptr[ids[1]], d = Math.hypot(A[0] - B[0], A[1] - B[1]);
        if (abstand) { zoom = Math.max(0.2, Math.min(3, zoom * d / abstand)); } abstand = d; neu(); return;
      }
      yaw -= (e.clientX - ptr[e.pointerId][0]) * 0.01; pit = Math.max(-1.5, Math.min(1.5, pit - (e.clientY - ptr[e.pointerId][1]) * 0.01));
      ptr[e.pointerId] = [e.clientX, e.clientY]; neu();
    };
    canvas.onwheel = function (e) { e.preventDefault(); zoom = Math.max(0.2, Math.min(3, zoom * Math.exp(-e.deltaY * 0.0015))); neu(); };
    window.addEventListener('resize', neu);
    zeichne();
    return true;
  };
})();
