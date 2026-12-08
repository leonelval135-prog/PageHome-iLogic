/* ==========================================================
   js/cart.js — Carrito
   ========================================================== */
'use strict';
/* ---------- Carrito ---------- */
const Cart = {
  add(id, qty = 1) {
    const p = byId(id); if (!p) return;
    const line = Store.state.cart.find(l => l.id === p.id);
    const next = (line ? line.qty : 0) + qty;
    if (next > p.stock) return UI.toast(`Solo hay ${p.stock} piezas disponibles`, 'err');
    line ? (line.qty = next) : Store.state.cart.push({ id: p.id, qty });
    Store.save(); UI.renderCart(); UI.toast('Agregado al carrito');
  },
  setQty(id, qty) {
    const p = byId(id), line = Store.state.cart.find(l => l.id === Number(id));
    if (!line) return;
    if (qty <= 0) return this.remove(id);
    if (qty > p.stock) return UI.toast(`Máximo ${p.stock} piezas`, 'err');
    line.qty = qty; Store.save(); UI.renderCart();
  },
  remove(id) {
    Store.state.cart = Store.state.cart.filter(l => l.id !== Number(id));
    Store.save(); UI.renderCart();
  },
  count: () => Store.state.cart.reduce((n, l) => n + l.qty, 0),
  totals() {
    const subtotal = Store.state.cart.reduce((n, l) => n + (byId(l.id) ? byId(l.id).price * l.qty : 0), 0);
    const rate = Store.state.coupon ? coupons[Store.state.coupon] : 0;
    const disc = Math.round(subtotal * rate);
    const shipping = subtotal === 0 || subtotal - disc >= 999 ? 0 : 99; // envío gratis desde $999
    const total = subtotal - disc + shipping;
    return { subtotal, disc, shipping, total, iva: Math.round(total - total / 1.16) }; // IVA incluido (estimado)
  },
  applyCoupon(code) {
    code = code.trim().toUpperCase();
    if (!coupons[code]) return UI.toast('Cupón no válido', 'err');
    Store.state.coupon = code; Store.save(); UI.renderCart(); UI.toast(`Cupón ${code} aplicado`);
  }
};
