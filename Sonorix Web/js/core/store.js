/* Sonorix Web · store.js — eventos, ajustes persistentes y almacenamiento por cuenta/perfil */
(function () {
  const SX = window.SX;
  // ---- Bus de eventos
  const L = {};
  SX.bus = {
    on(e, f) { (L[e] = L[e] || new Set()).add(f); return () => L[e].delete(f); },
    off(e, f) { L[e] && L[e].delete(f); },
    emit(e, d) { (L[e] || []).forEach((f) => { try { f(d); } catch (x) { console.error('[bus ' + e + ']', x); } }); },
  };
  // ---- Ajustes
  const DEF = {
    lang: 'auto', theme: 'dark', accent: 'sonorix', customAccent: '', glass: true, glassBlur: 28, glassAlpha: 62, bg: 'artwork', coverColors: true,
    textSize: 100, radius: 'normal', motion: 'on', font: 'system', xmas: false, density: 'normal',
    playerLayout: 'side', playerBg: 'mesh', lyricAnim: 'apple', lyricAlign: 'left', lyricTranslate: '', lyricRoman: false, lyricBlur: true, lyricSize: 100, showCanvas: true,
    lyricsOrder: SX.config.lyricsProviders.slice(), lyricsOff: [],
    qualityWifi: 'high', qualityData: 'medium', downloadQuality: 'high', volume: 0.85, crossfade: 0, gapless: true, automix: false, automixLen: 8, skipSilence: false, normalize: true, speed: 1,
    autoplay: true, dontRepeat: false, swipeNext: true, explicitOk: true, previewFallback: true, keepScreenOn: false, shortcuts: true, nerd: false,
    eq: { on: false, preset: 'Flat', bands: [0, 0, 0, 0, 0, 0, 0], pre: 0, custom: {}, profiles: {} },
    sono3d: { on: false, mode: 'headphones', width: 120, depth: 40, room: 20, bass: 0 },
    motion: { on: false, mode: 'orbit', speed: 30, pin: 0, radius: 70 },
    studio: { comp: false, compAmt: 50, warmth: 0, crossfeed: 0, voice: 0, mono: false, limiter: true, night: false },
    sources: { pipedUrls: [], invUrls: [], addons: [], ytApiKey: '', useIframe: true, directFirst: true, losslessOut: false },
    party: { server: SX.config.partyServer, name: '' },
    scrobble: { lb: { on: false, token: '' }, lfm: { on: false, key: '', secret: '', session: '', user: '' } },
    ai: { speak: true, voice: true, hat: false },
    notify: { messages: true, follows: true, music: false },
    cookies: false, onboarded: false, country: SX.config.defaultCountry, homeShelves: { quick: true, charts: true, mixes: true, moods: true, genres: true, new: true, artists: true, forgotten: true },
    privacy: { shareActivity: true, publicProfile: true }, sleepEnd: 0,
  };
  const KEY = 'sx:settings:v1';
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
  const merge = (d, s) => { for (const k in s) { if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) merge(d[k], s[k]); else d[k] = s[k]; } return d; };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  data = merge(clone(DEF), data || {});
  let saveT;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }, 120); };
  SX.settings = {
    defaults: DEF, all: data,
    get(path) { return String(path).split('.').reduce((o, k) => (o == null ? o : o[k]), data); },
    set(path, val, silent) {
      const ks = String(path).split('.'); let o = data; for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
      o[ks[ks.length - 1]] = val; save(); if (!silent) { SX.bus.emit('settings', path); SX.bus.emit('settings:' + path, val); }
    },
    reset() { Object.keys(data).forEach((k) => delete data[k]); merge(data, clone(DEF)); save(); SX.bus.emit('settings', '*'); },
    export() { return JSON.stringify(data); },
    import(json) { const o = typeof json === 'string' ? JSON.parse(json) : json; merge(data, o); save(); SX.bus.emit('settings', '*'); },
  };
  // ---- Almacén clave-valor por cuenta/perfil (biblioteca, historial, estadísticas…)
  const ctx = { uid: 'guest', profile: 'main' };
  try { const c = JSON.parse(localStorage.getItem('sx:ctx') || 'null'); if (c) Object.assign(ctx, c); } catch (e) {}
  const nk = (name) => `sx:u:${ctx.uid}:${ctx.profile}:${name}`;
  const cache = {};
  SX.kv = {
    ctx,
    get(name, def) { const k = nk(name); if (k in cache) return cache[k]; try { const v = JSON.parse(localStorage.getItem(k)); cache[k] = v == null ? def : v; } catch (e) { cache[k] = def; } return cache[k]; },
    set(name, val) { const k = nk(name); cache[k] = val; try { localStorage.setItem(k, JSON.stringify(val)); } catch (e) { SX.bus.emit('storage:full'); } SX.bus.emit('kv:' + name, val); },
    switch(uid, profile) { ctx.uid = uid || 'guest'; ctx.profile = profile || 'main'; localStorage.setItem('sx:ctx', JSON.stringify(ctx)); Object.keys(cache).forEach((k) => delete cache[k]); SX.bus.emit('ctx', ctx); },
    keys() { const p = `sx:u:${ctx.uid}:${ctx.profile}:`; return Object.keys(localStorage).filter((k) => k.startsWith(p)).map((k) => k.slice(p.length)); },
    clear() { const p = `sx:u:${ctx.uid}:${ctx.profile}:`; Object.keys(localStorage).filter((k) => k.startsWith(p)).forEach((k) => localStorage.removeItem(k)); Object.keys(cache).forEach((k) => delete cache[k]); },
  };
  // ---- IndexedDB sencillo (descargas con audio + portada + metadatos, archivos locales, grabaciones)
  const dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej('no idb');
    const r = indexedDB.open('sonorix', 2);
    r.onupgradeneeded = () => { const d = r.result; ['downloads', 'covers', 'local', 'takes'].forEach((s) => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  dbp.catch(() => {});
  const tx = async (store, mode, fn) => { const d = await dbp; return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const r = fn(s); t.oncomplete = () => res(r && 'result' in r ? r.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  SX.idb = {
    get: (s, k) => tx(s, 'readonly', (o) => o.get(k)), put: (s, k, v) => tx(s, 'readwrite', (o) => o.put(v, k)), del: (s, k) => tx(s, 'readwrite', (o) => o.delete(k)),
    keys: (s) => tx(s, 'readonly', (o) => o.getAllKeys()), all: (s) => tx(s, 'readonly', (o) => o.getAll()), clear: (s) => tx(s, 'readwrite', (o) => o.clear()),
  };
})();
