/* Sonorix Web · dsp.js — grafo Web Audio: EQ de 7 bandas, Sono 3D (HRTF/ancho), Sono Motion, estudio (compresor, calidez, crossfeed, voz, mono), karaoke y normalización */
(function () {
  const SX = window.SX; const AC = window.AudioContext || window.webkitAudioContext;
  const D = SX.dsp = { ctx: null, ready: false, supported: !!AC, decks: [], level: 0 };
  let n = {}, eq = [], motionT = 0, orient = { a: 0, g: 0 }, pointerX = 0, normT = 0, normGain = 1, normSamples = [];
  const g = (v) => { const x = D.ctx.createGain(); x.gain.value = v == null ? 1 : v; return x; };
  const bq = (type, f, q, gain) => { const b = D.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (gain != null) b.gain.value = gain; return b; };
  const ramp = (p, v, t) => { try { p.cancelScheduledValues(D.ctx.currentTime); p.setTargetAtTime(v, D.ctx.currentTime, t || 0.04); } catch (e) { p.value = v; } };
  function impulse(sec, decay) { const r = D.ctx.sampleRate, len = Math.floor(r * sec); const b = D.ctx.createBuffer(2, len, r); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); } return b; }
  D.init = function () {
    if (D.ready) return true; if (!AC) return false;
    try { D.ctx = new AC({ latencyHint: 'playback' }); } catch (e) { D.ctx = new AC(); }
    const c = D.ctx; n.mix = g(); n.pre = g(); n.norm = g();
    eq = SX.config.eqBands.map((f, i, a) => bq(i === 0 ? 'lowshelf' : i === a.length - 1 ? 'highshelf' : 'peaking', f, 1.0, 0));
    n.warmL = bq('lowshelf', 220, 0.7, 0); n.warmH = bq('highshelf', 7500, 0.7, 0); n.voice = bq('peaking', 2800, 0.9, 0);
    // Karaoke (quitar voz central) y mono: redes secas/húmedas
    const stage = (name, build) => { n[name + 'In'] = g(); n[name + 'Dry'] = g(1); n[name + 'Wet'] = g(0); n[name + 'Out'] = g(); n[name + 'In'].connect(n[name + 'Dry']).connect(n[name + 'Out']); build(n[name + 'In'], n[name + 'Wet']); n[name + 'Wet'].connect(n[name + 'Out']); };
    stage('kar', (inp, wet) => { const sp = c.createChannelSplitter(2), mg = c.createChannelMerger(2); const ll = g(1), rl = g(-1), rr = g(1), lr = g(-1); inp.connect(sp); sp.connect(ll, 0); sp.connect(rl, 1); sp.connect(rr, 1); sp.connect(lr, 0); ll.connect(mg, 0, 0); rl.connect(mg, 0, 0); rr.connect(mg, 0, 1); lr.connect(mg, 0, 1); mg.connect(wet); });
    stage('mono', (inp, wet) => { const sp = c.createChannelSplitter(2), mg = c.createChannelMerger(2); [0, 1].forEach((i) => { const a = g(.5); sp.connect(a, i); a.connect(mg, 0, 0); const b = g(.5); sp.connect(b, i); b.connect(mg, 0, 1); }); inp.connect(sp); mg.connect(wet); });
    stage('xf', (inp, wet) => { const sp = c.createChannelSplitter(2), mg = c.createChannelMerger(2); const dl = g(.8), dr = g(.8), cl = bq('lowpass', 700, .7), cr = bq('lowpass', 700, .7), xl = g(.45), xr = g(.45), dly1 = c.createDelay(.01), dly2 = c.createDelay(.01); dly1.delayTime.value = dly2.delayTime.value = 0.0003; inp.connect(sp); sp.connect(dl, 0); sp.connect(dr, 1); dl.connect(mg, 0, 0); dr.connect(mg, 0, 1); sp.connect(cl, 0); cl.connect(dly1).connect(xl); xl.connect(mg, 0, 1); sp.connect(cr, 1); cr.connect(dly2).connect(xr); xr.connect(mg, 0, 0); mg.connect(wet); });
    // Espacial: HRTF (auriculares) y ensanchado M/S (altavoces)
    n.spIn = g(); n.spDry = g(1); n.spOut = g(); n.spIn.connect(n.spDry).connect(n.spOut);
    { const sp = c.createChannelSplitter(2), mg = c.createGain(); n.hrWet = g(0); n.pL = c.createPanner(); n.pR = c.createPanner(); [n.pL, n.pR].forEach((p) => { p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 0.4; }); n.spIn.connect(sp); sp.connect(n.pL, 0); sp.connect(n.pR, 1); n.pL.connect(mg); n.pR.connect(mg); mg.connect(n.hrWet).connect(n.spOut); }
    { const sp = c.createChannelSplitter(2), mg = c.createChannelMerger(2); n.wdWet = g(0); const m1 = g(.5), m2 = g(.5), s1 = g(.5), s2 = g(-.5); n.side = g(1); n.sideInv = g(-1); n.mid = g(1); n.spIn.connect(sp); sp.connect(m1, 0); sp.connect(m2, 1); sp.connect(s1, 0); sp.connect(s2, 1); m1.connect(n.mid); m2.connect(n.mid); s1.connect(n.side); s2.connect(n.side); n.side.connect(n.sideInv); n.mid.connect(mg, 0, 0); n.mid.connect(mg, 0, 1); n.side.connect(mg, 0, 0); n.sideInv.connect(mg, 0, 1); mg.connect(n.wdWet).connect(n.spOut); }
    n.bassS = bq('lowshelf', 120, .7, 0); n.room = c.createConvolver(); n.room.buffer = impulse(1.8, 2.6); n.roomWet = g(0); n.roomDry = g(1); n.roomOut = g();
    n.comp = c.createDynamicsCompressor(); n.compDry = g(1); n.compWet = g(0); n.compOut = g();
    n.lim = c.createDynamicsCompressor(); n.lim.threshold.value = -1.5; n.lim.knee.value = 0; n.lim.ratio.value = 20; n.lim.attack.value = .003; n.lim.release.value = .1;
    n.night = bq('lowpass', 22000, .5); n.master = g(SX.settings.get('volume') || .8); n.an = c.createAnalyser(); n.an.fftSize = 2048; n.an.smoothingTimeConstant = .8; n.rec = c.createMediaStreamDestination();
    // Cadena
    n.mix.connect(n.norm); n.norm.connect(n.pre); let p = n.pre; eq.forEach((f) => { p.connect(f); p = f; }); p.connect(n.warmL); n.warmL.connect(n.warmH); n.warmH.connect(n.voice); n.voice.connect(n.karIn); n.karOut.connect(n.monoIn); n.monoOut.connect(n.xfIn); n.xfOut.connect(n.spIn);
    n.spOut.connect(n.bassS); n.bassS.connect(n.roomDry); n.bassS.connect(n.room); n.room.connect(n.roomWet); n.roomDry.connect(n.roomOut); n.roomWet.connect(n.roomOut);
    n.roomOut.connect(n.compDry); n.roomOut.connect(n.comp); n.comp.connect(n.compWet); n.compDry.connect(n.compOut); n.compWet.connect(n.compOut); n.compOut.connect(n.night); n.night.connect(n.lim); n.lim.connect(n.master); n.master.connect(n.an); n.an.connect(c.destination); n.master.connect(n.rec);
    D.ready = true; D.apply(); D.startLoops(); return true;
  };
  D.resume = () => { if (D.ctx && D.ctx.state === 'suspended') return D.ctx.resume().catch(() => {}); };
  /** Conecta un <audio> al grafo. Devuelve el nodo de ganancia del deck (para crossfade). */
  D.attach = (el) => { if (!D.init()) return null; const src = D.ctx.createMediaElementSource(el), gain = g(1), filt = bq('lowpass', 22000, .5); src.connect(filt); filt.connect(gain); gain.connect(n.mix); return { src, gain, filt }; };
  D.volume = (v) => { if (D.ready) ramp(n.master.gain, Math.pow(v, 1.6), 0.03); };
  D.apply = function () {
    if (!D.ready) return; const S = SX.settings; const e = S.get('eq'), s3 = S.get('sono3d'), mo = S.get('motion'), st = S.get('studio');
    eq.forEach((f, i) => ramp(f.gain, e.on ? (e.bands[i] || 0) : 0)); ramp(n.pre.gain, Math.pow(10, (e.on ? e.pre : 0) / 20));
    ramp(n.warmL.gain, st.warmth * 0.06); ramp(n.warmH.gain, -st.warmth * 0.05); ramp(n.voice.gain, st.voice * 0.06);
    const xf = st.crossfeed / 100; ramp(n.xfDry.gain, 1 - xf); ramp(n.xfWet.gain, xf);
    ramp(n.monoDry.gain, st.mono ? 0 : 1); ramp(n.monoWet.gain, st.mono ? 1 : 0);
    const spOn = s3.on || mo.on; const hr = spOn && (mo.on || s3.mode === 'headphones'), wd = s3.on && !mo.on && s3.mode === 'speakers';
    ramp(n.spDry.gain, spOn ? 0 : 1); ramp(n.hrWet.gain, hr ? 1 : 0); ramp(n.wdWet.gain, wd ? 1 : 0);
    ramp(n.side.gain, s3.width / 100); ramp(n.bassS.gain, s3.on ? s3.bass * 0.12 : 0); ramp(n.roomWet.gain, s3.on ? s3.room / 100 * 0.55 : 0); ramp(n.roomDry.gain, s3.on ? 1 - s3.room / 400 : 1);
    const ca = st.comp || st.night ? 1 : 0; ramp(n.compWet.gain, ca); ramp(n.compDry.gain, 1 - ca); n.comp.threshold.value = st.night ? -42 : -10 - st.compAmt * 0.3; n.comp.ratio.value = st.night ? 10 : 2 + st.compAmt * 0.1; n.comp.attack.value = .01; n.comp.release.value = .25; n.comp.knee.value = 12;
    ramp(n.night.frequency, st.night ? 9000 : 22000); n.lim.threshold.value = st.limiter ? -1.5 : 0;
    D.spatialPos(); D.volume(S.get('volume'));
  };
  D.crossfeedAmount = () => SX.settings.get('studio.crossfeed');
  D.setKaraoke = (on) => { if (!D.ready) return; ramp(n.karDry.gain, on ? 0 : 1); ramp(n.karWet.gain, on ? 1 : 0); D.karaoke = !!on; };
  D.spatialPos = function () {
    if (!D.ready) return; const s3 = SX.settings.get('sono3d'), mo = SX.settings.get('motion'); const t = D.ctx.currentTime; let off = 0;
    if (mo.on) { if (mo.mode === 'orbit') off = (performance.now() / 1000) * (mo.speed / 100) * Math.PI * 2 * 0.25; else if (mo.mode === 'pin') off = mo.pin * Math.PI / 180; else if (mo.mode === 'device') off = (orient.a || 0) * Math.PI / 180; else if (mo.mode === 'pointer') off = pointerX * Math.PI * 0.9; }
    const base = (30 * (s3.on ? s3.width : 100) / 100) * Math.PI / 180; const dist = 1 + (s3.on ? s3.depth : 20) / 12 + (mo.on ? (mo.radius - 50) / 40 : 0);
    const set = (p, az) => { const x = Math.sin(az) * dist, z = -Math.cos(az) * dist; p.positionX.setTargetAtTime(x, t, .05); p.positionZ.setTargetAtTime(z, t, .05); p.positionY.value = 0; };
    set(n.pL, -base + off); set(n.pR, base + off); D.pos = { l: -base + off, r: base + off, d: dist };
  };
  D.startLoops = function () {
    clearInterval(motionT); motionT = setInterval(() => { if (SX.settings.get('motion.on') && D.ctx.state === 'running') { D.spatialPos(); SX.bus.emit('dsp:pos', D.pos); } }, 60);
    // Normalización de volumen (AGC lento)
    clearInterval(normT); const buf = new Float32Array(1024); normT = setInterval(() => {
      if (!D.ready || D.ctx.state !== 'running') return; n.an.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; const rms = Math.sqrt(s / buf.length); D.level = rms;
      if (!SX.settings.get('normalize')) { ramp(n.norm.gain, 1, .5); return; } if (rms < .005) return; normSamples.push(rms); if (normSamples.length > 40) normSamples.shift();
      const avg = normSamples.reduce((a, b) => a + b, 0) / normSamples.length; const target = 0.12, want = SX.clamp(target / avg, 0.5, 2); normGain = normGain + (want - normGain) * 0.08; ramp(n.norm.gain, normGain, .6);
    }, 250);
    window.addEventListener('deviceorientation', (e) => { orient = { a: e.alpha || 0, g: e.gamma || 0 }; }); window.addEventListener('pointermove', (e) => { pointerX = (e.clientX / innerWidth) * 2 - 1; }, { passive: true });
  };
  D.resetNorm = () => { normSamples = []; normGain = 1; };
  D.requestOrientation = async () => { try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) return (await DeviceOrientationEvent.requestPermission()) === 'granted'; } catch (e) {} return !!window.DeviceOrientationEvent; };
  D.bars = (count) => { if (!D.ready) return new Uint8Array(count); const d = new Uint8Array(n.an.frequencyBinCount); n.an.getByteFrequencyData(d); const out = new Uint8Array(count), step = Math.floor(d.length * 0.7 / count); for (let i = 0; i < count; i++) { let m = 0; for (let j = 0; j < step; j++) m = Math.max(m, d[i * step + j + 2] || 0); out[i] = m; } return out; };
  D.wave = (size) => { const out = new Uint8Array(size || 512); if (D.ready) n.an.getByteTimeDomainData(out); return out; };
  D.recStream = () => { D.init(); return n.rec.stream; };
  D.node = (k) => n[k]; D.mixIn = () => n.mix; D.eqNodes = () => eq;
  D.response = (w) => { // curva de respuesta del EQ (cálculo analítico RBJ, no necesita AudioContext)
    const e = SX.settings.get('eq'), fs = 44100, out = new Float32Array(w);
    const mag = (type, f0, Q, db, f) => { const A = Math.pow(10, db / 40), w0 = 2 * Math.PI * f0 / fs, c = Math.cos(w0), sn = Math.sin(w0); let b0, b1, b2, a0, a1, a2;
      if (type === 'peaking') { const al = sn / (2 * Q); b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
      else { const al = sn / 2 * Math.SQRT2, k = 2 * Math.sqrt(A) * al; if (type === 'lowshelf') { b0 = A * ((A + 1) - (A - 1) * c + k); b1 = 2 * A * ((A - 1) - (A + 1) * c); b2 = A * ((A + 1) - (A - 1) * c - k); a0 = (A + 1) + (A - 1) * c + k; a1 = -2 * ((A - 1) + (A + 1) * c); a2 = (A + 1) + (A - 1) * c - k; } else { b0 = A * ((A + 1) + (A - 1) * c + k); b1 = -2 * A * ((A - 1) + (A + 1) * c); b2 = A * ((A + 1) + (A - 1) * c - k); a0 = (A + 1) - (A - 1) * c + k; a1 = 2 * ((A - 1) - (A + 1) * c); a2 = (A + 1) - (A - 1) * c - k; } }
      const ww = 2 * Math.PI * f / fs, cw = Math.cos(ww), c2 = Math.cos(2 * ww); const num = b0 * b0 + b1 * b1 + b2 * b2 + 2 * (b0 * b1 + b1 * b2) * cw + 2 * b0 * b2 * c2, den = a0 * a0 + a1 * a1 + a2 * a2 + 2 * (a0 * a1 + a1 * a2) * cw + 2 * a0 * a2 * c2; return 10 * Math.log10(Math.max(1e-12, num / den)); };
    for (let i = 0; i < w; i++) { const f = 20 * Math.pow(1000, i / (w - 1)); let sum = 0; SX.config.eqBands.forEach((fr, k) => { const g = e.bands[k] || 0; if (g) sum += mag(k === 0 ? 'lowshelf' : k === 6 ? 'highshelf' : 'peaking', fr, 1, g, f); }); out[i] = sum; } return out;
  };
  SX.bus.on('settings', (p) => { if (/^(eq|sono3d|motion|studio|normalize|volume)/.test(p) || p === '*') D.apply(); });
})();
