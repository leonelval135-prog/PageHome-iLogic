/* ==========================================================
   js/catalog.js — Búsqueda, filtros y orden
   ========================================================== */
'use strict';
/* ---------- Catálogo: búsqueda, filtros y orden ---------- */
const Catalog = {
  f: { q: '', cat: '', min: null, max: null, brands: new Set(), rating: 0, free: false, express: false, sort: 'relevance', view: 'grid', wishOnly: false },
  reset() { Object.assign(this.f, { min: null, max: null, brands: new Set(), rating: 0, free: false, express: false }); },
  score(p, q) { // relevancia simple: coincidencias en título, marca y categoría
    return norm(q).split(/\s+/).filter(Boolean).reduce((s, w) =>
      s + (norm(p.title).includes(w) ? 2 : 0) + (norm(p.brand).includes(w) ? 2 : 0) + (norm(p.category).includes(w) ? 1 : 0), 0);
  },
  base() { // productos que cumplen consulta/categoría (sin filtros laterales)
    const { q, cat, wishOnly } = this.f;
    return products.filter(p =>
      (!cat || p.category === cat) &&
      (!wishOnly || Store.state.wishlist.includes(p.id)) &&
      (!q || this.score(p, q) > 0));
  },
  run() {
    const f = this.f;
    let list = this.base().filter(p =>
      (f.min == null || p.price >= f.min) && (f.max == null || p.price <= f.max) &&
      (!f.brands.size || f.brands.has(p.brand)) && p.rating >= f.rating &&
      (!f.free || p.shipping === 'free') && (!f.express || p.shipping === 'express'));
    const sorters = {
      relevance: (a, b) => (f.q ? this.score(b, f.q) - this.score(a, f.q) : 0) || b.sold - a.sold,
      sold: (a, b) => b.sold - a.sold,
      priceAsc: (a, b) => a.price - b.price,
      priceDesc: (a, b) => b.price - a.price
    };
    return list.sort(sorters[f.sort]);
  }
,
  async refresh() { // carga los productos publicados y repinta
    if (!Fb.enabled) return;
    try { const l = await Fb.loadProducts(); if (l.length) { products.length = 0; products.push(...l); } } catch (e) { UI.toast('No pudimos cargar el catálogo en línea', 'err'); }
    Store.state.cart = Store.state.cart.filter(l => byId(l.id)); // quita productos que ya no existen
    UI.renderHome(); if (UI.view === 'search') UI.renderSerp(); UI.renderCart();
  }
};
