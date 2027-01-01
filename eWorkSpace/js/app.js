const sb = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const S = { biz: null, products: [], cart: [], sales: [], pending: null, charts: {}, authMode: 'in', rubro: null, sub: null };
const money = n => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n || 0);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const UL = { pza: 'pza', kg: 'kg', g: 'g', l: 'L', srv: 'servicio' };
const num = v => Math.round((+v + Number.EPSILON) * 1000) / 1000;

function toast(msg, err) {
  const t = $('#toast'); t.textContent = msg; t.className = 'show' + (err ? ' err' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 2800);
}
function show(id) { ['auth', 'onboard', 'app'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id)); }
const isService = () => !S.P.has('stock');
const UN = { pza: 'Pieza', kg: 'Kilo', g: 'Gramo', l: 'Litro', srv: 'Servicio' };
const key = () => S.biz.subrubro || S.biz.rubro;

/* ---------- AUTH ---------- */
$$('[data-auth]').forEach(b => b.onclick = () => {
  S.authMode = b.dataset.auth;
  $$('[data-auth]').forEach(x => x.classList.toggle('on', x === b));
  $('#a-go').textContent = S.authMode === 'in' ? 'Entrar' : 'Crear cuenta';
  $('#a-signup').classList.toggle('hidden', S.authMode === 'in');
  $('#a-pass').autocomplete = S.authMode === 'in' ? 'current-password' : 'new-password';
  $('#a-msg').textContent = '';
});

/* Foto de perfil: se reduce a 256px JPEG antes de subirla */
let photoBlob = null;
const PH_DEFAULT = $('#a-prev').src;
function resizeImage(file, max = 256) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? res(b) : rej(new Error('No se pudo procesar la imagen')), 'image/jpeg', 0.85);
    };
    img.onerror = () => rej(new Error('El archivo no es una imagen válida'));
    img.src = url;
  });
}
const blobToDataURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
const dataURLToBlob = async d => (await fetch(d)).blob();
$('#a-photo').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    photoBlob = await resizeImage(f);
    $('#a-prev').src = URL.createObjectURL(photoBlob);
    $('#a-photo-x').classList.remove('hidden');
  } catch (err) { photoBlob = null; $('#a-msg').textContent = err.message; }
};
$('#a-photo-x').onclick = () => {
  photoBlob = null; $('#a-photo').value = ''; $('#a-prev').src = PH_DEFAULT; $('#a-photo-x').classList.add('hidden');
};

async function uploadAvatar(uid, blob) {
  const path = uid + '/avatar.jpg';
  const { error } = await sb.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
  if (error) throw error;
  const url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl + '?v=' + Date.now();
  const { error: e2 } = await sb.auth.updateUser({ data: { avatar_url: url } });
  if (e2) throw e2;
  return url;
}

$('#a-go').onclick = async () => {
  const email = $('#a-email').value.trim(), password = $('#a-pass').value;
  const full_name = $('#a-name').value.trim().replace(/\s+/g, ' ');
  if (S.authMode === 'up' && full_name.split(' ').filter(Boolean).length < 2)
    return ($('#a-msg').textContent = 'Escribe tu nombre completo (nombre y apellido).');
  if (!email || password.length < 6) return ($('#a-msg').textContent = 'Escribe tu correo y una contraseña de al menos 6 caracteres.');
  $('#a-msg').textContent = '';
  $('#a-go').disabled = true;
  try {
    if (S.authMode === 'up' && photoBlob) {
      // Se guarda localmente por si hay que confirmar el correo; se sube en el primer inicio de sesión
      try { localStorage.setItem('eworkspace_pending_avatar', JSON.stringify({ email, img: await blobToDataURL(photoBlob) })); } catch (_) {}
    }
    const { data, error } = S.authMode === 'in'
      ? await sb.auth.signInWithPassword({ email, password })
      : await sb.auth.signUp({ email, password, options: { data: { full_name } } });
    if (error) return ($('#a-msg').textContent = error.message);
    if (S.authMode === 'up' && !data.session) $('#a-msg').textContent = 'Cuenta creada. Revisa tu correo para confirmarla y luego entra.';
  } finally { $('#a-go').disabled = false; }
};
$('#logout').onclick = () => sb.auth.signOut();
sb.auth.onAuthStateChange((_e, session) => { session ? boot() : show('auth'); });

