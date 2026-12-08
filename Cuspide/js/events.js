/* ==========================================================
   js/events.js — Eventos (delegación) y formularios
   ========================================================== */
'use strict';
/* ---------- Eventos (delegación) ---------- */
const actions = {
  'go-home': () => { UI.show('home'); },
  'toggle-theme': () => Theme.toggle(),
  'tab': id => { Account.tab = id; Account.render(); },
  'tab-orders': () => Account.open('orders'),
  'save-profile': () => Account.saveProfile(),
  'save-addr': () => Account.saveAddr(),
  'del-addr': id => { Store.state.addresses.splice(Number(id), 1); Store.save(); Account.render(); },
  'logout': () => { if (Fb.enabled) return Fb.logout(); Store.state.user = null; Store.save(); UI.toast('Sesión cerrada'); Account.render(); },
  'reorder': id => Account.reorder(id),
  'co-next': () => Checkout.next(),
  'co-back': () => { Checkout.step--; Checkout.render(); },
  'co-confirm': () => Checkout.confirm(),
  'card-type': id => Checkout.setType(id),
  'add': (id, el) => { Cart.add(id); Fx.fly(el); },
  'wish': (id, el) => {
    const w = Store.state.wishlist, i = w.indexOf(Number(id));
    i >= 0 ? w.splice(i, 1) : w.push(Number(id)); Store.save();
    if (UI.view === 'profile') Account.render();
    else if (Catalog.f.wishOnly && UI.view === 'search') UI.renderSerp(); // en la lista de deseos, quitar = desaparecer
    else { const on = i < 0; el.classList.toggle('is-on', on); el.textContent = on ? '♥' : '♡'; el.setAttribute('aria-pressed', on); }
    UI.toast(i >= 0 ? 'Quitado de tu lista de deseos' : 'Guardado en tu lista de deseos');
  },
  'show-wishlist': () => openCatalog({ wishOnly: true }),
  'cat': (_, el) => openCatalog({ cat: el.dataset.cat }),
  'open-cart': () => UI.openCart(true), 'close-cart': () => UI.openCart(false),
  'inc': id => Cart.setQty(id, Store.state.cart.find(l => l.id === Number(id)).qty + 1),
  'dec': id => Cart.setQty(id, Store.state.cart.find(l => l.id === Number(id)).qty - 1),
  'remove': id => Cart.remove(id),
  'coupon': () => Cart.applyCoupon($('#couponInput').value),
  'checkout': () => { if (!Store.state.cart.length) return UI.toast('Tu carrito está vacío', 'err');
    if (Fb.enabled && !Store.state.user) { UI.openCart(false); UI.toast('Inicia sesión para finalizar tu compra'); return actions['open-auth'](); } UI.openCart(false); Checkout.start(); },
  'car-prev': () => Carousel.go(Carousel.i - 1), 'car-next': () => Carousel.go(Carousel.i + 1),
  'car-go': (_, el) => Carousel.go(Number(el.dataset.i)),
  'view-grid': () => setView('grid'), 'view-list': () => setView('list'),
  'toggle-filters': () => $('#filters').classList.toggle('is-open'),
  'clear-filters': () => openCatalog({ q: Catalog.f.q, cat: Catalog.f.cat, wishOnly: Catalog.f.wishOnly }),
  'set-location': () => {
    const zip = prompt('Ingresa tu código postal (5 dígitos):', Store.state.zip);
    if (zip && /^\d{5}$/.test(zip)) { Store.state.zip = zip; Store.save(); UI.toast('Ubicación actualizada'); }
    else if (zip) UI.toast('Código postal no válido', 'err');
  },
  'open-auth': () => { if (Store.state.user) return Account.open(); Cloud.setMode(false); $('#authModal').hidden = false; $('#authEmail').focus(); },
  'close-auth': () => { $('#authModal').hidden = true; },
  'auth-mode': id => Cloud.setMode(id === 'register'),
  'deactivate': () => { if (confirm('¿Desactivar tu cuenta? No podrás usarla hasta que la reactives.')) Fb.deactivate().catch(() => UI.toast('No se pudo desactivar la cuenta', 'err')); },
  'reactivate': () => Fb.reactivate().then(() => UI.toast('Cuenta reactivada')).catch(() => UI.toast('No se pudo reactivar la cuenta', 'err'))
};
function setView(v) {
  Catalog.f.view = v;
  $$('.viewtoggle button').forEach(b => b.classList.toggle('is-active', b.dataset.action === `view-${v}`));
  UI.renderSerp();
}

