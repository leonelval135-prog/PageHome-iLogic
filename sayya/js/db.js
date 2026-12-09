/* ===== CONFIGURACIÓN: datos de Supabase (Project Settings > API) ===== */
const SUPABASE_URL = 'https://boxboeruivciolarghrx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJveGJvZXJ1aXZjaW9sYXJnaHJ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NzUwOTYsImV4cCI6MjExMjM1MTA5Nn0.YjxoW53uIGg_wH_tvnKbCgh5ce9n8Pfap3rMI91aWu8';
/* Sin credenciales funciona en modo demo (todo se guarda en este navegador). */

const sb = (SUPABASE_URL && window.supabase) ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const money = n => '$' + Number(n).toLocaleString('es-MX');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls = (k, v) => v === undefined ? JSON.parse(localStorage.getItem(k) || 'null') : localStorage.setItem(k, JSON.stringify(v));
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(16).slice(2);
const CATS = ['Cascos', 'Guantes', 'Chamarras', 'Monotrajes', 'Accesorios'];
const STATUSES = ['Pendiente', 'Pagado', 'Enviado', 'Entregado', 'Cancelado'];
const discountOf = (price, old) => old && +old > +price ? Math.round((1 - price / old) * 100) : 0;

/* Reduce la foto antes de subirla (más rápida de cargar y ahorra espacio) */
async function shrink(file, max) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let b = await new Promise(r => c.toBlob(r, 'image/webp', .86));
  if (!b || b.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/png'));
  return b;
}
const toDataURL = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });

const DB = {
  /* Productos: all=true incluye los ocultos (solo panel de administración) */
  async products(all) {
    if (!sb) { const l = (ls('sayya_products') || []).slice().sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')); return all ? l : l.filter(p => p.active); }
    let q = sb.from('products').select('*').order('created_at', {ascending: false});
    if (!all) q = q.eq('active', true);
    const {data, error} = await q; if (error) throw error; return data || [];
  },
  async save(p) {
    p = {...p};
    if (!sb) {
      const l = ls('sayya_products') || [], i = p.id ? l.findIndex(x => x.id === p.id) : -1;
      if (i >= 0) l[i] = {...l[i], ...p}; else l.push({...p, id: uid(), created_at: new Date().toISOString()});
      try { ls('sayya_products', l); } catch (e) { throw new Error('El navegador se quedó sin espacio. Usa menos fotos o conecta Supabase.'); }
      return;
    }
    const id = p.id; delete p.id;
    const {error} = id ? await sb.from('products').update(p).eq('id', id) : await sb.from('products').insert(p);
    if (error) throw error;
  },
  async remove(id) {
    if (!sb) return ls('sayya_products', (ls('sayya_products') || []).filter(p => p.id !== id));
    const {error} = await sb.from('products').delete().eq('id', id); if (error) throw error;
  },
  async upload(file) {
    if (!sb) return toDataURL(await shrink(file, 800));
    const b = await shrink(file, 1200), ext = b.type === 'image/webp' ? 'webp' : 'png', path = `${uid()}.${ext}`;
    const {error} = await sb.storage.from('products').upload(path, b, {contentType: b.type, cacheControl: '31536000'});
    if (error) throw error;
    return sb.storage.from('products').getPublicUrl(path).data.publicUrl;
  },
  async isAdmin() {
    if (!sb) return true;
    const {data: {session}} = await sb.auth.getSession(); if (!session) return false;
    const {data, error} = await sb.rpc('is_admin'); return !error && data === true;
  },
  async orders() {
    if (!sb) return (ls('sayya_orders') || []).slice().reverse();
    const {data, error} = await sb.from('orders').select('*, order_items(*)').order('created_at', {ascending: false});
    if (error) throw error; return data || [];
  },
  async setStatus(id, status) {
    if (!sb) { const o = ls('sayya_orders') || []; const x = o.find(y => y.id === id); if (x) x.status = status; return ls('sayya_orders', o); }
    const {error} = await sb.from('orders').update({status}).eq('id', id); if (error) throw error;
  }
};