async function loadProfile() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  let meta = user.user_metadata || {};
  try {
    const p = JSON.parse(localStorage.getItem('eworkspace_pending_avatar') || 'null');
    if (p && p.email === user.email) {
      try { meta = { ...meta, avatar_url: await uploadAvatar(user.id, await dataURLToBlob(p.img)) }; localStorage.removeItem('eworkspace_pending_avatar'); }
      catch (e) { toast('No se pudo subir tu foto: ' + e.message, true); }
    }
  } catch (_) {}
  $('#me-name').textContent = meta.full_name || user.email;
  const im = $('#me-img');
  im.classList.toggle('hidden', !meta.avatar_url);
  if (meta.avatar_url) im.src = meta.avatar_url;
}

async function boot(opts = {}) {
  loadProfile();
  const { data, error } = await sb.from('businesses').select('*').limit(1);
  if (error) return toast('Error de base de datos: ' + error.message, true);
  if (!data.length) { renderOnboard(); return show('onboard'); }
  S.biz = data[0]; S.P = resolveProfile(S.biz.rubro, S.biz.subrubro); applyProfile();
  $('#biz-name').textContent = S.biz.name;
  const r = RUBROS[S.biz.rubro];
  $('#biz-rubro').textContent = r.label + (S.biz.subrubro ? ' · ' + r.subs[S.biz.subrubro] : '');
  $('#st-title').textContent = S.P.vocab.items;
  $('#preset').classList.toggle('hidden', !PRESETS[key()] && !PRESETS[S.biz.rubro]);
  $('#preset').textContent = isService() ? 'Cargar servicios típicos' : 'Cargar productos típicos';
  resetForm();
  show('app'); await loadProducts(); go('dash');
  if (!opts.skipSub) await checkSubscription();
}

/* Si la suscripción no está activa (o ya venció), el cartel aparece en cada inicio de sesión y no se puede cerrar */
async function checkSubscription() {
  const m = $('#m-sub');
  const { data: activa, error } = await sb.rpc('suscripcion_activa');
  if (error) return toast('No se pudo verificar tu suscripción: ' + error.message, true);
  if (activa) return m.classList.add('hidden');
  if (m.classList.contains('hidden')) await showSubscription();
}

/* ---------- PERFIL DEL RUBRO ---------- */
function applyProfile() {
  const P = S.P, V = P.vocab;
  $('#nav').innerHTML = P.modules.map(m => `<button data-v="${m.id}">${m.label(V)}</button>`).join('');
  $('#f-unit').innerHTML = P.units.map(u => `<option value="${u}">${UN[u]}</option>`).join('');
  $('#f-save').textContent = V.add;
  $('#card-low').classList.toggle('hidden', !P.has('stock'));
  $('#c-ref-w').classList.toggle('hidden', !V.ref); $('#c-ref-l').textContent = V.ref || '';
  $('#c-tip-w').classList.toggle('hidden', !P.has('tip'));
  $('#c-note').textContent = 'Generar nota';
}
function syncForm() {
  const srv = $('#f-unit').value === 'srv';
  $$('.stk').forEach(x => x.classList.toggle('hidden', srv || !S.P.has('stock')));
  $$('.exp').forEach(x => x.classList.toggle('hidden', srv || !S.P.has('expiry')));
}
$('#f-unit').onchange = syncForm;

