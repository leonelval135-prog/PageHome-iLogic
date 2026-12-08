/* ==========================================================
   js/ui.js — Interfaz: tarjetas, home, catálogo, carrito, carrusel, autocompletado
   ========================================================== */
'use strict';
/* ---------- UI ---------- */
const ART = {
  ball: '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" fill="#e8692f"/><path d="M8 100h184M100 8v184M28 32c40 30 40 106 0 136M172 32c-40 30-40 106 0 136" fill="none" stroke="#2a1208" stroke-width="4" stroke-linecap="round"/></svg>',
  soccer: '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" fill="#f4f6ff"/><path d="M100 62l32 23-12 38H80L68 85z" fill="#18213f"/><path d="M100 62V8M132 85l54-18M120 123l34 48M80 123l-34 48M68 85L14 67" stroke="#18213f" stroke-width="4" fill="none"/></svg>',
  shoe: '<svg viewBox="0 0 260 150" aria-hidden="true"><path d="M18 112c0-22 22-26 44-40l22-30c10-6 22 2 28 12 14 22 48 26 86 32 30 5 44 14 44 30v10H18z" fill="#141c36"/><path d="M12 112h236v14c0 8-6 14-14 14H26c-8 0-14-6-14-14z" fill="#e9eefc"/><path d="M96 56l40 18M110 46l36 18" stroke="#5b8cff" stroke-width="5" stroke-linecap="round"/></svg>',
  dumbbell: '<svg viewBox="0 0 260 120" aria-hidden="true"><rect x="10" y="32" width="30" height="56" rx="9" fill="#c9d6ff"/><rect x="38" y="20" width="26" height="80" rx="9" fill="#e9eefc"/><rect x="62" y="53" width="136" height="14" rx="6" fill="#5b8cff"/><rect x="196" y="20" width="26" height="80" rx="9" fill="#e9eefc"/><rect x="220" y="32" width="30" height="56" rx="9" fill="#c9d6ff"/></svg>',
  bottle: '<svg viewBox="0 0 120 230" aria-hidden="true"><rect x="38" y="4" width="44" height="26" rx="8" fill="#141c36"/><rect x="30" y="28" width="60" height="14" rx="5" fill="#c9d6ff"/><rect x="20" y="40" width="80" height="186" rx="26" fill="#5b8cff"/><rect x="34" y="70" width="14" height="130" rx="7" fill="#fff" opacity=".28"/></svg>',
  jersey: '<svg viewBox="0 0 200 170" aria-hidden="true"><path d="M62 14l26-8q12 20 24 0l26 8 34 36-26 20-10-10v94H64V60L54 70 28 50z" fill="#5b8cff"/><path d="M88 6q12 20 24 0" stroke="#fff" stroke-width="4" fill="none"/></svg>'
};
const art = (k, cls) => ART[k].replace('<svg ', `<svg class="${cls}" `);

