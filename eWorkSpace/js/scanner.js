/* Lector de códigos: cámara (html5-qrcode) + lector USB/Bluetooth (funciona como teclado) */
const Scan = (() => {
  let ac;
  const beep = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 1040; g.gain.value = .15; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + .09); navigator.vibrate && navigator.vibrate(50); } catch (_) {} };
  // UPC-A (12 dígitos) y EAN-13 con 0 al inicio son el mismo código
  const canon = c => { c = String(c || '').trim().toUpperCase(); return /^\d{12}$/.test(c) ? '0' + c : c; };
  const gen = () => { const d = '2' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0'); return d + (10 - d.split('').reduce((s, x, i) => s + +x * (i % 2 ? 3 : 1), 0) % 10) % 10; };

  /* Lector físico: ráfaga rápida de teclas (<50 ms) terminada en Enter/Tab */
  let handler = null, buf = '', last = 0, start = '';
  const listen = fn => { handler = fn; };
  addEventListener('keydown', e => {
    if (!handler || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target, now = performance.now();
    if (e.key === 'Enter' || e.key === 'Tab') {
      if (buf.length >= 4) {
        e.preventDefault(); const code = buf; buf = '';
        if (t && 'value' in t) { t.value = start; t.dispatchEvent(new Event('input', { bubbles: true })); }
        beep(); handler(code);
      } else buf = '';
      return;
    }
    if (e.key.length !== 1) return;
    if (now - last > 50) { buf = ''; start = t && 'value' in t ? t.value : ''; }
    buf += e.key; last = now;
  }, true);

  /* Cámara */
  async function cam(host, onCode) {
    host.innerHTML = '<div id="cam-r"></div><div class="cam-bar"><button type="button" class="mini" data-c="sw">⟳ Cambiar cámara</button><button type="button" class="mini" data-c="tf">🔦 Luz</button></div><p class="muted cam-msg"></p>';
    const msg = host.querySelector('.cam-msg');
    if (!window.Html5Qrcode) { msg.textContent = 'No se pudo cargar el lector de cámara (¿sin internet?). Usa el campo manual o un lector USB.'; return { stop: async () => {} }; }
    const Fm = Html5QrcodeSupportedFormats;
    const h = new Html5Qrcode('cam-r', { formatsToSupport: [Fm.EAN_13, Fm.EAN_8, Fm.UPC_A, Fm.UPC_E, Fm.CODE_128, Fm.CODE_39, Fm.ITF, Fm.QR_CODE], experimentalFeatures: { useBarCodeDetectorIfSupported: true }, verbose: false });
    let cams = [], i = 0, on = false, lc = '', lt = 0;
    const ok = txt => { const n = Date.now(); if (txt === lc && n - lt < 1800) return; lc = txt; lt = n; beep(); onCode(txt); };
    const run = async () => {
      if (on) { await h.stop().catch(() => {}); on = false; }
      const id = cams[i] && cams[i].id, src = id || { facingMode: 'environment' };
      const cfg = { fps: 12, qrbox: (w, hh) => ({ width: Math.min(w * .9, 340), height: Math.min(hh * .5, 150) }) };
      const vc = { width: { ideal: 1280 }, height: { ideal: 720 }, ...(id ? { deviceId: { exact: id } } : { facingMode: 'environment' }) };
      try { await h.start(src, { ...cfg, videoConstraints: vc }, ok, () => {}); }
      catch (e) { if (/NotAllowed|Permission/i.test(String(e))) throw e; await h.start(src, cfg, ok, () => {}); }
      on = true;
    };
    host.onclick = async e => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      if (b.dataset.c === 'sw') { if (cams.length > 1) { i = (i + 1) % cams.length; try { await run(); } catch (_) {} } else toast('Solo hay una cámara', true); }
      if (b.dataset.c === 'tf') { try { const t = h.getRunningTrackCameraCapabilities().torchFeature(); if (!t.isSupported()) return toast('Tu cámara no tiene luz', true); await t.apply(!t.value()); } catch (_) { toast('Luz no disponible', true); } }
    };
    try {
      cams = await Html5Qrcode.getCameras().catch(() => []);
      const b = cams.findIndex(c => /back|rear|trasera|environment/i.test(c.label)); i = b >= 0 ? b : Math.max(0, cams.length - 1);
      await run(); msg.textContent = 'Apunta al código de barras.';
    } catch (e) {
      msg.textContent = /NotAllowed|Permission/i.test(String(e)) ? 'Permiso de cámara denegado. Actívalo en el navegador y reintenta.' : 'No se pudo abrir la cámara (requiere https o localhost). Usa el campo manual.';
    }
    return { stop: async () => { try { if (on) await h.stop(); h.clear(); } catch (_) {} host.innerHTML = ''; } };
  }
  return { beep, canon, gen, listen, cam };
})();
