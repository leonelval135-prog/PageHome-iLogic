/* ==========================================================
   js/checkout.js — Checkout de 3 pasos con tarjeta animada
   ========================================================== */
'use strict';
/* ---------- Checkout de 3 pasos con tarjeta animada ---------- */
const Checkout = {
  step: 1, pay: 'card', ctype: 'credit', addr: null, addrSel: 'new', card: {}, placed: null, ref: '', prev: null,
  start() {
    Object.assign(this, { step: 1, pay: 'card', ctype: 'credit', addr: null, card: {}, placed: null, prev: null,
      addrSel: Store.state.addresses.length ? 0 : 'new', ref: 'CUSPIDE-' + Math.random().toString(36).slice(2, 8).toUpperCase() });
    this.render(); UI.show('checkout');
  },
  render() {
    const v = $('#view-checkout');
    if (this.placed) { v.innerHTML = `<div class="container">${this.success()}</div>`; return; }
    const labels = ['Dirección', 'Pago', 'Confirmar'];
    v.innerHTML = `<div class="container"><h1>Finalizar compra</h1>
      <ol class="steps">${labels.map((l, i) => `<li class="${i + 1 < this.step ? 'is-done' : ''} ${i + 1 === this.step ? 'is-now' : ''}"><i>${i + 1 < this.step ? '✓' : i + 1}</i><span>${l}</span></li>`).join('')}</ol>
      <div class="co-grid"><div class="co-main">${this['s' + this.step]()}</div>${this.summary()}</div></div>`;
    if (this.step === 2) this.fillCard();
  },
  summary() {
    const t = Cart.totals();
    return `<aside class="co-sum glass"><h3>Resumen</h3>
      ${Store.state.cart.map(l => { const p = byId(l.id); return `<div class="sum"><span class="trunc">${p.emoji} ${esc(p.title)} ×${l.qty}</span><span>${money(p.price * l.qty)}</span></div>`; }).join('')}
      <div class="sum"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
      ${t.disc ? `<div class="sum"><span>Descuento</span><span>−${money(t.disc)}</span></div>` : ''}
      <div class="sum"><span>Envío</span><span>${t.shipping ? money(t.shipping) : 'Gratis'}</span></div>
      <div class="sum sum--total"><span>Total</span><span>${money(t.total)}</span></div></aside>`;
  },
  s1() { // Paso 1: dirección
    const saved = Store.state.addresses, p = Store.state.profile;
    return `<div class="glass box"><h3>Dirección de envío</h3>
      ${saved.length ? `<div>${saved.map((a, i) => `<label class="opt"><input type="radio" name="addrSel" value="${i}" ${this.addrSel === i ? 'checked' : ''}><span>${addrText(a)}</span></label>`).join('')}
        <label class="opt"><input type="radio" name="addrSel" value="new" ${this.addrSel === 'new' ? 'checked' : ''}><span>Usar una dirección nueva</span></label></div>` : ''}
      <div id="newAddr" ${saved.length && this.addrSel !== 'new' ? 'hidden' : ''}>${addrFields(this.addr || { name: p.name !== 'Invitado' ? p.name : '' }, 'a')}
        <label class="opt"><input type="checkbox" id="aSave" checked><span>Guardar en mi perfil</span></label></div>
      <div class="row"><button class="btn btn--primary" data-action="co-next">Continuar al pago</button></div></div>`;
  },
  s2() { // Paso 2: método de pago
    const m = [['card', 'Tarjeta de crédito o débito'], ['paypal', 'PayPal'], ['transfer', 'Transferencia bancaria'], ['cash', 'Efectivo (OXXO / 7-Eleven)']];
    return `<div class="glass box"><h3>Método de pago</h3>
      <div class="methods">${m.map(([id, l]) => `<label class="method ${this.pay === id ? 'is-on' : ''}"><input type="radio" name="pay" value="${id}" ${this.pay === id ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      <div class="pane" data-pane="card" ${this.pay !== 'card' ? 'hidden' : ''}><div class="card-pay">
        <div class="ccard-wrap"><div class="ccard" id="ccard"><div class="ccard__inner">
          <div class="ccard__face"><div class="ccard__top"><i class="chip-ico"></i><span id="ccBrand">TARJETA</span></div>
            <div class="ccard__num" id="ccNum"></div>
            <div class="ccard__row"><div><small>Titular</small><b id="ccName">NOMBRE APELLIDO</b></div><div><small>Vence</small><b id="ccExp">MM/AA</b></div><span class="ccard__type" id="ccType">CRÉDITO</span></div></div>
          <div class="ccard__face ccard__back"><div class="stripe"></div><div class="cvv"><small>CVV</small><b id="ccCvv">•••</b></div></div>
        </div></div></div>
        <div class="card-form">
          <div class="seg"><button type="button" data-action="card-type" data-id="credit">Crédito</button><button type="button" data-action="card-type" data-id="debit">Débito</button></div>
          <label>Número de tarjeta<input id="cNum" inputmode="numeric" autocomplete="cc-number" placeholder="0000 0000 0000 0000"></label>
          <label>Nombre del titular<input id="cName" autocomplete="cc-name" placeholder="Como aparece en la tarjeta"></label>
          <div class="form-grid"><label>Vencimiento<input id="cExp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/AA" maxlength="5"></label>
            <label>CVV<input id="cCvv" type="password" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"></label></div>
          <p class="muted">Demo: no se procesa ningún cobro y los datos de la tarjeta no se guardan. Prueba con 4242 4242 4242 4242.</p></div></div></div>
      <div class="pane" data-pane="paypal" ${this.pay !== 'paypal' ? 'hidden' : ''}><label>Correo de PayPal<input id="ppMail" type="email" value="${esc(Store.state.profile.email)}" placeholder="tu@correo.com"></label></div>
      <div class="pane" data-pane="transfer" ${this.pay !== 'transfer' ? 'hidden' : ''}><p>Transfiere el total a la CLABE <b>0123 4567 8901 2345 67</b> (demo) con la referencia <b>${this.ref}</b>. El pedido se confirma al recibir el pago.</p></div>
      <div class="pane" data-pane="cash" ${this.pay !== 'cash' ? 'hidden' : ''}><p>Generaremos una ficha con la referencia <b>${this.ref}</b>. Paga en OXXO o 7-Eleven durante las próximas 48 horas.</p></div>
      <div class="row"><button class="btn btn--ghost" data-action="co-back">Atrás</button><button class="btn btn--primary" data-action="co-next">Revisar pedido</button></div></div>`;
  },
  s3() { // Paso 3: confirmación
    return `<div class="glass box"><h3>Confirma tu pedido</h3><div class="review">
      <div><small class="muted">Enviar a</small><p>${addrText(this.addr)}</p></div><div><small class="muted">Pago</small><p>${esc(this.payLabel())}</p></div></div>
      <div class="row"><button class="btn btn--ghost" data-action="co-back">Atrás</button><button class="btn btn--primary" id="payBtn" data-action="co-confirm">Pagar ${money(Cart.totals().total)}</button></div></div>`;
  },
  success() {
    const o = this.placed;
    return `<div class="success glass"><svg class="check" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 14-16"/></svg>
      <h2>¡Gracias por tu compra!</h2><p class="muted">Pedido ${esc(o.id)} · ${money(o.total)}</p>
      <div class="row" style="justify-content:center"><button class="btn btn--primary" data-action="tab-orders">Ver mis compras</button><button class="btn btn--ghost" data-action="go-home">Seguir comprando</button></div></div>`;
  },
  /* --- tarjeta --- */
  cardBrand: n => /^4/.test(n) ? 'VISA' : /^(5[1-5]|2[2-7])/.test(n) ? 'MASTERCARD' : /^3[47]/.test(n) ? 'AMEX' : 'TARJETA',
  group(d, brand) { const sz = brand === 'AMEX' ? [4, 6, 5] : [4, 4, 4, 4], out = []; let i = 0; for (const n of sz) { if (i >= d.length) break; out.push(d.slice(i, i + n)); i += n; } return out.join(' '); },
  luhn(d) { let s = 0, alt = false; for (let i = d.length - 1; i >= 0; i--) { let n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; } return d.length > 0 && s % 10 === 0; },
  fillCard() {
    const c = this.card; this.prev = null;
    $('#cNum').value = this.group(c.num || '', this.cardBrand(c.num || '')); $('#cName').value = c.name || ''; $('#cExp').value = c.exp || ''; $('#cCvv').value = c.cvv || '';
    $$('.seg button').forEach(b => b.classList.toggle('is-active', b.dataset.id === this.ctype));
    this.updateCard();
  },
  setType(id) { this.ctype = id; $$('.seg button').forEach(b => b.classList.toggle('is-active', b.dataset.id === id)); this.updateCard(); },
  setTxt(id, t) { const el = $('#' + id); if (el.textContent !== t) { el.textContent = t; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } },
  updateCard() { // refleja los datos escritos en la tarjeta animada
    const c = this.card, d = c.num || '', brand = this.cardBrand(d), tpl = brand === 'AMEX' ? '•••• •••••• •••••' : '•••• •••• •••• ••••';
    let k = 0; const disp = [...tpl].map(ch => ch === '•' ? (d[k++] || '•') : ch), prev = this.prev || [];
    $('#ccNum').innerHTML = disp.map((ch, i) => `<span class="${ch !== prev[i] && ch !== '•' && ch !== ' ' ? 'in' : ''}">${ch}</span>`).join('');
    this.prev = disp;
    $('#ccBrand').textContent = brand;
    $('#ccType').textContent = this.ctype === 'credit' ? 'CRÉDITO' : 'DÉBITO';
    this.setTxt('ccName', (c.name || '').trim().toUpperCase() || 'NOMBRE APELLIDO');
    this.setTxt('ccExp', c.exp || 'MM/AA');
    $('#ccCvv').textContent = c.cvv ? '•'.repeat(c.cvv.length) : '•••';
  },
  validPay() {
    const bad = m => (UI.toast(m, 'err'), false);
    if (this.pay === 'card') {
      const c = this.card, d = c.num || '', brand = this.cardBrand(d), m = /^(\d{2})\/(\d{2})$/.exec(c.exp || '');
      if (d.length < (brand === 'AMEX' ? 15 : 13) || !this.luhn(d)) return bad('Número de tarjeta no válido');
      if ((c.name || '').trim().length < 3) return bad('Escribe el nombre del titular');
      if (!m || +m[1] < 1 || +m[1] > 12) return bad('Fecha de vencimiento no válida');
      if (new Date(2000 + +m[2], +m[1], 1) <= new Date()) return bad('La tarjeta está vencida');
      if ((c.cvv || '').length !== (brand === 'AMEX' ? 4 : 3)) return bad('CVV no válido');
    } else if (this.pay === 'paypal') {
      this.ppMail = val('ppMail'); if (!/^\S+@\S+\.\S+$/.test(this.ppMail)) return bad('Escribe un correo de PayPal válido');
    }
    return true;
  },
  payLabel() { // nunca se guarda el número completo: solo marca y últimos 4 dígitos
    const names = { VISA: 'Visa', MASTERCARD: 'Mastercard', AMEX: 'American Express', TARJETA: 'Tarjeta' };
    if (this.pay === 'card') return `${names[this.cardBrand(this.card.num || '')]} •••• ${(this.card.num || '').slice(-4)} (${this.ctype === 'credit' ? 'crédito' : 'débito'})`;
    return { paypal: `PayPal · ${this.ppMail || ''}`, transfer: 'Transferencia bancaria', cash: 'Efectivo en tienda' }[this.pay];
  },
  next() {
    if (this.step === 1) {
      const saved = Store.state.addresses;
      if (saved.length && this.addrSel !== 'new') this.addr = saved[this.addrSel];
      else { const a = readAddr('a'); if (!a) return; this.addr = a; if ($('#aSave').checked) { saved.push(a); this.addrSel = saved.length - 1; Store.save(); } }
    } else if (this.step === 2 && !this.validPay()) return;
    this.step++; this.render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  confirm() {
    const btn = $('#payBtn'); btn.classList.add('is-loading'); btn.textContent = 'Procesando…';
    setTimeout(async () => {
      const s = Store.state, t = Cart.totals();
      const o = { id: 'ES-' + (10000 + Math.floor(Math.random() * 89999)), date: new Date().toISOString(), items: s.cart.map(l => ({ ...l })), total: t.total, status: 0, pay: this.payLabel() };
      let o2 = o; // con Supabase el servidor valida precios/existencias y registra el pedido
      if (Fb.enabled && s.user) {
        try { o2 = await Fb.placeOrder(s.cart, s.coupon, this.addr, o.pay); await Catalog.refresh(); }
        catch (e) { btn.classList.remove('is-loading'); btn.textContent = 'Pagar ' + money(t.total); return UI.toast(Fb.errMsg(e), 'err'); }
      }
      s.orders.unshift(o2); s.cart = []; s.coupon = null; Store.save(); UI.renderCart();
      this.placed = o2; this.card = {}; this.render(); window.scrollTo({ top: 0 });
    }, 1500);
  },
  bind() {
    const root = $('#view-checkout');
    root.addEventListener('input', e => {
      const id = e.target.id, c = this.card, v = e.target.value;
      if (id === 'cNum') { const b = this.cardBrand(v.replace(/\D/g, '')), d = v.replace(/\D/g, '').slice(0, b === 'AMEX' ? 15 : 16); e.target.value = this.group(d, b); c.num = d; }
      else if (id === 'cName') c.name = v;
      else if (id === 'cExp') { const d = v.replace(/\D/g, '').slice(0, 4); e.target.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; c.exp = e.target.value; }
      else if (id === 'cCvv') { e.target.value = v.replace(/\D/g, '').slice(0, 4); c.cvv = e.target.value; }
      else return;
      this.updateCard();
    });
    root.addEventListener('change', e => {
      if (e.target.name === 'addrSel') { this.addrSel = e.target.value === 'new' ? 'new' : Number(e.target.value); $('#newAddr').hidden = this.addrSel !== 'new'; }
      if (e.target.name === 'pay') {
        this.pay = e.target.value;
        $$('.pane', root).forEach(p => (p.hidden = p.dataset.pane !== this.pay));
        $$('.method', root).forEach(m => m.classList.toggle('is-on', m.querySelector('input').checked));
      }
    });
    // La tarjeta se voltea al escribir el CVV
    root.addEventListener('focusin', e => { if (e.target.id === 'cCvv') $('#ccard').classList.add('is-flipped'); });
    root.addEventListener('focusout', e => { if (e.target.id === 'cCvv') $('#ccard').classList.remove('is-flipped'); });
  }
};
