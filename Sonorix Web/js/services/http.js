/* Sonorix Web · http.js — fetch con timeout/reintentos y JSONP (para APIs sin CORS) */
(function () {
  const SX = window.SX;
  SX.http = {
    async json(url, o) {
      o = o || {}; const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), o.timeout || 9000);
      try {
        const r = await fetch(url, Object.assign({ signal: ctl.signal }, o.init || {}));
        if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
        return await r.json();
      } finally { clearTimeout(to); }
    },
    async text(url, o) {
      o = o || {}; const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), o.timeout || 9000);
      try { const r = await fetch(url, Object.assign({ signal: ctl.signal }, o.init || {})); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); } finally { clearTimeout(to); }
    },
    jsonp(url, param) {
      return new Promise((res, rej) => {
        const cb = '__sxjp' + Math.random().toString(36).slice(2); const s = document.createElement('script');
        const t = setTimeout(() => { cleanup(); rej(new Error('jsonp timeout')); }, 9000);
        function cleanup() { clearTimeout(t); delete window[cb]; s.remove(); }
        window[cb] = (d) => { cleanup(); res(d); }; s.onerror = () => { cleanup(); rej(new Error('jsonp error')); };
        s.src = url + (url.includes('?') ? '&' : '?') + (param || 'callback') + '=' + cb; document.head.appendChild(s);
      });
    },
    /** Intenta fetch (CORS); si falla, JSONP. */
    async smart(url, param) { try { return await SX.http.json(url); } catch (e) { return SX.http.jsonp(url, param); } },
    async race(urls, fn) { // primera que responda bien
      return new Promise((res, rej) => { let n = urls.length, done = false; if (!n) return rej(new Error('sin instancias')); urls.forEach((u) => fn(u).then((v) => { if (!done) { done = true; res(v); } }, () => { if (--n === 0 && !done) rej(new Error('todas fallaron')); })); });
    },
  };
  SX.cacheGet = (k) => { try { const v = JSON.parse(sessionStorage.getItem('sx:c:' + k)); if (v && v.e > Date.now()) return v.d; } catch (e) {} return null; };
  SX.cacheSet = (k, d, ttl) => { try { sessionStorage.setItem('sx:c:' + k, JSON.stringify({ d, e: Date.now() + (ttl || 600000) })); } catch (e) {} };
  SX.cached = async (k, ttl, fn) => { const c = SX.cacheGet(k); if (c) return c; const d = await fn(); SX.cacheSet(k, d, ttl); return d; };
})();
