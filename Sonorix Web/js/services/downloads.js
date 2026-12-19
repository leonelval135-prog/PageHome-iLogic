/* Sonorix Web · downloads.js — descargas sin conexión en IndexedDB (audio + portada + metadatos) con progreso */
(function () {
  const SX = window.SX; const urls = {}; const active = {};
  const D = SX.downloads = {
    async list() { try { const keys = await SX.idb.keys('downloads'); const metas = SX.kv.get('dlmeta', {}); return keys.map((k) => metas[k]).filter(Boolean).sort((a, b) => b.dlAt - a.dlAt); } catch (e) { return []; } },
    async has(id) { try { return !!(await SX.idb.get('downloads', id)); } catch (e) { return false; } },
    async getBlobUrl(id) { if (urls[id]) return urls[id]; const b = await SX.idb.get('downloads', id); if (!b) return null; return (urls[id] = URL.createObjectURL(b)); },
    async size() { try { const all = await SX.idb.all('downloads'); return all.reduce((a, b) => a + (b.size || 0), 0); } catch (e) { return 0; } },
    async remove(id) { await SX.idb.del('downloads', id); await SX.idb.del('covers', id); const m = SX.kv.get('dlmeta', {}); delete m[id]; SX.kv.set('dlmeta', m); if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } SX.bus.emit('downloads'); },
    async clear() { await SX.idb.clear('downloads'); await SX.idb.clear('covers'); SX.kv.set('dlmeta', {}); Object.values(urls).forEach(URL.revokeObjectURL); SX.bus.emit('downloads'); },
    isActive(id) { return active[id]; },
    /** Descarga una pista con animación/progreso. Devuelve true si se guardó. */
    async download(t, quiet) {
      if (active[t.id]) return false; if (await D.has(t.id)) { quiet || SX.toast(SX.tr('Ya está descargada', 'Already downloaded', 'Já baixada')); return true; }
      active[t.id] = { p: 0 }; SX.bus.emit('dl:progress', { id: t.id, p: 0 }); const ui = quiet ? null : D.anim(t);
      try {
        let src = null; for await (const c of SX.resolver.candidates(t)) { if (c.kind === 'audio' && !c.local && !c.preview) { src = c; break; } }
        if (!src) throw new Error(SX.tr('No hay fuente descargable para esta canción (el navegador necesita una fuente con CORS).', 'No downloadable source for this song (the browser needs a CORS-enabled source).', 'Sem fonte baixável para esta música.'));
        const r = await fetch(src.url); if (!r.ok) throw new Error('HTTP ' + r.status); const total = +r.headers.get('content-length') || 0; const reader = r.body.getReader(); const chunks = []; let got = 0;
        for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; const p = total ? got / total : Math.min(.95, got / 6e6); active[t.id].p = p; ui && ui.set(p); SX.bus.emit('dl:progress', { id: t.id, p }); }
        const blob = new Blob(chunks, { type: r.headers.get('content-type') || 'audio/mpeg' }); await SX.idb.put('downloads', t.id, blob);
        try { const cr = await fetch(SX.coverUrl(t.cover, 600)); if (cr.ok) await SX.idb.put('covers', t.id, await cr.blob()); } catch (e) {}
        const m = SX.kv.get('dlmeta', {}); m[t.id] = Object.assign({}, t, { dlAt: Date.now(), size: blob.size, via: src.label }); delete m[t.id].blob; SX.kv.set('dlmeta', m);
        ui && ui.done(); SX.bus.emit('downloads'); return true;
      } catch (e) { ui && ui.fail(); SX.err(e); return false; } finally { delete active[t.id]; SX.bus.emit('dl:progress', { id: t.id, p: 1, end: true }); }
    },
    anim(t) {
      const h = SX.h; const C = 2 * Math.PI * 30; const fg = h('circle.fg', { cx: 35, cy: 35, r: 30, 'stroke-dasharray': C, 'stroke-dashoffset': C }); const lbl = h('div.muted', SX.tr('Descargando…', 'Downloading…', 'Baixando…'));
      const svg = h('svg.dl-circle', { viewBox: '0 0 70 70' }, h('circle.bg', { cx: 35, cy: 35, r: 30 }), fg);
      const el = h('div.dl-anim', h('div.dl-card', SX.cover(t.cover, 200), h('b.ellipsis', { style: { display: 'block' } }, t.title), h('div.muted.ellipsis', t.artist), svg, lbl)); document.body.appendChild(el);
      return { set: (p) => fg.setAttribute('stroke-dashoffset', C * (1 - p)), done: () => { lbl.textContent = '✓ ' + SX.tr('Lista sin conexión', 'Ready offline', 'Pronta offline'); fg.setAttribute('stroke-dashoffset', 0); setTimeout(() => el.remove(), 900); }, fail: () => el.remove() };
    },
    async cover(id) { const b = await SX.idb.get('covers', id); return b ? URL.createObjectURL(b) : null; },
  };
})();