const UI = {
  view: 'home',
  toast(msg, type = 'ok') {
    const el = document.createElement('div');
    el.className = `toast toast--${type}`; el.textContent = msg;
    $('#toasts').append(el); setTimeout(() => el.remove(), 2600);
  },
  renderBadges() {
    const cc = $('#cartCount'), n = String(Cart.count());
    if (cc.textContent !== n) { cc.textContent = n; cc.classList.remove('bump'); void cc.offsetWidth; cc.classList.add('bump'); }
    $('#wishCount').textContent = Store.state.wishlist.length;
    $('#locText').textContent = `CP ${Store.state.zip}`;
  },
  show(view) { // navegación SPA: muestra una vista y oculta las demás
    this.view = view;
    $$('.view').forEach(v => (v.hidden = v.id !== `view-${view}`));
    $$('#catNav [data-action="go-home"]').forEach(b => b.classList.toggle('is-active', view === 'home'));
    window.scrollTo({ top: 0 });
  },
  card(p, i = 0) {
    const wished = Store.state.wishlist.includes(p.id);
    return `<article class="card" style="--i:${Math.min(i, 12)}">
      ${discount(p) >= 20 ? `<span class="badge">-${discount(p)}%</span>` : ''}
      <button class="wish ${wished ? 'is-on' : ''}" data-action="wish" data-id="${p.id}" aria-label="Lista de deseos" aria-pressed="${wished}">${wished ? '♥' : '♡'}</button>
      <div class="card__img" data-action="detail" data-id="${p.id}">${imgOf(p)}</div>
      <div class="card__body">
        <span class="card__brand">${p.brand}</span>
        <h3 class="card__title" data-action="detail" data-id="${p.id}">${p.title}</h3>
        <div class="stars" title="${p.rating}">${stars(p.rating)} <small>(${p.reviews.toLocaleString('es-MX')})</small></div>
        <div class="price">${money(p.price)}${p.oldPrice > p.price ? `<span class="old">${money(p.oldPrice)}</span>` : ''}</div>
        ${p.shipping === 'free' ? '<span class="ship">Envío gratis</span>' : p.shipping === 'express' ? '<span class="ship">Llega mañana</span>' : ''}
        <button class="btn btn--primary" data-action="add" data-id="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>${p.stock < 1 ? 'Agotado' : 'Agregar al carrito'}</button>
      </div></article>`;
  },
  grid(el, list) {
    el.innerHTML = list.length ? list.map((p, i) => this.card(p, i)).join('') : '<p class="empty">No encontramos productos. Prueba con otras palabras o quita algunos filtros.</p>';
  },
  renderHome() {
    const meta = window.mockData.catMeta;
    $('#catTiles').innerHTML = categories.map((c, i) => `<button class="tile" style="--photo:url(img/cat-${i + 1}.jpg)" data-action="cat" data-cat="${c}">${art(meta[c].art, 'tile__art')}<svg class="i tile__ico"><use href="#i-${meta[c].icon}"/></svg><b>${c}</b><small>${meta[c].desc}</small><span class="tile__go"><svg class="i"><use href="#i-arrow"/></svg></span></button>`).join('');
    this.grid($('#flashGrid'), products.filter(p => p.flash).slice(0, 4));
    this.grid($('#featuredGrid'), [...products].sort((a, b) => b.sold - a.sold).slice(0, 4));
    const fresh = products.filter(p => p.sellerId).sort((a, b) => b.id - a.id).slice(0, 4);
    $('#newPanel').hidden = !fresh.length; this.grid($('#newGrid'), fresh);
    this.grid($('#recoGrid'), [...products].sort((a, b) => b.rating - a.rating).slice(0, 4));
  },
  renderSerp() {
    const f = Catalog.f, list = Catalog.run();
    $('#resultsTitle').textContent = f.wishOnly ? 'Tu lista de deseos' : f.q ? `Resultados para “${f.q}”` : f.cat || 'Todos los productos';
    $('#resultsCount').textContent = `${list.length} producto${list.length === 1 ? '' : 's'}`;
    const g = $('#resultsGrid');
    g.className = `grid grid--cards ${f.view === 'list' ? 'grid--list' : ''}`;
    this.grid(g, list);
    // Marcas disponibles según la consulta actual
    const brands = [...new Set(Catalog.base().map(p => p.brand))].sort();
    $('#fBrands').innerHTML = brands.map(b => `<label><input type="checkbox" value="${b}" ${f.brands.has(b) ? 'checked' : ''}> ${b}</label>`).join('');
    $$('#catNav button').forEach(b => b.classList.toggle('is-active', b.dataset.cat === f.cat));
  },
  renderCart() {
    const lines = Store.state.cart, box = $('#cartItems'), sum = $('#cartSummary');
    if (!lines.length) {
      box.innerHTML = '<p class="empty">Tu carrito está vacío. Agrega productos para verlos aquí.</p>'; sum.innerHTML = ''; return;
    }
    box.innerHTML = lines.map(l => { const p = byId(l.id); return `
      <div class="line">
        <div class="line__img">${imgOf(p)}</div>
        <div><div class="line__title">${p.title}</div>
          <div class="qty"><button data-action="dec" data-id="${p.id}" aria-label="Menos">−</button><span>${l.qty}</span><button data-action="inc" data-id="${p.id}" aria-label="Más">+</button></div>
          <button class="link-btn" data-action="remove" data-id="${p.id}">Eliminar</button></div>
        <strong>${money(p.price * l.qty)}</strong>
      </div>`; }).join('');
    const t = Cart.totals();
    sum.innerHTML = `
      <div class="coupon"><input id="couponInput" placeholder="Código de cupón" value="${Store.state.coupon || ''}" aria-label="Cupón"><button class="btn btn--ghost" data-action="coupon">Aplicar</button></div>
      <div class="sum"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
      ${t.disc ? `<div class="sum"><span>Descuento (${Store.state.coupon})</span><span>−${money(t.disc)}</span></div>` : ''}
      <div class="sum"><span>Envío estimado</span><span>${t.shipping ? money(t.shipping) : 'Gratis'}</span></div>
      <div class="sum muted"><span>IVA incluido (16%)</span><span>${money(t.iva)}</span></div>
      <div class="sum sum--total"><span>Total</span><span>${money(t.total)}</span></div>
      <button class="btn btn--primary btn--block" data-action="checkout" style="margin-top:10px">Continuar con la compra</button>`;
  },
  openCart(open) {
    $('#cartDrawer').hidden = !open; $('#cartOverlay').hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) this.renderCart();
  }
};

