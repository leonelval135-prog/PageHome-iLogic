/* Sonorix Web · library.js — biblioteca local por perfil + sincronización con Supabase (cuenta principal) */
(function () {
  const SX = window.SX;
  const slim = (t) => { const o = Object.assign({}, t); delete o.blob; delete o.fileUrl; return o; };
  const cloudOn = () => SX.sb.loggedIn && SX.kv.ctx.profile === 'main';
  const bg = (p) => { if (!cloudOn()) return; Promise.resolve().then(p).catch((e) => console.warn('[sync]', e.message)); };
  const L = SX.lib = {
    liked() { return SX.kv.get('liked', []); }, isLiked(id) { return L.liked().some((t) => t.id === id); },
    toggleLike(t) {
      const list = L.liked(); const i = list.findIndex((x) => x.id === t.id);
      if (i >= 0) { list.splice(i, 1); SX.kv.set('liked', list); bg(() => SX.sb.from('liked_tracks').eq('track_id', t.id).delete().run()); SX.bus.emit('like', { id: t.id, on: false }); return false; }
      const s = Object.assign(slim(t), { likedAt: Date.now() }); list.unshift(s); SX.kv.set('liked', list); bg(() => SX.sb.from('liked_tracks').upsert({ track_id: t.id, track: s }, 'user_id,track_id').run()); SX.bus.emit('like', { id: t.id, on: true }); return true;
    },
    playlists() { return SX.kv.get('playlists', []); },
    playlist(id) { return L.playlists().find((p) => p.id === id); },
    createPlaylist(name, tracks, desc) {
      if (L.playlists().length >= (SX.plans.current.max_playlists || 9999) && !SX.config.plansUnlocked) { SX.nav('/plans'); return null; }
      const p = { id: 'pl_' + SX.uid(), name, desc: desc || '', tracks: (tracks || []).map(slim), created: Date.now(), updated: Date.now() }; const all = L.playlists(); all.unshift(p); SX.kv.set('playlists', all);
      bg(async () => { const r = await SX.sb.from('playlists').insert({ name, description: desc || '' }).run(); const cid = r && r[0] && r[0].id; if (cid) { p.cloudId = cid; SX.kv.set('playlists', L.playlists().map((x) => x.id === p.id ? p : x)); if (p.tracks.length) await SX.sb.from('playlist_tracks').insert(p.tracks.map((t, i) => ({ playlist_id: cid, track_id: t.id, track: t, position: i }))).run(); } });
      return p;
    },
    updatePlaylist(id, patch) { const all = L.playlists(); const p = all.find((x) => x.id === id); if (!p) return; Object.assign(p, patch, { updated: Date.now() }); SX.kv.set('playlists', all); bg(() => p.cloudId && SX.sb.from('playlists').eq('id', p.cloudId).update({ name: p.name, description: p.desc }).run()); },
    deletePlaylist(id) { const p = L.playlist(id); SX.kv.set('playlists', L.playlists().filter((x) => x.id !== id)); bg(() => p && p.cloudId && SX.sb.from('playlists').eq('id', p.cloudId).delete().run()); },
    addToPlaylist(id, tracks) {
      const all = L.playlists(); const p = all.find((x) => x.id === id); if (!p) return 0; const have = new Set(p.tracks.map((t) => t.id)); const add = tracks.filter((t) => !have.has(t.id)).map(slim);
      p.tracks.push(...add); p.updated = Date.now(); SX.kv.set('playlists', all);
      bg(() => p.cloudId && add.length && SX.sb.from('playlist_tracks').insert(add.map((t, i) => ({ playlist_id: p.cloudId, track_id: t.id, track: t, position: p.tracks.length - add.length + i }))).run()); return add.length;
    },
    removeFromPlaylist(id, tid) { const all = L.playlists(); const p = all.find((x) => x.id === id); if (!p) return; p.tracks = p.tracks.filter((t) => t.id !== tid); SX.kv.set('playlists', all); bg(() => p.cloudId && SX.sb.from('playlist_tracks').eq('playlist_id', p.cloudId).eq('track_id', tid).delete().run()); },
    reorderPlaylist(id, from, to) { const all = L.playlists(); const p = all.find((x) => x.id === id); if (!p) return; const [m] = p.tracks.splice(from, 1); p.tracks.splice(to, 0, m); SX.kv.set('playlists', all); },
    albums() { return SX.kv.get('albums', []); }, hasAlbum(id) { return L.albums().some((a) => a.id === id); },
    toggleAlbum(a) { const l = L.albums(); const i = l.findIndex((x) => x.id === a.id); if (i >= 0) { l.splice(i, 1); bg(() => SX.sb.from('saved_albums').eq('album_id', a.id).delete().run()); } else { const s = { id: a.id, title: a.title, artist: a.artist, artistId: a.artistId, cover: a.cover, year: a.year, kind: 'album' }; l.unshift(s); bg(() => SX.sb.from('saved_albums').upsert({ album_id: a.id, album: s }, 'user_id,album_id').run()); } SX.kv.set('albums', l); return i < 0; },
    artists() { return SX.kv.get('artists', []); }, isFollowing(id) { return L.artists().some((a) => a.id === id); },
    toggleArtist(a) { const l = L.artists(); const i = l.findIndex((x) => x.id === a.id); if (i >= 0) { l.splice(i, 1); bg(() => SX.sb.from('followed_artists').eq('artist_id', a.id).delete().run()); } else { const s = { id: a.id, name: a.name, cover: a.cover, kind: 'artist' }; l.unshift(s); bg(() => SX.sb.from('followed_artists').upsert({ artist_id: a.id, artist: s }, 'user_id,artist_id').run()); } SX.kv.set('artists', l); return i < 0; },
    savedPlaylists() { return SX.kv.get('savedpl', []); }, toggleSavedPlaylist(p) { const l = L.savedPlaylists(); const i = l.findIndex((x) => x.id === p.id); if (i >= 0) l.splice(i, 1); else l.unshift({ id: p.id, title: p.title, cover: p.cover, owner: p.owner, kind: 'playlist' }); SX.kv.set('savedpl', l); return i < 0; },
    // Historial (para "volver a escuchar", Replay, SonoAI…)
    history() { return SX.kv.get('history', []); },
    addHistory(t) { const l = L.history(); l.unshift({ t: slim(t), at: Date.now() }); if (l.length > 1500) l.length = 1500; SX.kv.set('history', l); },
    clearHistory() { SX.kv.set('history', []); },
    searches() { return SX.kv.get('searches', []); }, addSearch(q) { q = q.trim(); if (!q) return; const l = L.searches().filter((x) => x !== q); l.unshift(q); SX.kv.set('searches', l.slice(0, 25)); }, clearSearches() { SX.kv.set('searches', []); },
    recentCtx() { return SX.kv.get('recentctx', []); }, addRecentCtx(c) { if (!c || !c.id) return; const l = L.recentCtx().filter((x) => x.id !== c.id); l.unshift(c); SX.kv.set('recentctx', l.slice(0, 16)); },
    local() { return SX.kv.get('localtracks', []); },
    /** Trae la nube y la mezcla con lo local (une; no borra). */
    async pull() {
      if (!cloudOn()) return; try {
        const [lk, al, ar, pl] = await Promise.all([SX.sb.from('liked_tracks').select('track,added_at').order('added_at', false).limit(2000).run(), SX.sb.from('saved_albums').select('album').run(), SX.sb.from('followed_artists').select('artist').run(), SX.sb.from('playlists').select('*').order('created_at', false).run()]);
        const liked = L.liked(); const have = new Set(liked.map((t) => t.id)); lk.forEach((r) => { if (!have.has(r.track.id) && (r.track.title)) liked.push(Object.assign({ likedAt: Date.parse(r.added_at) }, r.track)); }); liked.sort((a, b) => (b.likedAt || 0) - (a.likedAt || 0)); SX.kv.set('liked', liked);
        const albums = L.albums(); al.forEach((r) => { if (!albums.some((x) => x.id === r.album.id)) albums.push(r.album); }); SX.kv.set('albums', albums);
        const arts = L.artists(); ar.forEach((r) => { if (!arts.some((x) => x.id === r.artist.id)) arts.push(r.artist); }); SX.kv.set('artists', arts);
        const mine = L.playlists(); for (const p of pl) { let l = mine.find((x) => x.cloudId === p.id); if (!l) { const tr = await SX.sb.from('playlist_tracks').select('track,position').eq('playlist_id', p.id).order('position').run(); l = { id: 'pl_' + p.id.slice(0, 8), cloudId: p.id, name: p.name, desc: p.description || '', tracks: tr.map((r) => r.track), created: Date.parse(p.created_at), updated: Date.parse(p.created_at) }; mine.push(l); } } SX.kv.set('playlists', mine);
        // sube lo que solo existe en local
        const cloudIds = new Set(lk.map((r) => r.track.id)); const up = L.liked().filter((t) => !cloudIds.has(t.id)).slice(0, 300); if (up.length) await SX.sb.from('liked_tracks').upsert(up.map((t) => ({ track_id: t.id, track: t })), 'user_id,track_id').run();
        for (const p of mine.filter((x) => !x.cloudId)) { const r = await SX.sb.from('playlists').insert({ name: p.name, description: p.desc }).run(); p.cloudId = r[0].id; if (p.tracks.length) await SX.sb.from('playlist_tracks').insert(p.tracks.map((t, i) => ({ playlist_id: p.cloudId, track_id: t.id, track: t, position: i }))).run(); } SX.kv.set('playlists', mine);
        SX.bus.emit('library:synced');
      } catch (e) { console.warn('[pull]', e.message); }
    },
    exportAll() { const o = { app: 'sonorix-web', v: 1, at: new Date().toISOString(), settings: SX.settings.all, data: {} }; SX.kv.keys().forEach((k) => { o.data[k] = SX.kv.get(k); }); return JSON.stringify(o); },
    importAll(json) { const o = typeof json === 'string' ? JSON.parse(json) : json; if (o.settings) SX.settings.import(o.settings); Object.keys(o.data || {}).forEach((k) => SX.kv.set(k, o.data[k])); },
  };
  SX.bus.on('ctx', () => SX.bus.emit('library:synced'));
})();
