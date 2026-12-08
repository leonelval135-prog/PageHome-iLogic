/* ==========================================================
   js/detail.js — Ventana de detalle de producto (vista rápida)
   ========================================================== */
'use strict';
const Detail = {
  id: null, qty: 1,
  open(id) {
    if (!byId(id)) return; this.id = Number(id); this.qty = 1; this.render();
    $('#detailModal').hidden = false; document.body.style.overflow = 'hidden';
  },
  close() { $('#detailModal').hidden = true; document.body.style.overflow = ''; },
  render() {
    const p = byId(this.id), rel = products.filter(x => x.category === p.category && x.id !== p.id).slice(0, 4), out = p.stock < 1;
    $('#detailBody').innerHTML = `<div class="dt-img">${imgOf(p)}${discount(p) >= 5 ? `<span class="badge">-${discount(p)}%</span>` : ''}</div>
      <div class="dt-info"><span class="card__brand">${esc(p.brand)}</span><h2 id="dtTitle">${esc(p.title)}</h2>
        <div class="stars">${stars(p.rating)} <small>${p.reviews ? `(${p.reviews.toLocaleString('es-MX')} opiniones)` : '(Nuevo)'}</small></div>
        <div class="price dt-price">${money(p.price)}${p.oldPrice > p.price ? `<span class="old">${money(p.oldPrice)}</span>` : ''}</div>
        <p class="dt-desc">${esc(p.desc || 'Producto de la categoría ' + p.category + '.')}</p>
        <p class="muted">${p.seller ? 'Vendido por <b>' + esc(p.seller) + '</b> · ' : ''}${p.shipping === 'free' ? 'Envío gratis' : p.shipping === 'express' ? 'Llega mañana' : 'Envío estándar'} · ${out ? 'Agotado' : p.stock <= 5 ? `¡Últimas ${p.stock} piezas!` : p.stock + ' disponibles'}</p>
        <div class="dt-buy"><div class="qty"><button data-action="dt-dec" aria-label="Menos">−</button><span>${this.qty}</span><button data-action="dt-inc" aria-label="Más">+</button></div>
          <button class="btn btn--primary" data-action="dt-add" ${out ? 'disabled' : ''}>Agregar al carrito</button>
          <button class="btn btn--ghost" data-action="dt-buy" ${out ? 'disabled' : ''}>Comprar ahora</button>
          <button class="wish dt-wish ${Store.state.wishlist.includes(p.id) ? 'is-on' : ''}" data-action="dt-wish" aria-label="Lista de deseos">${Store.state.wishlist.includes(p.id) ? '♥' : '♡'}</button></div>
        ${rel.length ? `<h4>También te puede gustar</h4><div class="dt-rel">${rel.map(r => `<button class="chip" data-action="detail" data-id="${r.id}">${r.image ? '' : r.emoji} ${esc(r.title.slice(0, 26))}</button>`).join('')}</div>` : ''}</div>`;
  },
  bind() {
    Object.assign(actions, {
      'detail': id => this.open(id), 'close-detail': () => this.close(),
      'dt-inc': () => { const p = byId(this.id); if (this.qty < p.stock) { this.qty++; this.render(); } else UI.toast(`Máximo ${p.stock} piezas`, 'err'); },
      'dt-dec': () => { if (this.qty > 1) { this.qty--; this.render(); } },
      'dt-add': (_, el) => { Cart.add(this.id, this.qty); Fx.fly(el); },
      'dt-buy': () => { const n = Store.state.cart.length; Cart.add(this.id, this.qty); if (Store.state.cart.length >= n) { this.close(); actions.checkout(); } },
      'dt-wish': (_, el) => { actions.wish(this.id, el); this.render(); }
    });
    document.addEventListener('keydown', e => e.key === 'Escape' && this.close());
    $('#detailModal').addEventListener('click', e => { if (e.target.id === 'detailModal') this.close(); }); // clic fuera = cerrar
  }
};
