/* Sonorix Web · lyrics.js — letras sincronizadas (LRCLIB, BetterLyrics, Binimum, lyrics.ovh), traducción y romanización */
(function () {
  const SX = window.SX;
  const parseLrc = (txt) => {
    const lines = []; const meta = {};
    txt.split(/\r?\n/).forEach((raw) => {
      const tags = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)]; const body = raw.replace(/\[\d+:\d+(?:\.\d+)?\]/g, '').trim();
      if (!tags.length) { const m = raw.match(/^\[(\w+):(.*)\]$/); if (m) meta[m[1]] = m[2].trim(); return; }
      let words = null; const wm = [...body.matchAll(/<(\d+):(\d+(?:\.\d+)?)>([^<]*)/g)];
      if (wm.length) words = wm.map((m) => ({ t: +m[1] * 60 + +m[2], text: m[3] }));
      const text = body.replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
      tags.forEach((m) => lines.push({ t: +m[1] * 60 + +m[2], text, words }));
    });
    lines.sort((a, b) => a.t - b.t); return { lines, meta };
  };
  const ttmlTime = (s) => { if (!s) return 0; if (/s$/.test(s)) return parseFloat(s); const p = s.split(':').map(parseFloat); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0]; };
  const parseTtml = (xml) => {
    const doc = new DOMParser().parseFromString(xml, 'text/xml'); const out = [];
    doc.querySelectorAll('p').forEach((p) => { const t = ttmlTime(p.getAttribute('begin')); const spans = [...p.querySelectorAll('span[begin]')]; const words = spans.map((s) => ({ t: ttmlTime(s.getAttribute('begin')), text: s.textContent + ' ' })); out.push({ t, text: p.textContent.replace(/\s+/g, ' ').trim(), words: words.length > 1 ? words : null }); });
    return out;
  };
  const P = {
    async lrclib(t) {
      const q = new URLSearchParams({ track_name: t.title, artist_name: t.artist, album_name: t.album || '', duration: Math.round((t.duration || 0) / 1000) });
      let d; try { d = await SX.http.json('https://lrclib.net/api/get?' + q); } catch (e) { const s = await SX.http.json('https://lrclib.net/api/search?q=' + SX.enc(t.artist + ' ' + t.title)); d = s.find((x) => x.syncedLyrics) || s[0]; }
      if (!d) return null; if (d.instrumental) return { instrumental: true, lines: [], provider: 'LRCLIB' };
      if (d.syncedLyrics) return { synced: true, lines: parseLrc(d.syncedLyrics).lines, provider: 'LRCLIB' }; if (d.plainLyrics) return { synced: false, plain: d.plainLyrics, provider: 'LRCLIB' }; return null;
    },
    async betterlyrics(t) { const d = await SX.http.json(`https://lyrics-api.boidu.dev/getLyrics?s=${SX.enc(t.title)}&a=${SX.enc(t.artist)}&d=${Math.round((t.duration || 0) / 1000)}`); const xml = d.ttml || d.lyrics || ''; if (!xml || !xml.includes('<')) return null; const lines = parseTtml(xml); return lines.length ? { synced: true, lines, provider: 'BetterLyrics', wordSync: lines.some((l) => l.words) } : null; },
    async binimum(t) { const d = await SX.http.json(`https://lyrics-api.binimum.org/?track=${SX.enc(t.title)}&artist=${SX.enc(t.artist)}`); const arr = d.lyrics || d.data || (Array.isArray(d) ? d : null); if (!arr || !arr.length) return null; const lines = arr.map((x) => ({ t: (x.timestamp != null ? x.timestamp : x.time || 0) / 1000, text: (x.text || '').trim(), words: x.syllabus ? x.syllabus.map((w) => ({ t: w.time / 1000, text: w.text })) : null })); return { synced: true, lines, provider: 'Binimum' }; },
    async lyricsovh(t) { const d = await SX.http.json(`https://api.lyrics.ovh/v1/${SX.enc(t.artist)}/${SX.enc(t.title)}`); return d.lyrics ? { synced: false, plain: d.lyrics, provider: 'lyrics.ovh' } : null; },
  };
  const NAMES = { lrclib: 'LRCLIB', betterlyrics: 'BetterLyrics', binimum: 'Binimum', lyricsovh: 'lyrics.ovh' };
  // --- Romanización
  const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', і: 'i', ї: 'yi', є: 'ye', ґ: 'g' };
  const KANA = 'あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をo んn がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo ぁa ぃi ぅu ぇe ぉo';
  const KMAP = {}; KANA.split(' ').forEach((p) => { const h = p[0]; const r = p.slice(1); KMAP[h] = r; KMAP[String.fromCharCode(h.charCodeAt(0) + 96)] = r; });
  const SMALL = { ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ャ: 'ya', ュ: 'yu', ョ: 'yo' };
  const HI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'], HV = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'], HF = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  const romanize = (s) => {
    let out = ''; const ch = [...s];
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i], lc = c.toLowerCase(), code = c.charCodeAt(0);
      if (CYR[lc] != null) { const r = CYR[lc]; out += c !== lc ? r.charAt(0).toUpperCase() + r.slice(1) : r; }
      else if (code >= 0xac00 && code <= 0xd7a3) { const n = code - 0xac00; out += HI[Math.floor(n / 588)] + HV[Math.floor((n % 588) / 28)] + HF[n % 28]; }
      else if (c === 'っ' || c === 'ッ') { const nx = KMAP[ch[i + 1]] || ''; out += nx ? nx[0] : ''; }
      else if (c === 'ー') out += out.slice(-1);
      else if (KMAP[c] != null) { let r = KMAP[c]; if (SMALL[ch[i + 1]]) { r = r.replace(/i$/, '') + SMALL[ch[i + 1]].replace(/^y/, /^(sh|ch|j)/.test(r) ? '' : 'y'); i++; } out += r; }
      else out += c;
    } return out.replace(/ +/g, ' ').trim();
  };
  const needsRoman = (s) => /[\u0400-\u04ff\uac00-\ud7af\u3040-\u30ff]/.test(s);
  const L = SX.lyrics = {
    parseLrc, romanize, needsRoman, providers: NAMES,
    async get(t, force) {
      const key = 'sx:ly:' + t.id; if (!force) { try { const c = JSON.parse(localStorage.getItem(key)); if (c) return c; } catch (e) {} }
      const order = SX.settings.get('lyricsOrder').filter((p) => !(SX.settings.get('lyricsOff') || []).includes(p)); let best = null;
      for (const p of order) { try { const r = await P[p](t); if (r && (r.instrumental || r.lines && r.lines.length || r.plain)) { if (r.synced || r.instrumental) { best = r; break; } if (!best) best = r; } } catch (e) {} }
      if (!best) return { none: true }; if (best.lines && best.lines.length) { const ls = best.lines; for (let i = 0; i < ls.length; i++) ls[i].end = ls[i + 1] ? ls[i + 1].t : ls[i].t + 5; }
      try { localStorage.setItem(key, JSON.stringify(best)); } catch (e) { /* cuota */ } return best;
    },
    offset(t) { return (SX.kv.get('lyoff', {})[t.id] || 0); }, setOffset(t, v) { const o = SX.kv.get('lyoff', {}); o[t.id] = v; SX.kv.set('lyoff', o); },
    async translate(lines, lang) {
      const texts = lines.map((l) => l.text || ''); const out = []; let chunk = [], len = 0; const flush = async () => { if (!chunk.length) return; const q = chunk.join('\n'); try { const d = await SX.http.json(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${lang}&dt=t&q=${SX.enc(q)}`); const full = d[0].map((x) => x[0]).join(''); const parts = full.split('\n'); chunk.forEach((_, i) => out.push((parts[i] || '').trim())); } catch (e) { chunk.forEach(() => out.push('')); } chunk = []; len = 0; };
      for (const t of texts) { if (len + t.length > 1400) await flush(); chunk.push(t || ' '); len += t.length + 1; } await flush(); return out;
    },
    share(t, text) { // tarjeta de letra → PNG
      const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'); const a = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#fb2c4c';
      const grad = g.createLinearGradient(0, 0, 1080, 1350); grad.addColorStop(0, a); grad.addColorStop(1, '#14141c'); g.fillStyle = grad; g.fillRect(0, 0, 1080, 1350); g.fillStyle = '#fff'; g.font = '800 64px sans-serif'; g.textBaseline = 'top';
      const words = text.split(/\s+/); let line = '', y = 260; words.forEach((w) => { const tt = line + w + ' '; if (g.measureText(tt).width > 900 && line) { g.fillText(line, 90, y); y += 84; line = w + ' '; } else line = tt; }); g.fillText(line, 90, y);
      g.font = '600 40px sans-serif'; g.globalAlpha = .85; g.fillText(t.title + ' — ' + t.artist, 90, 1130); g.font = '700 34px sans-serif'; g.globalAlpha = .6; g.fillText('Sonorix', 90, 1200);
      c.toBlob((b) => SX.download(`${t.title}-letra.png`, b), 'image/png');
    },
  };
})();
