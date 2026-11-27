/* Corte: resumen por rango de fechas y PDF descargable (jsPDF + autoTable) */
const BRAND_NAME = 'eWorkSpace', BRAND_BY = 'e-Onyx Technologies';
const C = { sel: null };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseYmd = v => new Date(v + 'T00:00:00');
const fmtDay = d => d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

/* Ventas entre dos fechas (inclusive), paginadas porque Supabase entrega máx. 1000 filas por consulta */
async function loadSalesRange(from, to) {
  const a = parseYmd(from), b = parseYmd(to); b.setDate(b.getDate() + 1);
  const out = [], size = 1000;
  for (let i = 0; ; i += size) {
    const { data, error } = await sb.from('sales').select('*, sale_items(*)').eq('business_id', S.biz.id)
      .gte('created_at', a.toISOString()).lt('created_at', b.toISOString())
      .order('created_at', { ascending: true }).range(i, i + size - 1);
    if (error) { toast(error.message, true); return null; }
    out.push(...data);
    if (data.length < size) break;
  }
  return out;
}

/* Agrega todo lo que necesita pantalla y PDF */
function summarize(sales) {
  const byId = new Map(S.products.map(p => [p.id, p]));
  const R = { tickets: sales.length, total: 0, tips: 0, pay: {}, days: {}, prod: {}, cost: 0, hasCost: false };
  sales.forEach(s => {
    const t = +s.total || 0, tip = +s.tip || 0, k = ymd(new Date(s.created_at));
    R.total += t; R.tips += tip;
    (R.pay[s.payment] = R.pay[s.payment] || { n: 0, t: 0 }).n++; R.pay[s.payment].t += t;
    (R.days[k] = R.days[k] || { n: 0, t: 0 }).n++; R.days[k].t += t;
    (s.sale_items || []).forEach(i => {
      const p = byId.get(i.product_id), key = (i.product_id || i.name) + '|' + i.unit;
      const r = R.prod[key] = R.prod[key] || { name: i.name, unit: i.unit, brand: p?.brand || '', cat: p?.category || '', qty: 0, amt: 0 };
      r.qty += +i.qty; r.amt += +i.subtotal;
      if (p && p.cost > 0) { R.cost += p.cost * i.qty; R.hasCost = true; }
    });
  });
  R.net = R.total - R.tips;
  R.avg = R.tickets ? R.total / R.tickets : 0;
  R.list = Object.values(R.prod).sort((a, b) => b.amt - a.amt);
  return R;
}

/* ---------- Pantalla ---------- */
const cutRange = () => {
  let f = $('#cut-from').value, t = $('#cut-to').value;
  if (!f || !t) return null;
  if (f > t) [f, t] = [t, f];
  return { f, t };
};
function cutPreset(p) {
  const d = new Date(), a = new Date(), b = new Date();
  if (p === 'yesterday') { a.setDate(d.getDate() - 1); b.setDate(d.getDate() - 1); }
  if (p === '7') a.setDate(d.getDate() - 6);
  if (p === 'month') a.setDate(1);
  if (p === 'lastmonth') { a.setMonth(d.getMonth() - 1, 1); b.setDate(0); }
  $('#cut-from').value = ymd(a); $('#cut-to').value = ymd(b);
  renderCut();
}
let cutSeq = 0;
async function renderCut() {
  if (!$('#cut-from').value) { $('#cut-from').value = $('#cut-to').value = ymd(new Date()); }
  const r = cutRange(); if (!r) return;
  const my = ++cutSeq; $('#cut-msg').textContent = 'Calculando…';
  const sales = await loadSalesRange(r.f, r.t);
  if (my !== cutSeq) return;                       // llegó otra consulta más reciente
  if (!sales) return ($('#cut-msg').textContent = '');
  const R = summarize(sales); C.sel = { ...r, sales, R };
  $('#cut-msg').textContent = sales.length ? '' : 'No hay ventas en este periodo.';
  const kp = [['Ventas (sin propina)', money(R.net)], ['Tickets', R.tickets], ['Ticket promedio', money(R.avg)]];
  if (S.P.has('tip')) kp.push(['Propinas', money(R.tips)]);
  kp.push(['Total cobrado', money(R.total)]);
  $('#cut-kpis').innerHTML = kp.map(([a, b]) => `<div class="kpi"><small>${a}</small><b>${b}</b></div>`).join('');
  $('#cut-pay').innerHTML = Object.entries(R.pay).sort((a, b) => b[1].t - a[1].t)
    .map(([k, v]) => `<li><span>${esc(k)} <small class="muted">· ${v.n} ticket${v.n === 1 ? '' : 's'}</small></span><b>${money(v.t)}</b></li>`).join('') || '<li class="muted">Sin movimientos.</li>';
  $('#cut-top').innerHTML = R.list.slice(0, 6).map(x => `<li><span>${esc(x.name)} <small class="muted">· ${num(x.qty)} ${UL[x.unit] || ''}</small></span><b>${money(x.amt)}</b></li>`).join('') || '<li class="muted">Sin movimientos.</li>';
}
$('#cut-from').onchange = $('#cut-to').onchange = renderCut;
$('#cut-chips').onclick = e => { const b = e.target.closest('[data-p]'); if (b) cutPreset(b.dataset.p); };