function bindEvents() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action]) { e.preventDefault(); actions[el.dataset.action](el.dataset.id, el); }
    const li = e.target.closest('#suggest li');
    if (li) { Suggest.hide(); openCatalog({ q: li.dataset.q }); }
    if (!e.target.closest('.search')) Suggest.hide();
  });
  const input = $('#searchInput'); Suggest.el = $('#suggest');
  input.addEventListener('input', () => Suggest.update(input.value));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); Suggest.move(1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); Suggest.move(-1); }
    if (e.key === 'Enter') { Suggest.hide(); openCatalog({ q: input.value.trim() }); }
    if (e.key === 'Escape') Suggest.hide();
  });
  $('#searchBtn').addEventListener('click', () => { Suggest.hide(); openCatalog({ q: input.value.trim() }); });

  // Filtros laterales y orden
  const f = Catalog.f, refresh = () => UI.renderSerp();
  $('#fMin').addEventListener('input', e => { f.min = e.target.value === '' ? null : +e.target.value; refresh(); });
  $('#fMax').addEventListener('input', e => { f.max = e.target.value === '' ? null : +e.target.value; refresh(); });
  $('#fBrands').addEventListener('change', e => { e.target.checked ? f.brands.add(e.target.value) : f.brands.delete(e.target.value); refresh(); });
  $$('input[name=fRating]').forEach(r => r.addEventListener('change', () => { f.rating = +r.value; refresh(); }));
  $('#fFree').addEventListener('change', e => { f.free = e.target.checked; refresh(); });
  $('#fExpress').addEventListener('change', e => { f.express = e.target.checked; refresh(); });
  $('#sortSel').addEventListener('change', e => { f.sort = e.target.value; refresh(); });

  // Login/registro simulado
  $('#authPass').addEventListener('input', e => Cloud.meter(e.target.value));
  $('#authForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#authEmail').value.trim(), pass = $('#authPass').value, name = $('#authName').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email) || pass.length < 6) return UI.toast('Revisa el correo y usa al menos 6 caracteres', 'err');
    if (Cloud.reg) { // validaciones del registro
      if (name.length < 2) return UI.toast('Escribe tu nombre', 'err');
      if (pass.length < 8 || Cloud.score(pass) < 2) return UI.toast('Elige una contraseña más segura (mínimo "Aceptable")', 'err');
      if (pass !== $('#authPass2').value) return UI.toast('Las contraseñas no coinciden', 'err');
      if (!$('#authTerms').checked) return UI.toast('Debes aceptar los términos y condiciones', 'err');
    }
    const done = () => { $('#authForm').reset(); Cloud.meter(''); actions['close-auth'](); Account.open(); };
    if (!Fb.enabled) { // modo demo
      Account.login(email); if (Cloud.reg) { Store.state.profile.name = name; Store.save(); }
      UI.toast(Cloud.reg ? 'Cuenta creada' : `Sesión iniciada: ${email}`); return done();
    }
    const btn = e.submitter; if (btn) btn.disabled = true;
    try {
      Cloud.name = Cloud.reg ? name : '';
      await (Cloud.reg ? Fb.register(email, pass, name) : Fb.login(email, pass));
      UI.toast(Cloud.reg ? 'Cuenta creada' : `Sesión iniciada: ${email}`); done();
    } catch (err) { UI.toast(Fb.errMsg(err), 'err'); }
    if (btn) btn.disabled = false;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { UI.openCart(false); actions['close-auth'](); } });
}