/* ---------- ANIMACIÓN: CREANDO ESTANCIA ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function creating(rubro, sub) {
  const P = resolveProfile(rubro, sub), r = RUBROS[rubro];
  const steps = [
    `Preparando tu ${r.label.toLowerCase()}`,
    `Activando ${P.modules.length} apartados a tu medida`,
    P.has('expiry') ? 'Configurando control de caducidades' : P.has('stock') ? 'Configurando tu inventario' : 'Armando tu catálogo de servicios',
    P.has('tip') ? 'Habilitando propinas en tus cobros' : P.has('weight') ? 'Habilitando venta por peso' : 'Afinando tu punto de venta',
    'Últimos detalles…'
  ];
  const box = $('#creating'), list = $('#cr-list'); list.innerHTML = '';
  box.classList.remove('out', 'hidden'); $('#cr-fill').style.width = '0%';
  for (let i = 0; i < steps.length; i++) {
    $('#cr-step').textContent = steps[i];
    list.insertAdjacentHTML('beforeend', `<li style="animation-delay:.05s">${steps[i]}</li>`);
    $('#cr-fill').style.width = Math.round((i + 1) / steps.length * 100) + '%';
    await sleep(720);
    list.lastElementChild.classList.add('done');
  }
  $('#cr-step').textContent = '¡Tu estancia está lista!';
  await sleep(650);
  box.classList.add('out'); await sleep(450); box.classList.add('hidden');
}

/* ---------- ONBOARDING ---------- */
function renderOnboard() {
  $('#o-rubros').innerHTML = Object.entries(RUBROS).map(([k, r]) => `<button data-r="${k}"><span>${r.icon}</span>${r.label}</button>`).join('');
  $$('#o-rubros button').forEach(b => b.onclick = () => {
    S.rubro = b.dataset.r; S.sub = null;
    $$('#o-rubros button').forEach(x => x.classList.toggle('on', x === b));
    const subs = RUBROS[S.rubro].subs;
    $('#o-subwrap').classList.toggle('hidden', !subs);
    if (subs) {
      $('#o-subs').innerHTML = Object.entries(subs).map(([k, v]) => `<button data-s="${k}">${v}</button>`).join('');
      $$('#o-subs button').forEach(sbn => sbn.onclick = () => {
        S.sub = sbn.dataset.s; $$('#o-subs button').forEach(x => x.classList.toggle('on', x === sbn));
      });
    }
  });
}
$('#o-save').onclick = async () => {
  const name = $('#o-name').value.trim();
  if (!name) return toast('Escribe el nombre de tu negocio', true);
  if (!S.rubro) return toast('Elige tu rubro', true);
  if (RUBROS[S.rubro].subs && !S.sub) return toast('Elige qué tipo de tienda eres', true);
  const { error } = await sb.from('businesses').insert({ name, rubro: S.rubro, subrubro: S.sub });
  if (error) return toast(error.message, true);
  const folioP = getFolio();                       // se genera/registra mientras corre la animación
  await Promise.all([creating(S.rubro, S.sub), boot({ skipSub: true })]);
  await showSubscription(folioP);
};

