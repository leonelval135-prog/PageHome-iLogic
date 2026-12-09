/* SAYYA · Panel de administración (productos y pedidos) */
const ICON = {Cascos:'🪖', Guantes:'🧤', Chamarras:'🧥', Monotrajes:'🥋', Accesorios:'🎒'};
const SZ_DEF = {Cascos:['S','M','L','XL'], Guantes:['S','M','L','XL'], Chamarras:['48','50','52','54'], Monotrajes:['48','50','52','54'], Accesorios:['Único']};
const PAL = ['XS','S','M','L','XL','XXL','46','48','50','52','54','56','58','Único'];
const app = $('#app');
const imgsOf = p => p.images && p.images.length ? p.images : (p.image_url ? [p.image_url] : []);
let list = [], user = null, F = null;

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2800); }

/* ---------- Acceso ---------- */
async function boot() {
  if (sb) {
    const {data: {session}} = await sb.auth.getSession(); user = session?.user || null;
    if (!user) return loginView();
    if (!await DB.isAdmin()) return denyView();
  }
  shell();
}
function loginView(mode = 'in', msg = '') {
  app.innerHTML = `<div class="lg"><img src="img/logo.png" alt="SAYYA"><h2 style="margin-bottom:14px">${mode === 'in' ? 'Acceso administrador' : 'Crear cuenta'}</h2>
  <form class="f" id="lf"><input name="email" type="email" placeholder="Correo electrónico" required autocomplete="email"><input name="pass" type="password" minlength="6" placeholder="Contraseña" required autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}">
  <button class="btn" style="padding:12px">${mode === 'in' ? 'Entrar' : 'Crear cuenta'}</button></form><p class="note" id="lm">${esc(msg)}</p>
  <p class="note"><a href="#" id="lsw" style="color:var(--red);font-weight:600">${mode === 'in' ? '¿Aún no tienes cuenta? Créala' : 'Ya tengo cuenta'}</a></p></div>`;
  $('#lsw').onclick = e => { e.preventDefault(); loginView(mode === 'in' ? 'up' : 'in'); };
  $('#lf').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
    const r = mode === 'in' ? await sb.auth.signInWithPassword({email: f.email, password: f.pass}) : await sb.auth.signUp({email: f.email, password: f.pass});
    if (r.error) return $('#lm').textContent = r.error.message;
    if (!r.data.session) return loginView('in', 'Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.');
    boot(); };
}
function denyView() {
  app.innerHTML = `<div class="lg"><img src="img/logo.png" alt="SAYYA"><h2 style="margin-bottom:10px">Falta darte permisos</h2>
  <p>Iniciaste sesión como <b>${esc(user.email)}</b>, pero esta cuenta aún no es administradora.</p>
  <p>Si ya ejecutaste <b>sql/admin_setup.sql</b> en Supabase, corre esto en el SQL Editor y recarga la página:</p>
  <pre>insert into admins(user_id) values ('${esc(user.id)}');</pre>
  <button class="btn full" id="rl">Ya lo hice, recargar</button><button class="btn full" id="lo" style="margin-top:10px;background:#111">Cerrar sesión</button></div>`;
  $('#rl').onclick = () => location.reload(); $('#lo').onclick = async () => { await sb.auth.signOut(); loginView(); };
}

