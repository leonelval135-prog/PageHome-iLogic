/* Productos y stock: KPIs, filtros, edición rápida y lector de códigos */
const I = { st: 'all', cat: '', sort: 'name', recv: false, flash: null };
const STEP = { pza: 1, kg: 1, l: 1, g: 100 };
const FL = { all: 'Todos', low: 'Stock bajo', out: 'Agotados', exp: 'Por caducar', nocode: 'Sin código' };
const F = {
  all: () => true,
  low: p => tracked(p) && p.stock > 0 && p.stock <= p.min_stock,
  out: p => tracked(p) && p.stock <= 0,
  exp: p => !!p.expires_at && daysTo(p.expires_at) <= 7,
  nocode: p => tracked(p) && !p.barcode
};
const hasBC = () => S.P.has('stock') && S.ext !== false;
const mrg = p => p.price > 0 && p.cost > 0 ? (p.price - p.cost) / p.price * 100 : null;
const findCode = c => S.products.find(p => (p.barcode && Scan.canon(p.barcode) === Scan.canon(c)) || (p.sku && p.sku.toUpperCase() === c.toUpperCase()));
const visible = id => !$('#' + id).classList.contains('hidden');

async function probe() {   // ¿ya se ejecutó migracion_inventario.sql?
  if (S.ext !== undefined) return;
  S.ext = null;
  const r = await sb.from('products').select('barcode,sku,cost,supplier').limit(1);
  S.ext = !r.error; $('#ext-warn').classList.toggle('hidden', S.ext);
  const b = await sb.from('products').select('brand').limit(1);   // ¿ya se ejecutó migracion_marcas.sql?
  S.brandOk = !b.error; $('#brand-warn').classList.toggle('hidden', S.brandOk); renderStock();
}
const meter = p => { const ref = Math.max(p.min_stock * 3, p.stock, 1), c = p.stock <= 0 ? 'out' : p.stock <= p.min_stock ? 'low' : 'ok'; return `<div class="meter"><i class="${c}" style="width:${Math.min(100, p.stock / ref * 100)}%"></i></div>`; };

