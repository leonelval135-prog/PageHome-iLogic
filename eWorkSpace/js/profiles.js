/* Motor de apartados: capacidades por rubro/subrubro -> módulos, vocabulario y campos.
   Capacidades: stock, weight (venta a granel), expiry (caducidad), service, tip, ref (dato del cliente) */
const MODULES = [
  { id: 'dash',   w: 10, label: () => 'Resumen' },
  { id: 'pos',    w: 20, label: V => V.sell },
  { id: 'stock',  w: 30, label: V => V.items },
  { id: 'expiry', w: 40, label: () => 'Caducidades', needs: ['expiry'] },
  { id: 'stats',  w: 50, label: () => 'Analíticas' },
  { id: 'cut',    w: 55, label: () => 'Corte' },
  { id: 'hist',   w: 60, label: () => 'Ventas' }
];
const BASE_VOCAB = { items: 'Productos y stock', sell: 'Vender', add: 'Guardar producto', ref: null };
const SV = { items: 'Servicios', sell: 'Cobrar', add: 'Guardar servicio' };
const PROFILES = {
  tienda: { caps: ['stock', 'weight'], subs: {
    abarrotes: { add: ['expiry'] }, verduleria: { add: ['expiry'] }, carniceria: { add: ['expiry'] },
    panaderia: { add: ['expiry'], drop: ['weight'] }, papeleria: { drop: ['weight'] }, ferreteria: {},
    farmacia: { add: ['expiry'], drop: ['weight'] }, ropa: { drop: ['weight'] },
    tecnologia: { drop: ['weight'], add: ['ref'], vocab: { ref: 'Cliente' } }, miscelanea: { add: ['expiry'] }, otra: {} } },
  barberia:   { caps: ['service', 'tip', 'ref'], vocab: { ...SV, ref: 'Cliente' } },
  salon:      { caps: ['service', 'tip', 'ref'], vocab: { ...SV, ref: 'Cliente' } },
  restaurante:{ caps: ['stock', 'tip', 'ref'], vocab: { items: 'Menú y stock', sell: 'Comanda', add: 'Guardar platillo', ref: 'Mesa' } },
  cafeteria:  { caps: ['stock', 'expiry', 'tip', 'ref'], vocab: { items: 'Menú y stock', sell: 'Cobrar', add: 'Guardar artículo', ref: 'Nombre del cliente' } },
  taller:     { caps: ['service', 'stock', 'ref'], vocab: { items: 'Servicios y refacciones', sell: 'Cobrar', add: 'Guardar', ref: 'Vehículo / placas' } },
  lavanderia: { caps: ['service', 'ref'], vocab: { ...SV, ref: 'Cliente / folio' } },
  veterinaria:{ caps: ['service', 'stock', 'expiry', 'ref'], vocab: { items: 'Servicios y medicamentos', sell: 'Cobrar', add: 'Guardar', ref: 'Mascota / dueño' } },
  gimnasio:   { caps: ['service', 'ref'], vocab: { items: 'Membresías y servicios', sell: 'Cobrar', add: 'Guardar', ref: 'Socio' } },
  otro:       { caps: ['stock', 'weight', 'service'] }
};

/* Reglas: rubro -> +subrubro (add/drop) -> coherencia -> módulos ordenados por peso */
function resolveProfile(rubro, sub) {
  const r = PROFILES[rubro] || PROFILES.otro, s = (r.subs && r.subs[sub]) || {};
  const caps = new Set([...(r.caps || []), ...(s.add || [])]);
  (s.drop || []).forEach(c => caps.delete(c));
  if (!caps.has('stock')) { caps.delete('expiry'); caps.delete('weight'); caps.add('service'); }   // sin inventario no hay caducidad ni granel
  if (!caps.has('stock') && !caps.has('service')) caps.add('stock');
  const vocab = { ...BASE_VOCAB, ...(r.vocab || {}), ...(s.vocab || {}) };
  if (!caps.has('ref')) vocab.ref = null;
  const units = [];
  if (caps.has('stock')) units.push('pza');
  if (caps.has('weight')) units.push('kg', 'g', 'l');
  if (caps.has('service')) units.push('srv');
  return {
    caps, vocab, units, has: c => caps.has(c),
    modules: MODULES.filter(m => (m.needs || []).every(c => caps.has(c))).sort((a, b) => a.w - b.w)
  };
}
