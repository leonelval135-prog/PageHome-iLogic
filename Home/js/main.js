(function () {
  'use strict';
  crearGlobo(document.getElementById('globo'));

  // Cuenta ascendente de las cifras.
  document.querySelectorAll('[data-contar]').forEach((el) => {
    const meta = Number(el.dataset.contar), sufijo = el.dataset.sufijo || '';
    const inicio = performance.now() + 1900; // después de la entrada
    el.textContent = '0' + sufijo;
    (function paso(ahora) {
      const t = Math.max(0, Math.min((ahora - inicio) / 1400, 1));
      el.textContent = Math.round(meta * (1 - Math.pow(1 - t, 3))).toLocaleString('es-MX') + sufijo;
      if (t < 1) requestAnimationFrame(paso);
    })(inicio);
  });
})();