function renderStock() {
  probe();
  const P = S.P, q = $('#s-search').value.trim().toLowerCase(), cnt = k => S.products.filter(F[k]).length;
  $('#st-title').textContent = P.vocab.items;
  $('#st-scan').classList.toggle('hidden', !hasBC());
  // KPIs (los que filtran son clicables)
  const T = S.products.filter(tracked), val = T.reduce((a, p) => a + p.price * p.stock, 0), cost = T.reduce((a, p) => a + (p.cost || 0) * p.stock, 0);
  const k = [['', 'Artículos', S.products.length, '']];
  if (P.has('stock')) k.push(['', 'Valor del inventario', money(val), cost ? `Costo ${money(cost)} · utilidad ${money(val - cost)}` : ''], ['low', 'Stock bajo', cnt('low'), ''], ['out', 'Agotados', cnt('out'), '']);
  if (P.has('expiry')) k.push(['exp', 'Por caducar (7 d)', cnt('exp'), '']);
  $('#st-kpis').innerHTML = k.map(([f, a, b, c]) => { const t = f ? 'button' : 'div'; return `<${t} class="kpi ${f ? 'click' : ''} ${f && I.st === f ? 'on' : ''}" ${f ? `data-f="${f}"` : ''}><small>${a}</small><b>${b}</b>${c ? `<em>${c}</em>` : ''}</${t}>`; }).join('');
  // Chips de estado y categoría
  const sts = ['all', ...(P.has('stock') ? ['low', 'out'] : []), ...(P.has('expiry') ? ['exp'] : []), ...(hasBC() ? ['nocode'] : [])];
  if (!sts.includes(I.st)) I.st = 'all';
  $('#st-chips').innerHTML = sts.map(f => `<button class="chip ${I.st === f ? 'on' : ''}" data-f="${f}">${FL[f]} <b>${cnt(f)}</b></button>`).join('')
    + (hasBC() ? `<button class="chip recv ${I.recv ? 'on' : ''}" data-r="1" title="Cada lectura suma +1 al stock">📥 Modo recepción ${I.recv ? 'ON' : ''}</button>` : '');
  const cats = [...new Set(S.products.map(p => p.category).filter(Boolean))].sort();
  $('#st-cats').innerHTML = cats.map(c => `<button class="chip s ${I.cat === c ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
  // Lista
  const so = { name: (a, b) => a.name.localeCompare(b.name), stock: (a, b) => (tracked(b) - tracked(a)) || a.stock - b.stock, price: (a, b) => b.price - a.price, margin: (a, b) => (mrg(b) ?? -1) - (mrg(a) ?? -1) };
  const list = S.products.filter(p => F[I.st](p) && (!I.cat || p.category === I.cat) && (!q || [p.name, p.category, p.brand, p.sku, p.barcode].some(x => String(x || '').toLowerCase().includes(q)))).sort(so[I.sort]);
  $('#s-body').innerHTML = list.map(p => {
    const m = mrg(p), st = tracked(p) ? (p.stock <= 0 ? '<span class="badge zero">Agotado</span>' : p.stock <= p.min_stock ? '<span class="badge">Bajo</span>' : '') : '';
    return `<tr data-id="${p.id}" class="${I.flash === p.id ? 'flash' : ''}">
      <td><b>${esc(p.name)}</b><br><small class="muted">${[p.brand, p.category].filter(Boolean).map(esc).join(' · ')}${p.barcode ? `${p.brand || p.category ? ' · ' : ''}<span class="mono">${esc(p.barcode)}</span>` : ''}</small></td>
      <td data-a="price" title="Doble clic para editar el precio">${money(p.price)} / ${UL[p.unit]}${m != null ? `<br><small class="muted">margen ${m.toFixed(0)}%</small>` : ''}</td>
      <td>${tracked(p) ? `${num(p.stock)} ${UL[p.unit]} ${st}${meter(p)}` : '—'}</td>
      <td>${tracked(p) ? '<button class="mini" data-a="dec">−</button><button class="mini" data-a="inc">+</button>' : ''}<button class="mini" data-a="edit">Editar</button><button class="mini" data-a="dup">Duplicar</button><button class="mini" data-a="del">Borrar</button></td></tr>`;
  }).join('') || `<tr><td colspan="4" class="muted">${S.products.length ? 'Nada coincide con el filtro.' : 'Sin productos todavía. Agrega el primero con “+ Nuevo”.'}</td></tr>`;
  I.flash = null;
}
$('#s-search').oninput = renderStock;
$('#st-sort').onchange = e => { I.sort = e.target.value; renderStock(); };
$('#st-kpis').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { I.st = I.st === b.dataset.f ? 'all' : b.dataset.f; renderStock(); } };
$('#st-chips').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.r) { I.recv = !I.recv; toast(I.recv ? 'Modo recepción: cada lectura suma +1' : 'Modo recepción desactivado'); } else I.st = b.dataset.f;
  renderStock();
};
$('#st-cats').onclick = e => { const b = e.target.closest('button'); if (b) { I.cat = I.cat === b.dataset.c ? '' : b.dataset.c; renderStock(); } };

/* Edición rápida */
async function upd(p, patch, msg) {
  const { error } = await sb.from('products').update(patch).eq('id', p.id);
  if (error) return toast(error.message, true);
  Object.assign(p, patch); I.flash = p.id; renderStock(); if (msg) toast(msg);
}
const bump = (p, d) => { const n = Math.max(0, num(+p.stock + d)); return upd(p, { stock: n }, `${p.name}: ${n} ${UL[p.unit]}`); };
$('#s-body').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  const p = S.products.find(x => x.id === b.closest('tr').dataset.id), a = b.dataset.a;
  if (a === 'edit') openForm(p);
  if (a === 'dup') openForm({ ...p, id: '', name: p.name + ' (copia)', barcode: '' });
  if (a === 'inc' || a === 'dec') bump(p, (a === 'inc' ? 1 : -1) * (STEP[p.unit] || 1));
  if (a === 'del' && confirm(`¿Borrar “${p.name}”?`)) {
    const { error } = await sb.from('products').delete().eq('id', p.id);
    if (error) return toast(error.message, true);
    await loadProducts(); renderStock(); toast('Producto borrado');
  }
};
$('#s-body').ondblclick = e => {
  const td = e.target.closest('td[data-a=price]'); if (!td) return;
  const p = S.products.find(x => x.id === td.parentElement.dataset.id);
  td.innerHTML = `<input class="inl" type="number" step="0.01" min="0" value="${p.price}">`;
  const i = td.firstChild; i.focus(); i.select();
  const done = ok => { i.onblur = null; ok && i.value !== '' && +i.value !== +p.price ? upd(p, { price: +i.value }, 'Precio actualizado') : renderStock(); };
  i.onblur = () => done(true); i.onkeydown = ev => { if (ev.key === 'Enter') done(true); if (ev.key === 'Escape') done(false); };
};

/* Formulario (ventana) */
function formVis() {
  syncForm();
  const srv = $('#f-unit').value === 'srv';
  $$('.bc').forEach(x => x.classList.toggle('hidden', !hasBC() || srv));
  $$('.brand-f').forEach(x => x.classList.toggle('hidden', srv || S.brandOk === false));
  $$('.ext').forEach(x => x.classList.toggle('hidden', S.ext === false || (srv && x.classList.contains('bc'))));
  const pr = +$('#f-price').value, c = +$('#f-cost').value;
  $('#f-margin').textContent = pr > 0 && c > 0 ? `Margen ${((pr - c) / pr * 100).toFixed(0)}% · ganas ${money(pr - c)} por ${UL[$('#f-unit').value]}` : '';
}
function openForm(p = {}) {
  resetForm();
  const set = (k, v) => $('#f-' + k).value = v ?? '';
  $('#f-id').value = p.id || '';
  set('name', p.name); set('cat', p.category); set('brand', p.brand); set('barcode', p.barcode); set('sku', p.sku); set('price', p.price); set('cost', p.cost || ''); set('supplier', p.supplier); set('exp', p.expires_at);
  if (p.unit) $('#f-unit').value = p.unit;
  set('stock', p.stock ?? 0); set('min', p.min_stock ?? 0);
  $('#f-cancel').classList.remove('hidden'); formVis();
  $('#m-prod').classList.remove('hidden'); $(p.barcode && !p.name ? '#f-name' : '#f-name').focus();
}
const closeForm = () => $('#m-prod').classList.add('hidden');
$('#f-unit').onchange = formVis; $('#f-price').oninput = formVis; $('#f-cost').oninput = formVis;
$('#f-cancel').onclick = closeForm;
$('#st-new').onclick = () => openForm();
$('#f-gen').onclick = () => { let c; do c = Scan.gen(); while (findCode(c)); $('#f-barcode').value = c; toast('Código interno generado'); };
$('#f-scan').onclick = () => openCam('Escanear código del producto', onCode, false);
$('#pf').onsubmit = async e => {
  e.preventDefault();
  const unit = $('#f-unit').value, srv = unit === 'srv', bc = $('#f-barcode').value.trim() || null, id = $('#f-id').value;
  const dup = bc && S.products.find(x => x.id !== id && x.barcode && Scan.canon(x.barcode) === Scan.canon(bc));
  if (dup) return toast(`Ese código ya es de “${dup.name}”`, true);
  const row = {
    business_id: S.biz.id, name: $('#f-name').value.trim(), category: $('#f-cat').value.trim() || null,
    unit, kind: srv ? 'servicio' : 'producto', price: +$('#f-price').value,
    stock: srv ? 0 : +$('#f-stock').value, min_stock: srv ? 0 : +$('#f-min').value,
    expires_at: !srv && S.P.has('expiry') ? ($('#f-exp').value || null) : null
  };
  if (S.brandOk !== false) row.brand = srv ? null : ($('#f-brand').value.trim() || null);
  if (S.ext !== false) Object.assign(row, { barcode: srv ? null : bc, sku: $('#f-sku').value.trim() || null, cost: +$('#f-cost').value || 0, supplier: $('#f-supplier').value.trim() || null });
  const { error } = id ? await sb.from('products').update(row).eq('id', id) : await sb.from('products').insert(row);
  if (error) return toast(error.message, true);
  closeForm(); await loadProducts(); I.flash = id || (S.products.find(x => x.name === row.name) || {}).id; renderStock(); toast('Guardado ✓');
};

/* Lector: cámara + lector USB/Bluetooth, mismo manejador */
let CH = null, CK = false, CAM = null;
async function openCam(title, handler, keep) {
  CH = handler; CK = keep; $('#cam-title').textContent = title; $('#cam-manual').value = ''; $('#cam-last').textContent = '';
  $('#m-cam').classList.remove('hidden');
  CAM = await Scan.cam($('#cam-host'), c => { CH(c); if (CK) $('#cam-last').textContent = 'Último: ' + c; else closeCam(); });
}
async function closeCam() { $('#m-cam').classList.add('hidden'); const c = CAM; CAM = null; if (c) await c.stop(); }
$('#cam-x').onclick = closeCam;
$('#cam-ok').onclick = () => { const c = $('#cam-manual').value.trim(); if (!c) return; $('#cam-manual').value = ''; CH(c); if (CK) $('#cam-last').textContent = 'Último: ' + c; else closeCam(); };
$('#cam-manual').onkeydown = e => { if (e.key === 'Enter') $('#cam-ok').click(); };
$('#st-scan').onclick = () => openCam('Escanear productos', onCode, true);
$('#p-scan').onclick = () => openCam('Escanear para vender', onCode, true);

function onCode(code) {
  code = String(code).trim(); if (!code) return;
  const p = findCode(code);
  if (visible('m-prod')) {   // formulario abierto: el código se captura en el campo
    const clash = p && p.id !== $('#f-id').value; $('#f-barcode').value = code;
    return toast(clash ? `Ojo: ya existe en “${p.name}”` : 'Código capturado ✓', !!clash);
  }
  if (visible('v-pos')) {    // punto de venta: escanear = agregar al carrito
    if (!p) return toast('Código no registrado: ' + code, true);
    if (tracked(p) && p.stock <= 0) return toast('Sin existencia', true);
    return ['kg', 'g', 'l'].includes(p.unit) ? askWeight(p) : (addToCart(p, 1), toast(p.name + ' agregado'));
  }
  if (visible('v-stock')) {
    if (!p) { toast('Código nuevo: completa los datos'); return openForm({ barcode: code }); }
    if (I.recv) return bump(p, 1);
    openForm(p);
  }
}
Scan.listen(onCode);
const enterCode = e => { const c = e.target.value.trim(); if (e.key === 'Enter' && c && findCode(c)) { e.target.value = ''; onCode(c); e.target.dispatchEvent(new Event('input')); } };
$('#s-search').onkeydown = enterCode; $('#p-search').onkeydown = enterCode;
const _rp = renderPos; renderPos = () => { $('#p-scan').classList.toggle('hidden', !hasBC()); _rp(); };
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (visible('m-cam')) closeCam(); else closeForm(); }
  else if (e.key === '/' && visible('v-stock') && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && !visible('m-prod')) { e.preventDefault(); $('#s-search').focus(); }
});

/* Listas desplegables con opción de escribir (categoría y marca) */
function combo(id, getItems) {
  const w = $('#' + id), inp = w.querySelector('input'), ul = w.querySelector('.cb-list'), btn = w.querySelector('.cb-btn');
  let all = true, act = -1;
  const items = () => [...ul.querySelectorAll('li[data-v]')];
  const mark = i => { const l = items(); act = l.length ? (i + l.length) % l.length : -1; l.forEach((x, k) => x.classList.toggle('act', k === act)); if (l[act]) l[act].scrollIntoView({ block: 'nearest' }); };
  const draw = () => {
    const q = all ? '' : inp.value.trim().toLowerCase(), cur = inp.value.trim().toLowerCase();
    const list = getItems().filter(x => !q || x.toLowerCase().includes(q));
    ul.innerHTML = list.map(x => `<li role="option" data-v="${esc(x)}" class="${x.toLowerCase() === cur ? 'sel' : ''}">${esc(x)}</li>`).join('')
      || '<li class="cb-empty">Sin coincidencias: se guardará lo que escribas</li>';
    act = -1;
  };
  const open = () => { draw(); ul.classList.remove('hidden'); };
  const close = () => ul.classList.add('hidden');
  const pick = v => { inp.value = v; close(); inp.dispatchEvent(new Event('input')); };
  btn.onmousedown = e => e.preventDefault();
  btn.onclick = () => { if (ul.classList.contains('hidden')) { all = true; inp.focus(); open(); } else close(); };
  inp.onfocus = () => { all = true; open(); };
  inp.oninput = () => { all = false; open(); };
  inp.onblur = close;
  ul.onmousedown = e => { const li = e.target.closest('li[data-v]'); if (li) { e.preventDefault(); pick(li.dataset.v); } };
  inp.onkeydown = e => {
    const openNow = !ul.classList.contains('hidden');
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!openNow) { all = true; open(); } mark(act + 1); }
    else if (e.key === 'ArrowUp' && openNow) { e.preventDefault(); mark(act - 1); }
    else if (e.key === 'Enter' && openNow && act >= 0) { e.preventDefault(); pick(items()[act].dataset.v); }
    else if (e.key === 'Escape' && openNow) { e.stopPropagation(); close(); }
  };
}
const uniq = a => [...new Set(a.map(x => String(x).trim()).filter(Boolean))];
const catItems = () => {
  const mine = S.products.map(p => p.category), base = CATS[key()] || CATS[S.biz.rubro] || CATS.general;
  return uniq([...base, ...mine]).sort((a, b) => a.localeCompare(b, 'es'));
};
const brandItems = () => {
  const mine = uniq(S.products.map(p => p.brand)).sort((a, b) => a.localeCompare(b, 'es'));
  const base = BRANDS[key()] || BRANDS[S.biz.rubro] || BRANDS.general;
  return uniq([...mine, ...base.filter(x => !mine.some(m => m.toLowerCase() === x.toLowerCase()))]);
};
combo('cb-cat', catItems);
combo('cb-brand', brandItems);