/* ---------- Navegación de catálogo ---------- */
function openCatalog(opts = {}) {
  Catalog.reset();
  Object.assign(Catalog.f, { q: '', cat: '', wishOnly: false }, opts);
  $('#fMin').value = $('#fMax').value = ''; $('#fFree').checked = $('#fExpress').checked = false;
  $('#searchInput').value = Catalog.f.q;
  UI.show('search'); UI.renderSerp();
}

/* ---------- Autocompletado ---------- */
const Suggest = {
  el: null, idx: -1,
  update(q) {
    q = q.trim(); this.idx = -1;
    if (q.length < 2) return this.hide();
    const opts = [...new Set(products.filter(p => Catalog.score(p, q) > 0).map(p => p.title))].slice(0, 6);
    if (!opts.length) return this.hide();
    this.el.innerHTML = opts.map(o => `<li role="option" data-q="${o}">${o}</li>`).join('');
    this.el.hidden = false;
  },
  hide() { this.el.hidden = true; },
  move(d) {
    const items = $$('li', this.el); if (!items.length) return;
    this.idx = (this.idx + d + items.length) % items.length;
    items.forEach((li, i) => li.classList.toggle('is-active', i === this.idx));
    $('#searchInput').value = items[this.idx].dataset.q;
  }
};

/* ---------- Carousel ---------- */
const Carousel = {
  i: 0, timer: null,
  init() {
    $('#carTrack').innerHTML = banners.map((b, i) => `<div class="slide" style="--photo:url(img/hero-${i + 1}.jpg)">${art(b.art, 'slide__art')}<span class="slide__eyebrow">${b.eyebrow}</span><h2>${b.title}</h2><p>${b.text}</p><button class="btn btn--primary" data-action="cat" data-cat="${b.cat}">${b.cta}<svg class="i"><use href="#i-arrow"/></svg></button><span class="slide__quote" aria-hidden="true">${b.quote}</span></div>`).join('');
    $('#carDots').innerHTML = banners.map((_, i) => `<button data-action="car-go" data-i="${i}" aria-label="Banner ${i + 1}"></button>`).join('');
    const c = $('#carousel');
    c.addEventListener('mouseenter', () => this.stop()); c.addEventListener('mouseleave', () => this.start());
    let x0 = null; // deslizar con el dedo
    c.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    c.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { this.go(this.i + (dx < 0 ? 1 : -1)); this.start(); } });
    this.go(0); this.start();
  },
  go(i) {
    this.i = (i + banners.length) % banners.length;
    $$('#carTrack .slide').forEach((s, k) => s.classList.toggle('is-on', k === this.i));
    $('#carTrack').style.transform = `translateX(-${this.i * 100}%)`;
    $$('#carDots button').forEach((d, k) => d.classList.toggle('is-active', k === this.i));
  },
  start() { this.stop(); this.timer = setInterval(() => this.go(this.i + 1), 5000); },
  stop() { clearInterval(this.timer); }
};

/* ---------- Countdown de ofertas (hasta medianoche) ---------- */
function startCountdown() {
  const el = $('#countdown');
  const tick = () => {
    const end = new Date(); end.setHours(23, 59, 59, 0);
    const s = Math.max(0, Math.floor((end - Date.now()) / 1000));
    el.textContent = [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':');
  };
  tick(); setInterval(tick, 1000);
}
