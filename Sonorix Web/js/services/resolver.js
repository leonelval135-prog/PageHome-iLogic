/* Sonorix Web · resolver.js — de "pista" a "audio reproducible": addons → Piped/Invidious → YouTube (iframe) → vista previa */
(function () {
  const SX = window.SX, C = SX.config;
  const BAD = /\b(live|en vivo|cover|karaoke|8d|slowed|sped up|reverb|nightcore|remix|instrumental|reaction|tutorial|lesson|piano version|acoustic version)\b/i;
  const qBits = { low: 64000, medium: 128000, high: 160000, max: 1e9 };
  const qualityNow = () => { const c = navigator.connection; const slow = c && (c.saveData || /2g|3g/.test(c.effectiveType || '')); return slow ? SX.settings.get('qualityData') : SX.settings.get('qualityWifi'); };
  const pickAudio = (list, q) => { // list: [{url,bitrate,mime}]
    const ok = list.filter((x) => x.url); if (!ok.length) return null; const goal = qBits[q] || 160000; const sorted = ok.slice().sort((a, b) => a.bitrate - b.bitrate);
    if (q === 'max') return sorted[sorted.length - 1]; return sorted.reduce((best, x) => Math.abs(x.bitrate - goal) < Math.abs(best.bitrate - goal) ? x : best, sorted[0]);
  };
  const score = (t, c) => {
    let s = SX.sim(t.title, c.title) * 0.5 + SX.sim(t.artist, c.author || '') * 0.15 + SX.sim(t.artist + ' ' + t.title, c.title) * 0.1;
    if (t.duration && c.duration) { const d = Math.abs(t.duration / 1000 - c.duration); s += d < 3 ? 0.3 : d < 8 ? 0.2 : d < 20 ? 0.08 : -0.15; }
    if (/\bvevo\b|topic|official/i.test(c.author || '')) s += 0.05; if (BAD.test(c.title) && !BAD.test(t.title)) s -= 0.3; return s;
  };
  const pipedList = () => SX.uniq([...(SX.settings.get('sources.pipedUrls') || []), ...C.pipedInstances]);
  const invList = () => SX.uniq([...(SX.settings.get('sources.invUrls') || []), ...C.invidiousInstances]);
  const vidCache = () => { try { return JSON.parse(localStorage.getItem('sx:vid') || '{}'); } catch (e) { return {}; } };
  const vidKey = (t) => SX.norm(t.artist) + '|' + SX.norm(t.title);
  const R = SX.resolver = {
    status: {}, // estado por origen para depuración
    async findVideo(t) {
      if (t.videoId) return { id: t.videoId };
      const key = vidKey(t), cache = vidCache(); if (cache[key]) return { id: cache[key] };
      const q = `${t.artist} - ${t.title}`; let cands = [];
      const apiKey = SX.settings.get('sources.ytApiKey');
      const tries = [];
      if (apiKey) tries.push(SX.http.json(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=8&q=${SX.enc(q)}&key=${apiKey}`).then((d) => d.items.map((i) => ({ id: i.id.videoId, title: i.snippet.title, author: i.snippet.channelTitle, duration: 0 }))));
      tries.push(SX.http.race(pipedList().slice(0, 4), (u) => SX.http.json(`${u}/search?q=${SX.enc(q)}&filter=music_songs`).then((d) => { const it = (d.items || []).filter((x) => x.url && x.url.includes('v=')); if (!it.length) throw new Error('vacío'); return it.map((x) => ({ id: x.url.split('v=')[1].split('&')[0], title: x.title, author: x.uploaderName, duration: x.duration })); })));
      tries.push(SX.http.race(invList().slice(0, 4), (u) => SX.http.json(`${u}/api/v1/search?q=${SX.enc(q)}&type=video`).then((d) => { if (!d.length) throw new Error('vacío'); return d.map((x) => ({ id: x.videoId, title: x.title, author: x.author, duration: x.lengthSeconds })); })));
      const results = await Promise.allSettled(tries); results.forEach((r) => { if (r.status === 'fulfilled') cands.push(...r.value); });
      if (!cands.length) return null; const best = cands.map((c) => ({ c, s: score(t, c) })).sort((a, b) => b.s - a.s)[0];
      if (best.s < 0.3) return null; cache[key] = best.c.id; try { localStorage.setItem('sx:vid', JSON.stringify(cache)); } catch (e) {} return { id: best.c.id, title: best.c.title };
    },
    /** Flujos de audio directos de un vídeo de YouTube vía Piped / Invidious (con CORS si se puede). */
    async ytStreams(vid) {
      const q = qualityNow();
      const piped = SX.http.race(pipedList().slice(0, 4), (u) => SX.http.json(`${u}/streams/${vid}`, { timeout: 11000 }).then((d) => { const a = (d.audioStreams || []).filter((x) => x.url && !x.videoOnly).map((x) => ({ url: x.url, bitrate: x.bitrate || 128000, mime: x.mimeType || '', codec: x.codec, via: 'piped' })); if (!a.length) throw new Error('sin audio'); return a; }));
      const inv = SX.http.race(invList().slice(0, 4), (u) => SX.http.json(`${u}/api/v1/videos/${vid}?fields=adaptiveFormats`, { timeout: 11000 }).then((d) => { const a = (d.adaptiveFormats || []).filter((x) => /^audio/.test(x.type || '')).map((x) => ({ url: `${u}/latest_version?id=${vid}&itag=${x.itag}&local=true`, bitrate: parseInt(x.bitrate, 10) || 128000, mime: (x.type || '').split(';')[0], codec: ((x.type || '').match(/codecs="([^"]+)"/) || [])[1], via: 'invidious' })); if (!a.length) throw new Error('sin audio'); return a; }));
      let list; try { list = await SX.http.race([0, 1], (i) => (i ? inv : piped)); } catch (e) { return null; }
      const playable = list.filter((x) => { const a = document.createElement('audio'); return !x.mime || a.canPlayType(x.mime.split(';')[0]) || /mp4|aac/.test(x.mime); });
      return pickAudio(playable.length ? playable : list, q);
    },
    // ---- Addons
    addons() { return (SX.settings.get('sources.addons') || []).filter((a) => a.on !== false); },
    async addonFetch(a, path) { const url = a.url.replace(/\/+$/, '') + path; const r = await SX.http.json(url, { timeout: 12000 }); return r; },
    async addonManifest(base) { const url = base.replace(/\/+$/, ''); try { return await SX.http.json(url + '/manifest.json', { timeout: 9000 }); } catch (e) { const s = await SX.http.json(url + '/search?q=test', { timeout: 9000 }); if (s && s.tracks) return { id: url, name: new URL(url).host, version: '?', resources: ['search'] }; throw e; } },
    async addonStream(a, t) {
      const params = new URLSearchParams(); (a.settings || []).forEach((s) => params.set(s.key, s.value != null ? s.value : s.default)); const qs = params.toString() ? '&' + params.toString() : '';
      const q = qualityNow(); if (a.settings && a.settings.find((s) => s.key === 'quality')) { /* ya incluido */ }
      const res = await R.addonFetch(a, `/search?q=${SX.enc(t.artist + ' ' + t.title)}${qs}`); const tracks = res.tracks || res.results || []; if (!tracks.length) return null;
      const best = tracks.map((x) => ({ x, s: score(t, { title: x.title, author: x.artist, duration: x.duration > 1000 ? x.duration / 1000 : x.duration }) })).sort((p, q2) => q2.s - p.s)[0]; if (!best || best.s < 0.3) return null;
      let st = best.x.streamURL ? { url: best.x.streamURL } : null; if (!st) st = await R.addonFetch(a, `/stream/${SX.enc(best.x.id)}${qs ? '?' + qs.slice(1) : ''}`);
      if (!st || st.error || st.encrypted || (!st.url && !st.manifest)) return null; if (st.manifest && !st.url) return null; // DASH no soportado sin Shaka
      if (/dsd|ac-?4|e-?ac-?3/i.test(st.codec || st.format || '')) return null;
      return { url: st.url, bitrate: st.bitrate || 0, mime: st.format || '', codec: st.codec, via: 'addon:' + (a.name || 'addon'), lossless: /flac|alac/i.test(st.format || st.codec || '') };
    },
    /** Candidatos en orden de preferencia. Es un generador asíncrono: el motor prueba cada uno hasta que suene. */
    async *candidates(t) {
      // 1) Archivo local / descargado
      if (t.isLocalFile) { try { const b = await SX.idb.get('local', t.id); if (b) { yield { kind: 'audio', url: URL.createObjectURL(b), via: 'local', label: SX.tr('Archivo local', 'Local file', 'Arquivo local'), local: true }; return; } } catch (e) {} }
      if (t.blob || t.fileUrl) { yield { kind: 'audio', url: t.fileUrl || URL.createObjectURL(t.blob), via: 'local', label: SX.tr('Archivo local', 'Local file', 'Arquivo local') }; return; }
      try { const d = await SX.downloads.getBlobUrl(t.id); if (d) yield { kind: 'audio', url: d, via: 'download', label: SX.tr('Descargada', 'Downloaded', 'Baixada'), local: true }; } catch (e) {}
      if (t.url) yield { kind: 'audio', url: t.url, via: 'direct', label: 'URL' };
      // 2) Addons
      for (const a of R.addons()) { try { const s = await R.addonStream(a, t); if (s) yield { kind: 'audio', url: s.url, via: s.via, label: (a.name || 'Addon') + (s.lossless ? ' · Lossless' : ''), bitrate: s.bitrate }; } catch (e) { R.status[a.url] = String(e.message || e); } }
      // 3) YouTube
      let v = null; try { v = await R.findVideo(t); } catch (e) {}
      if (v) {
        if (SX.settings.get('sources.directFirst') !== false) { try { const s = await R.ytStreams(v.id); if (s) yield { kind: 'audio', url: s.url, via: s.via, label: 'YouTube · ' + (s.codec || s.mime || 'audio').split('.')[0] + ' ' + Math.round(s.bitrate / 1000) + 'k', bitrate: s.bitrate, vid: v.id }; } catch (e) {} }
        if (SX.settings.get('sources.useIframe') !== false) yield { kind: 'yt', videoId: v.id, via: 'youtube', label: 'YouTube (reproductor integrado)' };
      }
      // 4) Vista previa de 30 s del catálogo
      if (SX.settings.get('previewFallback') !== false) { let p = t.preview; if (!p && !t.needsMatch) { try { const m = await SX.catalog.match(t); p = m.preview; } catch (e) {} } if (p) yield { kind: 'audio', url: p, via: 'preview', label: SX.tr('Vista previa de 30 s', '30 s preview', 'Prévia de 30 s'), preview: true }; }
    },
    async test() { // diagnóstico de fuentes
      const out = []; for (const u of pipedList().slice(0, 4)) { const t0 = performance.now(); try { await SX.http.json(u + '/healthcheck', { timeout: 5000 }).catch(() => SX.http.text(u + '/healthcheck', { timeout: 5000 })); out.push({ u, ok: true, ms: Math.round(performance.now() - t0), t: 'Piped' }); } catch (e) { out.push({ u, ok: false, t: 'Piped' }); } }
      for (const u of invList().slice(0, 4)) { const t0 = performance.now(); try { await SX.http.json(u + '/api/v1/stats', { timeout: 5000 }); out.push({ u, ok: true, ms: Math.round(performance.now() - t0), t: 'Invidious' }); } catch (e) { out.push({ u, ok: false, t: 'Invidious' }); } }
      return out;
    },
  };
})();
