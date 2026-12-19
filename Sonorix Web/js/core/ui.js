/* Sonorix Web · ui.js — toasts, hojas, menús, diálogos, portadas, avatares */
(function () {
  const SX = window.SX, h = SX.h;
  // ---- Toast
  SX.toast = (msg, o) => {
    o = o || {}; let box = SX.$('#toasts'); if (!box) { box = h('div#toasts'); document.body.appendChild(box); }
    const t = h('div.toast' + (o.type ? '.' + o.type : ''), o.type === 'ok' ? SX.ic('check') : o.type === 'err' ? SX.ic('info') : null, h('span', msg), o.action ? h('button.btn.sm.primary', { onClick: () => { o.action.fn(); t.remove(); } }, o.action.label) : null);
    box.appendChild(t); setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 320); }, o.ms || (o.action ? 6000 : 2600)); return t;
  };
  SX.err = (e) => { console.warn(e); SX.toast(typeof e === 'string' ? e : (e && e.message) || SX.tr('Algo salió mal', 'Something went wrong', 'Algo deu errado'), { type: 'err', ms: 3800 }); };
  // ---- Hoja / modal
  SX.sheet = (o) => {
    const body = h('div.sheet-body'); const closeB = h('button.ibtn.sm', { onClick: () => close() }, SX.ic('x'));
    const sheet = h('div.sheet' + (o.wide ? '.wide' : '') + (o.full ? '.full' : ''), h('div.sheet-head', h('h3', o.title || ''), o.headRight || null, closeB), body, o.foot ? h('div.sheet-foot', o.foot) : null);
    const ov = h('div.overlay', { onMousedown: (e) => { if (e.target === ov) close(); } }, sheet);
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    let closed = false; const api = { el: sheet, body, overlay: ov, close, setTitle: (t) => { sheet.querySelector('h3').textContent = t; } };
    function close() { if (closed) return; closed = true; document.removeEventListener('keydown', onKey, true); ov.style.opacity = 0; ov.style.transition = 'opacity .18s'; setTimeout(() => ov.remove(), 180); o.onClose && o.onClose(); }
    document.addEventListener('keydown', onKey, true); document.body.appendChild(ov);
    if (typeof o.body === 'function') o.body(body, api); else if (o.body) body.appendChild(o.body.nodeType ? o.body : document.createTextNode(o.body));
    return api;
  };
  SX.confirm = (msg, o) => new Promise((res) => { o = o || {}; const s = SX.sheet({ title: o.title || SX.tr('Confirmar', 'Confirm', 'Confirmar'), body: h('p.muted', msg), foot: [h('button.btn', { onClick: () => { s.close(); res(false); } }, SX.tr('Cancelar', 'Cancel', 'Cancelar')), h('button.btn' + (o.danger ? '.danger' : '.primary'), { onClick: () => { s.close(); res(true); } }, o.ok || SX.tr('Aceptar', 'OK', 'Aceitar'))], onClose: () => res(false) }); });
  SX.prompt = (title, o) => new Promise((res) => {
    o = o || {}; const inp = o.multiline ? h('textarea.input', { value: o.value || '', placeholder: o.placeholder || '' }) : h('input.input', { value: o.value || '', placeholder: o.placeholder || '', type: o.type || 'text', onKeydown: (e) => { if (e.key === 'Enter') ok(); } });
    let done = false; const fin = (v) => { if (done) return; done = true; res(v); };
    const ok = () => { fin(inp.value.trim()); s.close(); };
    const s = SX.sheet({ title, body: h('div.col', o.text ? h('p.muted', o.text) : null, inp), foot: [h('button.btn', { onClick: () => { fin(null); s.close(); } }, SX.tr('Cancelar', 'Cancel', 'Cancelar')), h('button.btn.primary', { onClick: ok }, o.ok || SX.tr('Guardar', 'Save', 'Salvar'))], onClose: () => fin(null) });
    setTimeout(() => inp.focus(), 60);
  });
  /** Selector genérico: opciones [{label, value, sub}] → value */
  SX.choose = (title, options, cur) => new Promise((res) => {
    let done = false; const fin = (v) => { if (!done) { done = true; res(v); } };
    const s = SX.sheet({ title, onClose: () => fin(undefined), body: (b) => options.forEach((op) => b.appendChild(h('div.setrow.click', { onClick: () => { fin(op.value); s.close(); } }, h('div.st', h('b', op.label), op.sub ? h('small', op.sub) : null), op.value === cur ? SX.ic('check') : null))) });
  });
  // ---- Menú contextual
  let openMenu = null;
  SX.closeMenu = () => { if (openMenu) { openMenu.remove(); openMenu = null; } };
  SX.menu = (items, pos) => {
    SX.closeMenu(); const m = h('div.menu');
    items.filter(Boolean).forEach((it) => {
      if (it.sep) return m.appendChild(h('div.msep'));
      if (it.head) return m.appendChild(it.head);
      m.appendChild(h('div.mi' + (it.danger ? '.danger' : '') + (it.disabled ? '.dis' : ''), { onClick: (e) => { e.stopPropagation(); SX.closeMenu(); it.onClick && it.onClick(e); } }, it.icon ? SX.ic(it.icon) : null, h('span', it.label), it.sub ? h('span.sub', it.sub) : null));
    });
    document.body.appendChild(m); openMenu = m;
    let x = pos.clientX != null ? pos.clientX : pos.x, y = pos.clientY != null ? pos.clientY : pos.y; if (pos.anchor) { const r = pos.anchor.getBoundingClientRect(); x = r.left; y = r.bottom + 4; }
    const r = m.getBoundingClientRect(); if (x + r.width > innerWidth - 8) x = innerWidth - r.width - 8; if (y + r.height > innerHeight - 8) y = Math.max(8, innerHeight - r.height - 8); m.style.left = Math.max(8, x) + 'px'; m.style.top = Math.max(8, y) + 'px';
    return m;
  };
  document.addEventListener('mousedown', (e) => { if (openMenu && !openMenu.contains(e.target)) SX.closeMenu(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') SX.closeMenu(); });
  window.addEventListener('blur', () => SX.closeMenu());
  // ---- Portadas
  SX.coverUrl = (u, size) => {
    if (!u) return ''; size = size || 300;
    if (/\/\d+x\d+(bb|cc|sr)?\.(jpg|png|webp)/.test(u)) return u.replace(/\/\d+x\d+(bb|cc|sr)?\.(jpg|png|webp)/, `/${size}x${size}bb.$2`);
    if (/dzcdn\.net.*\/\d+x\d+-/.test(u)) return u.replace(/\/\d+x\d+-/, `/${Math.min(size, 1000)}x${Math.min(size, 1000)}-`);
    if (/=w\d+-h\d+/.test(u)) return u.replace(/=w\d+-h\d+/, `=w${size}-h${size}`);
    return u;
  };
  SX.cover = (url, size, o) => {
    o = o || {}; const box = h('div.cover' + (o.round ? '.round' : '') + (o.cls ? '.' + o.cls : ''), h('div.ph', SX.ic(o.icon || 'music')));
    if (url) { const img = h('img', { alt: '', loading: 'lazy', decoding: 'async' }); img.onload = () => { img.classList.add('ld'); }; img.onerror = () => img.remove(); img.src = SX.coverUrl(url, size || 300); box.appendChild(img); }
    if (o.style) Object.assign(box.style, o.style); return box;
  };
  SX.avatar = (url, name, size) => {
    size = size || 40; const letter = (name || '?').trim().charAt(0).toUpperCase(); const hue = [...(name || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
    const el = h('span.avatar', { style: { width: size + 'px', height: size + 'px', fontSize: size * 0.42 + 'px', background: `hsl(${hue} 55% 45%)` } }, letter);
    if (url) { const img = h('img', { alt: '', style: { width: '100%', height: '100%', objectFit: 'cover' } }); img.onerror = () => img.remove(); img.src = url; el.textContent = ''; el.appendChild(img); el.appendChild(h('span', { style: { display: 'none' } })); img.onerror = () => { img.remove(); el.textContent = letter; }; }
    return el;
  };
  // ---- Controles reutilizables
  SX.switchEl = (on, fn) => { const s = h('div.switch' + (on ? '.on' : ''), { role: 'switch', tabindex: 0, 'aria-checked': !!on, onClick: () => { const v = !s.classList.contains('on'); s.classList.toggle('on', v); s.setAttribute('aria-checked', v); fn(v); }, onKeydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); s.click(); } } }); s.set = (v) => { s.classList.toggle('on', !!v); }; return s; };
  SX.slider = (o) => {
    const i = h('input.sl', { type: 'range', min: o.min, max: o.max, step: o.step || 1, value: o.value });
    const paint = () => i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min)) * 100 + '%'); paint();
    i.addEventListener('input', () => { paint(); o.onInput && o.onInput(parseFloat(i.value)); }); i.addEventListener('change', () => o.onChange && o.onChange(parseFloat(i.value)));
    i.set = (v) => { i.value = v; paint(); }; return i;
  };
  SX.seg = (opts, cur, fn) => { const w = h('div.seg'); opts.forEach(([v, l]) => { const b = h('button' + (v === cur ? '.on' : ''), { onClick: () => { SX.$$('button', w).forEach((x) => x.classList.remove('on')); b.classList.add('on'); fn(v); } }, l); w.appendChild(b); }); return w; };
  SX.select = (opts, cur, fn) => { const s = h('select.select', { onChange: () => fn(s.value) }, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(cur) }, l))); return s; };
  /** Fila de ajustes: {icon,color,title,sub,ctl,onClick} */
  SX.row = (o) => h('div.setrow' + (o.onClick ? '.click' : ''), { onClick: o.onClick }, o.icon ? h('div.si', { style: o.color ? { background: o.color } : null }, SX.ic(o.icon)) : null, h('div.st', h('b', o.title), o.sub ? h('small', o.sub) : null), o.ctl ? h('div.ctl', o.ctl) : o.onClick ? SX.ic('chevR') : null);
  SX.group = (title, rows) => h('div.setgroup', title ? h('h4', title) : null, rows);
  SX.skel = (n, w, hh) => h('div', Array.from({ length: n }, () => h('div.skel', { style: { height: (hh || 18) + 'px', width: w || '100%', marginBottom: '10px' } })));
  SX.empty = (icon, title, sub, action) => h('div.empty', SX.ic(icon), h('h3', title), sub ? h('p', sub) : null, action || null);
  SX.loader = () => h('div.center', { style: { padding: '40px' } }, h('div.spinner', { style: { margin: '0 auto' } }));
  SX.proBadge = (feature) => h('span.badge.pro', 'PRO');
})();
