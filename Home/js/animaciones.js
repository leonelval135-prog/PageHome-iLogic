/* Scroll, apariciones y tarjetas de servicio. */
(function () {
  'use strict';
  const barra = document.querySelector('.barra');
  const progreso = document.querySelector('.progreso');
  const enlaces = [...document.querySelectorAll('.barra nav a')];

  function alDesplazar() {
    const max = document.documentElement.scrollHeight - innerHeight;
    progreso.style.transform = `scaleX(${max ? scrollY / max : 0})`;
    barra.classList.toggle('solida', scrollY > 40);
    enlaces.forEach((a) => {
      const s = document.querySelector(a.getAttribute('href'));
      const r = s.getBoundingClientRect();
      a.classList.toggle('activo', r.top < innerHeight / 2 && r.bottom > innerHeight / 2);
    });
  }
  addEventListener('scroll', alDesplazar, { passive: true });
  alDesplazar();

  const piezas = document.querySelectorAll('.seccion h2, .lista li, .nosotros article, .nosotros .entrada, .valores li, .pasos li, details, .invita > *, #formulario > *, footer > *');
  const vigia = new IntersectionObserver((entradas) => {
    let orden = 0;
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.style.setProperty('--retraso', `${orden++ * 0.08}s`);
      el.classList.add('visible');
      vigia.unobserve(el);
      // Se quita la clase al terminar para no retrasar los efectos hover.
      setTimeout(() => el.classList.remove('revelar', 'visible'), 1600);
    });
  }, { threshold: 0.12 });
  piezas.forEach((el) => { el.classList.add('revelar'); vigia.observe(el); });


  // Tarjetas de servicio: abren su enlace o avisan que falta.
  const aviso = document.querySelector('.aviso');
  let reloj;
  document.querySelectorAll('.lista li').forEach((li) => {
    const nombre = li.querySelector('h3').textContent;
    const url = (window.ENLACES[nombre] || '').trim();
    const tarjeta = document.createElement(url ? 'a' : 'button');
    tarjeta.className = 'fila';
    if (url) { tarjeta.href = url; tarjeta.target = '_blank'; tarjeta.rel = 'noopener'; }
    else {
      tarjeta.type = 'button';
      tarjeta.addEventListener('click', () => {
        aviso.textContent = `El enlace de ${nombre} todavía no está disponible.`;
        aviso.classList.add('ver');
        clearTimeout(reloj);
        reloj = setTimeout(() => aviso.classList.remove('ver'), 2800);
      });
    }
    tarjeta.append(...li.childNodes);
    const estado = document.createElement('span');
    estado.className = url ? 'estado en-linea' : 'estado';
    estado.textContent = url ? 'En línea, abrir' : 'Enlace pendiente';
    tarjeta.append(estado);
    tarjeta.insertAdjacentHTML('beforeend', '<svg class="flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>');
    li.append(tarjeta);
  });
})();

/* Línea del proceso, estrellas, luz del cursor y formulario. */
(function () {
  'use strict';
  const pasos = document.querySelector('.pasos');
  const limitar = (n) => Math.max(0, Math.min(1, n));

  function alDesplazar() {
    const r = pasos.getBoundingClientRect();
    const avance = limitar((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.25));
    pasos.style.setProperty('--avance', avance);
    [...pasos.children].forEach((li, i) => li.classList.toggle('hecho', avance > i / 4 + 0.02));
  }
  addEventListener('scroll', alDesplazar, { passive: true });
  addEventListener('resize', alDesplazar);
  alDesplazar();

  // Estrellas que titilan y derivan detrás del globo.
  const lienzo = document.getElementById('estrellas');
  const ctx = lienzo.getContext('2d');
  const estrellas = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + 0.2, f: Math.random() * 7 }));
  function medir() { lienzo.width = lienzo.clientWidth; lienzo.height = lienzo.clientHeight; }
  new ResizeObserver(medir).observe(lienzo);
  (function pintar(t) {
    if (scrollY < lienzo.height) {
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
      for (const e of estrellas) {
        ctx.fillStyle = `rgba(255,255,255,${0.15 + 0.35 * (1 + Math.sin(t / 700 + e.f)) / 2})`;
        ctx.beginPath();
        ctx.arc(((e.x + t * 0.000004 * e.r) % 1) * lienzo.width, e.y * lienzo.height, e.r, 0, 7);
        ctx.fill();
      }
    }
    requestAnimationFrame(pintar);
  })(0);

  if (matchMedia('(hover: hover)').matches) {
    const foco = document.createElement('div');
    foco.className = 'foco';
    document.body.append(foco);
    addEventListener('pointermove', (e) => { foco.style.opacity = 1; foco.style.translate = `${e.clientX}px ${e.clientY}px`; });
  }

  // El formulario prepara un correo; no necesita servidor.
  const form = document.getElementById('formulario');
  Object.keys(window.ENLACES).concat('Otro').forEach((n) => form.servicio.add(new Option(n)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const asunto = `Proyecto para ${form.servicio.value}`;
    const cuerpo = `${form.mensaje.value}\n\n${form.nombre.value}`;
    location.href = `mailto:${EMPRESA.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
  });
})();