/* ---------- SUSCRIPCIÓN MENSUAL (folio único en Supabase) ---------- */
async function getFolio() {
  const { data, error } = await sb.rpc('get_or_create_folio');
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || !row.folio) throw new Error('No se pudo generar el folio');
  return row;
}
async function showSubscription(folioP) {
  const m = $('#m-sub'), pay = $('#sub-pay'), err = $('#sub-err');
  $('#sub-price').textContent = money(CONFIG.SUB_PRICE);
  const old = $('#sub-old'); old.textContent = money(CONFIG.SUB_OLD_PRICE || 0); old.classList.toggle('hidden', !CONFIG.SUB_OLD_PRICE);
  $('#sub-wa').href = 'https://wa.me/' + CONFIG.WHATSAPP;
  $('#sub-folio').textContent = 'Generando…'; pay.disabled = true; err.classList.add('hidden');
  m.classList.remove('hidden');
  let folio = null;
  try { folio = (await (folioP || getFolio())).folio; }
  catch (e) {
    err.textContent = 'No se pudo generar tu folio (' + e.message + '). Revisa que hayas ejecutado supabase/migracion_suscripcion.sql.';
    err.classList.remove('hidden'); $('#sub-folio').textContent = '—';
  }
  if (folio) {
    $('#sub-folio').textContent = folio;
    $('#side-folio').textContent = 'Folio: ' + folio; $('#side-folio').classList.remove('hidden');
    $('#sub-wa').href = 'https://wa.me/' + CONFIG.WHATSAPP + '?text=' + encodeURIComponent('Hola, adjunto mi comprobante de pago de eWorkSpace. Mi folio es ' + folio);
    pay.disabled = false;
  }
  $('#sub-copy').onclick = async () => { if (!folio) return; try { await navigator.clipboard.writeText(folio); toast('Folio copiado'); } catch (_) { toast(folio); } };
  pay.onclick = () => {
    if (!CONFIG.STRIPE_LINK) return toast('Falta configurar el link de Stripe en js/config.js', true);
    const u = new URL(CONFIG.STRIPE_LINK);
    u.searchParams.set('client_reference_id', folio.replace(/[^A-Za-z0-9_-]/g, ''));   // el folio queda visible en el pago de Stripe
    window.location.href = u.toString();
  };
}

/* ---------- NAV ---------- */
function go(v) {
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $$('.view').forEach(x => x.classList.toggle('hidden', x.id !== 'v-' + v));
  ({ dash: renderDash, pos: renderPos, stock: renderStock, expiry: renderExpiry, stats: renderStats, cut: renderCut, hist: renderHist })[v]();
}
$('#nav').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); };

/* ---------- DATOS ---------- */
async function loadProducts() {
  const { data, error } = await sb.from('products').select('*').eq('business_id', S.biz.id).order('name');
  if (error) return toast(error.message, true);
  S.products = data;
}
async function loadSales(days) {
  const since = new Date(); since.setDate(since.getDate() - (days - 1)); since.setHours(0, 0, 0, 0);
  const { data, error } = await sb.from('sales').select('*, sale_items(*)').eq('business_id', S.biz.id)
    .gte('created_at', since.toISOString()).order('created_at', { ascending: false });
  if (error) { toast(error.message, true); return []; }
  return data;
}
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const tracked = p => p.kind === 'producto';
const daysTo = d => Math.ceil((new Date(d + 'T00:00:00') - new Date().setHours(0, 0, 0, 0)) / 864e5);

/* ---------- RESUMEN ---------- */
async function renderDash() {
  const sales = await loadSales(30);
  const today = sales.filter(s => sameDay(s.created_at, new Date()));
  const tot = today.reduce((a, s) => a + +s.total, 0);
  const low = S.products.filter(p => tracked(p) && p.stock <= p.min_stock);
  const P = S.P, tips = today.reduce((x, s) => x + +(s.tip || 0), 0), soon = S.products.filter(p => p.expires_at && daysTo(p.expires_at) <= 7).length;
  $('#kpis').innerHTML = [
    ['Ventas de hoy', money(tot)], ['Tickets', today.length], ['Ticket promedio', money(today.length ? tot / today.length : 0)],
    P.has('stock') ? ['Valor del inventario', money(S.products.filter(tracked).reduce((x, p) => x + p.price * p.stock, 0))] : ['Servicios', S.products.length],
    ...(P.has('tip') ? [['Propinas de hoy', money(tips)]] : []), ...(P.has('expiry') ? [['Vencidos o por vencer (7 d)', soon]] : [])
  ].map(([a, b]) => `<div class="kpi"><small>${a}</small><b>${b}</b></div>`).join('');
  $('#low').innerHTML = low.length ? low.map(p => `<li><span>${esc(p.name)}</span><span class="badge ${p.stock <= 0 ? 'zero' : ''}">${num(p.stock)} ${UL[p.unit]}</span></li>`).join('')
    : '<li class="muted">Todo en orden con tu stock.</li>';
  $('#recent').innerHTML = sales.slice(0, 6).map(s => `<li><span>${new Date(s.created_at).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })}</span><b>${money(s.total)}</b></li>`).join('')
    || '<li class="muted">Aún no hay ventas. Ve a “Vender”.</li>';
}

