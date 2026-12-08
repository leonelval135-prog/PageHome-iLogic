/* ==========================================================
   js/fx.js — Efectos: marquesina, aparición al hacer scroll, inclinación 3D con brillo
   que sigue al cursor, parallax del hero, barra de progreso y vuelo al carrito
   ========================================================== */
'use strict';
const Fx = {
  init() {
    this.marquee(); this.progress();
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) return;
    this.reveal();
    if (!matchMedia('(hover: hover)').matches) return;
    document.addEventListener('mousemove', e => {
      const t = e.target.closest && e.target.closest('.card,.tile,.benefit');
      if (t) {
        const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        t.style.setProperty('--mx', (x + .5) * 100 + '%'); t.style.setProperty('--my', (y + .5) * 100 + '%');
        const k = t.classList.contains('tile') ? 9 : 7;
        t.style.transform = `perspective(800px) rotateX(${-y * k}deg) rotateY(${x * k}deg) translateY(-4px)`;
      }
      const c = e.target.closest && e.target.closest('.carousel');
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); c.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); }
    });
    document.addEventListener('mouseout', e => {
      const t = e.target.closest && e.target.closest('.card,.tile,.benefit'); if (t && !t.contains(e.relatedTarget)) t.style.transform = '';
      const c = e.target.closest && e.target.closest('.carousel'); if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--px', 0); c.style.setProperty('--py', 0); }
    });
  },
  marquee() {
    const t = $('#marquee'); if (!t) return;
    t.innerHTML = ['Running', 'Fútbol', 'Pádel', 'Fitness', 'Ciclismo', 'Natación', 'Boxeo', 'Yoga'].map(w => `<span>${w}</span>`).join('').repeat(2);
  },
  progress() { // barra de avance de lectura en el header
    const f = () => document.documentElement.style.setProperty('--sp', (scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(3));
    addEventListener('scroll', f, { passive: true }); f();
  },
  reveal() { // los elementos aparecen escalonados al entrar en pantalla
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => {
      let n = 0;
      es.forEach(en => { if (en.isIntersecting) { en.target.style.setProperty('--d', n++ * 70 + 'ms'); en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: .12 });
    const scan = () => $$('.card:not(.rv),.tile:not(.rv),.benefit:not(.rv),.sec-head:not(.rv),.sell-cta:not(.rv)').forEach(el => { el.classList.add('rv'); io.observe(el); });
    new MutationObserver(scan).observe($('#app'), { childList: true, subtree: true }); scan();
  },
  fly(from) { // un punto vuela del botón al carrito
    const to = $('[data-action="open-cart"]'); if (!to || !from || !from.getBoundingClientRect || !from.animate) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), d = document.createElement('i');
    d.className = 'fly'; d.style.cssText = `left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px`; document.body.append(d);
    d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(.2)`, opacity: .3 }],
      { duration: 700, easing: 'cubic-bezier(.5,0,.8,.4)' }).onfinish = () => d.remove();
  }
};
