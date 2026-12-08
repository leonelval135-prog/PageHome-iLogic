/* ==========================================================
   js/app.js — Tema y arranque de la aplicación
   ========================================================== */
'use strict';
/* ---------- Tema claro / oscuro ---------- */
const Theme = {
  key: 'cuspide_theme',
  init() { this.set(document.documentElement.dataset.theme || 'light', false); },
  set(t, animate = true) {
    const root = document.documentElement;
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) { // transición suave entre temas
      root.classList.add('theming'); setTimeout(() => root.classList.remove('theming'), 600);
    }
    root.dataset.theme = t;
    try { localStorage.setItem(this.key, t); } catch (e) { /* sin almacenamiento */ }
    $('#themeBtn').setAttribute('aria-pressed', t === 'dark');
  },
  toggle() { this.set(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); }
};

/* ---------- Arranque ---------- */
async function init() {
  Store.load(); Account.seed(); Account.bind(); Checkout.bind(); Theme.init(); Cloud.init();
  $('#catNav').innerHTML = `<button data-action="go-home" class="is-active">Inicio</button>` + categories.map(c => `<button data-action="cat" data-cat="${c}">${window.mockData.catMeta[c].short}</button>`).join('') +
    `<button class="cats__sell" data-action="open-seller">Vender</button>`;
  bindEvents(); Seller.bind(); Detail.bind(); Carousel.init(); startCountdown(); Fx.init();
  UI.renderBadges(); UI.renderHome(); UI.renderCart(); UI.show('home');
  await Catalog.refresh(); // productos reales desde Supabase
}
document.addEventListener('DOMContentLoaded', init);
