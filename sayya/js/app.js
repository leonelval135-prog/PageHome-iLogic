const ICON = {Cascos:'🪖', Guantes:'🧤', Chamarras:'🧥', Monotrajes:'🥋', Accesorios:'🎒'};
let isAdm = false, loadError = '';
let products = [], cart = ls('sayya_cart') || [], user = null, cat = '', term = '', slide = 0;
let likes = (ls('sayya_likes') || []).map(String), dtab = 'cart';

/* ---------- Hero ---------- */
/* Banners: agrega más rutas a esta lista para tener varias diapositivas */
const HERO = [{src: 'img/hero.png', go: ''}, {src: 'img/hero2.png', go: ''}, {src: 'img/hero3.png', go: 'Cascos'}];
function go(i) { slide = (i + HERO.length) % HERO.length; const im = $('#heroimg'), h = HERO[slide];
  im.classList.add('fade'); setTimeout(() => { im.src = h.src; $('.hb').dataset.go = h.go; im.classList.remove('fade'); }, 200); }

/* ---------- Catálogo ---------- */
const stars = r => `<span class="st" style="--r:${r / 5 * 100}%">★★★★★</span>`;
const out = p => p.stock != null && p.stock <= 0;
const sizesOf = p => p.sizes && p.sizes.length ? p.sizes : ['Único'];
const imgsOf = p => p.images && p.images.length ? p.images : (p.image_url ? [p.image_url] : []);
const rate = p => p.reviews > 0 ? `<div class="stars">${stars(p.rating)} <small>(${p.reviews})</small></div>` : '';
const CART_SVG = '<svg width="22" height="20" viewBox="0 0 36 32" fill="none" stroke="#111" stroke-width="2.2"><path d="M1 3h5l4 17h18l4-12H8M14 27a2 2 0 100-.1M26 27a2 2 0 100-.1"/></svg>';
const liked = id => likes.includes(String(id));
const heart = (id, cls = '') => `<button class="like ${cls} ${liked(id) ? 'on' : ''}" data-like="${id}" aria-label="Me gusta" aria-pressed="${liked(id)}">${liked(id) ? '♥' : '♡'}</button>`;
function toggleLike(id) {
  id = String(id); const was = liked(id); likes = was ? likes.filter(x => x !== id) : [...likes, id]; ls('sayya_likes', likes);
  $$('[data-like]').forEach(b => { const on = liked(b.dataset.like); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (!b.closest('#drawer')) b.textContent = on ? '♥' : '♡'; });
  if ($('#drawer').classList.contains('on')) renderCart();
  toast(was ? 'Quitado de tus favoritas' : 'Agregado a tus favoritas ♥');
}
function cardImg(p) { return p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : ICON[p.category] || '🏍️'; }
function renderCats() {
  const d = [['Cascos','Máxima protección<br>en cada ruta',180,'#4b484d','#323035'],['Guantes','Control y seguridad<br>en tus manos',153,'#3a393e','#323334'],
             ['Chamarras','Comodidad en<br>cada kilómetro',176,'#383a3a','#37373b'],['Monotrajes','Rendimiento sin<br>límites',170,'#373839','#313236']];
  $('#cats').innerHTML = d.map((c, i) => `<button class="cat" data-go="${c[0]}" style="--w:${c[2]}px;background-image:url(img/cat${i + 1}.png),linear-gradient(90deg,${c[3]},${c[4]})"><div><b>${c[0].toUpperCase()}</b><span>${c[1]}</span></div><em>›</em></button>`).join('');
}
function renderGrid() {
  let l = products.filter(p => cat === 'Ofertas' ? p.discount > 0 : !cat || p.category === cat);
  if (term) l = l.filter(p => (p.name + p.subtitle + p.category).toLowerCase().includes(term));
  $('#gt').textContent = term ? `Resultados para “${term}”` : cat || 'Productos destacados';
  $('#grid').innerHTML = l.length ? l.map(p => `<article class="card" data-id="${p.id}">${out(p) ? '<span class="badge dark">Agotado</span>' : p.discount ? `<span class="badge">-${p.discount}%</span>` : ''}
   ${heart(p.id)}<div class="img">${cardImg(p)}</div><h4>${esc(p.name)}</h4><p>${esc(p.subtitle || p.category)}</p>
   <div class="price"><b>${money(p.price)}</b>${p.old_price ? `<s>${money(p.old_price)}</s>` : ''}</div>${rate(p)}
   <button class="add" data-add="${p.id}" aria-label="Agregar al carrito" ${out(p) ? 'disabled' : ''}>${CART_SVG}</button></article>`).join('')
   : `<p style="grid-column:1/-1;padding:30px">${loadError ? 'No se pudieron cargar los productos. Intenta de nuevo en unos minutos.' : products.length ? 'No encontramos productos. Prueba con otra búsqueda o categoría.' : 'Muy pronto agregaremos productos. ¡Vuelve a visitarnos!'}</p>`;
}
function setCat(c) { cat = c; term = ''; $('#q').value = '';
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', (a.dataset.c ?? 'x') === c && a.dataset.c !== undefined));
  renderGrid(); document.querySelector('.sec').scrollIntoView({behavior:'smooth'}); }

