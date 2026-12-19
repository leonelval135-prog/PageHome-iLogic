/* Sonorix Web · components.js — filas de canciones, tarjetas, estantes, menús contextuales y hojas comunes */
(function () {
  const SX = window.SX, h = SX.h, tr = SX.tr;
  const cur = () => SX.player.cur;
  const trackLink = (t) => location.origin + location.pathname + '#/track/' + SX.enc(t.id);
  // ---------- Reproducir colecciones
  SX.playList = (tracks, i, ctx) => { if (!tracks || !tracks.length) return; return SX.player.play(tracks, i || 0, ctx); };
  SX.playAlbum = async (id, shuffle) => { try { const a = await SX.catalog.album(id); if (shuffle) SX.player.shuffle = true; SX.playList(a.tracks, 0, { type: 'album', id: 'album:' + id, name: a.title, href: '/album/' + id, cover: a.cover }); } catch (e) { SX.err(e); } };
  SX.playPlaylist = async (id, shuffle) => { try { const p = id.startsWith('pl_') ? SX.lib.playlist(id) : await SX.catalog.playlist(id); const tracks = p.trackList || p.tracks; if (shuffle) SX.player.shuffle = true; SX.playList(tracks, 0, { type: 'playlist', id: 'pl:' + id, name: p.title || p.name, href: '/playlist/' + id, cover: p.cover || (tracks[0] && tracks[0].cover) }); } catch (e) { SX.err(e); } };
  SX.playArtist = async (id) => { try { const a = await SX.catalog.artist(id); SX.playList(a.top, 0, { type: 'artist', id: 'artist:' + id, name: a.name, href: '/artist/' + id, cover: a.cover }); } catch (e) { SX.err(e); } };
  SX.startRadio = async (t) => { SX.toast(tr('Creando radio…', 'Starting radio…', 'Criando rádio…')); const l = await SX.catalog.radio(t, 40); SX.playList([t, ...l], 0, { type: 'radio', id: 'radio:' + t.id, name: tr('Radio de ', 'Radio of ', 'Rádio de ') + t.title }); };
  // ---------- Hoja: añadir a playlist
  SX.addToPlaylistSheet = (tracks) => {
    tracks = Array.isArray(tracks) ? tracks : [tracks];
    SX.sheet({ title: tr('Añadir a playlist', 'Add to playlist', 'Adicionar à playlist'), body: (b, s) => {
      b.appendChild(h('div.setrow.click', { onClick: async () => { const n = await SX.prompt(tr('Nueva playlist', 'New playlist', 'Nova playlist'), { placeholder: tr('Nombre', 'Name', 'Nome') }); if (n) { const p = SX.lib.createPlaylist(n, tracks); if (p) { s.close(); SX.toast(tr('Playlist creada', 'Playlist created', 'Playlist criada'), { type: 'ok' }); } } } }, h('div.si', SX.ic('plus')), h('div.st', h('b', tr('Nueva playlist', 'New playlist', 'Nova playlist')))));
      SX.lib.playlists().forEach((p) => b.appendChild(h('div.setrow.click', { onClick: () => { const n = SX.lib.addToPlaylist(p.id, tracks); s.close(); SX.toast(n ? tr('Añadida a ', 'Added to ', 'Adicionada a ') + p.name : tr('Ya estaba en la playlist', 'Already in playlist', 'Já estava na playlist'), { type: 'ok' }); } }, SX.cover((p.tracks[0] || {}).cover, 80, { cls: 'sm' }), h('div.st', h('b', p.name), h('small', p.tracks.length + ' ' + tr('canciones', 'songs', 'músicas'))))));
    } });
  };
  SX.trackInfoSheet = (t) => {
    const src = SX.player.cur && SX.player.cur.id === t.id ? SX.player.source : null;
    SX.sheet({ title: tr('Información', 'Song info', 'Informações'), body: h('div.col', h('div.row', SX.cover(t.cover, 120), h('div', h('h3', t.title), h('div.muted', t.artist))), h('table.table', [[tr('Álbum', 'Album', 'Álbum'), t.album], [tr('Duración', 'Duration', 'Duração'), t.duration ? SX.fmtTime(t.duration / 1000) : '—'], ['ID', t.id], ['ISRC', t.isrc || '—'], [tr('Fuente de audio', 'Audio source', 'Fonte de áudio'), src ? src.label : '—'], [tr('Explícita', 'Explicit', 'Explícita'), t.explicit ? tr('Sí', 'Yes', 'Sim') : 'No']].map(([k, v]) => h('tr', h('td.muted', k), h('td', v || '—'))))) });
  };
  SX.shareLink = async (url, title) => { if (navigator.share) { try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } } await SX.copy(url); SX.toast(tr('Enlace copiado', 'Link copied', 'Link copiado'), { type: 'ok' }); };
  // ---------- Menú de canción
  SX.trackMenu = (t, e, o) => {
    o = o || {}; const liked = SX.lib.isLiked(t.id); const head = h('div.mhead', SX.cover(t.cover, 80, { cls: 'sm', style: { width: '40px' } }), h('div', { style: { minWidth: 0 } }, h('b.ellipsis', { style: { display: 'block' } }, t.title), h('small.muted.ellipsis', { style: { display: 'block' } }, t.artist)));
    e.preventDefault && e.preventDefault();
    SX.menu([{ head }, { icon: 'play', label: tr('Reproducir', 'Play', 'Reproduzir'), onClick: () => (o.list ? SX.playList(o.list, o.idx, o.ctx) : SX.player.playTrack(t)) },
      { icon: 'arrowDown', label: tr('Reproducir a continuación', 'Play next', 'Tocar a seguir'), onClick: () => SX.player.playNext(t) }, { icon: 'queue', label: tr('Añadir a la cola', 'Add to queue', 'Adicionar à fila'), onClick: () => SX.player.enqueue(t) },
      { icon: 'radio', label: tr('Iniciar radio', 'Start radio', 'Iniciar rádio'), onClick: () => SX.startRadio(t) }, { sep: true },
      { icon: 'heart', label: liked ? tr('Quitar de Me gusta', 'Remove from Liked', 'Remover das curtidas') : tr('Me gusta', 'Like', 'Curtir'), onClick: () => SX.lib.toggleLike(t) }, { icon: 'plus', label: tr('Añadir a playlist…', 'Add to playlist…', 'Adicionar à playlist…'), onClick: () => SX.addToPlaylistSheet(t) },
      o.removeFrom ? { icon: 'trash', label: tr('Quitar de esta lista', 'Remove from this list', 'Remover desta lista'), danger: true, onClick: o.removeFrom } : null, { sep: true },
      t.artistId ? { icon: 'user', label: tr('Ir al artista', 'Go to artist', 'Ir ao artista'), onClick: () => SX.nav('/artist/' + SX.enc(t.artistId)) } : null, t.albumId ? { icon: 'disc', label: tr('Ir al álbum', 'Go to album', 'Ir ao álbum'), onClick: () => SX.nav('/album/' + SX.enc(t.albumId)) } : null,
      { icon: 'download', label: tr('Descargar', 'Download', 'Baixar'), onClick: () => SX.plans.gate('can_download', () => SX.downloads.download(t)) }, { icon: 'share', label: tr('Compartir', 'Share', 'Compartilhar'), onClick: () => SX.shareLink(trackLink(t), t.title + ' — ' + t.artist) },
      SX.social ? { icon: 'send', label: tr('Enviar por mensaje', 'Send in chat', 'Enviar no chat'), onClick: () => SX.social.pickAndSendSong(t) } : null, { icon: 'info', label: tr('Información', 'Song info', 'Informações'), onClick: () => SX.trackInfoSheet(t) }], e);
  };
  // ---------- Fila de canción
  SX.songRow = (t, o) => {
    o = o || {}; const isCur = cur() && cur().id === t.id; const playing = isCur && SX.player.playing;
    const lk = h('button.ibtn.sm' + (SX.lib.isLiked(t.id) ? '.on' : ''), { title: tr('Me gusta', 'Like', 'Curtir'), onClick: (e) => { e.stopPropagation(); const on = SX.lib.toggleLike(t); lk.classList.toggle('on', on); lk.innerHTML = SX.icon('heart', { fill: on }); } }); lk.innerHTML = SX.icon('heart', { fill: SX.lib.isLiked(t.id) });
    const left = o.cover === false ? h('div.s-idx', h('span', o.n != null ? o.n : ''), h('span.pl', SX.ic('play'))) : h('div.s-cover.cover', SX.cover(t.cover, 100, { style: { width: '100%', height: '100%', borderRadius: '8px' } }), h('div.ov', SX.ic('play')));
    const row = h('div.srow' + (o.cover === false ? '' : '.cov') + (isCur ? '.playing' : ''), { dataset: { id: t.id }, onClick: () => { if (o.onPlay) o.onPlay(); else if (o.list) SX.playList(o.list, o.idx, o.ctx); else SX.player.playTrack(t); }, onContextmenu: (e) => SX.trackMenu(t, e, o) },
      left, h('div', { style: { minWidth: 0 } }, h('div.s-title.ellipsis', isCur ? h('span.eqb' + (playing ? '' : '.paused'), h('i'), h('i'), h('i')) : null, h('span.ellipsis', t.title), t.explicit ? h('span.expl', 'E') : null, o.badge || null), h('div.s-sub.ellipsis', o.albumSub ? (t.artist + ' · ' + (t.album || '')) : t.artist)),
      h('div.s-act', lk, h('button.ibtn.sm', { onClick: (e) => { e.stopPropagation(); SX.trackMenu(t, e, o); } }, SX.ic('more'))), h('div.s-dur', t.duration ? SX.fmtTime(t.duration / 1000) : ''));
    if (o.drag) { row.draggable = true; }
    if (o.select) { row.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey) { e.stopPropagation(); row.classList.toggle('sel'); o.select(t, row.classList.contains('sel')); } }, true); }
    return row;
  };
  SX.songList = (tracks, o) => { o = o || {}; const box = h('div.songs'); tracks.forEach((t, i) => box.appendChild(SX.songRow(t, Object.assign({}, o, { list: tracks, idx: i, n: i + 1 })))); return box; };
  const markPlaying = () => { const c = cur(); SX.$$('.srow[data-id]').forEach((r) => { const is = c && r.dataset.id === c.id; r.classList.toggle('playing', !!is); const t = SX.$('.s-title', r); const eq = SX.$('.eqb', r); if (is && !eq && t) { t.insertBefore(h('span.eqb', h('i'), h('i'), h('i')), t.firstChild); } else if (!is && eq) eq.remove(); const e2 = SX.$('.eqb', r); if (e2) e2.classList.toggle('paused', !SX.player.playing); }); };
  SX.bus.on('player:track', markPlaying); SX.bus.on('player:state', markPlaying);
  SX.bus.on('like', (d) => SX.$$('.srow[data-id="' + CSS.escape(d.id) + '"] .s-act .ibtn:first-child').forEach((b) => { b.classList.toggle('on', d.on); b.innerHTML = SX.icon('heart', { fill: d.on }); }));
  // ---------- Tarjetas
  const playBtn = (fn) => h('div.play-ov', { onClick: (e) => { e.stopPropagation(); fn(); } }, SX.ic('play'));
  SX.card = (o) => h('div.card' + (o.cls ? '.' + o.cls : ''), { onClick: o.onClick, onContextmenu: o.menu ? (e) => { e.preventDefault(); o.menu(e); } : null }, h('div', { style: { position: 'relative' } }, SX.cover(o.cover, o.size || 400, { round: o.round }), o.play ? playBtn(o.play) : null), h('div.c-title.ellipsis', o.title), o.sub ? h('div.c-sub.ellipsis', o.sub) : null);
  SX.albumCard = (a) => SX.card({ cover: a.cover, title: a.title, sub: (a.year ? a.year + ' · ' : '') + (a.artist || ''), onClick: () => SX.nav('/album/' + SX.enc(a.id)), play: () => SX.playAlbum(a.id), menu: (e) => SX.menu([{ icon: 'play', label: tr('Reproducir', 'Play', 'Reproduzir'), onClick: () => SX.playAlbum(a.id) }, { icon: 'shuffle', label: tr('Aleatorio', 'Shuffle', 'Aleatório'), onClick: () => SX.playAlbum(a.id, true) }, { icon: 'bookmark', label: SX.lib.hasAlbum(a.id) ? tr('Quitar de la biblioteca', 'Remove from library', 'Remover da biblioteca') : tr('Guardar en la biblioteca', 'Save to library', 'Salvar na biblioteca'), onClick: () => SX.lib.toggleAlbum(a) }, a.artistId ? { icon: 'user', label: tr('Ir al artista', 'Go to artist', 'Ir ao artista'), onClick: () => SX.nav('/artist/' + SX.enc(a.artistId)) } : null], e) });
  SX.artistCard = (a) => SX.card({ cls: 'artist', round: true, cover: a.cover, title: a.name, sub: tr('Artista', 'Artist', 'Artista'), onClick: () => SX.nav('/artist/' + SX.enc(a.id)), play: () => SX.playArtist(a.id) });
  SX.playlistCard = (p) => SX.card({ cover: p.cover, title: p.title || p.name, sub: p.owner || (p.tracks != null ? (Array.isArray(p.tracks) ? p.tracks.length : p.tracks) + ' ' + tr('canciones', 'songs', 'músicas') : ''), onClick: () => SX.nav('/playlist/' + SX.enc(p.id)), play: () => SX.playPlaylist(p.id) });
  SX.trackCard = (t, list, i, ctx) => SX.card({ cover: t.cover, title: t.title, sub: t.artist, onClick: () => SX.playList(list || [t], i || 0, ctx), play: () => SX.playList(list || [t], i || 0, ctx), menu: (e) => SX.trackMenu(t, e, { list, idx: i, ctx }) });
  SX.moodTile = (m) => h('div.card.tile', { style: { '--c1': m[3], '--c2': m[4] }, dataset: { emoji: m[2] }, onClick: () => SX.nav('/mood/' + m[0]) }, m[1]);
  SX.shelf = (title, items, o) => {
    o = o || {}; const row = h('div.shelf-row' + (o.cls ? '.' + o.cls : ''), items); const by = (d) => row.scrollBy({ left: d * row.clientWidth * 0.85, behavior: 'smooth' });
    return h('section.shelf', h('div.sec-head', h('h2', title), h('div.row', { style: { gap: '14px' } }, o.more ? h('a.more', { href: SX.href(o.more) }, tr('Ver todo', 'See all', 'Ver tudo')) : null, items.length > 4 ? h('div.shelf-arrows', h('button.ibtn.sm', { onClick: () => by(-1) }, SX.ic('chevL')), h('button.ibtn.sm', { onClick: () => by(1) }, SX.ic('chevR'))) : null)), row);
  };
  SX.sectionHead = (title, more, onMore) => h('div.sec-head', h('h2', title), more ? h('a.more', { onClick: onMore }, more) : null);
  SX.skelShelf = (n) => h('div.shelf-row', Array.from({ length: n || 8 }, () => h('div', h('div.skel', { style: { aspectRatio: '1' } }), h('div.skel', { style: { height: '14px', marginTop: '9px', width: '80%' } }))));
  SX.fetchInto = async (el, promise, render) => { const sk = SX.skelShelf(); el.appendChild(sk); try { const d = await promise; sk.remove(); const out = render(d); if (out) el.appendChild(out); } catch (e) { sk.remove(); console.warn(e); } };
  SX.goArtistByName = async (name) => { try { const a = await SX.catalog.artistByName(name); if (a) SX.nav('/artist/' + SX.enc(a.id)); } catch (e) { SX.nav('/search?q=' + SX.enc(name)); } };
  // ---------- Temporizador / velocidad / salida
  SX.sleepSheet = () => SX.choose(tr('Temporizador de apagado', 'Sleep timer', 'Timer de desligamento'), [{ label: tr('Desactivar', 'Off', 'Desativar'), value: 'off' }, ...[5, 10, 15, 30, 45, 60, 90].map((m) => ({ label: m + ' min', value: m })), { label: tr('Al terminar la canción', 'End of track', 'No fim da faixa'), value: 'track' }]).then((v) => { if (v === undefined) return; if (v === 'off') SX.player.setSleep(null); else if (v === 'track') SX.player.setSleep('track'); else SX.player.setSleep('time', v); });
  SX.speedSheet = () => SX.choose(tr('Velocidad', 'Speed', 'Velocidade'), [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2].map((v) => ({ label: v + '×', value: v })), SX.settings.get('speed')).then((v) => { if (v) SX.player.setSpeed(v); });
  SX.outputSheet = async () => {
    let devs = []; try { await navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => s.getTracks().forEach((t) => t.stop())).catch(() => {}); devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput'); } catch (e) {}
    SX.sheet({ title: tr('Salida de audio', 'Audio output', 'Saída de áudio'), body: (b, s) => { if (!devs.length) b.appendChild(h('p.muted', tr('Tu navegador no permite elegir la salida. Usa el selector del sistema.', 'Your browser cannot select the output. Use the system selector.', 'Seu navegador não permite escolher a saída.'))); devs.forEach((d) => b.appendChild(h('div.setrow.click', { onClick: () => { SX.player.setSink(d.deviceId); SX.toast(d.label || 'Audio', { type: 'ok' }); s.close(); } }, h('div.si', SX.ic('speaker')), h('div.st', h('b', d.label || d.deviceId))))); b.appendChild(h('div.setrow.click', { onClick: () => { s.close(); SX.player.cast(); } }, h('div.si', SX.ic('cast')), h('div.st', h('b', tr('Transmitir (Cast)…', 'Cast…', 'Transmitir…'))))); } });
  };
  SX.savePlaylistFromQueue = async () => { const q = SX.player.queue; if (!q.length) return; const n = await SX.prompt(tr('Guardar cola como playlist', 'Save queue as playlist', 'Salvar fila como playlist'), { value: tr('Mi cola', 'My queue', 'Minha fila') }); if (n) { SX.lib.createPlaylist(n, q); SX.toast(tr('Playlist guardada', 'Playlist saved', 'Playlist salva'), { type: 'ok' }); } };
})();
