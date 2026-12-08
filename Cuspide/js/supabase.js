/* ==========================================================
   js/supabase.js — Auth + base de datos + storage (supabase-js v2).
   Expone window.Sb. Tablas: profiles, user_data, products, orders.
   Si no hay credenciales o el SDK no carga, la tienda sigue en modo demo.
   ========================================================== */
(() => {
  'use strict';
  const cfg = window.SUPABASE_CONFIG || {};
  const enabled = !!(window.supabase && cfg.url && cfg.anonKey);
  const Sb = window.Sb = { enabled, user: null, account: { status: 'active' }, synced: false,
    support: window.SUPPORT_EMAIL || '', onUser() {}, onAccount() {} };
  if (!enabled) return;

  const db = window.supabase.createClient(cfg.url, cfg.anonKey);
  let raw = {}, expiry = null, chan = null, timer = null, uid = null;
  const ok = ({ data, error }) => { if (error) throw error; return data; };

  /* ----- Estado de la cuenta (suspensión con vencimiento automático) ----- */
  const effective = a => (a.status === 'suspended' && a.suspendedUntil && a.suspendedUntil <= Date.now() ? { ...a, status: 'active' } : { ...a });
  const publish = () => {
    Sb.account = effective(raw); Sb.onAccount(Sb.account); clearTimeout(expiry);
    if (raw.status === 'suspended' && Sb.account.status === 'suspended')
      expiry = setTimeout(publish, Math.min(raw.suspendedUntil - Date.now() + 500, 2147483647));
  };
  const setRaw = r => { raw = r ? { status: r.status, reason: r.reason, deactivatedBy: r.deactivated_by, suspendedUntil: r.suspended_until ? Date.parse(r.suspended_until) : null } : { status: 'active' }; publish(); };
  const loadAccount = async () => setRaw(ok(await db.from('profiles').select('*').eq('id', uid).maybeSingle()));

  const handle = async session => {
    const u = session ? session.user : null, id = u ? u.id : null;
    if (id === uid) return; // TOKEN_REFRESHED / reconexiones: nada que hacer
    uid = id; Sb.user = u; Sb.synced = false; raw = {}; clearTimeout(expiry);
    if (chan) { db.removeChannel(chan); chan = null; }
    Sb.account = { status: 'active' }; Sb.onUser(u);
    if (!u) return Sb.onAccount(Sb.account);
    await loadAccount().catch(() => {});
    // Tiempo real: si un administrador suspende/banea, el aviso aparece al instante
    chan = db.channel('perfil-' + id).on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: 'id=eq.' + id }, p => setRaw(p.new)).subscribe();
  };
  Sb.start = () => db.auth.onAuthStateChange((_e, s) => setTimeout(() => handle(s), 0)); // evita bloqueos dentro del callback

  Sb.isActive = () => Sb.account.status === 'active';
  Sb.register = async (email, pass, name) => {
    const { data, error } = await db.auth.signUp({ email, password: pass, options: { data: { name } } });
    if (error) throw error;
    if (!data.session) { const e = new Error('confirm'); e.code = 'confirm'; throw e; } // el proyecto exige confirmar el correo
  };
  Sb.login = async (email, pass) => ok(await db.auth.signInWithPassword({ email, password: pass }));
  Sb.logout = () => db.auth.signOut();
  Sb.deactivate = async () => { ok(await db.rpc('set_active', { p_active: false })); await loadAccount(); };
  Sb.reactivate = async () => { ok(await db.rpc('set_active', { p_active: true })); await loadAccount(); };

  /* ----- Datos del usuario: carrito, deseos, perfil, direcciones y pedidos ----- */
  const mapOrder = r => ({ id: r.id, date: r.created_at, items: r.items, total: +r.total, status: r.status, pay: r.pay });
  Sb.pull = async () => {
    const [d, o, p] = await Promise.all([
      db.from('user_data').select('data').eq('user_id', uid).maybeSingle().then(ok),
      db.from('orders').select('*').eq('user_id', uid).order('created_at', { ascending: false }).then(ok),
      db.from('profiles').select('is_seller,store_name').eq('id', uid).maybeSingle().then(ok)]);
    const base = (d && d.data) || {}, nm = (Sb.user.user_metadata || {}).name;
    return { ...base, orders: o.map(mapOrder),
      profile: { ...(nm ? { name: nm } : {}), ...(base.profile || {}), isSeller: !!(p && p.is_seller), storeName: (p && p.store_name) || '' } };
  };
  Sb.push = st => { // sincroniza con retardo; solo si la cuenta está activa
    if (!Sb.user || !Sb.synced || !Sb.isActive()) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const { cart, wishlist, coupon, zip, profile, addresses } = st;
      db.from('user_data').upsert({ user_id: Sb.user.id, data: JSON.parse(JSON.stringify({ cart, wishlist, coupon: coupon || null, zip, profile, addresses })), updated_at: new Date().toISOString() }).then(() => {}, () => {});
    }, 700);
  };

  /* ----- Catálogo y vendedores ----- */
  const mapProduct = r => ({ id: r.id, title: r.title, brand: r.brand || r.seller_name || 'Cuspide', category: r.category, price: +r.price,
    oldPrice: +(r.old_price || r.price), rating: +r.rating, reviews: r.reviews, sold: r.sold, shipping: r.shipping, stock: r.stock,
    emoji: r.emoji, image: r.image_url, flash: r.flash, desc: r.description, seller: r.seller_name, sellerId: r.seller_id, active: r.active });
  Sb.loadProducts = async () => ok(await db.from('products').select('*').eq('active', true).order('id')).map(mapProduct);
  Sb.myProducts = async () => ok(await db.from('products').select('*').eq('seller_id', uid).order('id', { ascending: false })).map(mapProduct);
  Sb.saveProduct = async (p, id) => {
    const st = (Store.state.profile || {}).storeName || '';
    const q = id ? db.from('products').update(p).eq('id', id) : db.from('products').insert({ ...p, seller_id: uid, seller_name: st });
    return mapProduct(ok(await q.select().single()));
  };
  Sb.setActive = async (id, active) => ok(await db.from('products').update({ active }).eq('id', id));
  Sb.deleteProduct = async id => ok(await db.from('products').delete().eq('id', id));
  Sb.uploadImage = async blob => {
    const path = `${uid}/${Date.now()}.jpg`;
    ok(await db.storage.from('product-images').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }));
    return db.storage.from('product-images').getPublicUrl(path).data.publicUrl;
  };
  Sb.becomeSeller = async store => ok(await db.rpc('become_seller', { p_store: store }));
  Sb.mySales = async () => ok(await db.rpc('my_sales'));
  Sb.setOrderStatus = async (id, status) => ok(await db.rpc('set_order_status', { p_id: id, p_status: status }));
  // El servidor valida precios, existencias y cupón (no se confía en el navegador)
  Sb.placeOrder = async (cart, coupon, addr, pay) =>
    mapOrder(ok(await db.rpc('place_order', { p_items: cart.map(l => ({ id: l.id, qty: l.qty })), p_coupon: coupon, p_addr: addr, p_pay: pay })));

  Sb.errMsg = e => {
    const m = String((e && e.message) || '').toLowerCase();
    if (e && e.code === 'confirm') return 'Cuenta creada. Confirma tu correo y luego inicia sesión';
    if (m.includes('invalid login')) return 'Correo o contraseña incorrectos';
    if (m.includes('already registered')) return 'Ese correo ya tiene una cuenta';
    if (m.includes('password')) return 'La contraseña es muy débil';
    if ((e && e.status === 429) || m.includes('rate limit')) return 'Demasiados intentos, espera un momento';
    if (m.includes('fetch') || m.includes('network')) return 'Sin conexión, inténtalo de nuevo';
    if (e && e.code === 'P0001') return e.message; // mensajes en español lanzados por la base de datos
    return 'No se pudo completar la acción';
  };
})();
