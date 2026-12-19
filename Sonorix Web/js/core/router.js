/* Sonorix Web · router.js — enrutador por hash con limpieza de pantallas */
(function () {
  const SX = window.SX, h = SX.h;
  const routes = []; let cleanups = []; let cur = null; let token = 0;
  SX.route = (pattern, fn, meta) => { const keys = []; const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$'); routes.push({ pattern, re, keys, fn, meta: meta || {} }); };
  SX.nav = (path, o) => { const t = '#' + path; if (o && o.replace) location.replace(t); else if (location.hash === t) SX.render(); else location.hash = t; };
  SX.back = () => { if (history.length > 1) history.back(); else SX.nav('/home'); };
  SX.parseHash = () => { let hs = location.hash.replace(/^#/, '') || '/home'; const [p, q] = hs.split('?'); const query = {}; (q || '').split('&').filter(Boolean).forEach((kv) => { const [k, v] = kv.split('='); query[decodeURIComponent(k)] = decodeURIComponent(v || ''); }); return { path: p, query }; };
  SX.href = (path) => '#' + path; SX.enc = encodeURIComponent;
  SX.current = () => cur;
  SX.render = async () => {
    const view = SX.$('#view'); if (!view) return; const { path, query } = SX.parseHash(); const my = ++token;
    cleanups.forEach((f) => { try { f(); } catch (e) {} }); cleanups = [];
    let match = null, params = {};
    for (const r of routes) { const m = path.match(r.re); if (m) { match = r; r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); }); break; } }
    if (!match) { match = routes.find((r) => r.pattern === '/home'); }
    const page = h('div.page'); view.innerHTML = ''; view.appendChild(page); view.scrollTop = 0;
    const ctx = { params, query, path, el: page, view, meta: match.meta, onCleanup: (f) => cleanups.push(f), alive: () => my === token, setTitle: (t) => { SX.setTopTitle(t); } };
    cur = { path, params, query, meta: match.meta, pattern: match.pattern }; SX.setTopTitle(match.meta.title ? match.meta.title() : ''); SX.bus.emit('route', cur);
    try { await match.fn(ctx); } catch (e) { console.error(e); if (my === token) page.appendChild(SX.empty('info', SX.tr('No se pudo cargar', 'Could not load', 'Não foi possível carregar'), e.message || String(e), h('button.btn', { onClick: SX.render }, SX.tr('Reintentar', 'Retry', 'Tentar de novo')))); }
  };
  window.addEventListener('hashchange', () => { SX.closeMenu && SX.closeMenu(); SX.render(); });
})();
