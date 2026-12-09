/* Sonorix · js/particles.js
   Partículas guiadas por el scroll: se forman y se reforman de continuo
   (flujos de sonido → logo → cada función de la app). */
(function () {
  var cv = document.getElementById('cv'); if (!cv || typeof LOGO_PTS === 'undefined') return;
  var cx = cv.getContext('2d'), rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var story = document.querySelector('.story'), stage = document.querySelector('.stage');
  var sc = [].slice.call(document.querySelectorAll('.sc')), fh = document.querySelector('.fh'), ft = document.querySelector('.ft');
  var tabs = document.getElementById('ft'), fd = document.getElementById('fd'), sd = document.querySelector('.sd');
  var N = innerWidth < 700 ? 1500 : 3400, TAU = Math.PI * 2, R = Math.random, dpr = Math.min(devicePixelRatio || 1, 2), W, H, i;

  /* ── generadores de formas: [x, y, z, etiqueta] (etiqueta: ≥0 barra del ecualizador, -2 giro) ── */
  function sph(x, y, z, r, n) { var a = []; for (i = 0; i < n; i++) { var u = R() * 2 - 1, t = R() * TAU, s = Math.sqrt(1 - u * u); a.push([x + r * s * Math.cos(t), y + r * u, z + r * s * Math.sin(t)]); } return a; }
  function ringT(r, n, tilt, w) { var a = []; for (i = 0; i < n; i++) { var t = R() * TAU, q = r + (R() - .5) * w, z = q * Math.sin(t); a.push([q * Math.cos(t), z * Math.sin(tilt), z * Math.cos(tilt)]); } return a; }
  function ring2(x, y, r, n, w) { var a = []; for (i = 0; i < n; i++) { var t = R() * TAU, q = r + (R() - .5) * w; a.push([x + q * Math.cos(t), y + q * Math.sin(t), (R() - .5) * .06]); } return a; }
  function seg(p, q, n, j, tag) { var a = []; for (var k = 0; k < n; k++) { var t = R(); a.push([p[0] + (q[0] - p[0]) * t + (R() - .5) * j, p[1] + (q[1] - p[1]) * t + (R() - .5) * j, (p[2] || 0) + ((q[2] || 0) - (p[2] || 0)) * t + (R() - .5) * j, tag === undefined ? -1 : tag]); } return a; }
  function box(x, y, z, s, n) { var a = []; for (var k = 0; k < n; k++) { var f = R() * 6 | 0, u = (R() - .5) * 2 * s, v = (R() - .5) * 2 * s, w = (f % 2 ? s : -s), p = [u, v, w]; if (f > 3) p = [w, u, v]; else if (f > 1) p = [u, w, v]; a.push([x + p[0], y + p[1], z + p[2], -1]); } return a; }
  function rrect(w, h, r, n) {
    var a = seg([-w + r, h, 0], [w - r, h, 0], n * .2, .02).concat(seg([w, h - r, 0], [w, -h + r, 0], n * .3, .02), seg([w - r, -h, 0], [-w + r, -h, 0], n * .2, .02), seg([-w, -h + r, 0], [-w, h - r, 0], n * .3, .02));
    [[w - r, h - r, 0], [w - r, -h + r, -Math.PI / 2], [-w + r, -h + r, Math.PI], [-w + r, h - r, Math.PI / 2]].forEach(function (c) { for (var k = 0; k < n * .0375; k++) { var t = c[2] + R() * Math.PI / 2; a.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), 0, -1]); } });
    return a;
  }
  function fit(a) {
    for (var k = a.length - 1; k > 0; k--) { var j = R() * (k + 1) | 0, tmp = a[k]; a[k] = a[j]; a[j] = tmp; }
    var p = new Float32Array(N * 3), q = new Float32Array(N);
    for (k = 0; k < N; k++) { var s = a[k % a.length], jt = k < a.length ? 0 : .012; p[k * 3] = s[0] + (R() - .5) * jt; p[k * 3 + 1] = s[1] + (R() - .5) * jt; p[k * 3 + 2] = s[2] + (R() - .5) * jt; q[k] = s[3] === undefined ? -1 : s[3]; }
    return { p: p, q: q };
  }
  function streams(k) { var a = []; for (i = 0; i < N; i++) { var s = i % 2 ? 1 : -1, t = R(), x = 1.75 - t * 1.3, y = .5 - t * .3 + Math.sin(t * 9) * .07 + (R() - .5) * .3 * (1 - t * .5); a.push([s * x * k, (s > 0 ? y - .25 : y) * k, (R() - .5) * .6, -1]); } return a; }
  function logo() { var a = []; for (var k = 0; k < LOGO_PTS.length; k += 2) a.push([LOGO_PTS[k] * .85, LOGO_PTS[k + 1] * .85, (R() - .5) * .1, -1]); return a; }
  function letras() { var L = [1, .7, 1.2, .6, .9], s = 4.4, a = []; L.forEach(function (l, k) { a = a.concat(seg([-.8, .55 - k * .28, 0], [-.8 + l * 1.4, .55 - k * .28, 0], N * l / s * .9, .035)); }); return a; }
  function sono3d() { /* oyente al centro rodeado de bocinas y ondas envolventes */
    var a = sph(0, 0, 0, .2, N * .1); [[-1, .1, 0], [1, .1, 0], [0, .1, -1], [0, .1, 1], [-.75, .75, .5], [.75, .75, -.5], [-.7, -.6, -.5], [.7, -.6, .5]].forEach(function (p) { a = a.concat(box(p[0], p[1], p[2], .13, N * .045)); });
    return a.concat(ringT(.5, N * .12, 0, .03), ringT(.75, N * .1, 0, .03), ringT(.62, N * .1, 1.5, .03), ringT(.95, N * .08, .6, .03));
  }
  function motion() { var a = sph(0, 0, 0, .13, N * .1); for (i = 0; i < N * .9; i++) { var r = Math.pow(R(), .7) * 1.15, ang = (i % 3) * 2.094 + r * 3.4 + (R() - .5) * .3; a.push([r * Math.cos(ang), r * Math.sin(ang), (R() - .5) * .14, -2]); } return a; }
  function eq() { var h = [.35, .6, .9, .5, 1, .7, .45, .8, .4], a = []; h.forEach(function (v, k) { a = a.concat(seg([-.9 + k * .225, -.7, 0], [-.9 + k * .225, -.7 + v * 1.4, 0], N * v / 6.7 * .95, .05, k)); }); return a.concat(seg([-1, -.76, 0], [1, -.76, 0], N * .05, .02)); }
  function automix() { var a = []; [-.5, .5].forEach(function (x) { [.68, .52, .36, .2].forEach(function (r) { a = a.concat(ring2(x, 0, r, N * .11, .035)); }); a = a.concat(ring2(x, 0, .05, 30, .05)); }); return a; }
  function party() {
    var nd = [[0, 0, 0]], a = []; for (i = 0; i < 8; i++) { var u = 1 - (i + .5) / 4, t = i * 2.4, s = Math.sqrt(Math.max(0, 1 - u * u)); nd.push([.95 * s * Math.cos(t), .95 * u, .95 * s * Math.sin(t)]); }
    nd.forEach(function (p) { a = a.concat(sph(p[0], p[1], p[2], .08, N * .025)); });
    for (var k = 1; k < nd.length; k++) { a = a.concat(seg(nd[0], nd[k], N * .05, .02), seg(nd[k], nd[k % 8 + 1], N * .03, .02)); } return a;
  }
  function karaoke() {
    var a = sph(0, .3, 0, .36, N * .4); for (i = 0; i < N * .15; i++) { var t = R() * TAU, y = -.05 - R() * .5; a.push([.1 * Math.cos(t), y, .1 * Math.sin(t)]); }
    for (i = 0; i < N * .22; i++) { var q = Math.PI + R() * Math.PI; a.push([.56 * Math.cos(q), .3 + .56 * Math.sin(q) * 1.05, (R() - .5) * .06]); }
    return a.concat(seg([-.32, -.75, 0], [.32, -.75, 0], N * .1, .03), seg([0, -.55, 0], [0, -.75, 0], N * .03, .03));
  }
  function canvasM() { /* pantalla vertical con visual en bucle */
    var a = rrect(.52, .98, .12, N * .45); [.1, -.15, -.4].forEach(function (y0, k) { for (i = 0; i < N * .1; i++) { var x = (R() - .5) * .8; a.push([x, y0 + .09 * Math.sin(x * 11 + k * 1.7), 0, -1]); } });
    return a.concat(ring2(0, .5, .16, N * .08, .03), sph(0, .5, 0, .06, N * .03));
  }
  function ai() {
    function star(x, y, k, n) { var a = []; for (var j = 0; j < n; j++) { var t = R() * TAU, s = Math.pow(R(), .6); a.push([x + k * s * Math.pow(Math.cos(t), 3), y + k * s * Math.pow(Math.sin(t), 3), (R() - .5) * .12, -1]); } return a; }
    return star(0, 0, 1, N * .6).concat(star(.8, .6, .28, N * .15), star(-.8, -.55, .2, N * .1), ringT(.55, N * .15, .5, .04));
  }
  var F = [
    { n: 'Letras sincronizadas', d: 'Sigue la letra en tiempo real y compártela como imagen.', g: letras, sp: 0 },
    { n: 'Sono3D', d: 'Sonido espacial: bocinas a tu alrededor con control de amplitud y profundidad.', g: sono3d, sp: 1 },
    { n: 'SonoMotion', d: 'Tu música en movimiento: visuales que fluyen con cada canción.', g: motion, sp: 0 },
    { n: 'Ecualizador', d: 'Ecualizador profesional con perfiles de sonido propios.', g: eq, sp: 0 },
    { n: 'Automix', d: 'Transiciones tipo DJ con tempo y beats sincronizados.', g: automix, sp: 0 },
    { n: 'SonParty', d: 'Escucha en grupo por código, QR, Wi‑Fi, Bluetooth o Internet.', g: party, sp: 1 },
    { n: 'Karaoke', d: 'Quita la voz, canta palabra por palabra y guarda tu toma.', g: karaoke, sp: 1 },
    { n: 'Canvas musicales', d: 'Nuevo en 1.9: visuales en bucle que dan vida a cada canción mientras suena.', g: canvasM, sp: 0 },
    { n: 'SonoAI', d: 'Asistente musical: playlists por ánimo y búsqueda conversacional.', g: ai, sp: 0 }
  ];
  var base = [{ g: function () { return streams(1); }, sp: 0 }, { g: function () { return streams(1.55); }, sp: 0 }, { g: logo, sp: 0, d: 'Tu música, a tu manera. Versión 1.9 ya disponible.' }];
  var SH = base.concat(F), T = SH.length, FI = base.length;
  SH.forEach(function (s) { s.s = fit(s.g()); });
  var P = new Float32Array(N * 3), V = new Float32Array(N), PH = new Float32Array(N), D = new Float32Array(N), SW = new Float32Array(N * 3);
  for (i = 0; i < N; i++) { P[i * 3] = (R() - .5) * 4; P[i * 3 + 1] = (R() - .5) * 3; P[i * 3 + 2] = (R() - .5) * 2; V[i] = .09 + R() * .09; PH[i] = R() * TAU; D[i] = R() * .55; SW[i * 3] = R() * 2 - 1; SW[i * 3 + 1] = R() * 2 - 1; SW[i * 3 + 2] = R() * 2 - 1; }
  tabs.innerHTML = F.map(function (f, k) { return '<button type="button" data-i="' + k + '">' + f.n + '</button>'; }).join('');
  var btn = [].slice.call(tabs.children);
  btn.forEach(function (b) { b.onclick = function () { var h = story.offsetHeight - stage.offsetHeight; scrollTo({ top: story.offsetTop + h * Math.min(.9999, (+b.dataset.i + FI) / (T - 1)), behavior: 'smooth' }); }; });

  var step = -1, oy = -.6, mx = 0, my = 0, yaw = 0, glow = .15, t0 = performance.now(), o = [0, 0, 0];
  function resize() { var r = stage.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  function pt(s, k, t) { /* punto k de la forma s, con animación propia (barras del ecualizador, giro) */
    var p = s.p, j = k * 3, q = s.q[k], x = p[j], y = p[j + 1];
    if (q >= 0) y = -.7 + (y + .7) * (1 + .3 * Math.sin(t * 3 + q * 1.3));
    else if (q === -2) { var a = t * .7, c = Math.cos(a), sn = Math.sin(a); o[0] = x * c - y * sn; y = x * sn + y * c; x = o[0]; }
    o[0] = x; o[1] = y; o[2] = p[j + 2];
  }
  function setStep(s) {
    step = s; var f = s - FI;
    sc.forEach(function (e, k) { e.classList.toggle('on', k === s); });
    fh.classList.toggle('on', s >= 2); ft.classList.toggle('on', s >= 2); sd.classList.toggle('on', s === 0);
    btn.forEach(function (b, k) { b.classList.toggle('on', k === f); });
    if (s >= 2) { fd.classList.add('sw'); setTimeout(function () { fd.textContent = SH[s].d; fd.classList.remove('sw'); }, 220); }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    var r = story.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    var p = Math.max(0, Math.min(.9999, -r.top / (r.height - stage.offsetHeight))), pos = p * (T - 1), a = Math.floor(pos), m = pos - a, s = Math.round(pos);
    if (s !== step) setStep(s);
    var A = SH[a], B = SH[Math.min(T - 1, a + 1)], u = Math.max(0, Math.min(1, (m - .25) / .75)), t = (now - t0) / 1000;
    var S = Math.min(W * .3, H * .31), beat = 1 + .02 * Math.sin(t * 3.2), feat = pos > 2, mid = H * (feat ? .53 : .5);
    oy += (-.6 * Math.max(0, 1 - pos * 1.5) - oy) * .08; glow += ((s === 0 ? .16 : s === 1 ? .1 : .34) - glow) * .05;
    var spin = A.sp + (B.sp - A.sp) * u; yaw += ((spin * t * .3 + (1 - spin) * Math.sin(t * .35) * .2 + mx * .5) - yaw) * .06;
    var c = Math.cos(yaw), sn = Math.sin(yaw), cp = Math.cos(my * .3), sp = Math.sin(my * .3);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, H);
    var g = cx.createRadialGradient(W / 2, mid, 0, W / 2, mid, S * 1.5); g.addColorStop(0, 'rgba(62,143,216,' + glow + ')'); g.addColorStop(1, 'rgba(62,143,216,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter';
    for (var pass = 0; pass < 2; pass++) {
      cx.fillStyle = pass ? '#7db8f0' : '#eef4fc';
      for (i = pass; i < N; i += 2) {
        var j = i * 3, k = rm ? 1 : V[i], q = rm ? (u > .5 ? 1 : 0) : Math.max(0, Math.min(1, u * 1.55 - D[i])); q = q * q * (3 - 2 * q);
        pt(A.s, i, t); var ax = o[0], ay = o[1], az = o[2]; pt(B.s, i, t);
        var w = Math.sin(q * Math.PI) * .35, tx = (ax + (o[0] - ax) * q + SW[j] * w) * beat, ty = (ay + (o[1] - ay) * q + SW[j + 1] * w) * beat, tz = (az + (o[2] - az) * q + SW[j + 2] * w) * beat;
        P[j] += (tx - P[j]) * k; P[j + 1] += (ty - P[j + 1]) * k; P[j + 2] += (tz - P[j + 2]) * k;
        var x = P[j] + (rm ? 0 : Math.sin(t * 1.3 + PH[i]) * .01), y = P[j + 1] + oy + (rm ? 0 : Math.cos(t * 1.1 + PH[i]) * .01), z = P[j + 2];
        var x1 = x * c + z * sn, z1 = -x * sn + z * c, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, f = 1.8 / (1.8 - z2 * .55);
        cx.globalAlpha = Math.max(.25, Math.min(1, .7 + z2 * .35)); var sz = (pass ? 2.1 : 1.6) * f;
        cx.fillRect(W / 2 + x1 * S * f, mid - y1 * S * f, sz, sz);
      }
    }
    cx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
})();