/* ---------- Estructura ---------- */
function shell() {
  app.innerHTML = `<header class="ah"><img src="img/logo.png" alt="SAYYA"><b>Panel de administración</b><span class="sp"></span><span class="who">${sb ? esc(user.email) : 'Modo demo (datos en este navegador)'}</span>
  <a href="index.html" target="_blank" rel="noopener">Ver tienda ↗</a>${sb ? '<button id="out">Cerrar sesión</button>' : ''}</header>
  <nav class="tb" id="tb"><button data-t="prod">Productos</button><button data-t="new">Agregar producto</button><button data-t="ord">Pedidos</button></nav><main class="am" id="view"></main>`;
  $('#tb').onclick = e => e.target.dataset.t && show(e.target.dataset.t);
  if (sb) $('#out').onclick = async () => { await sb.auth.signOut(); loginView(); };
  const v = $('#view');
  v.onclick = e => { const t = e.target.closest('[data-ed],[data-del],[data-new]'); if (!t) return;
    if (t.dataset.new !== undefined) return show('new');
    if (t.dataset.ed) return show('new', list.find(p => p.id === t.dataset.ed));
    const p = list.find(x => x.id === t.dataset.del);
    if (confirm(`¿Eliminar “${p.name}”? Esta acción no se puede deshacer.\n\nTip: si solo quieres quitarlo de la tienda, apaga su interruptor “Visible”.`))
      DB.remove(p.id).then(() => { list = list.filter(x => x.id !== p.id); drawList(); toast('Producto eliminado'); }).catch(err => toast('No se pudo eliminar: ' + err.message)); };
  v.onchange = async e => { const t = e.target;
    if (t.dataset.vis) { try { await DB.save({id: t.dataset.vis, active: t.checked}); list.find(p => p.id === t.dataset.vis).active = t.checked; drawStats(); toast(t.checked ? 'Ahora es visible en la tienda' : 'Oculto de la tienda'); } catch (err) { t.checked = !t.checked; toast('Error: ' + err.message); } }
    if (t.dataset.oid) { try { await DB.setStatus(t.dataset.oid, t.value); toast('Estado actualizado'); } catch (err) { toast('Error: ' + err.message); } } };
  show('prod');
}
function show(t, p) {
  $$('#tb button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  scrollTo(0, 0);
  if (t === 'prod') listView(); else if (t === 'new') formView(p); else ordersView();
}

/* ---------- Lista de productos ---------- */
async function listView() {
  $('#view').innerHTML = '<p>Cargando…</p>';
  try { list = await DB.products(true); } catch (e) { return $('#view').innerHTML = `<div class="empty"><h3>No se pudieron cargar los productos</h3>${esc(e.message)}</div>`; }
  $('#view').innerHTML = `<div class="stats" id="st"></div><div class="bar"><input id="sq" placeholder="Buscar producto…" aria-label="Buscar"><select id="sc" aria-label="Categoría"><option value="">Todas las categorías</option>${CATS.map(c => `<option>${c}</option>`).join('')}</select><button class="btn" data-new>+ Agregar producto</button></div><div id="tl"></div>`;
  $('#sq').oninput = $('#sc').onchange = drawList; drawList();
}
function drawStats() {
  $('#st').innerHTML = [['Productos', list.length], ['Visibles en tienda', list.filter(p => p.active).length], ['Agotados', list.filter(p => p.stock <= 0).length], ['Con descuento', list.filter(p => p.discount > 0).length]].map(s => `<div class="stat"><b>${s[1]}</b><span>${s[0]}</span></div>`).join('');
}
function drawList() {
  drawStats();
  const q = $('#sq').value.trim().toLowerCase(), c = $('#sc').value;
  const l = list.filter(p => (!c || p.category === c) && (!q || (p.name + ' ' + (p.subtitle || '') + ' ' + p.category).toLowerCase().includes(q)));
  if (!list.length) return $('#tl').innerHTML = '<div class="empty"><h3>Tu tienda aún no tiene productos</h3>Agrega el primero y aparecerá en la página al instante.<br><button class="btn" data-new>+ Agregar mi primer producto</button></div>';
  if (!l.length) return $('#tl').innerHTML = '<div class="empty">No hay productos con ese filtro.</div>';
  $('#tl').innerHTML = `<table class="tbl"><thead><tr><th>Producto</th><th class="hm">Categoría</th><th>Precio</th><th class="sk">Stock</th><th>Visible</th><th></th></tr></thead><tbody>${l.map(p => { const im = imgsOf(p)[0]; return `<tr>
   <td><div class="pt"><div class="th">${im ? `<img src="${esc(im)}" alt="">` : ICON[p.category] || '🏍️'}</div><div><b>${esc(p.name)}</b><br><small>${esc(p.subtitle || '')}</small></div></div></td>
   <td class="hm">${esc(p.category)}</td><td><b>${money(p.price)}</b>${p.old_price ? `<br><small><s>${money(p.old_price)}</s> · -${p.discount}%</small>` : ''}<br class="sm"><small class="sm ${p.stock <= 5 ? 'low' : ''}">${p.stock <= 0 ? 'Agotado' : 'Stock: ' + p.stock}</small></td>
   <td class="sk ${p.stock <= 5 ? 'low' : ''}">${p.stock <= 0 ? 'Agotado' : p.stock}</td>
   <td><label class="sw"><input type="checkbox" data-vis="${p.id}" ${p.active ? 'checked' : ''} aria-label="Visible en la tienda"><i></i></label></td>
   <td><div class="acts"><button class="ib" data-ed="${p.id}" aria-label="Editar" title="Editar"><span class="ic">✎</span><span class="tx">Editar</span></button><button class="ib del" data-del="${p.id}" aria-label="Eliminar" title="Eliminar"><span class="ic">🗑</span><span class="tx">Eliminar</span></button></div></td></tr>`; }).join('')}</tbody></table>`;
}

/* ---------- Agregar / editar producto ---------- */
function formView(p) {
  const edit = !!p; p = p || {};
  F = {id: p.id, imgs: imgsOf(p).slice(0, 5), sizes: p.sizes ? p.sizes.slice() : SZ_DEF[CATS[0]].slice(), touched: edit, up: 0};
  $('#view').innerHTML = `<h2 style="margin-bottom:14px">${edit ? 'Editar producto' : 'Agregar producto'}</h2>
  <form id="pf" class="pfw"><div>
   <section class="box"><h3>Información</h3>
    <label>Nombre del producto *<input name="name" required maxlength="80" placeholder="Ej. HJC RPHA 71" value="${esc(p.name)}"></label>
    <div class="r2"><label>Categoría *<select name="category">${CATS.map(c => `<option ${p.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label>Tipo (subtítulo)<input name="subtitle" maxlength="60" placeholder="Ej. Casco Integral" value="${esc(p.subtitle)}"></label></div>
    <label>Descripción<textarea name="description" rows="4" placeholder="Materiales, características, certificaciones…">${esc(p.description)}</textarea></label></section>
   <section class="box"><h3>Fotos <small style="font-weight:400;color:var(--mut)">(hasta 5 · la primera es la principal)</small></h3>
    <label class="drop" id="dz" style="display:block;font-weight:400;font-size:14px;margin:0"><input type="file" id="fi" accept="image/*" multiple hidden><b>Haz clic para elegir</b> o arrastra tus fotos aquí<div class="hint">Funcionan mejor con fondo blanco o transparente. Se optimizan solas.</div></label>
    <div class="ph" id="ph"></div></section>
   <section class="box"><h3>Precio e inventario</h3><div class="r3">
    <label>Precio (MXN) *<input name="price" type="number" min="1" step="0.01" required value="${p.price ?? ''}"></label>
    <label>Precio anterior<input name="old_price" type="number" min="0" step="0.01" value="${p.old_price ?? ''}"></label>
    <label>Stock disponible *<input name="stock" type="number" min="0" step="1" required value="${p.stock ?? 1}"></label></div><div class="hint" id="dh"></div></section>
   <section class="box"><h3>Tallas disponibles</h3><div class="chips" id="ch"></div><div class="cs"><input id="cz" maxlength="12" placeholder="Otra talla (ej. 3XL, 42)"><button type="button" class="ib" id="cza">Agregar</button></div></section>
   <section class="box"><label class="chk"><span class="sw"><input type="checkbox" name="active" ${p.active === false ? '' : 'checked'}><i></i></span>Visible en la tienda</label><div class="hint">Apágalo para guardarlo como borrador sin que los clientes lo vean.</div></section>
   <div class="fa"><button type="button" class="btn alt" id="cn">Cancelar</button><button class="btn" id="sv">${edit ? 'Guardar cambios' : 'Publicar producto'}</button></div>
  </div><aside class="pvw"><h5>Así se verá en la tienda</h5><div id="pv"></div></aside></form>`;
  const form = $('#pf'); drawPhotos(); drawSizes(); updatePreview();
  form.oninput = updatePreview;
  form.category.onchange = () => { if (!F.touched) { F.sizes = SZ_DEF[form.category.value].slice(); drawSizes(); } updatePreview(); };
  $('#cn').onclick = () => show('prod');
  $('#fi').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
  const dz = $('#dz');
  ['dragenter', 'dragover'].forEach(n => dz.addEventListener(n, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(n => dz.addEventListener(n, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => addFiles([...e.dataTransfer.files]));
  $('#ph').onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rm) F.imgs.splice(+b.dataset.rm, 1); else if (b.dataset.mk) F.imgs.unshift(F.imgs.splice(+b.dataset.mk, 1)[0]); drawPhotos(); updatePreview(); };
  $('#ch').onclick = e => { const s = e.target.dataset.s; if (!s) return; F.touched = true; F.sizes = F.sizes.includes(s) ? F.sizes.filter(x => x !== s) : [...F.sizes, s]; drawSizes(); };
  const addSize = () => { const v = $('#cz').value.trim(); if (!v) return; F.touched = true; if (!F.sizes.includes(v)) F.sizes.push(v); $('#cz').value = ''; drawSizes(); };
  $('#cza').onclick = addSize; $('#cz').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addSize(); } };
  form.onsubmit = save;
}
function drawSizes() {
  const all = [...PAL, ...F.sizes.filter(s => !PAL.includes(s))];
  $('#ch').innerHTML = all.map(s => `<button type="button" data-s="${esc(s)}" class="${F.sizes.includes(s) ? 'on' : ''}">${esc(s)}</button>`).join('');
}
function drawPhotos() {
  $('#ph').innerHTML = F.imgs.map((u, i) => `<div class="pi ${i ? '' : 'main'}"><img src="${esc(u)}" alt=""><button type="button" class="rm" data-rm="${i}" aria-label="Quitar foto">×</button>${i ? `<button type="button" class="mk" data-mk="${i}" title="Poner como principal">★</button>` : '<em>Principal</em>'}</div>`).join('')
    + (F.up ? '<div class="pi ld">Subiendo…</div>' : '');
}
async function addFiles(files) {
  files = files.filter(f => f.type.startsWith('image/'));
  for (const f of files) {
    if (F.imgs.length + F.up >= 5) { toast('Máximo 5 fotos por producto'); break; }
    F.up++; drawPhotos();
    try { F.imgs.push(await DB.upload(f)); } catch (e) { console.error(e); toast('No se pudo subir ' + f.name + ': ' + (e.message || 'error')); }
    F.up--; drawPhotos(); updatePreview();
  }
}
function updatePreview() {
  const f = Object.fromEntries(new FormData($('#pf'))), price = +f.price || 0, old = +f.old_price || 0, d = discountOf(price, old);
  $('#pv').innerHTML = `<article class="card">${d ? `<span class="badge">-${d}%</span>` : ''}<div class="img">${F.imgs[0] ? `<img src="${esc(F.imgs[0])}" alt="">` : ICON[f.category] || '🏍️'}</div><h4>${esc(f.name || 'Nombre del producto')}</h4><p>${esc(f.subtitle || f.category)}</p><div class="price"><b>${money(price)}</b>${d ? `<s>${money(old)}</s>` : ''}</div></article>`;
  $('#dh').innerHTML = d ? `Descuento calculado: <b>-${d}%</b>` : 'Opcional. Si es mayor que el precio, se muestra tachado con su descuento.';
}
async function save(e) {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
  const price = +f.price, old = f.old_price === '' ? null : +f.old_price, stock = parseInt(f.stock, 10);
  if (!(price > 0)) return toast('Escribe un precio válido');
  if (F.up) return toast('Espera a que terminen de subir las fotos');
  const o = {name: f.name.trim(), category: f.category, subtitle: f.subtitle.trim(), description: f.description.trim(), price,
    old_price: old > price ? old : null, discount: discountOf(price, old), stock: isNaN(stock) ? 0 : Math.max(0, stock),
    sizes: F.sizes.length ? F.sizes : ['Único'], images: F.imgs, image_url: F.imgs[0] || null, active: !!f.active};
  if (F.id) o.id = F.id; else { o.rating = 0; o.reviews = 0; }
  const b = $('#sv'); b.disabled = true; b.textContent = 'Guardando…';
  try { await DB.save(o); toast(F.id ? 'Cambios guardados' : 'Producto publicado'); show('prod'); }
  catch (err) { console.error(err); toast('No se pudo guardar: ' + (err.message || err)); b.disabled = false; b.textContent = F.id ? 'Guardar cambios' : 'Publicar producto'; }
}

/* ---------- Pedidos ---------- */
async function ordersView() {
  $('#view').innerHTML = '<p>Cargando…</p>';
  let o; try { o = await DB.orders(); } catch (e) { return $('#view').innerHTML = `<div class="empty"><h3>No se pudieron cargar los pedidos</h3>${esc(e.message)}</div>`; }
  if (!o.length) return $('#view').innerHTML = '<h2 style="margin-bottom:14px">Pedidos</h2><div class="empty"><h3>Aún no hay pedidos</h3>Cuando un cliente compre, aparecerá aquí.</div>';
  $('#view').innerHTML = '<h2 style="margin-bottom:14px">Pedidos</h2>' + o.map(x => `<div class="ord"><div><h4>${esc(x.name || x.email)}</h4>
   <p>${esc(x.email)}${x.phone ? ' · ' + esc(x.phone) : ''}<br>${esc([x.address, x.city, x.zip].filter(Boolean).join(', '))}</p>
   <p style="margin-top:6px"><small style="font:12px monospace;word-break:break-all;color:#777">${esc(x.id)}</small><br><small style="color:#777">${new Date(x.created_at).toLocaleString('es-MX')}</small></p></div>
   <div><ul>${(x.order_items || []).map(i => `<li>${i.qty}× ${esc(i.name)} <small>(talla ${esc(i.size)})</small> — ${money(i.price * i.qty)}</li>`).join('') || '<li><small>Sin detalle</small></li>'}</ul><p>Pago: ${esc(x.payment || '—')}${x.shipping ? ` · Envío ${money(x.shipping)}` : ' · Envío gratis'}</p></div>
   <div style="min-width:150px"><div class="tt">${money(x.total)}</div><select data-oid="${esc(x.id)}" aria-label="Estado del pedido">${STATUSES.map(s => `<option ${x.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div>`).join('');
}

boot();