/* ---------- CADUCIDADES ---------- */
function renderExpiry() {
  const list = S.products.filter(p => p.expires_at).sort((x, y) => x.expires_at.localeCompare(y.expires_at));
  $('#x-body').innerHTML = list.map(p => {
    const d = daysTo(p.expires_at);
    const st = d < 0 ? '<span class="badge zero">Vencido</span>' : d <= 7 ? `<span class="badge">En ${d} d</span>` : `<span class="muted">En ${d} d</span>`;
    return `<tr><td><b>${esc(p.name)}</b></td><td>${new Date(p.expires_at + 'T00:00:00').toLocaleDateString('es-MX', { dateStyle: 'medium' })}</td><td>${num(p.stock)} ${UL[p.unit]}</td><td>${st}</td></tr>`;
  }).join('') || '<tr><td colspan="4" class="muted">Ningún producto tiene fecha de caducidad. Agrégala al editar un producto.</td></tr>';
}

/* ---------- PRODUCTOS Y STOCK ---------- */
function renderStock() {
  const q = $('#s-search').value.toLowerCase();
  $('#s-body').innerHTML = S.products.filter(p => p.name.toLowerCase().includes(q)).map(p => `
    <tr><td><b>${esc(p.name)}</b><br><small class="muted">${esc(p.category || '')}</small></td>
    <td>${money(p.price)} / ${UL[p.unit]}</td>
    <td>${tracked(p) ? `${num(p.stock)} ${UL[p.unit]} ${p.stock <= 0 ? '<span class="badge zero">Agotado</span>' : p.stock <= p.min_stock ? '<span class="badge">Bajo</span>' : ''}` : '—'}</td>
    <td>${tracked(p) ? `<button class="mini" data-a="add" data-id="${p.id}">+ Entrada</button>` : ''}<button class="mini" data-a="edit" data-id="${p.id}">Editar</button><button class="mini" data-a="del" data-id="${p.id}">Borrar</button></td></tr>`).join('')
    || '<tr><td colspan="4" class="muted">Sin productos todavía. Agrega el primero arriba.</td></tr>';
}
$('#s-search').oninput = renderStock;
$('#s-body').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  const p = S.products.find(x => x.id === b.dataset.id);
  if (b.dataset.a === 'edit') {
    $('#f-id').value = p.id; $('#f-name').value = p.name; $('#f-cat').value = p.category || '';
    $('#f-unit').value = p.unit; syncForm(); $('#f-exp').value = p.expires_at || ''; $('#f-price').value = p.price; $('#f-stock').value = p.stock; $('#f-min').value = p.min_stock;
    $('#f-cancel').classList.remove('hidden'); $('#f-name').focus(); scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (b.dataset.a === 'del' && confirm(`¿Borrar “${p.name}”?`)) {
    const { error } = await sb.from('products').delete().eq('id', p.id);
    if (error) return toast(error.message, true);
    await loadProducts(); renderStock(); toast('Producto borrado');
  }
  if (b.dataset.a === 'add') {
    const n = parseFloat(prompt(`¿Cuántos ${UL[p.unit]} de “${p.name}” entraron?`));
    if (!n || n <= 0) return;
    const { error } = await sb.from('products').update({ stock: num(+p.stock + n) }).eq('id', p.id);
    if (error) return toast(error.message, true);
    await loadProducts(); renderStock(); toast('Stock actualizado');
  }
};
function resetForm() { $('#pf').reset(); $('#f-id').value = ''; $('#f-cancel').classList.add('hidden'); $('#f-unit').value = S.P.units[0]; syncForm(); }
$('#f-cancel').onclick = resetForm;
$('#pf').onsubmit = async e => {
  e.preventDefault();
  const unit = $('#f-unit').value;
  const row = {
    business_id: S.biz.id, name: $('#f-name').value.trim(), category: $('#f-cat').value.trim() || null,
    unit, kind: unit === 'srv' ? 'servicio' : 'producto', price: +$('#f-price').value,
    stock: unit === 'srv' ? 0 : +$('#f-stock').value, min_stock: unit === 'srv' ? 0 : +$('#f-min').value,
    expires_at: unit !== 'srv' && S.P.has('expiry') ? ($('#f-exp').value || null) : null
  };
  const id = $('#f-id').value;
  const { error } = id ? await sb.from('products').update(row).eq('id', id) : await sb.from('products').insert(row);
  if (error) return toast(error.message, true);
  resetForm(); await loadProducts(); renderStock(); toast('Producto guardado');
};
$('#preset').onclick = async () => {
  const list = (PRESETS[key()] || PRESETS[S.biz.rubro] || []).filter(x => S.P.units.includes(x[1]));
  const have = new Set(S.products.map(p => p.name.toLowerCase()));
  const rows = list.filter(x => !have.has(x[0].toLowerCase())).map(([name, unit, price]) => ({
    business_id: S.biz.id, name, unit, price, kind: unit === 'srv' ? 'servicio' : 'producto', stock: unit === 'srv' ? 0 : 20, min_stock: unit === 'srv' ? 0 : 5
  }));
  if (!rows.length) return toast('Ya tienes todos los típicos');
  const { error } = await sb.from('products').insert(rows);
  if (error) return toast(error.message, true);
  await loadProducts(); renderStock(); toast(`${rows.length} agregados. Ajusta precios y existencia.`);
};

