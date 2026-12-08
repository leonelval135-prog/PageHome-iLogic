/* ==========================================================
   js/seller.js — Panel de vendedores: abrir tienda, publicar/editar
   productos con foto, pausar, borrar y gestionar ventas y envíos.
   ========================================================== */
'use strict';
const Seller = {
  tab: 'products', items: [], sales: [], edit: null, img: null, busy: false,
  async open(tab) {
    if (!Fb.enabled) return UI.toast('Falta conectar Supabase (js/config.js) para vender', 'err');
    if (!Store.state.user) { UI.toast('Inicia sesión para vender'); return actions['open-auth'](); }
    if (tab) this.tab = tab;
    UI.show('seller');
    if (!Store.state.profile.isSeller) return this.onboard();
    $('#view-seller').innerHTML = '<div class="container"><p class="empty">Cargando tu tienda…</p></div>';
    try { [this.items, this.sales] = await Promise.all([Fb.myProducts(), Fb.mySales()]); } catch (e) { UI.toast('No pudimos cargar tu tienda', 'err'); }
    this.render();
  },
  onboard() {
    $('#view-seller').innerHTML = `<div class="container"><section class="glass box sl-hero"><h1>Vende en Cuspide</h1>
      <p class="muted">Publica tus productos gratis, recibe pedidos y gestiona tus envíos desde un solo panel.</p>
      <ul class="sl-perks"><li>📦 Publica con foto, precio y existencias</li><li>📈 Ve tus ventas e ingresos</li><li>🚚 Actualiza el estado de cada envío</li></ul>
      <label>Nombre de tu tienda<input id="sStore" maxlength="40" placeholder="Ej. Tecno Express"></label>
      <button class="btn btn--primary" data-action="sl-become">Abrir mi tienda</button></section></div>`;
  },
  render() {
    const p = Store.state.profile, income = this.sales.reduce((n, s) => n + s.price * s.qty, 0), units = this.sales.reduce((n, s) => n + s.qty, 0);
    const tabs = [['products', `Mis productos (${this.items.length})`], ['form', this.edit ? 'Editar producto' : 'Publicar producto'], ['sales', `Ventas (${this.sales.length})`]];
    $('#view-seller').innerHTML = `<div class="container">
      <section class="profile-head glass"><div class="profile-id"><h1>🏪 ${esc(p.storeName)}</h1><p class="muted">Panel de vendedor</p></div>
        <div class="stats"><div><b>${this.items.filter(i => i.active).length}</b><small>Activos</small></div><div><b>${units}</b><small>Vendidos</small></div><div><b>${money(income)}</b><small>Ingresos</small></div></div></section>
      <nav class="tabs" role="tablist">${tabs.map(([id, l]) => `<button role="tab" class="${id === this.tab ? 'is-active' : ''}" aria-selected="${id === this.tab}" data-action="sl-tab" data-id="${id}">${l}</button>`).join('')}</nav>
      <div class="tab-body">${this['t_' + this.tab]()}</div></div>`;
    if (this.tab === 'form') this.preview();
  },
  t_products() {
    if (!this.items.length) return '<p class="empty">Aún no has publicado nada. Toca “Publicar producto” y aparecerá en la tienda al instante.</p>';
    return `<div class="sl-list">${this.items.map(p => `<article class="glass sl-item ${p.active ? '' : 'is-off'}">
      <div class="line__img">${imgOf(p)}</div>
      <div class="sl-item__info"><b>${esc(p.title)}</b><small class="muted">${esc(p.category)} · ${money(p.price)} · ${p.stock} en stock · ${p.sold} vendidos</small>
        <span class="chip">${p.stock < 1 ? 'Agotado' : p.active ? 'Publicado' : 'Pausado'}</span></div>
      <div class="sl-item__btns"><button class="btn btn--ghost" data-action="sl-edit" data-id="${p.id}">Editar</button>
        <button class="btn btn--ghost" data-action="sl-toggle" data-id="${p.id}">${p.active ? 'Pausar' : 'Publicar'}</button>
        <button class="btn btn--ghost" data-action="sl-del" data-id="${p.id}">Borrar</button></div></article>`).join('')}</div>`;
  },
  t_form() {
    const e = this.edit || {}, opt = (a, v) => a.map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${l}</option>`).join('');
    return `<div class="sl-form"><div class="glass box"><h3>${this.edit ? 'Editar producto' : 'Nuevo producto'}</h3><div class="form-grid">
      <label class="span2">Título<input id="sTitle" maxlength="120" value="${esc(e.title)}" placeholder="Ej. Audífonos inalámbricos con micrófono"></label>
      <label>Marca<input id="sBrand" maxlength="40" value="${esc(e.brand || '')}" placeholder="Opcional"></label>
      <label>Categoría<select id="sCat">${opt(categories.map(c => [c, c]), e.category)}</select></label>
      <label class="span2">Descripción<textarea id="sDesc" rows="4" maxlength="1200" placeholder="Cuenta qué incluye, medidas, garantía…">${esc(e.desc || '')}</textarea></label>
      <label>Precio (MXN)<input id="sPrice" type="number" min="1" step="0.01" value="${e.price || ''}"></label>
      <label>Precio anterior (opcional)<input id="sOld" type="number" min="1" step="0.01" value="${e.oldPrice > e.price ? e.oldPrice : ''}"></label>
      <label>Existencias<input id="sStock" type="number" min="0" step="1" value="${e.stock ?? 1}"></label>
      <label>Envío<select id="sShip">${opt([['standard', 'Estándar'], ['free', 'Gratis'], ['express', 'Llega mañana']], e.shipping || 'standard')}</select></label>
      <label>Emoji (si no subes foto)<input id="sEmoji" maxlength="4" value="${esc(e.emoji || '📦')}"></label>
      <label>Foto del producto<input id="sFile" type="file" accept="image/*"></label></div>
      <div class="row"><button class="btn btn--primary" data-action="sl-save">${this.edit ? 'Guardar cambios' : 'Publicar ahora'}</button>
        ${this.edit ? '<button class="btn btn--ghost" data-action="sl-cancel">Cancelar</button>' : ''}</div></div>
      <aside><small class="muted">Así lo verán los compradores</small><div id="sPreview" class="grid grid--cards"></div></aside></div>`;
  },
  t_sales() {
    if (!this.sales.length) return '<p class="empty">Todavía no tienes ventas. Comparte tu tienda y aparecerán aquí.</p>';
    const L = ['Confirmado', 'Preparando', 'En camino', 'Entregado'];
    return `<div class="sl-list">${this.sales.map(s => `<article class="glass sl-item"><div class="sl-item__info"><b>${esc(s.title)} ×${s.qty}</b>
      <small class="muted">Pedido ${esc(s.order_id)} · ${fmtDate(s.created_at)}${s.city ? ' · ' + esc(s.city) : ''}</small></div>
      <strong>${money(s.price * s.qty)}</strong>
      <select class="sl-status" data-order="${esc(s.order_id)}" aria-label="Estado del envío">${L.map((l, i) => `<option value="${i}" ${s.status === i ? 'selected' : ''}>${l}</option>`).join('')}</select></article>`).join('')}</div>`;
  },
  read() { // lee el formulario; devuelve null si hay errores
    const d = { title: val('sTitle'), brand: val('sBrand') || null, category: val('sCat'), description: val('sDesc') || null, price: +val('sPrice'),
      old_price: val('sOld') ? +val('sOld') : null, stock: parseInt(val('sStock') || '0', 10), shipping: val('sShip'), emoji: val('sEmoji') || '📦' };
    const bad = m => (UI.toast(m, 'err'), null);
    if (d.title.length < 3) return bad('El título debe tener al menos 3 caracteres');
    if (!(d.price > 0)) return bad('Escribe un precio válido');
    if (d.old_price !== null && d.old_price < d.price) return bad('El precio anterior debe ser mayor al precio actual');
    if (!(d.stock >= 0)) return bad('Las existencias no son válidas');
    return d;
  },
  preview() {
    const d = {}, g = id => ($('#' + id) || {}).value || '';
    Object.assign(d, { id: 0, title: g('sTitle') || 'Título de tu producto', brand: g('sBrand') || Store.state.profile.storeName, category: g('sCat'), price: +g('sPrice') || 0,
      oldPrice: +g('sOld') || +g('sPrice') || 0, rating: 0, reviews: 0, shipping: g('sShip'), stock: +g('sStock'), emoji: g('sEmoji') || '📦',
      image: this.img ? this.img.url : (this.edit && this.edit.image) || null });
    const box = $('#sPreview'); if (box) box.innerHTML = UI.card(d);
  },
  async save() {
    if (this.busy) return; const d = this.read(); if (!d) return;
    this.busy = true; const btn = $('[data-action="sl-save"]'); btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      if (this.img) d.image_url = await Fb.uploadImage(this.img.blob);
      await Fb.saveProduct(d, this.edit && this.edit.id);
      UI.toast(this.edit ? 'Producto actualizado' : '¡Publicado! Ya aparece en la tienda');
      this.edit = null; this.img = null; this.tab = 'products'; await Catalog.refresh(); await this.open();
    } catch (e) { UI.toast(Fb.errMsg(e), 'err'); btn.disabled = false; btn.textContent = 'Reintentar'; }
    this.busy = false;
  },
  bind() {
    Object.assign(actions, {
      'open-seller': () => this.open(),
      'sl-become': async () => { try { await Fb.becomeSeller(val('sStore')); Store.state.profile.isSeller = true; Store.state.profile.storeName = val('sStore'); UI.toast('¡Tu tienda está lista!'); this.tab = 'form'; this.open(); } catch (e) { UI.toast(Fb.errMsg(e), 'err'); } },
      'sl-tab': id => { this.tab = id; if (id !== 'form') { this.edit = null; this.img = null; } this.render(); },
      'sl-edit': id => { this.edit = this.items.find(p => p.id === Number(id)); this.img = null; this.tab = 'form'; this.render(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
      'sl-cancel': () => { this.edit = null; this.img = null; this.tab = 'products'; this.render(); },
      'sl-save': () => this.save(),
      'sl-toggle': async id => { const p = this.items.find(x => x.id === Number(id)); try { await Fb.setActive(p.id, !p.active); p.active = !p.active; this.render(); Catalog.refresh(); } catch (e) { UI.toast(Fb.errMsg(e), 'err'); } },
      'sl-del': async id => { if (!confirm('¿Borrar este producto? No se puede deshacer.')) return; try { await Fb.deleteProduct(Number(id)); this.items = this.items.filter(p => p.id !== Number(id)); this.render(); Catalog.refresh(); UI.toast('Producto eliminado'); } catch (e) { UI.toast(Fb.errMsg(e), 'err'); } }
    });
    const root = $('#view-seller');
    root.addEventListener('input', () => this.tab === 'form' && this.preview());
    root.addEventListener('change', async e => {
      if (e.target.id === 'sFile' && e.target.files[0]) { // reduce la foto a 900 px antes de subirla
        const im = new Image(), url = URL.createObjectURL(e.target.files[0]);
        im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
          cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          cv.toBlob(b => { this.img = { blob: b, url: cv.toDataURL('image/jpeg', .7) }; URL.revokeObjectURL(url); this.preview(); }, 'image/jpeg', .82); };
        im.onerror = () => UI.toast('No pudimos leer esa imagen', 'err'); im.src = url;
      }
      if (e.target.classList.contains('sl-status')) {
        try { await Fb.setOrderStatus(e.target.dataset.order, +e.target.value); this.sales.filter(s => s.order_id === e.target.dataset.order).forEach(s => (s.status = +e.target.value)); UI.toast('Estado del envío actualizado'); }
        catch (err) { UI.toast(Fb.errMsg(err), 'err'); }
      }
    });
  }
};
