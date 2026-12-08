/* ==========================================================
   js/auth.js — Sesión, registro y cartel de estado de cuenta
   ========================================================== */
'use strict';
/* ---------- Supabase: sesión y sincronización de datos ---------- */
const Cloud = {
  reg: false, had: false, name: '',
  setMode(reg) { // alterna entre "Iniciar sesión" y "Crear cuenta"
    this.reg = reg;
    $('#authTitle').textContent = reg ? 'Crea tu cuenta' : 'Inicia sesión';
    $$('#authTabs button').forEach(b => { const on = (b.dataset.id === 'register') === reg; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
    $$('.reg-only').forEach(el => (el.hidden = !reg));
    $('#authPass').autocomplete = reg ? 'new-password' : 'current-password';
    $('#authPass').placeholder = reg ? 'Mínimo 8 caracteres' : 'Tu contraseña';
    $('#authSubmit').textContent = reg ? 'Crear cuenta' : 'Iniciar sesión';
    $('#authHint').textContent = reg ? 'Usa 8 o más caracteres y mezcla mayúsculas, minúsculas, números y símbolos.'
      : Fb.enabled ? 'Tu cuenta y tus compras se guardan de forma segura en la nube.' : 'Modo demo: usa cualquier correo y contraseña.';
  },
  score(p) { // 0 muy débil · 1 débil · 2 aceptable · 3 fuerte · 4 muy fuerte
    if (!p || /^(.)\1*$/.test(p)) return 0;
    const v = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(p)).length;
    if (p.length < 8) return v >= 3 ? 1 : 0;
    const raw = v + (p.length >= 12 ? 2 : 1);
    return raw <= 3 ? 1 : raw === 4 ? 2 : raw === 5 ? 3 : 4;
  },
  meter(p) {
    const n = this.score(p), L = ['Muy débil', 'Débil', 'Aceptable', 'Fuerte', 'Muy fuerte'];
    $('#pwMeter').dataset.lvl = p ? n : '';
    $$('#pwMeter i').forEach((b, i) => b.classList.toggle('on', !!p && i <= n));
    $('#pwLabel').textContent = p ? `Seguridad: ${L[n]}` : 'Seguridad de la contraseña';
  },
  init() {
    this.setMode(false);
    if (!Fb.enabled) return;
    Fb.onAccount = a => Gate.show(a);
    Fb.onUser = async u => {
      const s = Store.state, guest = { username: 'invitado', name: 'Invitado', email: '', avatar: null };
      s.user = u ? { email: u.email } : null;
      if (u) {
        let d; try { d = await Fb.pull(); } catch (e) { return UI.toast('No pudimos sincronizar tus datos', 'err'); }
        if (d) {
          ['cart', 'wishlist', 'addresses', 'orders'].forEach(k => (s[k] = d[k] || []));
          Object.assign(s, { coupon: d.coupon || null, zip: d.zip || s.zip, profile: Object.assign({}, guest, d.profile) });
        } else { s.orders = []; if (this.name) s.profile.name = this.name; } // cuenta nueva: sin pedidos de ejemplo
        this.name = '';
        Account.login(u.email); Fb.synced = true;
      } else if (this.had) Object.assign(s, { cart: [], wishlist: [], coupon: null, addresses: [], orders: [], profile: guest }); // no dejar datos en equipos compartidos
      this.had = !!u; Store.save(); UI.renderCart(); if (UI.view === 'profile') Account.render();
    };
    Fb.start();
  }
};

/* ---------- Cartel de estado de cuenta (bloquea la tienda) ---------- */
const Gate = {
  was: false,
  copy: {
    suspended: ['Ⅱ', 'Cuenta suspendida', 'Suspendimos tu cuenta de forma temporal. Mientras dure la suspensión no puedes comprar ni modificar tus datos.'],
    banned: ['✕', 'Cuenta baneada', 'Tu cuenta fue baneada por incumplir nuestros términos y condiciones. Esta decisión es permanente.'],
    deactivated: ['☾', 'Cuenta desactivada', 'Tu cuenta está desactivada. Tus datos se conservan, pero no podrás usarla hasta reactivarla.']
  },
  show(a) {
    const c = this.copy[a.status], box = $('#statusModal');
    $$('.header, #app, .footer, #cartDrawer').forEach(el => (el.inert = !!c));
    if (!c) {
      if (this.was) UI.toast('Tu cuenta está activa de nuevo');
      this.was = false; box.hidden = true; document.body.style.overflow = ''; return;
    }
    this.was = true; UI.openCart(false); $('#authModal').hidden = true;
    $('#stIco').textContent = c[0]; $('#stTitle').textContent = c[1]; $('#stMsg').textContent = c[2];
    const rows = [];
    if (a.reason) rows.push(['Motivo', a.reason]);
    if (a.status === 'suspended' && a.suspendedUntil) rows.push(['Termina', new Date(a.suspendedUntil).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' })]);
    $('#stMeta').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join(''); $('#stMeta').hidden = !rows.length;
    $('#stActions').innerHTML =
      (a.status === 'deactivated' && a.deactivatedBy === 'user' ? '<button class="btn btn--primary" data-action="reactivate">Reactivar mi cuenta</button>' : '') +
      (a.status !== 'deactivated' && Fb.support ? `<a class="btn btn--ghost" href="mailto:${esc(Fb.support)}?subject=${encodeURIComponent(c[1])}">Contactar a soporte</a>` : '') +
      '<button class="btn btn--ghost" data-action="logout">Cerrar sesión</button>';
    box.hidden = false; document.body.style.overflow = 'hidden';
    const first = $('#stActions .btn'); if (first) first.focus();
  }
};