/* ---------- PUNTO DE VENTA ---------- */
function renderPos() {
  const q = $('#p-search').value.toLowerCase();
  $('#p-grid').innerHTML = S.products.filter(p => p.name.toLowerCase().includes(q)).map((p, i) => {
    const out = tracked(p) && p.stock <= 0;
    return `<button class="pcard ${out ? 'out' : ''}" style="--i:${i}" data-id="${p.id}"><b>${esc(p.name)}</b><span>${money(p.price)} / ${UL[p.unit]}</span><span>${tracked(p) ? num(p.stock) + ' disp.' : 'Servicio'}</span></button>`;
  }).join('') || '<p class="muted">Agrega productos en “Productos y stock”.</p>';
  renderCart();
}
$('#p-search').oninput = renderPos;
$('#p-grid').onclick = e => {
  const b = e.target.closest('.pcard'); if (!b) return;
  const p = S.products.find(x => x.id === b.dataset.id);
  if (tracked(p) && p.stock <= 0) return toast('Sin existencia', true);
  if (['kg', 'g', 'l'].includes(p.unit)) return askWeight(p);
  addToCart(p, 1);
};
function addToCart(p, qty) {
  const line = S.cart.find(l => l.p.id === p.id);
  const next = num((line ? line.qty : 0) + qty);
  if (tracked(p) && next > p.stock) return toast(`Solo hay ${num(p.stock)} ${UL[p.unit]}`, true);
  line ? line.qty = next : S.cart.push({ p, qty });
  renderCart();
}
function renderCart() {
  $('#cart').innerHTML = S.cart.map((l, i) => `<li><span>${esc(l.p.name)}<br><small class="muted">${l.qty} ${UL[l.p.unit]} × ${money(l.p.price)}</small></span><span><b>${money(l.qty * l.p.price)}</b> <button data-i="${i}" aria-label="Quitar">✕</button></span></li>`).join('')
    || '<li class="muted">Elige productos para empezar.</li>';
  $('#c-total').textContent = money(S.cart.reduce((a, l) => a + l.qty * l.p.price, 0));
}
$('#cart').onclick = e => { const b = e.target.closest('button'); if (b) { S.cart.splice(+b.dataset.i, 1); renderCart(); } };
$('#c-clear').onclick = () => { S.cart = []; renderCart(); };

