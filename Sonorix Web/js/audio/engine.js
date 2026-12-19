/* Sonorix Web · engine.js — motor de reproducción: cola, decks A/B (Web Audio), cubierta sin DSP, YouTube iframe, crossfade, gapless, automix, temporizador, Media Session */
(function () {
  const SX = window.SX, S = SX.settings;
  const mkAudio = (cors) => { const a = new Audio(); a.preload = 'auto'; if (cors) a.crossOrigin = 'anonymous'; a.setAttribute('playsinline', ''); return a; };
  const decks = { A: { id: 'A', el: mkAudio(true), webaudio: true }, B: { id: 'B', el: mkAudio(true), webaudio: true }, X: { id: 'X', el: mkAudio(false), webaudio: false } };
  let active = decks.A, pre = null, token = 0, listened = 0, lastTick = 0, counted = false, failStreak = 0, fading = false, ytLoadTs = 0, sleepT = null, tickT = null;
  let yt = { player: null, ready: false, pending: null, vid: null, state: -1 };
  const P = SX.player = {
    queue: [], idx: -1, ctx: null, repeat: 'off', shuffle: false, orig: null, playing: false, loading: false, source: null, lastRemoved: null, sleep: { mode: null, until: 0 },
    get cur() { return P.queue[P.idx] || null; }, get deck() { return active; },
    state() { return { playing: P.playing, loading: P.loading, pos: P.pos(), dur: P.dur(), cur: P.cur }; },
    pos() { if (active.yt) return yt.player && yt.ready ? yt.player.getCurrentTime() || 0 : 0; return active.el.currentTime || 0; },
    dur() { let d = 0; if (active.yt) d = yt.player && yt.ready ? yt.player.getDuration() || 0 : 0; else d = active.el.duration; if (!d || !isFinite(d)) d = (P.cur && P.cur.duration || 0) / 1000; return d; },
    buffered() { try { const b = active.el.buffered; return b.length ? b.end(b.length - 1) : 0; } catch (e) { return 0; } },
  };
  const qid = (t) => Object.assign({}, t, { qid: 'q' + SX.uid() });
  const emit = (e, d) => SX.bus.emit('player:' + e, d);
  const setState = (o) => { Object.assign(P, o); emit('state', P.state()); updateSession(); };

  // ---------- Inicio de carga de una pista en un deck
  function waitReady(el, ms) {
    return new Promise((res) => {
      let done = false; const fin = (ok, err) => { if (done) return; done = true; clearTimeout(t); ['canplay', 'error', 'loadeddata'].forEach((e) => el.removeEventListener(e, on)); res({ ok, err }); };
      const on = (e) => fin(e.type !== 'error', e.type === 'error' ? (el.error && el.error.code) : null); const t = setTimeout(() => fin(false, 'timeout'), ms || 14000);
      ['canplay', 'error', 'loadeddata'].forEach((e) => el.addEventListener(e, on));
    });
  }
  async function tryAudio(deck, cand, startAt) {
    const d = deck, el = d.el; el.pause(); el.removeAttribute('src'); el.src = cand.url; el.load(); const r = await waitReady(el, cand.preview ? 9000 : 14000);
    if (!r.ok) return null; if (startAt) try { el.currentTime = startAt; } catch (e) {} return d;
  }
  /** Busca una fuente reproducible para el track y la deja lista en un deck (sin sonar). */
  async function prepare(track, tk, wantDeck, startAt) {
    let n = 0;
    for await (const cand of SX.resolver.candidates(track)) {
      if (tk !== token && tk !== -1) return null; n++;
      if (cand.kind === 'yt') { if (!(await ytReady())) continue; return { deck: { id: 'Y', yt: true, el: null }, cand }; }
      let deck = wantDeck; const dspOk = SX.dsp.supported;
      if (deck.webaudio && dspOk && !deck.attached) { SX.dsp.init(); const nodes = SX.dsp.attach(deck.el); if (nodes) Object.assign(deck, nodes, { attached: true }); }
      if (!dspOk) deck = decks.X;
      let ok = await tryAudio(deck, cand, startAt);
      if (!ok && deck.webaudio) { // posible falta de CORS → deck sin DSP
        ok = await tryAudio(decks.X, cand, startAt); if (ok) { deck = decks.X; cand.noDsp = true; }
      }
      if (ok) return { deck: ok, cand };
    }
    return null;
  }
  // ---------- YouTube iframe
  function ytReady() {
    return new Promise((res) => {
      if (yt.ready) return res(true); if (yt.loading) return yt.loading.then(res);
      yt.loading = new Promise((r2) => {
        const host = SX.h('div#yt-host', { style: 'position:fixed;left:-9999px;bottom:0;width:240px;height:135px;opacity:.01;pointer-events:none' }, SX.h('div#yt-player')); document.body.appendChild(host);
        const boot = () => { try { yt.player = new YT.Player('yt-player', { height: '135', width: '240', playerVars: { autoplay: 0, controls: 0, playsinline: 1, rel: 0, disablekb: 1, fs: 0, iv_load_policy: 3, origin: location.protocol.startsWith('http') ? location.origin : undefined }, events: { onReady: () => { yt.ready = true; r2(true); }, onStateChange: ytState, onError: (e) => { yt.err = e.data; yt.onErr && yt.onErr(e.data); } } }); } catch (e) { r2(false); } };
        if (window.YT && window.YT.Player) boot(); else { window.onYouTubeIframeAPIReady = boot; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => r2(false); document.head.appendChild(s); setTimeout(() => r2(yt.ready), 9000); }
      }); yt.loading.then((ok) => { if (!ok) yt.loading = null; res(ok); });
    });
  }
  function ytState(e) { yt.state = e.data; if (!active.yt) return; if (e.data === 0) onEnded(); if (e.data === 1) setState({ playing: true, loading: false }); if (e.data === 2) setState({ playing: false }); if (e.data === 3) setState({ loading: true }); yt.onState && yt.onState(e.data); }
  function ytStart(vid, at) {
    return new Promise((res) => {
      let done = false; const fin = (ok) => { if (done) return; done = true; clearTimeout(t); yt.onState = yt.onErr = null; res(ok); }; const t = setTimeout(() => fin(false), 14000);
      yt.onState = (s) => { if (s === 1) fin(true); }; yt.onErr = () => fin(false); yt.err = null; try { yt.player.loadVideoById({ videoId: vid, startSeconds: at || 0 }); yt.player.setVolume(Math.round(S.get('volume') * 100)); yt.player.setPlaybackRate(S.get('speed') || 1); } catch (e) { fin(false); }
    });
  }
  // ---------- Reproducir
  P.play = async function (tracks, index, ctx, opts) {
    opts = opts || {}; SX.dsp.resume(); const list = tracks.map(qid); P.queue = list; P.idx = Math.max(0, Math.min(index || 0, list.length - 1)); P.ctx = ctx || null; P.orig = null;
    if (P.shuffle && !opts.keepOrder) { const cur = P.queue[P.idx]; P.orig = P.queue.map((x) => x.qid); const rest = SX.shuffle(P.queue.filter((x) => x !== cur)); P.queue = [cur, ...rest]; P.idx = 0; }
    if (ctx) SX.lib.addRecentCtx(ctx); emit('queue'); return P.load(P.cur, { autoplay: true });
  };
  P.playTrack = (t, ctx) => P.play([t], 0, ctx);
  P.load = async function (track, o) {
    o = o || {}; const tk = ++token; fading = false; pre = pre && pre.track && pre.track.qid === track.qid ? pre : (dropPre(), null); stopAll(true); flushStats(); counted = false; listened = 0; lastTick = performance.now();
    setState({ loading: true, playing: false, source: null }); emit('track', track); SX.dsp.resetNorm();
    let res = null; if (pre && pre.track.qid === track.qid) res = pre.res; if (!res) res = await prepare(track, tk, active === decks.A ? decks.B : decks.A, o.startAt);
    if (tk !== token) return false;
    if (!res) { setState({ loading: false, playing: false }); failStreak++; SX.toast(SX.tr('No se encontró una fuente para «', 'No source found for “', 'Nenhuma fonte para “') + track.title + (SX.tr('»', '”', '”')), { type: 'err' }); if (failStreak < 4 && P.queue.length > 1) setTimeout(() => tk === token && P.next(true), 900); return false; }
    failStreak = 0; await startPlayback(res, track, tk, o); return true;
  };
  async function startPlayback(res, track, tk, o) {
    const { deck, cand } = res; active = deck; const fadeIn = o.fadeIn;
    if (deck.yt) { const ok = await ytStart(cand.videoId, o.startAt); if (!ok) { SX.toast(SX.tr('El reproductor de YouTube no pudo reproducir esta pista', 'YouTube player could not play this track', 'O player do YouTube não conseguiu tocar'), { type: 'err' }); active = decks.A; if (tk === token) { setState({ loading: false }); setTimeout(() => tk === token && P.next(true), 800); } return; } }
    else { const el = deck.el; el.playbackRate = S.get('speed') || 1; el.preservesPitch = true; el.volume = deck.webaudio ? 1 : Math.pow(S.get('volume'), 1.6); if (deck.gain) { deck.gain.gain.cancelScheduledValues(0); deck.gain.gain.value = fadeIn ? 0 : 1; deck.filt.frequency.value = 22000; } try { await el.play(); } catch (e) { setState({ loading: false, playing: false }); SX.toast(SX.tr('Toca ▶ para reproducir (el navegador bloqueó el autoplay)', 'Press ▶ to play (autoplay was blocked)', 'Toque em ▶ para tocar'), {}); return; } }
    P.source = { label: cand.label, via: cand.via, dsp: !!(deck.webaudio && deck.attached), bitrate: cand.bitrate, preview: !!cand.preview, yt: !!deck.yt, noDsp: !!cand.noDsp, vid: cand.vid || cand.videoId }; setState({ loading: false, playing: true }); emit('source', P.source);
    if (cand.preview) SX.toast(SX.tr('Solo hay vista previa de 30 s. Añade una fuente en Ajustes → Fuentes.', 'Only a 30 s preview is available. Add a source in Settings → Sources.', 'Só há prévia de 30 s. Adicione uma fonte em Ajustes → Fontes.'), { ms: 4500 });
    SX.scrobble && SX.scrobble.nowPlaying(track); lastTick = performance.now(); startTick(); updateSession(); SX.dsp.apply(); if (P.ctx && P.ctx.party !== 'remote') SX.party && SX.party.onTrack && SX.party.onTrack(track);
  }
  function dropPre() { if (pre) { try { pre.res.deck.el && pre.res.deck !== active && pre.res.deck.el.pause(); } catch (e) {} pre = null; } }
  function stopAll(keepActive) { [decks.A, decks.B, decks.X].forEach((d) => { if (!keepActive || d !== (pre && pre.res.deck)) { try { d.el.pause(); } catch (e) {} } }); if (yt.player && yt.ready) try { yt.player.stopVideo(); } catch (e) {} }
  // ---------- Controles
  P.toggle = function () { SX.dsp.resume(); if (!P.cur) return; if (P.loading) return; if (P.playing) P.pause(); else P.resume(); };
  P.pause = function () { if (active.yt) yt.player && yt.player.pauseVideo(); else active.el.pause(); setState({ playing: false }); emit('ctl', 'pause'); };
  P.resume = async function () { SX.dsp.resume(); if (!P.cur) return; if (!P.source) return P.load(P.cur, { startAt: P.restorePos }); if (active.yt) yt.player.playVideo(); else try { await active.el.play(); } catch (e) {} setState({ playing: true }); lastTick = performance.now(); emit('ctl', 'play'); };
  P.seek = function (s) { s = Math.max(0, s); if (active.yt) yt.player && yt.player.seekTo(s, true); else try { active.el.currentTime = s; } catch (e) {} emit('time', { pos: s, dur: P.dur(), seek: true }); emit('ctl', 'seek'); };
  P.next = async function (auto) {
    if (!P.queue.length) return; if (auto && P.repeat === 'one') return P.seek(0), P.resume();
    if (pre && fading) return; let i = P.idx + 1;
    if (i >= P.queue.length) { if (P.repeat === 'all') i = 0; else if (S.get('autoplay') && P.cur) { const more = await P.fetchRadio(); if (more) i = P.idx + 1; else { if (auto) { setState({ playing: false }); P.seek(0); P.pause(); } return; } } else { if (auto) { P.pause(); P.seek(0); } return; } }
    P.idx = i; emit('queue'); return P.load(P.cur, { fadeIn: false });
  };
  P.prev = function () { if (P.pos() > 3 || P.idx <= 0) { P.seek(0); return; } P.idx--; emit('queue'); return P.load(P.cur); };
  P.jump = function (i) { if (i < 0 || i >= P.queue.length) return; P.idx = i; emit('queue'); return P.load(P.cur); };
  P.fetchRadio = async function () { const seed = P.cur; if (!seed) return false; try { let more = await SX.catalog.radio(seed, 25); const have = new Set(P.queue.map((t) => t.id)); more = more.filter((t) => !have.has(t.id) && (SX.settings.get('explicitOk') || !t.explicit)); if (S.get('dontRepeat')) { const h = new Set(SX.lib.history().slice(0, 200).map((x) => x.t.id)); more = more.filter((t) => !h.has(t.id)); } if (!more.length) return false; P.queue.push(...more.map((t) => Object.assign(qid(t), { auto: true }))); emit('queue'); return true; } catch (e) { return false; } };
  P.setVolume = function (v) { v = SX.clamp(v, 0, 1); S.set('volume', v, true); SX.dsp.volume(v); Object.values(decks).forEach((d) => { if (!d.webaudio) d.el.volume = Math.pow(v, 1.6); }); if (yt.player && yt.ready) try { yt.player.setVolume(Math.round(v * 100)); } catch (e) {} emit('volume', v); };
  P.setSpeed = function (r) { S.set('speed', r); Object.values(decks).forEach((d) => { d.el.playbackRate = r; d.el.preservesPitch = true; }); if (yt.player && yt.ready) try { yt.player.setPlaybackRate(r); } catch (e) {} emit('speed', r); };
  P.toggleShuffle = function () { P.shuffle = !P.shuffle; if (P.shuffle) { P.orig = P.queue.map((x) => x.qid); const cur = P.cur; const rest = SX.shuffle(P.queue.filter((_, i) => i > P.idx)); P.queue = [...P.queue.slice(0, P.idx + 1), ...rest]; } else if (P.orig) { const pos = new Map(P.orig.map((q, i) => [q, i])); const cur = P.cur; P.queue.sort((a, b) => (pos.has(a.qid) ? pos.get(a.qid) : 1e9) - (pos.has(b.qid) ? pos.get(b.qid) : 1e9)); P.idx = Math.max(0, P.queue.indexOf(cur)); P.orig = null; } emit('queue'); emit('state', P.state()); persist(); };
  P.cycleRepeat = function () { P.repeat = P.repeat === 'off' ? 'all' : P.repeat === 'all' ? 'one' : 'off'; emit('state', P.state()); persist(); };
  // ---------- Cola
  P.playNext = (tracks) => { const a = (Array.isArray(tracks) ? tracks : [tracks]).map(qid); P.queue.splice(P.idx + 1, 0, ...a); emit('queue'); persist(); SX.toast(SX.tr('Se reproducirá a continuación', 'Playing next', 'Toca a seguir')); if (!P.cur) { P.idx = 0; P.load(P.cur); } };
  P.enqueue = (tracks) => { const a = (Array.isArray(tracks) ? tracks : [tracks]).map(qid); const empty = !P.queue.length; P.queue.push(...a); emit('queue'); persist(); SX.toast(SX.tr('Añadida a la cola', 'Added to queue', 'Adicionada à fila')); if (empty) { P.idx = 0; P.load(P.cur); } };
  P.remove = (i) => { if (i < 0 || i >= P.queue.length) return; const [t] = P.queue.splice(i, 1); P.lastRemoved = { t, i }; if (i < P.idx) P.idx--; else if (i === P.idx) { if (P.queue.length) { P.idx = Math.min(P.idx, P.queue.length - 1); P.load(P.cur); } else { stopAll(); setState({ playing: false, source: null }); P.idx = -1; emit('track', null); } } emit('queue'); persist(); };
  P.undoRemove = () => { const r = P.lastRemoved; if (!r) return; P.queue.splice(r.i, 0, r.t); if (r.i <= P.idx) P.idx++; P.lastRemoved = null; emit('queue'); persist(); };
  P.move = (from, to) => { if (from === to) return; const [t] = P.queue.splice(from, 1); P.queue.splice(to, 0, t); if (from === P.idx) P.idx = to; else if (from < P.idx && to >= P.idx) P.idx--; else if (from > P.idx && to <= P.idx) P.idx++; emit('queue'); persist(); };
  P.clearUpcoming = () => { P.queue.length = P.idx + 1; emit('queue'); persist(); };
  P.clear = () => { stopAll(); token++; P.queue = []; P.idx = -1; P.source = null; setState({ playing: false, loading: false }); emit('track', null); emit('queue'); persist(); };
  P.shuffleQueue = () => { const rest = SX.shuffle(P.queue.slice(P.idx + 1)); P.queue = [...P.queue.slice(0, P.idx + 1), ...rest]; emit('queue'); persist(); };
  // ---------- Reloj interno: progreso, crossfade/gapless, estadísticas
  function startTick() { clearInterval(tickT); tickT = setInterval(tick, 250); }
  function tick() {
    if (!P.cur) return; const now = performance.now(); const pos = P.pos(), dur = P.dur(); if (P.playing && !P.loading) { listened += now - lastTick; } lastTick = now;
    emit('time', { pos, dur }); if (!counted && listened > Math.min(30000, (P.cur.duration || 240000) * 0.5)) { counted = true; SX.lib.addHistory(P.cur); } 
    const xf = S.get('automix') ? S.get('automixLen') : S.get('crossfade'); const left = dur - pos;
    if (dur > 0 && P.playing && !active.yt) {
      const nextT = P.queue[P.idx + 1] || (P.repeat === 'all' ? P.queue[0] : null);
      if (nextT && left < Math.max(xf, 0) + 14 && left > 1 && !pre && !fading && P.repeat !== 'one' && !P.source.preview && !P.source.noDsp) { const tk = -1; const t = nextT; const other = active === decks.A ? decks.B : decks.A; pre = { track: t, res: null }; prepare(t, tk, other).then((r) => { if (pre && pre.track === t) { if (r && !r.deck.yt && r.deck !== active && r.deck.webaudio) pre.res = r; else pre = null; } }).catch(() => { pre = null; }); }
      if (pre && pre.res && !fading && P.repeat !== 'one' && ((xf > 0 && left <= xf) || (S.get('gapless') && left <= 0.12))) crossTo(xf);
      if (S.get('skipSilence') && left < 20 && SX.dsp.level < 0.004 && pos > 5) { P.next(true); }
    }
    if (P.sleep.mode === 'time' && Date.now() >= P.sleep.until) { sleepDone(); }
  }
  function crossTo(xf) {
    const nextT = pre.track, res = pre.res, old = active, nu = res.deck; fading = true; const idxNext = P.idx + 1 >= P.queue.length ? 0 : P.idx + 1; const ctx = SX.dsp.ctx; const dur = Math.max(0.05, xf); const auto = S.get('automix');
    flushStats(); token++; counted = false; listened = 0; P.idx = idxNext; active = nu; nu.el.playbackRate = S.get('speed') || 1; nu.el.volume = 1;
    if (nu.gain && ctx) { const t0 = ctx.currentTime; nu.gain.gain.cancelScheduledValues(t0); nu.gain.gain.setValueAtTime(xf > 0 ? 0.0001 : 1, t0); if (xf > 0) nu.gain.gain.exponentialRampToValueAtTime(1, t0 + dur); if (auto) { nu.filt.frequency.setValueAtTime(500, t0); nu.filt.frequency.exponentialRampToValueAtTime(22000, t0 + dur); old.filt.frequency.exponentialRampToValueAtTime(600, t0 + dur); } if (old.gain) { old.gain.gain.cancelScheduledValues(t0); old.gain.gain.setValueAtTime(old.gain.gain.value || 1, t0); old.gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); } }
    nu.el.play().catch(() => {}); pre = null; P.source = { label: res.cand.label, via: res.cand.via, dsp: true, bitrate: res.cand.bitrate, vid: res.cand.vid }; emit('track', nextT); emit('queue'); emit('source', P.source); setState({ playing: true });
    SX.dsp.resetNorm(); SX.scrobble && SX.scrobble.nowPlaying(nextT); SX.party && SX.party.onTrack && SX.party.onTrack(nextT);
    setTimeout(() => { try { old.el.pause(); old.el.currentTime = 0; if (old.gain) old.gain.gain.value = 1; if (old.filt) old.filt.frequency.value = 22000; } catch (e) {} fading = false; }, dur * 1000 + 250);
  }
  function onEnded() { if (fading) return; flushStats(); if (P.sleep.mode === 'track') return sleepDone(); P.next(true); }
  Object.values(decks).forEach((d) => { d.el.addEventListener('ended', () => { if (d === active) onEnded(); }); d.el.addEventListener('waiting', () => { if (d === active && P.playing) setState({ loading: true }); }); d.el.addEventListener('playing', () => { if (d === active) setState({ loading: false, playing: true }); }); d.el.addEventListener('pause', () => { if (d === active && !d.el.ended && !fading && P.cur && P.source && !P.loading) setState({ playing: false }); }); d.el.addEventListener('play', () => { if (d === active) lastTick = performance.now(); }); });
  function flushStats() { const t = P.cur; if (t && listened > 5000) { SX.stats.record(t, listened); SX.scrobble && SX.scrobble.submit(t, listened); } listened = 0; }
  // ---------- Temporizador de apagado
  P.setSleep = (mode, minutes) => { clearTimeout(sleepT); if (!mode) { P.sleep = { mode: null, until: 0 }; emit('sleep', P.sleep); return; } if (mode === 'time') { P.sleep = { mode, until: Date.now() + minutes * 60000 }; } else P.sleep = { mode, until: 0 }; emit('sleep', P.sleep); SX.toast(SX.tr('Temporizador activado', 'Sleep timer set', 'Timer ativado')); };
  function sleepDone() { P.sleep = { mode: null, until: 0 }; emit('sleep', P.sleep); const el = SX.dsp.ready && active.gain; if (el) { const t = SX.dsp.ctx.currentTime; active.gain.gain.setValueAtTime(active.gain.gain.value, t); active.gain.gain.linearRampToValueAtTime(0.0001, t + 3); setTimeout(() => { P.pause(); active.gain.gain.value = 1; }, 3100); } else P.pause(); SX.toast(SX.tr('Música detenida por el temporizador', 'Stopped by sleep timer', 'Música parada pelo timer')); }
  // ---------- Salida de audio / Cast
  P.setSink = async (id) => { for (const d of Object.values(decks)) { if (d.el.setSinkId) try { await d.el.setSinkId(id); } catch (e) {} } if (SX.dsp.ctx && SX.dsp.ctx.setSinkId) try { await SX.dsp.ctx.setSinkId(id); } catch (e) {} };
  P.cast = () => { const el = active.el; if (el && el.remote && el.remote.prompt) el.remote.prompt().catch((e) => SX.toast(SX.tr('No hay dispositivos de transmisión', 'No cast devices found', 'Nenhum dispositivo encontrado'))); else SX.toast(SX.tr('Tu navegador no admite transmitir audio', 'Your browser does not support casting audio', 'Seu navegador não suporta transmitir')); };
  // ---------- Media Session
  function updateSession() {
    if (!('mediaSession' in navigator)) return; const t = P.cur; if (!t) return; navigator.mediaSession.playbackState = P.playing ? 'playing' : 'paused';
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album, artwork: t.cover ? [96, 256, 512].map((s) => ({ src: SX.coverUrl(t.cover, s), sizes: s + 'x' + s, type: 'image/jpeg' })) : [] }); } catch (e) {}
  }
  if ('mediaSession' in navigator) { const ms = navigator.mediaSession; const set = (a, f) => { try { ms.setActionHandler(a, f); } catch (e) {} }; set('play', () => P.resume()); set('pause', () => P.pause()); set('previoustrack', () => P.prev()); set('nexttrack', () => P.next()); set('seekto', (d) => P.seek(d.seekTime)); set('seekbackward', () => P.seek(P.pos() - 10)); set('seekforward', () => P.seek(P.pos() + 10)); }
  // ---------- Persistencia de sesión
  const persist = SX.debounce(() => { SX.kv.set('session', { queue: P.queue.slice(0, 300).map((t) => { const o = Object.assign({}, t); delete o.blob; delete o.fileUrl; return o; }), idx: P.idx, pos: P.pos(), repeat: P.repeat, shuffle: P.shuffle, ctx: P.ctx }); }, 800);
  setInterval(() => { if (P.cur) persist(); }, 5000); SX.bus.on('player:track', persist);
  P.restore = () => { const s = SX.kv.get('session', null); if (!s || !s.queue || !s.queue.length) return; P.queue = s.queue; P.idx = Math.min(s.idx, s.queue.length - 1); P.repeat = s.repeat || 'off'; P.shuffle = !!s.shuffle; P.ctx = s.ctx; P.restorePos = s.pos || 0; emit('queue'); emit('track', P.cur); emit('state', P.state()); emit('time', { pos: s.pos || 0, dur: (P.cur.duration || 0) / 1000 }); updateSession(); };
  window.addEventListener('beforeunload', () => { flushStats(); persist(); });
  SX.bus.on('ctx', () => { P.clear(); });
  P.yt = () => yt;
})();
