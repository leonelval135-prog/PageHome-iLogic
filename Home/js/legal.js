/* Rellena los datos de la empresa y muestra el banner de cookies. */
(function () {
  'use strict';
  document.querySelectorAll('[data-empresa]').forEach((el) => {
    const valor = (EMPRESA[el.dataset.empresa] || '').trim();
    el.textContent = valor || `[completar ${el.dataset.empresa}]`;
    el.classList.toggle('pendiente', !valor || valor.endsWith('tudominio.com'));
    if (el.tagName === 'A') el.href = 'mailto:' + valor;
  });

  const CLAVE = 'apticallabs_cookies';
  const leer = () => { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } };
  const guardar = (v) => { try { localStorage.setItem(CLAVE, v); } catch (e) { /* navegación privada */ } };

  /* Si algún día agregas analítica o publicidad, cárgala solo cuando
     window.cookiesAceptadas() sea true y escucha el evento "cookies". */
  window.cookiesAceptadas = () => leer() === 'todas';

  const banner = document.createElement('section');
  banner.className = 'galletas';
  banner.setAttribute('aria-label', 'Aviso de cookies');
  banner.innerHTML = '<p><strong>Cookies</strong> Hoy este sitio no usa cookies de analítica ni de publicidad. Solo guarda tu elección en este navegador. <a href="cookies.html">Política de Cookies</a></p>' +
    '<div><button type="button" class="boton boton-linea" data-v="necesarias">Solo necesarias</button><button type="button" class="boton" data-v="todas">Aceptar todas</button></div>';
  banner.hidden = !!leer();
  document.body.append(banner);
  banner.addEventListener('click', (e) => {
    const v = e.target.dataset.v;
    if (!v) return;
    guardar(v);
    banner.hidden = true;
    dispatchEvent(new CustomEvent('cookies', { detail: v }));
  });
  document.querySelectorAll('[data-cookies]').forEach((b) => b.addEventListener('click', () => { banner.hidden = false; }));
})();
