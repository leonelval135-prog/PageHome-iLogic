/* Sonorix Web · ui/player.js — mini-reproductor, reproductor a pantalla completa, letras, cola y visualizador */
(function () {
  const SX = window.SX, h = SX.h, tr = SX.tr, P = SX.player, S = SX.settings;
  let fp, mini, fpTab = 'lyrics', lv, qv, rafId = 0, vis = { c: null, on: false }, lastPos = { p: 0, t: 0 };
  const cur = () => P.cur;
  // ---------- Colores dinámicos del tema según la portada
  const setCover = async (t) => {
    const r = document.documentElement.style; if (!t || !t.cover || !S.get('coverColors')) { r.setProperty('--cover-a', '#3a3a44'); r.setProperty('--cover-b', '#15151a'); return; }
    const c = await SX.dominant(SX.coverUrl(t.cover, 64)); if (!c || !cur() || cur().id !== t.id) return; r.setProperty('--cover-a', `rgb(${c.a.join(',')})`); r.setProperty('--cover-b', `rgb(${c.b.join(',')})`);
  };
  const ico = (b, name, o) => { b.innerHTML = SX.icon(name, o); };
  const mkProg = (onSeek) => {
    const fill = h('i'), buf = h('span.buf'), knob = h('b'); const bar = h('div.prog', buf, fill, knob); let drag = false;
    const pos = (e) => { const r = bar.getBoundingClientRect(); const x = (e.touches ? e.touches[0].clientX : e.clientX); return SX.clamp((x - r.left) / r.width, 0, 1); };
    const move = (e) => { if (!drag) return; const f = pos(e); fill.style.width = f * 100 + '%'; knob.style.left = f * 100 + '%'; bar._f = f; }; const up = () => { if (!drag) return; drag = false; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); onSeek(bar._f); };
    bar.addEventListener('pointerdown', (e) => { drag = true; move(e); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); }); bar.set = (f, b) => { if (drag) return; fill.style.width = f * 100 + '%'; knob.style.left = f * 100 + '%'; buf.style.width = (b || 0) * 100 + '%'; }; return bar;
  };
  // ---------- MINI
  function buildMini() {
    const cover = h('div.m-cover'); const title = h('div.m-title.ellipsis'), sub = h('div.m-sub.ellipsis'), like = h('button.ibtn.sm'), tCur = h('span', '0:00'), tDur = h('span', '0:00');
    const play = h('button.ibtn.lg', { onClick: (e) => { e.stopPropagation(); P.toggle(); } }), prev = h('button.ibtn.hide-m', { onClick: (e) => { e.stopPropagation(); P.prev(); } }, SX.ic('prev')), next = h('button.ibtn', { onClick: (e) => { e.stopPropagation(); P.next(); } }, SX.ic('next'));
    const shuf = h('button.ibtn.sm.hide-m', { onClick: (e) => { e.stopPropagation(); P.toggleShuffle(); } }, SX.ic('shuffle')), rep = h('button.ibtn.sm.hide-m'); rep.onclick = (e) => { e.stopPropagation(); P.cycleRepeat(); };
    const bar = mkProg((f) => P.seek(f * P.dur())); const vol = SX.slider({ min: 0, max: 1, step: 0.01, value: S.get('volume'), onInput: (v) => P.setVolume(v) }); vol.className += ' vol'; const volB = h('button.ibtn.sm', { onClick: (e) => { e.stopPropagation(); const v = S.get('volume') > 0 ? 0 : 0.8; P.setVolume(v); vol.set(v); } });
    mini = h('div.mini.empty-q', { onClick: () => openFull() },
      h('div.m-info', cover, h('div', { style: { minWidth: 0 } }, title, sub), like),
      h('div.m-ctrl', h('div.m-btns', shuf, prev, play, next, rep), h('div.m-bar', tCur, bar, tDur)),
      h('div.m-right', h('button.ibtn.sm.keep.hide-m2', { title: tr('Letra', 'Lyrics', 'Letra'), onClick: (e) => { e.stopPropagation(); openFull('lyrics'); } }, SX.ic('lyrics')), h('button.ibtn.sm', { title: tr('Cola', 'Queue', 'Fila'), onClick: (e) => { e.stopPropagation(); openFull('queue'); } }, SX.ic('queue')), volB, h('div', { style: { width: '90px' }, onClick: (e) => e.stopPropagation() }, vol), h('button.ibtn.sm', { onClick: (e) => { e.stopPropagation(); openFull(); } }, SX.ic('chevU'))));
    document.body.appendChild(mini);
    const draw = () => { const t = cur(); mini.classList.toggle('empty-q', !t); if (!t) return; cover.innerHTML = ''; cover.appendChild(SX.cover(t.cover, 100, { style: { width: '100%', height: '100%', borderRadius: '9px' } })); title.textContent = t.title; sub.textContent = t.artist; ico(like, 'heart', { fill: SX.lib.isLiked(t.id) }); like.className = 'ibtn sm' + (SX.lib.isLiked(t.id) ? ' on' : ''); like.onclick = (e) => { e.stopPropagation(); SX.lib.toggleLike(t); }; };
    const st = () => { ico(play, P.loading ? 'more' : P.playing ? 'pause' : 'play'); play.firstChild.style.opacity = P.loading ? .5 : 1; shuf.className = 'ibtn sm hide-m' + (P.shuffle ? ' on' : ''); ico(rep, P.repeat === 'one' ? 'repeat1' : 'repeat'); rep.className = 'ibtn sm hide-m' + (P.repeat !== 'off' ? ' on' : ''); ico(volB, S.get('volume') === 0 ? 'volume0' : 'volume'); };
    SX.bus.on('player:track', draw); SX.bus.on('player:state', st); SX.bus.on('like', draw); SX.bus.on('player:volume', st);
    SX.bus.on('player:time', (d) => { const f = d.dur ? d.pos / d.dur : 0; bar.set(f, d.dur ? P.buffered() / d.dur : 0); tCur.textContent = SX.fmtTime(d.pos); tDur.textContent = SX.fmtTime(d.dur); }); draw(); st();
  }
  // ---------- LETRAS
  function LyricsView(panel, toolsHost) {
    const box = h('div'); const tools = h('div.ly-tools'); (toolsHost || panel).append(tools); panel.append(box); let data = null, els = [], idx = -1, offset = 0, track = null, userScroll = 0, trans = [], loadTk = 0;
    const sel = (opts, cur2, fn) => { const s = SX.select(opts, cur2, fn); s.style.width = 'auto'; s.style.padding = '6px 30px 6px 12px'; s.style.borderRadius = '999px'; return s; };
    const buildTools = () => {
      tools.innerHTML = ''; const t = track; if (!t) return;
      tools.append(sel([['', tr('Sin traducción', 'No translation', 'Sem tradução')], ['es', 'Español'], ['en', 'English'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['ja', '日本語'], ['ko', '한국어']], S.get('lyricTranslate'), (v) => { S.set('lyricTranslate', v); render(); }),
        h('button.chip' + (S.get('lyricRoman') ? '.on' : ''), { onClick: (e) => { S.set('lyricRoman', !S.get('lyricRoman')); e.currentTarget.classList.toggle('on'); render(); } }, 'Aa→A'),
        h('button.ibtn.sm', { title: '-0.5 s', onClick: () => { offset -= 0.5; SX.lyrics.setOffset(t, offset); SX.toast('Offset ' + offset.toFixed(1) + ' s'); } }, SX.ic('chevL')), h('span.dim', { style: { fontSize: '.8rem' } }, tr('Sincro', 'Sync', 'Sincro')), h('button.ibtn.sm', { title: '+0.5 s', onClick: () => { offset += 0.5; SX.lyrics.setOffset(t, offset); SX.toast('Offset ' + offset.toFixed(1) + ' s'); } }, SX.ic('chevR')),
        h('button.ibtn.sm', { title: tr('Recargar', 'Reload', 'Recarregar'), onClick: () => load(t, true) }, SX.ic('refresh')), h('button.ibtn.sm', { title: tr('Compartir letra', 'Share lyrics', 'Compartilhar letra'), onClick: () => { const l = data && data.lines && data.lines[Math.max(0, idx)]; SX.lyrics.share(t, l ? l.text : (data && data.plain || t.title).slice(0, 160)); } }, SX.ic('share')),
        h('button.ibtn.sm', { title: 'Karaoke', onClick: () => SX.karaoke && SX.karaoke.open(t) }, SX.ic('mic')), data && data.provider ? h('span.badge', data.provider) : null);
    };
    async function load(t, force) {
      track = t; const my = ++loadTk; data = null; els = []; idx = -1; box.innerHTML = ''; box.appendChild(SX.loader()); tools.innerHTML = ''; if (!t) return; offset = SX.lyrics.offset(t);
      try { data = await SX.lyrics.get(t, force); } catch (e) { data = { none: true }; } if (my !== loadTk) return; buildTools(); await render();
    }
    async function render() {
      box.innerHTML = ''; els = []; idx = -1; if (!data) return; const lang = S.get('lyricTranslate'), rom = S.get('lyricRoman');
      if (data.none) return box.appendChild(SX.empty('lyrics', tr('No encontramos la letra', 'No lyrics found', 'Letra não encontrada'), tr('Prueba otro proveedor en Ajustes → Letras.', 'Try another provider in Settings → Lyrics.', 'Tente outro provedor.'), h('button.btn', { onClick: () => load(track, true) }, tr('Reintentar', 'Retry', 'Tentar de novo'))));
      if (data.instrumental) return box.appendChild(SX.empty('music', tr('Instrumental', 'Instrumental', 'Instrumental'), tr('Esta pista no tiene letra.', 'This track has no lyrics.', 'Esta faixa não tem letra.')));
      if (!data.lines || !data.lines.length) return box.appendChild(h('div.lyr-plain', data.plain || ''));
      let tl = []; if (lang) { try { tl = await SX.lyrics.translate(data.lines, lang); } catch (e) {} }
      const wrap = h('div.lyrics', { dataset: { anim: S.get('lyricAnim'), align: S.get('lyricAlign') }, style: { fontSize: 'calc(clamp(1.5rem,3vw,2.4rem) * ' + S.get('lyricSize') / 100 + ')' } });
      data.lines.forEach((l, i) => {
        const el = h('div.ly', { dataset: { i }, onClick: () => P.seek(Math.max(0, l.t - offset)) }); if (!l.text) { el.classList.add('gap'); el.appendChild(h('span.dots', h('i'), h('i'), h('i'))); } else {
          const words = l.words || (() => { const ws = l.text.split(/(\s+)/).filter((x) => x.length); const span = Math.max(.4, (l.end || l.t + 3) - l.t); const tot = ws.join('').length || 1; let acc = 0; return ws.map((w) => { const o = { t: l.t + span * 0.9 * (acc / tot), text: w }; acc += w.length; return o; }); })();
          words.forEach((w, k) => el.appendChild(h('span.w', { dataset: { t: w.t }, style: { '--i': k } }, w.text))); l._w = words;
          if (tl[i]) el.appendChild(h('span.tr', tl[i])); if (rom && SX.lyrics.needsRoman(l.text)) el.appendChild(h('span.tr', SX.lyrics.romanize(l.text)));
        } wrap.appendChild(el); els.push(el);
      }); box.appendChild(wrap); panel.addEventListener('wheel', () => { userScroll = Date.now(); }, { passive: true }); panel.addEventListener('touchmove', () => { userScroll = Date.now(); }, { passive: true }); update(true);
    }
    function find(p) { const L = data.lines; let lo = 0, hi = L.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (L[m].t <= p) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
    function update(force) {
      if (!data || !data.lines || !els.length) return; const p = lastPos.p + (P.playing ? (performance.now() - lastPos.t) / 1000 * (S.get('speed') || 1) : 0) + offset; const i = find(p);
      if (i !== idx || force) { idx = i; els.forEach((e, k) => { e.classList.toggle('cur', k === i); e.classList.toggle('past', k < i); }); const e = els[i]; if (e && Date.now() - userScroll > 3000) { const top = e.offsetTop - panel.clientHeight * 0.35; panel.scrollTo({ top, behavior: force ? 'auto' : 'smooth' }); } }
      const l = data.lines[i]; if (l && l._w && els[i]) { const ws = els[i].querySelectorAll('.w'); ws.forEach((w, k) => w.classList.toggle('sung', l._w[k].t <= p)); }
    }
    return { load, update, render, refresh: () => { if (data) render(); } };
  }
  // ---------- COLA
  function QueueView(panel) {
    const head = h('div.ly-tools'), list = h('div'), undo = h('div'); panel.append(head, list, undo); let dragI = null;
    const draw = () => {
      head.innerHTML = ''; head.append(h('button.chip', { onClick: () => P.shuffleQueue() }, SX.ic('shuffle'), tr('Mezclar', 'Shuffle', 'Misturar')), h('button.chip', { onClick: () => P.clearUpcoming() }, SX.ic('trash'), tr('Vaciar siguientes', 'Clear next', 'Limpar próximas')), h('button.chip', { onClick: SX.savePlaylistFromQueue }, SX.ic('plus'), tr('Guardar como playlist', 'Save as playlist', 'Salvar como playlist')), h('button.chip' + (S.get('autoplay') ? '.on' : ''), { onClick: (e) => { S.set('autoplay', !S.get('autoplay')); e.currentTarget.classList.toggle('on'); } }, SX.ic('radio'), tr('Autoplay', 'Autoplay', 'Autoplay')));
      list.innerHTML = ''; const q = P.queue; if (!q.length) return list.appendChild(SX.empty('queue', tr('La cola está vacía', 'Queue is empty', 'A fila está vazia')));
      const sec = (t) => list.appendChild(h('div.q-sec', t)); if (P.ctx && P.ctx.name) sec(tr('Reproduciendo desde ', 'Playing from ', 'Tocando de ') + P.ctx.name);
      q.forEach((t, i) => {
        if (i === P.idx + 1) sec(tr('A continuación', 'Next up', 'A seguir')); if (i === 0 && P.idx > 0) sec(tr('Reproducidas', 'Played', 'Tocadas')); if (i === P.idx) sec(tr('Ahora suena', 'Now playing', 'Tocando agora'));
        const row = SX.songRow(t, { cover: true, onPlay: () => P.jump(i), ctx: P.ctx, removeFrom: () => P.remove(i) }); row.classList.add('q-item'); row.classList.toggle('playing', i === P.idx); row.draggable = true;
        const handle = h('span.q-handle', SX.ic('drag')); row.insertBefore(handle, row.firstChild); row.style.gridTemplateColumns = '20px 50px 1fr auto auto'; const act = SX.$('.s-act', row); act.appendChild(h('button.ibtn.sm', { onClick: (e) => { e.stopPropagation(); P.remove(i); } }, SX.ic('x'))); if (t.auto) row.querySelector('.s-sub').textContent += ' · ' + tr('Sugerida', 'Suggested', 'Sugerida');
        row.addEventListener('dragstart', (e) => { dragI = i; row.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; }); row.addEventListener('dragend', () => { row.classList.remove('drag'); SX.$$('.q-item.over', list).forEach((x) => x.classList.remove('over')); }); row.addEventListener('dragover', (e) => { e.preventDefault(); row.classList.add('over'); }); row.addEventListener('dragleave', () => row.classList.remove('over')); row.addEventListener('drop', (e) => { e.preventDefault(); if (dragI != null) P.move(dragI, i); dragI = null; });
        list.appendChild(row);
      });
      undo.innerHTML = ''; if (P.lastRemoved) undo.appendChild(h('div.undo-bar', h('span.grow', tr('Canción quitada', 'Song removed', 'Música removida')), h('button.btn.sm.primary', { onClick: () => P.undoRemove() }, tr('Deshacer', 'Undo', 'Desfazer'))));
      const c = SX.$('.q-item.playing', list); if (c && !panel._scrolled) { panel._scrolled = 1; setTimeout(() => c.scrollIntoView({ block: 'center' }), 50); }
    }; draw(); return { draw };
  }
  // ---------- FULL
  function buildFull() {
    const bg = h('div.fp-bg' + (S.get('playerBg') === 'mesh' ? '.mesh' : '')); const art = h('div.fp-art'); const title = h('div.fp-title.ellipsis'), artist = h('div.fp-artist.ellipsis'), like = h('button.ibtn'), more = h('button.ibtn', { onClick: (e) => cur() && SX.trackMenu(cur(), e) }, SX.ic('more'));
    const tCur = h('span', '0:00'), tDur = h('span', '0:00'); const bar = mkProg((f) => P.seek(f * P.dur())); const badge = h('span.src-badge', { onClick: () => { S.set('nerd', !S.get('nerd')); nerdDraw(); } }); const nerd = h('div.nerd.hidden');
    const play = h('button.ibtn.big', { onClick: () => P.toggle() }), prev = h('button.ibtn', { onClick: () => P.prev() }, SX.ic('prev')), next = h('button.ibtn', { onClick: () => P.next() }, SX.ic('next')), shuf = h('button.ibtn', { onClick: () => P.toggleShuffle() }, SX.ic('shuffle')), rep = h('button.ibtn', { onClick: () => P.cycleRepeat() });
    const vol = SX.slider({ min: 0, max: 1, step: 0.01, value: S.get('volume'), onInput: (v) => P.setVolume(v) });
    const tabBtns = {}; const mkTab = (id, label) => (tabBtns[id] = h('button.chip', { onClick: () => setTab(id) }, label));
    const panel = h('div.fp-panel'), lp = h('div'), qp = h('div'), rp = h('div'), lyHost = h('div'); panel.append(lp, qp, rp); lv = LyricsView(lp, lyHost); qv = QueueView(qp);
    const cap = h('div.fp-cap', h('button.ibtn', { title: tr('Letra', 'Lyrics', 'Letra'), onClick: () => toggleSide('lyrics') }, SX.ic('lyrics')), h('button.ibtn', { title: tr('Cola', 'Queue', 'Fila'), onClick: () => toggleSide('queue') }, SX.ic('queue')), h('button.ibtn', { title: tr('Ecualizador', 'Equalizer', 'Equalizador'), onClick: () => { closeFull(); SX.nav('/equalizer'); } }, SX.ic('sliders')), h('button.ibtn', { title: 'Sono Sound', onClick: () => { closeFull(); SX.nav('/sono'); } }, SX.ic('cube')), h('button.ibtn', { title: tr('Temporizador', 'Sleep timer', 'Timer'), onClick: SX.sleepSheet }, SX.ic('timer')), h('button.ibtn', { title: tr('Velocidad', 'Speed', 'Velocidade'), onClick: SX.speedSheet }, SX.ic('wave')), h('button.ibtn', { title: tr('Salida / Cast', 'Output / Cast', 'Saída / Cast'), onClick: SX.outputSheet }, SX.ic('cast')), h('button.ibtn', { title: 'Karaoke', onClick: () => cur() && SX.karaoke.open(cur()) }, SX.ic('mic')));
    const canvasEl = h('canvas.vis.hidden', { height: 80 });
    fp = h('div.fp' + (S.get('playerLayout') === 'side' && innerWidth > 900 ? '.side' : ''), bg,
      h('div.fp-top', h('button.ibtn', { onClick: closeFull }, SX.ic('chevD')), h('div.ctx', h('span', tr('Reproduciendo desde', 'Playing from', 'Tocando de')), h('b.ctx-n', '')), h('div.row', { style: { gap: '2px' } }, h('button.ibtn', { title: 'SonoAI', onClick: () => { closeFull(); SX.nav('/ai'); } }, SX.ic('sparkles')), more)),
      h('div.fp-main', h('div.fp-left', art, h('div.row', h('div.grow', { style: { minWidth: 0 } }, title, artist), like), h('div.fp-seek', tCur, bar, tDur), h('div.fp-ctrl', shuf, prev, play, next, rep), h('div.fp-vol', SX.ic('volume0'), h('div.grow', vol), SX.ic('volume')), canvasEl, h('div.row', { style: { justifyContent: 'center' } }, badge), cap), h('div.fp-right', h('div.fp-tabs', mkTab('lyrics', tr('Letra', 'Lyrics', 'Letra')), mkTab('queue', tr('Cola', 'Queue', 'Fila')), mkTab('related', tr('Similares', 'Related', 'Relacionadas')), h('div.grow'), h('button.ibtn.sm.m-only', { onClick: () => fp.classList.remove('side') }, SX.ic('x'))), lyHost, panel)), nerd);
    document.body.appendChild(fp);
    let relLoaded = null; const draw = () => { const t = cur(); if (!t) return; art.innerHTML = ''; art.appendChild(SX.cover(t.cover, 800, { style: { width: '100%', height: '100%', borderRadius: '0' } })); art.appendChild(h('canvas.cv.hidden')); title.textContent = t.title; artist.textContent = t.artist; artist.onclick = () => { closeFull(); t.artistId ? SX.nav('/artist/' + SX.enc(t.artistId)) : SX.goArtistByName(t.artist); }; const on = SX.lib.isLiked(t.id); ico(like, 'heart', { fill: on }); like.className = 'ibtn' + (on ? ' on' : ''); like.onclick = () => SX.lib.toggleLike(t); SX.$('.ctx-n', fp).textContent = (P.ctx && P.ctx.name) || t.album || '—'; if (S.get('keepScreenOn') && navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); };
    const st = () => { ico(play, P.loading ? 'more' : P.playing ? 'pause' : 'play'); art.classList.toggle('paused', !P.playing); shuf.className = 'ibtn' + (P.shuffle ? ' on' : ''); ico(rep, P.repeat === 'one' ? 'repeat1' : 'repeat'); rep.className = 'ibtn' + (P.repeat !== 'off' ? ' on' : ''); };
    const nerdDraw = () => { const sx = P.source; nerd.classList.toggle('hidden', !S.get('nerd') || !sx); if (sx && S.get('nerd')) { const el = P.deck.el; nerd.textContent = ['Fuente: ' + sx.label, 'Vía: ' + sx.via, 'DSP: ' + (sx.dsp ? 'activo' : 'no disponible'), 'Bitrate: ' + (sx.bitrate ? Math.round(sx.bitrate / 1000) + ' kbps' : '?'), 'Muestreo: ' + (SX.dsp.ctx ? SX.dsp.ctx.sampleRate + ' Hz' : '?'), 'Búfer: ' + P.buffered().toFixed(1) + ' s', 'Velocidad: ' + (S.get('speed') || 1) + '×', el && el.src ? 'URL: ' + el.src.slice(0, 60) + '…' : 'iframe YouTube'].join('\n'); } };
    const srcDraw = () => { const sx = P.source; badge.innerHTML = ''; if (!sx) return badge.classList.add('hidden'); badge.classList.remove('hidden'); badge.append(SX.ic(sx.preview ? 'clock' : 'wave'), sx.label, sx.dsp ? ' · DSP' : ''); nerdDraw(); };
    function setTab(id) { fpTab = id; Object.entries(tabBtns).forEach(([k, b]) => b.classList.toggle('on', k === id)); lyHost.classList.toggle('hidden', id !== 'lyrics'); lp.classList.toggle('hidden', id !== 'lyrics'); qp.classList.toggle('hidden', id !== 'queue'); rp.classList.toggle('hidden', id !== 'related'); panel.classList.toggle('nomask', id !== 'lyrics'); if (id === 'queue') { panel._scrolled = 0; qv.draw(); } if (id === 'related') loadRelated(); }
    async function loadRelated() { const t = cur(); if (!t || relLoaded === t.id) return; relLoaded = t.id; rp.innerHTML = ''; rp.appendChild(SX.loader()); try { const l = await SX.catalog.radio(t, 25); rp.innerHTML = ''; rp.appendChild(SX.songList(l, { ctx: { type: 'radio', id: 'radio:' + t.id, name: tr('Similares a ', 'Similar to ', 'Semelhantes a ') + t.title } })); } catch (e) { rp.innerHTML = ''; } }
    function toggleSide(id) { const open = fp.classList.contains('side') && fpTab === id; if (open && S.get('playerLayout') !== 'side') fp.classList.remove('side'); else fp.classList.add('side'); setTab(id); }
    fp._open = () => { fp.classList.toggle('side', S.get('playerLayout') === 'side' && innerWidth > 900); fp.classList.add('open'); document.body.style.overflow = 'hidden'; draw(); st(); srcDraw(); if (!lv.loaded || lv.loaded !== (cur() || {}).id) { lv.loaded = (cur() || {}).id; lv.load(cur()); } startRaf(); };
    SX.bus.on('player:track', (t) => { draw(); setCover(t); relLoaded = null; if (fp.classList.contains('open')) { lv.loaded = t && t.id; lv.load(t); qv.draw(); if (fpTab === 'related') loadRelated(); } else lv.loaded = null; });
    SX.bus.on('player:state', st); SX.bus.on('player:source', srcDraw); SX.bus.on('player:queue', () => { if (fp.classList.contains('open') && fpTab === 'queue') qv.draw(); }); SX.bus.on('like', draw); SX.bus.on('player:volume', () => vol.set(S.get('volume')));
    SX.bus.on('player:time', (d) => { lastPos = { p: d.pos, t: performance.now() }; const f = d.dur ? d.pos / d.dur : 0; bar.set(f, d.dur ? P.buffered() / d.dur : 0); tCur.textContent = SX.fmtTime(d.pos); tDur.textContent = SX.fmtTime(d.dur); if (S.get('nerd')) nerdDraw(); });
    SX.bus.on('settings', (p) => { if (/^lyric/.test(p)) lv.refresh(); if (p === 'playerLayout') fp.classList.toggle('side', S.get('playerLayout') === 'side' && innerWidth > 900); });
    setTab('lyrics'); fp.vis = canvasEl; return fp;
  }
  function startRaf() { cancelAnimationFrame(rafId); const loop = () => { if (!fp || !fp.classList.contains('open')) return; lv && lv.update(); drawVis(); rafId = requestAnimationFrame(loop); }; loop(); }
  function drawVis() { const mode = S.get('visualizer'); const c = fp.vis; if (!c) return; c.classList.toggle('hidden', !mode || mode === 'off'); if (!mode || mode === 'off') return; const w = c.clientWidth * (devicePixelRatio || 1); if (c.width !== w) c.width = w; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#fb2c4c'; if (mode === 'bars') { const n = 48, d = SX.dsp.bars(n), bw = c.width / n; for (let i = 0; i < n; i++) { const hh = Math.max(3, (d[i] / 255) * c.height); g.fillRect(i * bw + 1, c.height - hh, bw - 2, hh); } } else { const d = SX.dsp.wave(256); g.strokeStyle = g.fillStyle; g.lineWidth = 2; g.beginPath(); d.forEach((v, i) => { const x = (i / (d.length - 1)) * c.width, y = (v / 255) * c.height; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); } }
  function openFull(tab) { if (!cur()) return; if (!fp) buildFull(); fp._open(); if (tab) { fp.classList.add('side'); SX.$$('.fp-tabs .chip', fp).forEach((b) => b.classList.remove('on')); const idx = { lyrics: 0, queue: 1, related: 2 }[tab]; SX.$$('.fp-tabs .chip', fp)[idx].click(); } else if (S.get('playerLayout') !== 'side') { /* clásico */ } history.pushState({ fp: 1 }, ''); }
  function closeFull() { if (!fp) return; fp.classList.remove('open'); document.body.style.overflow = ''; cancelAnimationFrame(rafId); }
  window.addEventListener('popstate', () => { if (fp && fp.classList.contains('open')) closeFull(); });
  SX.LyricsView = LyricsView; SX.getLastPos = () => lastPos;
  SX.fullPlayer = { open: openFull, close: closeFull, isOpen: () => fp && fp.classList.contains('open') };
  SX.initPlayerUI = () => { buildMini(); };
})();
