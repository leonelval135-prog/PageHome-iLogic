/* ==========================================================
   js/store.js — Estado local (localStorage)
   ========================================================== */
'use strict';
/* ---------- Estado (persistido en localStorage) ---------- */
const Store = {
  key: 'cuspide_state_v1',
  state: { cart: [], wishlist: [], coupon: null, zip: '06600', user: null },
  load() {
    try { Object.assign(this.state, JSON.parse(localStorage.getItem(this.key) || '{}')); } catch (e) { /* estado corrupto: se ignora */ }
  },
  save() {
    try { localStorage.setItem(this.key, JSON.stringify(this.state)); } catch (e) { /* almacenamiento no disponible */ }
    Fb.enabled && Fb.push(this.state);
    UI.renderBadges();
  }
};