/* ---------- Carrito ---------- */
const find = id => products.find(p => String(p.id) === String(id));
const saveCart = () => { ls('sayya_cart', cart); $('#cc').textContent = cart.reduce((a, c) => a + c.qty, 0); };
function addToCart(id, size, qty = 1) {
  const p = find(id); if (out(p)) return toast('Producto agotado'); size = size || sizesOf(p)[0];
  const it = cart.find(c => c.id == id && c.size === size), max = p.stock ?? 99;
  if ((it ? it.qty : 0) + qty > max) return toast(`Solo hay ${max} disponibles`);
  it ? it.qty += qty : cart.push({id: p.id, size, qty}); saveCart(); toast(`${p.name} agregado al carrito`); if ($('#drawer').classList.contains('on')) renderCart();
}
const totals = () => { const sub = cart.reduce((a, c) => a + (find(c.id)?.price || 0) * c.qty, 0); const ship = !sub || sub >= 1499 ? 0 : 149; return {sub, ship, total: sub + ship}; };
const thumb = p => p.image_url ? `<img src="${esc(p.image_url)}" alt="">` : (ICON[p.category] || '🏍️');
/* Recomendaciones: priorizan las categorías de tus me gusta (y de lo que hay en el carrito) */
function recommend(n = 4) {
  const w = {}; [...likes.map(find), ...cart.map(c => find(c.id))].forEach(p => { if (p) w[p.category] = (w[p.category] || 0) + 1; });
  const skip = new Set([...likes, ...cart.map(c => String(c.id))]);
  const l = products.filter(p => !out(p) && !skip.has(String(p.id)))
    .map(p => ({p, s: (w[p.category] || 0) * 10 + (p.discount > 0 ? 2 : 0) + (p.rating || 0) / 5})).sort((x, y) => y.s - x.s).slice(0, n).map(x => x.p);
  return {l, personal: Object.keys(w).length > 0};
}
const recRow = p => `<div class="it"><div class="t">${thumb(p)}</div><div><b>${esc(p.name)}</b><br><small>${esc(p.category)} · ${money(p.price)}</small></div><span class="rb"><button class="mini ${liked(p.id) ? 'on' : ''}" data-like="${p.id}" aria-label="Me gusta">${liked(p.id) ? '♥' : '♡'}</button><button class="mini" data-add="${p.id}" aria-label="Agregar al carrito" ${out(p) ? 'disabled' : ''}>+</button></span></div>`;
function renderCart() {
  const t = totals(), favs = likes.map(find).filter(Boolean), r = recommend();
  const cartList = cart.length ? cart.map((c, i) => { const p = find(c.id); return p ? `<div class="it"><div class="t">${thumb(p)}</div><div><b>${esc(p.name)}</b><br><small>Talla ${esc(c.size)} · ${money(p.price)}</small><br>
   <span class="qty"><button data-q="${i}" data-d="-1">−</button><span>${c.qty}</span><button data-q="${i}" data-d="1">+</button></span></div><button data-rm="${i}" aria-label="Quitar">🗑</button></div>` : ''; }).join('') : '<p class="empty">Tu carrito está vacío. Agrega un casco, guantes o chamarra para empezar.</p>';
  const favList = favs.length ? `<h5 style="font-size:15px;margin:14px 0 2px">Mis compras favoritas</h5>` + favs.map(recRow).join('') : '<p class="empty">Aún no tienes favoritas. Toca el ♡ en cualquier producto para guardarlo aquí; con tus me gusta te recomendamos más productos.</p>';
  const recs = r.l.length ? `<div class="recs"><h5>${r.personal ? 'Recomendados para ti' : 'Te puede interesar'}</h5><span class="sub">${r.personal ? 'Según tus me gusta y tu carrito' : 'Dale ♡ a lo que te guste para personalizar esto'}</span>${r.l.map(recRow).join('')}</div>` : '';
  $('#drawer').innerHTML = `<header>${dtab === 'cart' ? 'Tu carrito' : 'Mis favoritas'} <button id="cx" aria-label="Cerrar">✕</button></header>
   <div class="dtabs"><button data-dt="cart" class="${dtab === 'cart' ? 'on' : ''}">Carrito (${cart.reduce((a, c) => a + c.qty, 0)})</button><button data-dt="fav" class="${dtab === 'fav' ? 'on' : ''}">♥ Favoritas (${favs.length})</button></div>
   <div class="items">${dtab === 'cart' ? cartList : favList}${recs}</div>
   ${dtab === 'cart' ? `<footer><div class="tot"><span>Subtotal</span><span>${money(t.sub)}</span></div><p class="note" style="margin:-6px 0 12px">${t.ship ? `Envío ${money(t.ship)} · gratis desde $1,499` : 'Envío gratis'}</p><button class="btn full" id="co" ${cart.length ? '' : 'disabled'}>Finalizar compra</button></footer>`
   : `<footer><button class="btn full" data-dt="cart">Ver mi carrito (${cart.reduce((a, c) => a + c.qty, 0)})</button></footer>`}`;
}
const openCart = (tab = 'cart') => { dtab = tab; renderCart(); $('#drawer').classList.add('on'); };