/* ---------- PDF ---------- */
// jsPDF usa Helvetica (Latin-1): se normalizan espacios especiales y símbolos fuera de ese rango
const T = t => String(t ?? '').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/[^\x20-\x7e\u00a1-\u00ff]/g, '');
const mny = n => T(money(n));

async function cutPdf() {
  if (!window.jspdf || !window.jspdf.jsPDF) return toast('No se pudo cargar el generador de PDF. Revisa tu conexión.', true);
  const r = cutRange(); if (!r) return toast('Elige las dos fechas', true);
  const btn = $('#cut-pdf'); btn.disabled = true;
  try {
    const sales = await loadSalesRange(r.f, r.t); if (!sales) return;
    const R = summarize(sales); C.sel = { ...r, sales, R };
    const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 40;
    const INK = [20, 33, 61], ACC = [58, 92, 255], MUT = [93, 107, 133];
    const from = parseYmd(r.f), to = parseYmd(r.t);
    const periodo = r.f === r.t ? fmtDay(from) : `${fmtDay(from)} al ${fmtDay(to)}`;
    const who = (document.getElementById('me-name').textContent || '').trim();

    // Encabezado
    doc.setFillColor(...INK); doc.rect(0, 0, W, 92, 'F');
    doc.setFillColor(...ACC); doc.roundedRect(M, 24, 44, 44, 10, 10, 'F');
    doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text('eW', M + 22, 53, { align: 'center' });
    doc.setFontSize(22); doc.text(BRAND_NAME, M + 58, 45);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(190, 205, 245);
    doc.text('Un servicio de ' + BRAND_BY, M + 58, 62);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(255);
    doc.text('CORTE', W - M, 45, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(190, 205, 245);
    doc.text(T(periodo), W - M, 62, { align: 'right' });

    // Datos del negocio
    let y = 118; doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(T(S.biz.name), M, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...MUT);
    const rub = RUBROS[S.biz.rubro]; const rl = rub.label + (S.biz.subrubro ? ' - ' + rub.subs[S.biz.subrubro] : '');
    doc.text(T(rl), M, y += 16);
    doc.text(T('Periodo: ' + periodo), M, y += 14);
    doc.text(T('Generado: ' + new Date().toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' }) + (who ? '  |  Por: ' + who : '')), M, y += 14);

    // Resumen (tarjetas)
    y += 20;
    const cards = [['Ventas (sin propina)', mny(R.net)], ['Tickets', String(R.tickets)], ['Ticket promedio', mny(R.avg)]];
    if (S.P.has('tip')) cards.push(['Propinas', mny(R.tips)]);
    cards.push(['TOTAL COBRADO', mny(R.total)]);
    if (R.hasCost) cards.push(['Utilidad estimada*', mny(R.net - R.cost)]);
    const cols = 3, gap = 10, cw = (W - 2 * M - gap * (cols - 1)) / cols, ch = 52;
    cards.forEach((c, i) => {
      const x = M + (i % cols) * (cw + gap), yy = y + Math.floor(i / cols) * (ch + gap), big = c[0] === 'TOTAL COBRADO';
      doc.setFillColor(...(big ? ACC : [241, 244, 250])); doc.setDrawColor(222, 228, 240); doc.roundedRect(x, yy, cw, ch, 8, 8, big ? 'F' : 'FD');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...(big ? [225, 232, 255] : MUT)); doc.text(c[0], x + 12, yy + 18);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(...(big ? [255, 255, 255] : INK)); doc.text(c[1], x + 12, yy + 40);
    });
    y += Math.ceil(cards.length / cols) * (ch + gap) + 6;

    const head = { fillColor: INK, textColor: 255, fontStyle: 'bold', fontSize: 9 };
    const tbl = (title, columns, rows, opts = {}) => {
      if (y > H - 130) { doc.addPage(); y = 50; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...INK); doc.text(title, M, y);
      doc.autoTable({
        startY: y + 8, margin: { left: M, right: M, bottom: 50 }, head: [columns], body: rows, theme: 'striped',
        headStyles: head, styles: { font: 'helvetica', fontSize: 9, cellPadding: 5, textColor: INK },
        alternateRowStyles: { fillColor: [246, 248, 252] }, ...opts
      });
      y = doc.lastAutoTable.finalY + 22;
    };

    tbl('Por forma de pago', ['Forma de pago', 'Tickets', 'Importe', '% del total'],
      Object.entries(R.pay).sort((a, b) => b[1].t - a[1].t).map(([k, v]) => [T(k), v.n, mny(v.t), (R.total ? v.t / R.total * 100 : 0).toFixed(1) + '%'])
        .concat([[{ content: 'Total', styles: { fontStyle: 'bold' } }, { content: String(R.tickets), styles: { fontStyle: 'bold' } }, { content: mny(R.total), styles: { fontStyle: 'bold' } }, '']]),
      { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } }, headStyles: { ...head }, didParseCell: d => { if (d.section === 'head' && d.column.index > 0) d.cell.styles.halign = 'right'; } });

    const dayKeys = Object.keys(R.days).sort();
    if (dayKeys.length > 1) tbl('Ventas por dia', ['Fecha', 'Tickets', 'Importe'],
      dayKeys.map(k => [T(fmtDay(parseYmd(k))), R.days[k].n, mny(R.days[k].t)]),
      { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } }, didParseCell: d => { if (d.section === 'head' && d.column.index > 0) d.cell.styles.halign = 'right'; } });

    if (R.list.length) tbl('Productos vendidos', ['Producto', 'Marca', 'Categoria', 'Cantidad', 'Importe'],
      R.list.map(x => [T(x.name), T(x.brand) || '-', T(x.cat) || '-', `${num(x.qty)} ${T(UL[x.unit] || '')}`, mny(x.amt)]),
      { columnStyles: { 0: { cellWidth: 150 }, 3: { halign: 'right' }, 4: { halign: 'right' } }, didParseCell: d => { if (d.section === 'head' && d.column.index > 2) d.cell.styles.halign = 'right'; } });

    if ($('#cut-detail').checked && sales.length) tbl('Detalle de ventas', ['Fecha y hora', 'Pago', 'Articulos', 'Total'],
      sales.map(s => [T(new Date(s.created_at).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })), T(s.payment),
        T((s.sale_items || []).map(i => `${i.name} (${num(i.qty)} ${UL[i.unit] || ''})`).join(', ')) + (+s.tip ? T('  [propina ' + money(s.tip) + ']') : ''), mny(s.total)]),
      { columnStyles: { 0: { cellWidth: 80 }, 1: { cellWidth: 70 }, 3: { halign: 'right', cellWidth: 70 } }, didParseCell: d => { if (d.section === 'head' && d.column.index === 3) d.cell.styles.halign = 'right'; } });

    if (!sales.length) { doc.setFont('helvetica', 'italic'); doc.setFontSize(11); doc.setTextColor(...MUT); doc.text('No se registraron ventas en este periodo.', M, y); y += 20; }
    if (R.hasCost) { doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(...MUT); doc.text('* Utilidad estimada con el costo actual registrado en cada producto (ventas sin propina menos costo).', M, y); }

    // Pie en todas las páginas
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setDrawColor(222, 228, 240); doc.line(M, H - 36, W - M, H - 36);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...MUT);
      doc.text(`${BRAND_NAME}  |  Un servicio de ${BRAND_BY}`, M, H - 22);
      doc.text(`Pagina ${i} de ${n}`, W - M, H - 22, { align: 'right' });
    }
    const slug = T(S.biz.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'negocio';
    doc.save(`Corte_${slug}_${r.f}${r.f === r.t ? '' : '_a_' + r.t}.pdf`);
    toast('Corte descargado ✓');
  } catch (err) { console.error(err); toast('No se pudo generar el PDF: ' + err.message, true); }
  finally { btn.disabled = false; }
}
$('#cut-pdf').onclick = cutPdf;