/* Venta por peso: cantidad -> precio, o dinero -> cantidad */
let W = null;
function askWeight(p) {
  W = p; $('#w-title').textContent = p.name;
  $('#w-price').textContent = `${money(p.price)} por ${UL[p.unit]}`;
  $('#w-qty').value = ''; $('#w-money').value = ''; $('#w-calc').textContent = '';
  $('#m-weight').classList.remove('hidden'); $('#w-qty').focus();
}
$('#w-qty').oninput = () => {
  const q = +$('#w-qty').value; $('#w-money').value = q ? (q * W.price).toFixed(2) : '';
  $('#w-calc').textContent = q ? `${q} ${UL[W.unit]} = ${money(q * W.price)}` : '';
};
$('#w-money').oninput = () => {
  const m = +$('#w-money').value, q = m ? num(m / W.price) : 0; $('#w-qty').value = q || '';
  $('#w-calc').textContent = q ? `${money(m)} = ${q} ${UL[W.unit]}` : '';
};
$('#w-ok').onclick = () => {
  const q = +$('#w-qty').value; if (!q || q <= 0) return toast('Escribe una cantidad', true);
  addToCart(W, q); $('#m-weight').classList.add('hidden');
};
$('#w-no').onclick = () => $('#m-weight').classList.add('hidden');

/* ---------- NOTA ANIMADA ---------- */
$('#c-note').onclick = () => {
  if (!S.cart.length) return toast('La venta está vacía', true);
  const sub = S.cart.reduce((a, l) => a + l.qty * l.p.price, 0);
  const tip = S.P.has('tip') ? Math.max(0, +$('#c-tip').value || 0) : 0, total = sub + tip;
  const ref = S.P.vocab.ref ? $('#c-ref').value.trim() || null : null;
  S.pending = { lines: S.cart.map(l => ({ ...l })), total, payment: $('#c-pay').value, tip, ref };
  $('#t-biz').textContent = S.biz.name;
  $('#t-date').textContent = new Date().toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' });
  $('#t-total').textContent = money(total); $('#t-pay').textContent = 'Pago: ' + S.pending.payment;
  $('#t-items').innerHTML = S.pending.lines.map((l, i) => `<div class="trow" style="animation-delay:${.7 + i * .18}s"><span>${esc(l.p.name)}<small>${l.qty} ${UL[l.p.unit]} × ${money(l.p.price)}</small></span><span>${money(l.qty * l.p.price)}</span></div>`).join('');
  $('#t-extra').innerHTML = (ref ? `<div class="trow" style="opacity:1;animation:none"><span>${esc(S.P.vocab.ref)}: ${esc(ref)}</span></div>` : '') + (tip ? `<div class="trow" style="opacity:1;animation:none"><span>Propina</span><span>${money(tip)}</span></div>` : '');
  $('#ticket').classList.remove('stamp');
  $('#m-note').classList.remove('hidden');
};
$('#t-no').onclick = () => $('#m-note').classList.add('hidden');
$('#t-ok').onclick = async () => {
  const { lines, total, payment, tip, ref } = S.pending;
  $('#t-ok').disabled = true;
  const { data: sale, error } = await sb.from('sales').insert({ business_id: S.biz.id, total, payment, tip, ref }).select().single();
  if (error) { $('#t-ok').disabled = false; return toast(error.message, true); }
  const items = lines.map(l => ({ sale_id: sale.id, product_id: l.p.id, name: l.p.name, unit: l.p.unit, qty: l.qty, price: l.p.price, subtotal: num(l.qty * l.p.price) }));
  const r1 = await sb.from('sale_items').insert(items);
  if (r1.error) { $('#t-ok').disabled = false; return toast(r1.error.message, true); }
  for (const l of lines.filter(l => tracked(l.p))) {
    await sb.from('products').update({ stock: Math.max(0, num(l.p.stock - l.qty)) }).eq('id', l.p.id);
  }
  $('#ticket').classList.add('stamp');
  setTimeout(async () => {
    $('#m-note').classList.add('hidden'); $('#t-ok').disabled = false;
    S.cart = []; S.pending = null; $('#c-ref').value = ''; $('#c-tip').value = 0; await loadProducts(); renderPos(); toast('Venta registrada ✓');
  }, 550);
};

