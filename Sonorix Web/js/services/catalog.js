/* Sonorix Web · catalog.js — catálogo de música (Deezer + iTunes + listas de Apple) con modelo de pista unificado */
(function () {
  const SX = window.SX;
  const DZ = 'https://api.deezer.com/';
  const dz = (path, params) => { const q = new URLSearchParams(Object.assign({ output: 'jsonp' }, params || {})); return SX.http.jsonp(DZ + path + '?' + q.toString()).then((d) => { if (d && d.error) throw new Error(d.error.message || 'Deezer'); return d; }); };
  const it = (path, params) => { const q = new URLSearchParams(params || {}); return SX.http.smart('https://itunes.apple.com/' + path + '?' + q.toString()); };
  const tDz = (t, al) => t && t.id ? ({ id: 'dz:' + t.id, title: t.title_short && t.title_version ? t.title : (t.title || ''), artist: (t.artist && t.artist.name) || '', artists: [(t.artist && t.artist.name) || ''], album: (t.album && t.album.title) || (al && al.title) || '', cover: (t.album && (t.album.cover_xl || t.album.cover_big)) || (al && (al.cover_xl || al.cover_big)) || '', duration: (t.duration || 0) * 1000, explicit: !!t.explicit_lyrics, preview: t.preview || '', artistId: t.artist ? 'dz:' + t.artist.id : '', albumId: (t.album && t.album.id) || (al && al.id) ? 'dz:' + ((t.album && t.album.id) || al.id) : '', source: 'deezer', isrc: t.isrc || '' }) : null;
  const tIt = (r) => r && r.trackId ? ({ id: 'it:' + r.trackId, title: r.trackName, artist: r.artistName, artists: [r.artistName], album: r.collectionName || '', cover: (r.artworkUrl100 || '').replace('100x100bb', '600x600bb'), duration: r.trackTimeMillis || 0, explicit: r.trackExplicitness === 'explicit', preview: r.previewUrl || '', artistId: 'it:' + r.artistId, albumId: 'it:' + r.collectionId, source: 'itunes', genre: r.primaryGenreName }) : null;
  const aDz = (a) => ({ id: 'dz:' + a.id, kind: 'album', title: a.title, artist: (a.artist && a.artist.name) || '', artistId: a.artist ? 'dz:' + a.artist.id : '', cover: a.cover_xl || a.cover_big || a.cover_medium || '', year: (a.release_date || '').slice(0, 4), tracks: a.nb_tracks, explicit: !!a.explicit_lyrics, type: a.record_type });
  const aIt = (r) => ({ id: 'it:' + r.collectionId, kind: 'album', title: r.collectionName, artist: r.artistName, artistId: 'it:' + r.artistId, cover: (r.artworkUrl100 || '').replace('100x100bb', '600x600bb'), year: (r.releaseDate || '').slice(0, 4), tracks: r.trackCount });
  const arDz = (a) => ({ id: 'dz:' + a.id, kind: 'artist', name: a.name, cover: a.picture_xl || a.picture_big || a.picture_medium || '', fans: a.nb_fan });
  const pDz = (p) => ({ id: 'dz:' + p.id, kind: 'playlist', title: p.title, desc: p.description || '', cover: p.picture_xl || p.picture_big || '', tracks: p.nb_tracks, owner: (p.user && p.user.name) || (p.creator && p.creator.name) || 'Deezer' });
  const clean = (l) => (l || []).filter(Boolean);
  const C = SX.catalog = {
    tDz, tIt,
    async search(q, limit) {
      limit = limit || 30; const key = 'search:' + q + ':' + limit;
      return SX.cached(key, 300000, async () => {
        const [t, al, ar, pl] = await Promise.allSettled([dz('search', { q, limit }), dz('search/album', { q, limit: 14 }), dz('search/artist', { q, limit: 10 }), dz('search/playlist', { q, limit: 10 })]);
        let tracks = t.status === 'fulfilled' ? clean(t.value.data.map((x) => tDz(x))) : [], albums = al.status === 'fulfilled' ? al.value.data.map(aDz) : [], artists = ar.status === 'fulfilled' ? ar.value.data.map(arDz) : [], playlists = pl.status === 'fulfilled' ? pl.value.data.map(pDz) : [];
        if (!tracks.length) { try { const r = await it('search', { term: q, entity: 'song', limit, country: SX.settings.get('country') || 'mx' }); tracks = clean(r.results.map(tIt)); const a2 = await it('search', { term: q, entity: 'album', limit: 12 }); albums = a2.results.map(aIt); } catch (e) { if (t.status === 'rejected') throw new Error(SX.tr('No hay conexión con el catálogo', 'Could not reach the catalog', 'Sem conexão com o catálogo')); } }
        return { tracks, albums, artists, playlists };
      });
    },
    async suggest(q) { try { const d = await dz('search/autocomplete', { q, limit: 8 }); return { tracks: clean((d.tracks && d.tracks.data || []).map((x) => tDz(x))).slice(0, 5), artists: ((d.artists && d.artists.data) || []).slice(0, 3).map(arDz), terms: SX.uniq([...(d.tracks && d.tracks.data || []).map((x) => x.title_short || x.title), ...(d.artists && d.artists.data || []).map((x) => x.name)]).slice(0, 6) }; } catch (e) { return { tracks: [], artists: [], terms: [] }; } },
    async album(id) {
      const [src, raw] = id.split(/:(.*)/);
      if (src === 'it') { const r = await it('lookup', { id: raw, entity: 'song' }); const a = r.results[0]; return Object.assign(aIt(a), { tracks: clean(r.results.slice(1).map(tIt)) }); }
      const a = await dz('album/' + raw); const tr = (a.tracks && a.tracks.data || []).map((x) => tDz(x, a)); tr.forEach((t) => { if (t) { t.album = a.title; t.cover = a.cover_xl || a.cover_big; t.albumId = id; t.artist = t.artist || (a.artist && a.artist.name); } });
      return Object.assign(aDz(a), { tracks: clean(tr), label: a.label, genres: (a.genres && a.genres.data || []).map((g) => g.name), duration: (a.duration || 0) * 1000 });
    },
    async artist(id) {
      const [src, raw] = id.split(/:(.*)/);
      if (src === 'it') { const [s, a] = await Promise.all([it('lookup', { id: raw, entity: 'song', limit: 20 }), it('lookup', { id: raw, entity: 'album', limit: 30 })]); const info = s.results[0] || a.results[0]; return { id, kind: 'artist', name: info.artistName, cover: '', top: clean(s.results.slice(1).map(tIt)), albums: a.results.filter((x) => x.collectionType === 'Album').map(aIt), singles: [], related: [], fans: 0 }; }
      const [a, top, albs, rel] = await Promise.all([dz('artist/' + raw), dz(`artist/${raw}/top`, { limit: 25 }), dz(`artist/${raw}/albums`, { limit: 100 }), dz(`artist/${raw}/related`, { limit: 14 }).catch(() => ({ data: [] }))]);
      const all = albs.data.map(aDz); return Object.assign(arDz(a), { top: clean(top.data.map((x) => tDz(x))), albums: all.filter((x) => x.type === 'album' || !x.type).slice(0, 40), singles: all.filter((x) => x.type === 'single' || x.type === 'ep').slice(0, 40), all, related: rel.data.map(arDz) });
    },
    async playlist(id) { const raw = id.split(/:(.*)/)[1]; const p = await dz('playlist/' + raw); return Object.assign(pDz(p), { trackList: clean((p.tracks && p.tracks.data || []).map((x) => tDz(x))), fans: p.fans, duration: (p.duration || 0) * 1000 }); },
    async chart(genre) { return SX.cached('chart:' + genre, 600000, async () => { const d = await dz('chart/' + (genre || 0)); return { tracks: clean(d.tracks.data.map((x) => tDz(x))), albums: d.albums.data.map(aDz), artists: d.artists.data.map(arDz), playlists: d.playlists.data.map(pDz) }; }); },
    async releases() { return SX.cached('rel', 900000, async () => { const d = await dz('editorial/0/releases', { limit: 30 }); return d.data.map(aDz); }); },
    async genreArtists(gid) { const d = await dz(`genre/${gid}/artists`); return d.data.map(arDz); },
    async genreChart(gid) { const d = await dz('chart/' + gid + '/tracks', { limit: 40 }); return clean(d.data.map((x) => tDz(x))); },
    async playlists(q, n) { const d = await dz('search/playlist', { q, limit: n || 12 }); return d.data.map(pDz); },
    /** Lista del país: busca la lista oficial "Top {país}" de Deezer y, si no, usa Apple. */
    async countryTop(cc) {
      return SX.cached('top:' + cc, 900000, async () => {
        const names = { mx: 'México', es: 'España', us: 'USA', ar: 'Argentina', co: 'Colombia', cl: 'Chile', pe: 'Perú', br: 'Brasil', gb: 'UK', fr: 'France', de: 'Deutschland', it: 'Italia', jp: 'Japan', kr: 'Korea', global: 'Global' };
        const nm = names[cc] || cc.toUpperCase();
        try { const ps = await dz('search/playlist', { q: 'Top ' + nm, limit: 6 }); const best = ps.data.find((p) => /^top\b/i.test(p.title) && p.user && /deezer/i.test(p.user.name || '')) || ps.data[0]; if (best) { const full = await C.playlist('dz:' + best.id); if (full.trackList.length) return full; } } catch (e) {}
        const r = await SX.http.json(`https://rss.applemarketingtools.com/api/v2/${cc}/music/most-played/50/songs.json`); const out = [];
        for (const x of r.feed.results.slice(0, 30)) out.push({ id: 'app:' + x.id, title: x.name, artist: x.artistName, artists: [x.artistName], album: '', cover: x.artworkUrl100.replace('100x100bb', '600x600bb'), duration: 0, preview: '', source: 'apple', needsMatch: true });
        return { id: 'top:' + cc, kind: 'playlist', title: 'Top ' + nm, cover: out[0] && out[0].cover, trackList: out, owner: 'Apple Music' };
      });
    },
    /** Resuelve una pista "ligera" (sin preview/duración) contra el catálogo. */
    async match(t) {
      try { const r = await dz('search', { q: `artist:"${t.artist}" track:"${t.title}"`, limit: 3 }); let m = r.data && r.data[0]; if (!m) { const r2 = await dz('search', { q: `${t.artist} ${t.title}`, limit: 3 }); m = r2.data && r2.data[0]; } if (m) return Object.assign({}, t, tDz(m), { id: t.id }); } catch (e) {} return t;
    },
    async radio(track, n) { // pistas similares
      try { let raw = track.id.startsWith('dz:') ? track.id.slice(3) : null; if (!raw) { const m = await C.match(track); raw = m.id && m.id.startsWith('dz:') ? m.id.slice(3) : null; } if (raw) { const d = await dz('track/' + raw + '/radio', { limit: n || 25 }); return clean(d.data.map((x) => tDz(x))).filter((x) => x.id !== track.id); } } catch (e) {}
      const s = await C.search(track.artist, 25); return s.tracks.filter((x) => x.id !== track.id);
    },
    async artistRadio(aid, n) { const raw = String(aid).split(':')[1]; const d = await dz(`artist/${raw}/radio`, { limit: n || 40 }); return clean(d.data.map((x) => tDz(x))); },
    async trackById(id) { const [s, raw] = id.split(/:(.*)/); if (s === 'dz') return tDz(await dz('track/' + raw)); if (s === 'it') { const r = await it('lookup', { id: raw }); return tIt(r.results[0]); } return null; },
    async albumOfTrack(t) { return t.albumId ? C.album(t.albumId) : null; },
    async artistByName(name) { const r = await dz('search/artist', { q: name, limit: 1 }); return r.data && r.data[0] ? arDz(r.data[0]) : null; },
    async artistsByIds(ids) { return Promise.all(ids.map((i) => dz('artist/' + i.split(':')[1]).then(arDz).catch(() => null))).then(clean); },
    async mood(q) { const [p, t] = await Promise.all([C.playlists(q, 10), dz('search', { q, limit: 30 }).then((d) => clean(d.data.map((x) => tDz(x)))).catch(() => [])]); return { playlists: p, tracks: t }; },
    albumCard: aDz, artistCard: arDz, playlistCard: pDz,
  };
})();
