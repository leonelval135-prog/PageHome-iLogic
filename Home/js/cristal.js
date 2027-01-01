/* Reflejo del vidrio que sigue al cursor y activación de la refracción. */
(function () {
  'use strict';
  // El filtro SVG en backdrop-filter solo se dibuja bien en Chromium.
  if (navigator.userAgentData) document.documentElement.classList.add('refraccion');

  document.querySelectorAll('.rumbo article, .valores li, .pasos li > div, #formulario, .cifras > div, .boton').forEach((el) => {
    el.classList.add('cristal');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', `${e.clientX - r.left}px`);
      el.style.setProperty('--y', `${e.clientY - r.top}px`);
    });
  });
})();