/* ---------- ANALÍTICAS ---------- */
async function renderStats() {
  const days = +$('#range').value, sales = await loadSales(days);
  const labels = [], totals = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i); labels.push(d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }));
    totals.push(sales.filter(s => sameDay(s.created_at, d)).reduce((a, s) => a + +s.total, 0));
  }
  const sum = totals.reduce((a, b) => a + b, 0);
  $('#s-kpis').innerHTML = [['Ventas del periodo', money(sum)], ['Tickets', sales.length], ['Ticket promedio', money(sales.length ? sum / sales.length : 0)], ['Promedio diario', money(sum / days)]]
    .map(([a, b]) => `<div class="kpi"><small>${a}</small><b>${b}</b></div>`).join('');
  const top = {}, pay = {}, hours = Array(24).fill(0);
  sales.forEach(s => {
    pay[s.payment] = (pay[s.payment] || 0) + +s.total; hours[new Date(s.created_at).getHours()] += +s.total;
    s.sale_items.forEach(i => top[i.name] = (top[i.name] || 0) + +i.subtotal);
  });
  const t = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 7);
  const draw = (id, cfg) => { S.charts[id]?.destroy(); S.charts[id] = new Chart($('#' + id), cfg); };
  const C = ['#2b59ff', '#14866d', '#e07a00', '#c62f3a', '#7a4dff', '#00a3c4', '#8a94a8'];
  draw('ch-days', { type: 'line', data: { labels, datasets: [{ label: 'Ventas', data: totals, borderColor: C[0], backgroundColor: 'rgba(43,89,255,.12)', fill: true, tension: .3 }] }, options: { plugins: { legend: { display: false } } } });
  draw('ch-top', { type: 'bar', data: { labels: t.map(x => x[0]), datasets: [{ data: t.map(x => x[1]), backgroundColor: C[1] }] }, options: { indexAxis: 'y', plugins: { legend: { display: false } } } });
  draw('ch-pay', { type: 'doughnut', data: { labels: Object.keys(pay), datasets: [{ data: Object.values(pay), backgroundColor: C }] } });
  draw('ch-hour', { type: 'bar', data: { labels: hours.map((_, h) => h + 'h'), datasets: [{ data: hours, backgroundColor: C[2] }] }, options: { plugins: { legend: { display: false } } } });
}
$('#range').onchange = renderStats;

/* ---------- HISTORIAL ---------- */
async function renderHist() {
  S.sales = await loadSales(90);
  $('#h-body').innerHTML = S.sales.map(s => `<tr><td>${new Date(s.created_at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>${esc(s.payment)}</td><td>${s.sale_items.map(i => `${esc(i.name)} (${num(i.qty)} ${UL[i.unit] || ''})`).join(', ')}</td><td><b>${money(s.total)}</b></td></tr>`).join('')
    || '<tr><td colspan="4" class="muted">Todavía no hay ventas registradas.</td></tr>';
}
$('#csv').onclick = () => {
  const rows = [['Fecha', 'Pago', 'Producto', 'Cantidad', 'Unidad', 'Precio', 'Subtotal']];
  S.sales.forEach(s => s.sale_items.forEach(i => rows.push([s.created_at, s.payment, i.name, i.qty, i.unit, i.price, i.subtotal])));
  const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = 'ventas.csv'; a.click();
};

/* ---------- INICIO ---------- */
sb.auth.getSession().then(({ data }) => { if (!data.session) show('auth'); });
