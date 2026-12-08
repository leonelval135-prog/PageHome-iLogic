/* ==========================================================
   js/utils.js — Utilidades y helpers
   ========================================================== */
'use strict';
/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const { categories, banners, coupons } = window.mockData;
const products = [...window.mockData.products]; // se reemplaza con los datos de Supabase (Catalog.refresh)
const Fb = window.Sb || { enabled: false }; // servicio Supabase (js/supabase.js)
const byId = id => products.find(p => p.id === Number(id));
const discount = p => Math.round((1 - p.price / p.oldPrice) * 100);
const imgOf = p => p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : `<span>${p.emoji || '📦'}</span>`;
const stars = r => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));


/* ---------- Utilidades de cuenta y checkout ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const val = id => ($('#' + id)?.value || '').trim();
const fmtDate = iso => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const STEPS = ['Confirmado', 'Preparando', 'En camino', 'Entregado'];
// Formulario de dirección reutilizable (pre = prefijo de ids: "a" checkout, "b" perfil)
const addrFields = (a = {}, pre) => `<div class="form-grid">
  <label>Nombre completo<input id="${pre}Name" value="${esc(a.name)}" autocomplete="name"></label>
  <label>Teléfono<input id="${pre}Phone" inputmode="tel" value="${esc(a.phone)}" placeholder="10 dígitos" autocomplete="tel"></label>
  <label class="span2">Calle y número<input id="${pre}Street" value="${esc(a.street)}" autocomplete="street-address"></label>
  <label>Ciudad<input id="${pre}City" value="${esc(a.city)}"></label>
  <label>Estado<input id="${pre}State" value="${esc(a.state)}"></label>
  <label>Código postal<input id="${pre}Zip" inputmode="numeric" maxlength="5" value="${esc(a.zip || Store.state.zip)}"></label></div>`;
const readAddr = pre => {
  const a = { name: val(pre + 'Name'), phone: val(pre + 'Phone').replace(/\D/g, ''), street: val(pre + 'Street'), city: val(pre + 'City'), state: val(pre + 'State'), zip: val(pre + 'Zip') };
  if (!a.name || !a.street || !a.city || !a.state) { UI.toast('Completa todos los campos de la dirección', 'err'); return null; }
  if (!/^\d{10}$/.test(a.phone)) { UI.toast('El teléfono debe tener 10 dígitos', 'err'); return null; }
  if (!/^\d{5}$/.test(a.zip)) { UI.toast('El código postal debe tener 5 dígitos', 'err'); return null; }
  return a;
};
const addrText = a => `${esc(a.name)} · ${esc(a.street)}, ${esc(a.city)}, ${esc(a.state)} ${esc(a.zip)}`;