/* ---------- Modales ---------- */
const openM = (h, lg) => { $('#modal').className = 'modal' + (lg ? ' lg' : ''); $('#modal').innerHTML = `<button class="x" id="mx" aria-label="Cerrar">×</button>` + h; $('#ov').classList.add('on'); };
const closeM = () => $('#ov').classList.remove('on');
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2400); }

function preview(id) {
  const p = find(id), im = imgsOf(p); let size = sizesOf(p)[0], qty = 1; const max = Math.min(10, p.stock ?? 10);
  openM(`<div class="prev"><div><div class="big" id="big">${im.length ? `<img src="${esc(im[0])}" alt="${esc(p.name)}">` : ICON[p.category] || '🏍️'}</div>
  ${im.length > 1 ? `<div class="thumbs" id="th">${im.map((u, i) => `<button data-i="${i}" class="${i ? '' : 'on'}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>` : ''}</div>
  <div><h2>${esc(p.name)}</h2><p style="color:var(--mut)">${esc(p.category)}${p.subtitle ? ' · ' + esc(p.subtitle) : ''}</p>
  ${p.reviews > 0 ? `<div class="stars" style="margin:8px 0">${stars(p.rating)} <small>(${p.reviews} reseñas)</small></div>` : ''}
  <div class="price lgp" style="margin-top:8px"><b style="font-size:28px">${money(p.price)}</b>${p.old_price ? `<s>${money(p.old_price)}</s><span class="badge" style="position:static">-${p.discount}%</span>` : ''}<span style="margin-left:auto">${heart(p.id, 'inl')}</span></div>
  ${p.description ? `<p class="desc">${esc(p.description)}</p>` : ''}
  ${out(p) ? '<p style="margin-top:16px;color:var(--red);font-weight:600">Producto agotado</p>' : `<p style="margin-top:14px"><b>Talla</b></p><div class="sz" id="sz">${sizesOf(p).map((s, i) => `<button data-s="${esc(s)}" class="${i ? '' : 'on'}">${esc(s)}</button>`).join('')}</div>
  <span class="qty"><button id="qm">−</button><span id="qv">1</span><button id="qp">+</button></span>${p.stock != null && p.stock <= 5 ? `<small style="margin-left:10px;color:var(--red)">¡Quedan ${p.stock}!</small>` : ''}
  <button class="btn full" id="pa" style="margin-top:16px">Agregar al carrito</button>`}<p class="note">Envío gratis en compras mayores a $1,499.</p></div></div>`, true);
  if ($('#th')) $('#th').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('#big img').src = im[b.dataset.i]; $$('#th button').forEach(x => x.classList.toggle('on', x === b)); };
  if (out(p)) return;
  $('#sz').onclick = e => { if (e.target.dataset.s) { size = e.target.dataset.s; $$('#sz button').forEach(b => b.classList.toggle('on', b === e.target)); } };
  $('#qm').onclick = () => $('#qv').textContent = qty = Math.max(1, qty - 1);
  $('#qp').onclick = () => $('#qv').textContent = qty = Math.min(max, qty + 1);
  $('#pa').onclick = () => { addToCart(id, size, qty); closeM(); openCart(); };
}

function authModal(tab = 'in') {
  if (user) return openM(`<h2>Mi cuenta</h2><p>Sesión iniciada como <b>${esc(user.email)}</b></p>${isAdm ? '<a class="btn full" href="admin.html" style="margin-top:18px">Panel de administración</a>' : ''}<button class="btn full" id="lo" style="margin-top:12px;background:#111">Cerrar sesión</button>`);
  openM(`<div class="tabs"><button class="${tab === 'in' ? 'on' : ''}" data-t="in">Iniciar sesión</button><button class="${tab === 'up' ? 'on' : ''}" data-t="up">Registrarse</button></div>
  <form class="f" id="af">${tab === 'up' ? '<input name="name" placeholder="Nombre completo" required>' : ''}<input name="email" type="email" placeholder="Correo electrónico" required><input name="pass" type="password" minlength="6" placeholder="Contraseña (mín. 6)" required>
  <button class="btn" style="padding:12px">${tab === 'up' ? 'Crear cuenta' : 'Entrar'}</button></form><p class="note" id="am">${sb ? '' : 'Modo demo: la cuenta se guarda solo en este navegador.'}</p>`);
  $('#modal').querySelector('.tabs').onclick = e => e.target.dataset.t && authModal(e.target.dataset.t);
  $('#af').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); let err;
    if (sb) { const r = tab === 'up' ? await sb.auth.signUp({email: f.email, password: f.pass, options: {data: {name: f.name}}}) : await sb.auth.signInWithPassword({email: f.email, password: f.pass}); err = r.error;
      if (!err && tab === 'up' && !r.data.session) { $('#am').textContent = 'Cuenta creada. Revisa tu correo para confirmarla.'; return; } }
    else { ls('sayya_user', {email: f.email, name: f.name}); setUser({email: f.email}); }
    if (err) $('#am').textContent = err.message; else { closeM(); toast('Sesión iniciada'); } };
}
const setUser = u => { user = u; isAdm = false; if (u) DB.isAdmin().then(v => isAdm = v); $('#userl').textContent = u ? (u.user_metadata?.name || u.email.split('@')[0]) : 'Iniciar sesión'; $('#reg').style.display = u ? 'none' : ''; };

function checkout() {
  const t = totals();
  openM(`<h2>Finalizar compra</h2><form class="f" id="cf"><input name="name" placeholder="Nombre completo" required value="${esc(user?.user_metadata?.name || '')}"><div class="r"><input name="email" type="email" placeholder="Correo" required value="${esc(user?.email || '')}"><input name="phone" placeholder="Teléfono" required></div>
  <input name="address" placeholder="Calle y número" required><div class="r"><input name="city" placeholder="Ciudad" required><input name="zip" placeholder="Código postal" required></div>
  <select name="payment"><option>Tarjeta</option><option>Transferencia</option><option>Pago en tienda</option></select>
  <div style="border-top:1px solid #eee;padding-top:10px">${cart.map(c => `<div style="display:flex;justify-content:space-between"><span>${c.qty}× ${esc(find(c.id)?.name)} (${esc(c.size)})</span><span>${money((find(c.id)?.price || 0) * c.qty)}</span></div>`).join('')}
  <p style="display:flex;justify-content:space-between;margin-top:6px"><span>Envío</span><span>${t.ship ? money(t.ship) : 'Gratis'}</span></p><b style="display:flex;justify-content:space-between;font-size:18px"><span>Total</span><span>${money(t.total)}</span></b></div>
  <button class="btn" style="padding:13px">Confirmar pedido</button></form><p class="note" id="cm">Los precios se validan en el servidor al confirmar.</p>`);
  $('#cf').onsubmit = async e => { e.preventDefault(); const ship = Object.fromEntries(new FormData(e.target)); let oid;
    if (sb) { const {data, error} = await sb.rpc('create_order', {items: cart.map(c => ({id: c.id, size: c.size, qty: c.qty})), ship});
      if (error) return $('#cm').textContent = 'No se pudo crear el pedido: ' + error.message; oid = data; }
    else { oid = 'SAY-' + Date.now().toString(36).toUpperCase(); const o = ls('sayya_orders') || []; o.push({id: oid, ...ship, email: ship.email, subtotal: t.sub, shipping: t.ship, total: t.total, status: 'Pendiente', created_at: new Date().toISOString(), order_items: cart.map(c => ({name: find(c.id)?.name, size: c.size, qty: c.qty, price: find(c.id)?.price}))}); ls('sayya_orders', o); }
    if (!sb) for (const c of cart) { const p = find(c.id); if (p && p.stock != null) await DB.save({id: p.id, stock: Math.max(0, p.stock - c.qty)}); }
    cart = []; saveCart(); if (!sb) { products = await DB.products(); renderGrid(); } $('#drawer').classList.remove('on');
    openM(`<h2>¡Gracias por tu compra!</h2><p>Tu pedido fue registrado. Guarda este número para darle seguimiento:</p><p style="font:600 15px monospace;background:#f3f3f4;padding:12px;margin:12px 0;word-break:break-all">${esc(oid)}</p><p class="note">Usa tu correo y este número en “Seguimiento de pedido”.</p>`); };
}

function track() {
  openM(`<h2>Seguimiento de pedido</h2><form class="f" id="tf"><input name="id" placeholder="Número de pedido" required><input name="email" type="email" placeholder="Correo de la compra" required><button class="btn" style="padding:12px">Buscar pedido</button></form><p id="tr" style="margin-top:14px"></p>`);
  $('#tf').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); let o;
    if (sb) { const {data} = await sb.rpc('track_order', {oid: f.id.trim(), mail: f.email.trim()}); o = data?.[0]; }
    else o = (ls('sayya_orders') || []).find(x => x.id === f.id.trim() && x.email.toLowerCase() === f.email.trim().toLowerCase());
    $('#tr').innerHTML = o ? `Estado: <b>${esc(o.status)}</b><br>Total: ${money(o.total)}<br>Fecha: ${new Date(o.created_at).toLocaleDateString('es-MX')}` : 'No encontramos ese pedido. Revisa el número y el correo.'; };
}

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  const t = e.target, g = id => t.closest(id);
  if (g('[data-like]')) { e.stopPropagation(); return toggleLike(g('[data-like]').dataset.like); }
  if (g('[data-dt]')) { dtab = g('[data-dt]').dataset.dt; return renderCart(); }
  if (g('[data-add]')) { e.stopPropagation(); addToCart(g('[data-add]').dataset.add); return; }
  if (g('.card')) return preview(g('.card').dataset.id);
  if (g('[data-go]')) return setCat(g('[data-go]').dataset.go);
  if (g('#nav a[data-c]')) { e.preventDefault(); return setCat(g('#nav a').dataset.c); }
  if (g('.hdot')) return go(+g('.hdot').dataset.i);
  if (g('[data-q]')) { const c = cart[g('[data-q]').dataset.q]; c.qty += +g('[data-q]').dataset.d; if (c.qty < 1) cart.splice(g('[data-q]').dataset.q, 1); saveCart(); return renderCart(); }
  if (g('[data-rm]')) { cart.splice(g('[data-rm]').dataset.rm, 1); saveCart(); return renderCart(); }
  if (g('#co')) { if (!user && sb) { $('#drawer').classList.remove('on'); toast('Inicia sesión para comprar'); return authModal(); } $('#drawer').classList.remove('on'); return checkout(); }
  if (g('#lo')) { (sb ? sb.auth.signOut() : (ls('sayya_user', null), setUser(null))); closeM(); return toast('Sesión cerrada'); }
  if (g('#trackb')) { e.preventDefault(); return track(); }
  if (t === $('#ov') || g('#mx')) closeM();
  if (g('#cx')) $('#drawer').classList.remove('on');
});
$('#pv').onclick = () => go(slide - 1); $('#nx').onclick = () => go(slide + 1);
$('#cartb').onclick = () => openCart(); $('#userb').onclick = () => authModal(); $('#reg').onclick = () => authModal('up'); $('#all').onclick = () => setCat('');
const doSearch = () => { term = $('#q').value.trim().toLowerCase(); cat = ''; renderGrid(); };
$('#q').onkeydown = e => e.key === 'Enter' && doSearch(); $('#qb').onclick = doSearch;
document.onkeydown = e => { if (e.key === 'Escape') { closeM(); $('#drawer').classList.remove('on'); } };

/* ---------- Inicio ---------- */
(async function init() {
  renderCats(); HERO.forEach(h => { new Image().src = h.src; });
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) HERO.length > 1 && setInterval(() => go(slide + 1), 6000);
  try { products = await DB.products(); } catch (e) { console.error(e); loadError = e.message; products = []; }
  if (sb) { const {data: {session}} = await sb.auth.getSession(); setUser(session?.user || null); sb.auth.onAuthStateChange((_, s) => setUser(s?.user || null)); }
  else { const u = ls('sayya_user'); if (u) setUser(u); }
  cart = cart.filter(c => find(c.id)); saveCart(); likes = likes.filter(id => find(id)); ls('sayya_likes', likes); renderGrid();
})();
