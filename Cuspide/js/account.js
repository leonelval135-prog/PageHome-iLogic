/* ==========================================================
   js/account.js — Perfil, compras, direcciones y deseos
   ========================================================== */
'use strict';
/* ---------- Perfil: datos, compras con rastreo, direcciones, deseos ---------- */
const Account = {
  tab: 'orders',
  seed() {
    const s = Store.state, ago = d => new Date(Date.now() - d * 864e5).toISOString();
    s.profile = Object.assign({ username: 'invitado', name: 'Invitado', email: '', avatar: null }, s.profile);
    s.addresses = s.addresses || [];
    s.orders = s.orders || (Fb.enabled ? [] : [ // pedidos de ejemplo (solo modo demo)
      { id: 'ES-10482', date: ago(12), items: [{ id: 1, qty: 1 }, { id: 4, qty: 1 }], total: 1998, status: 3, pay: 'Visa •••• 4242 (crédito)' },
      { id: 'ES-10517', date: ago(2), items: [{ id: 8, qty: 1 }], total: 1099, status: 2, pay: 'PayPal' }]);
  },
  login(email) {
    const s = Store.state, p = s.profile, base = email.split('@')[0];
    s.user = { email }; p.email = email;
    if (p.username === 'invitado') p.username = base.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'usuario';
    if (p.name === 'Invitado') p.name = base.charAt(0).toUpperCase() + base.slice(1);
    Store.save();
  },
  open(tab) { if (tab) this.tab = tab; this.render(); UI.show('profile'); },
  avatar(p) {
    return p.avatar && p.avatar.startsWith('data:image/') ? `<img src="${p.avatar}" alt="Foto de perfil">`
      : `<span>${esc(p.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?')}</span>`;
  },
  render() {
    const s = Store.state, p = s.profile, spent = s.orders.reduce((n, o) => n + o.total, 0);
    const tabs = [['orders', 'Mis compras'], ['wish', 'Lista de deseos'], ['addr', 'Direcciones'], ['data', 'Mi perfil']];
      const sellBtn = `<button class="btn btn--ghost" data-action="open-seller">${p.isSeller ? '🏪 Mi tienda' : 'Quiero vender'}</button>`;
    $('#view-profile').innerHTML = `<div class="container">
      <section class="profile-head glass">
        <label class="avatar" title="Cambiar foto">${this.avatar(p)}<small>Cambiar</small><input type="file" id="avatarInput" accept="image/*" hidden></label>
        <div class="profile-id"><h1>${esc(p.name)}</h1><p class="muted">@${esc(p.username)}${p.email ? ' · ' + esc(p.email) : ''}</p></div>
        ${sellBtn}<div class="stats"><div><b>${s.orders.length}</b><small>Compras</small></div><div><b>${money(spent)}</b><small>Gastado</small></div><div><b>${s.wishlist.length}</b><small>Deseos</small></div></div>
      </section>
      <nav class="tabs" role="tablist">${tabs.map(([id, l]) => `<button role="tab" aria-selected="${id === this.tab}" class="${id === this.tab ? 'is-active' : ''}" data-action="tab" data-id="${id}">${l}</button>`).join('')}</nav>
      <div class="tab-body">${this['t_' + this.tab]()}</div></div>`;
  },
  t_orders() {
    const list = Store.state.orders;
    if (!list.length) return '<p class="empty">Aún no tienes compras. Cuando compres, aparecerán aquí con su rastreo.</p>';
    return list.map(o => `<article class="order glass">
      <header><div><b>Pedido ${esc(o.id)}</b><small class="muted">${fmtDate(o.date)} · ${esc(o.pay)}</small></div><div class="order__total">${money(o.total)}</div></header>
      <ol class="track" aria-label="Rastreo del pedido">${STEPS.map((st, i) => `<li class="${i <= o.status ? 'is-done' : ''} ${i === o.status ? 'is-now' : ''}"><i></i><span>${st}</span></li>`).join('')}</ol>
      <div>${o.items.map(l => { const p = byId(l.id) || { emoji: '📦', title: l.title || 'Producto' }; return `<span class="chip">${p.emoji} ${esc(p.title)} ×${l.qty}</span>`; }).join('')}</div>
      <div><button class="btn btn--ghost" data-action="reorder" data-id="${esc(o.id)}">Volver a comprar</button></div></article>`).join('');
  },
  t_wish() {
    const l = products.filter(p => Store.state.wishlist.includes(p.id));
    return l.length ? `<div class="grid grid--cards">${l.map((p, i) => UI.card(p, i)).join('')}</div>` : '<p class="empty">Tu lista está vacía. Toca el corazón de cualquier producto para guardarlo.</p>';
  },
  t_addr() {
    const l = Store.state.addresses;
    return `<div class="glass box"><h3>Mis direcciones</h3>${l.length ? l.map((a, i) => `<div class="addr"><span>${addrText(a)}</span><button class="link-btn" data-action="del-addr" data-id="${i}">Eliminar</button></div>`).join('') : '<p class="muted">Aún no tienes direcciones guardadas.</p>'}
      <h3 style="margin-top:20px">Agregar dirección</h3>${addrFields({}, 'b')}<button class="btn btn--primary" data-action="save-addr">Guardar dirección</button></div>`;
  },
  t_data() {
    const p = Store.state.profile;
    return `<div class="glass box"><h3>Datos personales</h3><div class="form-grid">
      <label>Nombre<input id="pName" value="${esc(p.name)}"></label><label>Nombre de usuario<input id="pUser" value="${esc(p.username)}"></label>
      <label class="span2">Correo<input id="pMail" type="email" value="${esc(p.email)}"></label></div>
      <div class="row"><button class="btn btn--primary" data-action="save-profile">Guardar cambios</button>
      ${Store.state.user ? '<button class="btn btn--ghost" data-action="logout">Cerrar sesión</button>' : '<button class="btn btn--ghost" data-action="open-auth">Iniciar sesión</button>'}
      ${Fb.enabled && Store.state.user ? '<button class="btn btn--ghost" data-action="deactivate">Desactivar mi cuenta</button>' : ''}</div></div>`;
  },
  saveProfile() {
    const name = val('pName'), user = val('pUser'), mail = val('pMail');
    if (name.length < 2) return UI.toast('Escribe tu nombre', 'err');
    if (!/^[a-z0-9_]{3,20}$/i.test(user)) return UI.toast('Usuario: 3 a 20 letras, números o _', 'err');
    if (mail && !/^\S+@\S+\.\S+$/.test(mail)) return UI.toast('Correo no válido', 'err');
    Object.assign(Store.state.profile, { name, username: user, email: mail }); Store.save(); this.render(); UI.toast('Perfil actualizado');
  },
  saveAddr() { const a = readAddr('b'); if (!a) return; Store.state.addresses.push(a); Store.save(); this.render(); UI.toast('Dirección guardada'); },
  reorder(id) { const o = Store.state.orders.find(x => x.id === id); if (!o) return; o.items.forEach(l => Cart.add(l.id, l.qty)); UI.openCart(true); },
  bind() { // foto de perfil: se recorta a cuadrado y se reduce antes de guardarla
    document.addEventListener('change', e => {
      if (e.target.id !== 'avatarInput' || !e.target.files[0]) return;
      const img = new Image(), url = URL.createObjectURL(e.target.files[0]);
      img.onload = () => {
        const cv = document.createElement('canvas'), n = 192, m = Math.min(img.width, img.height);
        cv.width = cv.height = n; cv.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, n, n);
        Store.state.profile.avatar = cv.toDataURL('image/jpeg', .85); URL.revokeObjectURL(url); Store.save(); this.render(); UI.toast('Foto de perfil actualizada');
      };
      img.onerror = () => UI.toast('No pudimos leer esa imagen', 'err');
      img.src = url;
    });
  }
};
