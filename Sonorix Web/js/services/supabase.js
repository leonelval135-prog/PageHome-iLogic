/* Sonorix Web · supabase.js — Auth (GoTrue), REST/RPC, Storage y Functions sobre fetch (sin SDK) */
(function () {
  const SX = window.SX, C = SX.config;
  const SK = 'sx:session'; let session = null; let refreshing = null;
  try { session = JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) {}
  const H = (tok) => ({ apikey: C.supabaseAnonKey, Authorization: 'Bearer ' + (tok || C.supabaseAnonKey), 'Content-Type': 'application/json' });
  const errMsg = async (r) => { let b = {}; try { b = await r.json(); } catch (e) {} const m = b.msg || b.error_description || b.message || b.error || 'HTTP ' + r.status; const e = new Error(m); e.status = r.status; e.code = b.error_code || b.code; return e; };
  const store = (s) => { session = s; if (s) localStorage.setItem(SK, JSON.stringify(s)); else localStorage.removeItem(SK); };
  const mkSession = (d) => ({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000 - 30000, user: d.user });
  const SB = SX.sb = {
    get session() { return session; }, get user() { return session && session.user; }, get uid() { return session && session.user && session.user.id; }, get loggedIn() { return !!session; },
    async signIn(email, password) {
      const r = await fetch(`${C.supabaseUrl}/auth/v1/token?grant_type=password`, { method: 'POST', headers: H(), body: JSON.stringify({ email: email.trim(), password }) });
      if (!r.ok) throw await errMsg(r); store(mkSession(await r.json())); SX.bus.emit('auth', session); return session;
    },
    async signUp(email, password, username, avatarBlob) {
      const data = { accepted_terms_version: C.termsVersion, accepted_terms_at: new Date().toISOString(), device_id: SB.deviceId() }; if (username) data.username = username.trim();
      const r = await fetch(`${C.supabaseUrl}/auth/v1/signup`, { method: 'POST', headers: H(), body: JSON.stringify({ email: email.trim(), password, data }) });
      if (!r.ok) throw await errMsg(r); const d = await r.json();
      if (d.access_token) { store(mkSession(d)); SX.bus.emit('auth', session); if (avatarBlob) SB.uploadAvatar(avatarBlob).catch(() => {}); return { signedIn: true }; }
      return { signedIn: false, confirmEmail: true };
    },
    async reset(email) { const r = await fetch(`${C.supabaseUrl}/auth/v1/recover`, { method: 'POST', headers: H(), body: JSON.stringify({ email: email.trim() }) }); if (!r.ok) throw await errMsg(r); },
    async refresh() {
      if (!session) return null; if (refreshing) return refreshing;
      refreshing = (async () => {
        try {
          const r = await fetch(`${C.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: H(), body: JSON.stringify({ refresh_token: session.refresh_token }) });
          if (!r.ok) { if (r.status === 400 || r.status === 401 || r.status === 403) { store(null); SX.bus.emit('auth', null); } throw await errMsg(r); }
          const d = await r.json(); store(mkSession(d)); return session;
        } finally { refreshing = null; }
      })(); return refreshing;
    },
    async token() { if (!session) return null; if (Date.now() > session.expires_at) { try { await SB.refresh(); } catch (e) { if (!session) return null; } } return session && session.access_token; },
    async signOut() { try { const t = session && session.access_token; if (t) await fetch(`${C.supabaseUrl}/auth/v1/logout`, { method: 'POST', headers: H(t) }); } catch (e) {} store(null); SX.bus.emit('auth', null); },
    async req(method, path, body, o) {
      o = o || {}; const doIt = async (force) => {
        const tok = o.anon ? null : force ? (await SB.refresh(), session && session.access_token) : await SB.token();
        const hd = H(tok); if (o.prefer) hd.Prefer = o.prefer; if (o.headers) Object.assign(hd, o.headers);
        return fetch(`${C.supabaseUrl}${path}`, { method, headers: hd, body: body == null ? undefined : (typeof body === 'string' || body instanceof Blob ? body : JSON.stringify(body)) });
      };
      let r = await doIt(false); if (r.status === 401 && session && !o.anon) { try { r = await doIt(true); } catch (e) {} }
      if (!r.ok) throw await errMsg(r); if (o.raw) return r; const t = await r.text(); return t ? JSON.parse(t) : null;
    },
    rpc(name, args, o) { return SB.req('POST', `/rest/v1/rpc/${name}`, args || {}, o); },
    from(table) { // mini query builder: select/insert/upsert/update/delete
      let qs = [], method = 'GET', body = null, prefer = null;
      const q = {
        select(cols) { qs.push('select=' + SX.enc(cols || '*')); return q; }, eq(c, v) { qs.push(`${c}=eq.${SX.enc(v)}`); return q; }, in(c, arr) { qs.push(`${c}=in.(${arr.map((x) => SX.enc(x)).join(',')})`); return q; },
        order(c, asc) { qs.push(`order=${c}.${asc === false ? 'desc' : 'asc'}`); return q; }, limit(n) { qs.push('limit=' + n); return q; }, range(a, b) { qs.push('offset=' + a, 'limit=' + (b - a + 1)); return q; },
        filter(s) { qs.push(s); return q; }, insert(d) { method = 'POST'; body = d; prefer = 'return=representation'; return q; }, upsert(d, on) { method = 'POST'; body = d; prefer = 'resolution=merge-duplicates,return=representation'; if (on) qs.push('on_conflict=' + on); return q; },
        update(d) { method = 'PATCH'; body = d; prefer = 'return=representation'; return q; }, delete() { method = 'DELETE'; return q; },
        run() { return SB.req(method, `/rest/v1/${table}${qs.length ? '?' + qs.join('&') : ''}`, body, { prefer }); }, then(a, b) { return q.run().then(a, b); },
      }; return q;
    },
    async invoke(fn, body, o) { // Edge Functions
      o = o || {}; const tok = await SB.token(); const r = await fetch(`${C.supabaseUrl}/functions/v1/${fn}`, { method: 'POST', headers: Object.assign(H(tok), o.headers || {}), body: body instanceof Blob || typeof body === 'string' ? body : JSON.stringify(body) });
      if (!r.ok) throw await errMsg(r); return r.json();
    },
    async uploadAvatar(blob) {
      const tok = await SB.token(); const uid = SB.uid; const path = `${uid}/avatar.jpg`;
      const r = await fetch(`${C.supabaseUrl}/storage/v1/object/avatars/${path}`, { method: 'POST', headers: { apikey: C.supabaseAnonKey, Authorization: 'Bearer ' + tok, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, body: blob });
      if (!r.ok) throw await errMsg(r); const url = `${C.supabaseUrl}/storage/v1/object/public/avatars/${path}?v=${Date.now()}`;
      await SB.from('profiles').eq('user_id', uid).update({ avatar_url: url }).run(); SX.bus.emit('profile'); return url;
    },
    deviceId() { let d = localStorage.getItem('sx:device'); if (!d) { d = 'web-' + SX.uid() + SX.uid(); localStorage.setItem('sx:device', d); } return d; },
    async myProfile() { const rows = await SB.from('profiles').select('username,avatar_url').eq('user_id', SB.uid).limit(1).run(); return rows && rows[0]; },
    async usernameAvailable(u) { try { return await SB.rpc('username_available', { p_username: u.trim() }, { anon: true }); } catch (e) { return null; } },
    async accountStatus() { try { return await SB.rpc('my_account_status'); } catch (e) { return null; } },
    async registerDevice() { try { await SB.rpc('register_device', { p_device_id: SB.deviceId(), p_model: navigator.platform + ' · Web' }); } catch (e) {} },
    async appVersion() { try { return await SB.rpc('app_version_info', {}, { anon: true }); } catch (e) { return null; } },
  };
  // Verificación de contraseñas filtradas (k-anonimato HIBP, igual que PasswordBreachChecker)
  SX.pwned = async (pw) => { try { const h = await SX.sha1(pw); const r = await fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5)); if (!r.ok) return 0; const t = await r.text(); const line = t.split('\n').find((l) => l.startsWith(h.slice(5))); return line ? parseInt(line.split(':')[1], 10) : 0; } catch (e) { return 0; } };
  SX.pwStrength = (p) => { let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++; return Math.min(4, s); };
  setInterval(() => { if (session && Date.now() > session.expires_at - 60000) SB.refresh().catch(() => {}); }, 60000);
})();
