/* Sonorix Web · stats.js — ListeningRecorder + cálculo de Replay (top canciones/artistas/álbumes/géneros, horas, rachas) */
(function () {
  const SX = window.SX;
  const rec = () => SX.kv.get('plays', []); // [{id,t,a,al,c,ar,g,ms,at}]
  SX.stats = {
    record(t, ms, ctx) { if (ms < 15000 && ms < (t.duration || 1e9) * 0.5) return; const l = rec(); l.push({ id: t.id, t: t.title, a: t.artist, al: t.album, c: t.cover, aid: t.artistId, alid: t.albumId, g: t.genre || '', ms: Math.round(ms), at: Date.now() }); if (l.length > 20000) l.splice(0, l.length - 20000); SX.kv.set('plays', l); },
    all: rec,
    range(from, to) { return rec().filter((p) => p.at >= from && p.at < to); },
    summary(list) {
      const by = (keyFn, label) => { const m = new Map(); list.forEach((p) => { const k = keyFn(p); if (!k) return; const o = m.get(k) || { key: k, n: 0, ms: 0, sample: p }; o.n++; o.ms += p.ms; m.set(k, o); }); return [...m.values()].sort((a, b) => b.ms - a.ms); };
      const days = new Set(list.map((p) => new Date(p.at).toDateString())); const hours = new Array(24).fill(0); const dow = new Array(7).fill(0); list.forEach((p) => { const d = new Date(p.at); hours[d.getHours()] += p.ms; dow[d.getDay()] += p.ms; });
      const sortedDays = [...days].map((d) => new Date(d).getTime()).sort((a, b) => a - b); let best = 0, run = 0, prev = 0; sortedDays.forEach((d) => { run = prev && d - prev <= 86400000 * 1.5 ? run + 1 : 1; best = Math.max(best, run); prev = d; });
      return { total: list.reduce((a, p) => a + p.ms, 0), plays: list.length, tracks: by((p) => p.id), artists: by((p) => p.a), albums: by((p) => p.al && p.al + '|' + p.a), genres: by((p) => p.g), activeDays: days.size, streak: best, hours, dow, uniqueTracks: new Set(list.map((p) => p.id)).size, uniqueArtists: new Set(list.map((p) => p.a)).size };
    },
    periods() { const n = new Date(); const y = n.getFullYear(); const d = 86400000; return { week: [Date.now() - 7 * d, Date.now() + 1], month: [Date.now() - 30 * d, Date.now() + 1], year: [new Date(y, 0, 1).getTime(), Date.now() + 1], all: [0, Date.now() + 1] }; },
    personality(s) { const h = s.hours; const night = h.slice(0, 5).reduce((a, b) => a + b, 0), morn = h.slice(5, 12).reduce((a, b) => a + b, 0), aft = h.slice(12, 19).reduce((a, b) => a + b, 0), eve = h.slice(19).reduce((a, b) => a + b, 0); const m = Math.max(night, morn, aft, eve); if (!m) return { id: 'new', name: SX.tr('Explorador', 'Explorer', 'Explorador'), emoji: '🧭', desc: SX.tr('Aún estamos conociendo tu gusto.', 'We are still learning your taste.', 'Ainda estamos conhecendo seu gosto.') }; if (m === night) return { id: 'owl', name: SX.tr('Búho nocturno', 'Night owl', 'Coruja noturna'), emoji: '🦉', desc: SX.tr('Tu música cobra vida de madrugada.', 'Your music comes alive after midnight.', 'Sua música ganha vida de madrugada.') }; if (m === morn) return { id: 'lark', name: SX.tr('Alondra madrugadora', 'Early bird', 'Madrugador'), emoji: '🌅', desc: SX.tr('Empiezas el día con música.', 'You start the day with music.', 'Você começa o dia com música.') }; if (m === aft) return { id: 'day', name: SX.tr('Alma diurna', 'Daytime soul', 'Alma diurna'), emoji: '☀️', desc: SX.tr('La tarde es tu momento.', 'Afternoons are your thing.', 'A tarde é o seu momento.') }; return { id: 'eve', name: SX.tr('Corazón de noche', 'Evening heart', 'Coração da noite'), emoji: '🌆', desc: SX.tr('Cuando baja el sol, subes el volumen.', 'When the sun sets, you turn it up.', 'Quando o sol se põe, você aumenta o volume.') }; },
  };
})();
