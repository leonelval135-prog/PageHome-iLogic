/* Globo 3D dibujado en canvas, sin librerías. */
(function () {
  'use strict';
  const RAD = Math.PI / 180;

  const vector = (lat, lon) => {
    const c = Math.cos(lat * RAD);
    return [c * Math.sin(lon * RAD), Math.sin(lat * RAD), c * Math.cos(lon * RAD)];
  };
  const desdePares = (p) => {
    const salida = [];
    for (let i = 0; i < p.length; i += 2) salida.push(vector(p[i + 1], p[i]));
    return salida;
  };

  window.crearGlobo = function (canvas, alEvento) {
    const ctx = canvas.getContext('2d');
    const tierra = desdePares(MUNDO.tierra);
    const mexico = desdePares(MUNDO.mexico);
    const contorno = MUNDO.contorno.map((anillo) => anillo.map(([lon, lat]) => vector(lat, lon)));
    const destino = vector(DESTINO[1], DESTINO[2]);

    // Cada arco sigue el círculo máximo entre la ciudad y México, elevado sobre la superficie.
    const arcos = CIUDADES.map(([nombre, lat, lon], i) => {
      const origen = vector(lat, lon);
      const angulo = Math.acos(origen[0] * destino[0] + origen[1] * destino[1] + origen[2] * destino[2]);
      const altura = 0.03 + 0.3 * (angulo / Math.PI);
      const puntos = [];
      for (let k = 0; k <= 72; k++) {
        const t = k / 72;
        const a = Math.sin((1 - t) * angulo) / Math.sin(angulo);
        const b = Math.sin(t * angulo) / Math.sin(angulo);
        const r = 1 + altura * Math.sin(Math.PI * t);
        puntos.push([0, 1, 2].map((j) => (a * origen[j] + b * destino[j]) * r));
      }
      return { nombre, origen, puntos, duracion: 1.7 + angulo * 0.9 };
    });

    // Cada solicitud nace en una ciudad, viaja y se entrega en México.
    const SERVICIOS = Object.keys(window.ENLACES);
    const SALIDA = 0.45, APAGADO = 0.9, CADA = 0.55;
    let solicitudes = [], destellos = [], turno = 0, espera = 0;
    const orden = arcos.map((_, i) => (i * 11 + 3) % arcos.length); // 11 reparte las ciudades

    function lanzar(edad) {
      const arco = arcos[orden[turno++ % orden.length]];
      const s = { arco, edad: edad || 0, entregada: false, id: turno, servicio: SERVICIOS[(turno * 3) % SERVICIOS.length] };
      solicitudes.push(s);
      if (alEvento) alEvento('salida', s.id, arco.nombre, s.servicio);
    }

    function avanzar(dt) {
      espera += dt;
      if (espera >= CADA) { espera = 0; lanzar(); }
      for (const s of solicitudes) {
        s.edad += dt;
        if (!s.entregada && s.edad >= SALIDA + s.arco.duracion) {
          s.entregada = true;
          destellos.push(0);
          if (alEvento) alEvento('llegada', s.id, s.arco.nombre, s.servicio);
        }
      }
      solicitudes = solicitudes.filter((s) => s.edad < SALIDA + s.arco.duracion + APAGADO);
      destellos = destellos.map((d) => d + dt).filter((d) => d < 1);
    }

    const suave = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    function anillo(x, y, radio, alfa) {
      ctx.strokeStyle = `rgba(255,255,255,${alfa})`; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(x, y, radio, 0, 7); ctx.stroke();
    }

    function dibujarSolicitud(s) {
      const a = s.arco;
      const o = proyectar(a.origen);
      // 1. Pulso de salida en la ciudad de origen.
      if (s.edad < 1 && o[2] > 0) {
        anillo(o[0], o[1], 3 + s.edad * 16, 1 - s.edad);
        circulo(o[0], o[1], 3.2, '#fff');
      }
      const t = suave(Math.max(0, Math.min((s.edad - SALIDA) / a.duracion, 1)));
      if (t <= 0) return;
      const apagado = Math.max(0, (s.edad - SALIDA - a.duracion) / APAGADO);
      const cabeza = t * 72, fin = Math.floor(cabeza);
      // 2. La trayectoria se va trazando detrás del paquete.
      for (let k = 1; k <= fin; k++) {
        const p = proyectar(a.puntos[k - 1]), q = proyectar(a.puntos[k]);
        if (!p[3] || !q[3]) continue;
        const cerca = Math.max(0, 1 - (cabeza - k) / 18);
        ctx.strokeStyle = cerca > 0
          ? `rgba(255,255,255,${(0.45 + 0.55 * cerca) * (1 - apagado)})`
          : `rgba(150,150,150,${0.55 * (1 - apagado)})`;
        ctx.lineWidth = 1 + 2 * cerca;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      }
      if (apagado > 0) return;
      // 3. El paquete de datos.
      const h = proyectar(a.puntos[fin]);
      if (h[3]) { circulo(h[0], h[1], 7, 'rgba(255,255,255,0.28)'); circulo(h[0], h[1], 2.8, '#fff'); }
    }

    let ancho = 0, alto = 0, R = 0, cx = 0, cy = 0;
    let giro = 0, inclinacion = 22;           // grados
    let extraGiro = 0, extraIncl = 0;         // desplazamiento al arrastrar
    let sinG = 0, cosG = 1, sinI = 0, cosI = 1;
    let tiempo = 0, anterior = null, visible = true, arrastre = null;

    function medir() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ancho = canvas.clientWidth; alto = canvas.clientHeight;
      canvas.width = ancho * dpr; canvas.height = alto * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const movil = window.innerWidth <= 900;
      cx = movil ? ancho / 2 : ancho * 0.665;
      cy = movil ? alto / 2 : alto * 0.55;
      R = movil ? Math.min(ancho, alto) * 0.41 : Math.min(alto * 0.39, ancho * 0.29);
      dibujar();
    }

    // Rota un punto y lo proyecta: [x en pantalla, y en pantalla, profundidad, visible]
    function proyectar(v) {
      const x = v[0] * cosG - v[2] * sinG;
      const z0 = v[0] * sinG + v[2] * cosG;
      const y = v[1] * cosI - z0 * sinI;
      const z = v[1] * sinI + z0 * cosI;
      return [cx + x * R, cy - y * R, z, z > 0 || x * x + y * y > 1];
    }

    function trazar(lista) {
      let abierto = false;
      ctx.beginPath();
      for (const v of lista) {
        const p = proyectar(v);
        if (!p[3]) { abierto = false; continue; }
        if (abierto) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
        abierto = true;
      }
      ctx.stroke();
    }

    function circulo(x, y, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }

    function puntosTierra(lista, color, tam) {
      // Tres niveles de opacidad según la profundidad, para dar volumen.
      const grupos = [[], [], []];
      for (const v of lista) {
        const p = proyectar(v);
        if (p[2] > 0) grupos[p[2] > 0.66 ? 2 : p[2] > 0.33 ? 1 : 0].push(p);
      }
      grupos.forEach((grupo, i) => {
        ctx.fillStyle = `rgba(${color},${[0.22, 0.45, 0.7][i]})`;
        for (const p of grupo) ctx.fillRect(p[0] - tam / 2, p[1] - tam / 2, tam, tam);
      });
    }

    function esfera() {
      const halo = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.22);
      halo.addColorStop(0, 'rgba(255,255,255,0.16)');
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      circulo(cx, cy, R * 1.22, halo);
      const mar = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      mar.addColorStop(0, '#1c1c1c'); mar.addColorStop(1, '#050505');
      circulo(cx, cy, R, mar);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    }

    function dibujar() {
      // Entrada: el globo crece y gira hasta su posición.
      const e = 1 - Math.pow(1 - Math.min(1, tiempo / 2.2), 3);
      const radioFinal = R;
      R = radioFinal * (0.72 + 0.28 * e);
      const g = (giro + extraGiro - (1 - e) * 110) * RAD, i = (inclinacion + extraIncl) * RAD;
      sinG = Math.sin(g); cosG = Math.cos(g); sinI = Math.sin(i); cosI = Math.cos(i);
      ctx.clearRect(0, 0, ancho, alto);
      esfera();
      const tam = Math.max(1.2, R / 210);
      puntosTierra(tierra, '140,140,140', tam);
      puntosTierra(mexico, '255,255,255', tam * 1.25);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.2;
      contorno.forEach(trazar);

      ctx.lineCap = 'round';
      const cajas = [];
      const pm = proyectar(destino);
      if (pm[2] > 0) cajas.push([pm[0] - 10, pm[1] - 18, 110, 36]);
      ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 1;
      arcos.forEach((a) => trazar(a.puntos));
      solicitudes.forEach(dibujarSolicitud);

      for (const a of arcos) {
        const o = proyectar(a.origen);
        if (o[2] <= 0.12) continue;
        const activa = solicitudes.some((s) => s.arco === a && !s.entregada);
        circulo(o[0], o[1], activa ? 3 : 2, activa ? '#fff' : '#8a8a8a');
        ctx.font = `${activa ? 500 : 300} 11px Outfit, sans-serif`;
        const caja = [o[0] + 7, o[1] - 7, ctx.measureText(a.nombre).width, 13];
        const choca = cajas.some((c) => caja[0] < c[0] + c[2] && caja[0] + caja[2] > c[0] && caja[1] < c[1] + c[3] && caja[1] + caja[3] > c[1]);
        if (choca) continue;
        cajas.push(caja);
        ctx.fillStyle = activa ? '#fff' : `rgba(190,190,190,${Math.min(0.8, o[2])})`;
        ctx.fillText(a.nombre, caja[0], o[1] + 4);
      }
      etiquetarServicios(cajas);
      if (pm[2] > 0) marcarDestino(pm);
      R = radioFinal;
    }

    // Etiqueta con el servicio que viaja en cada solicitud.
    function etiquetarServicios(cajas) {
      ctx.font = '500 11px Outfit, sans-serif';
      for (let i = solicitudes.length - 1; i >= 0; i--) {
        const s = solicitudes[i];
        if (s.entregada) continue;
        const t = suave(Math.max(0, Math.min((s.edad - SALIDA) / s.arco.duracion, 1)));
        const h = proyectar(s.arco.puntos[Math.floor(t * 72)]);
        if (!h[3] || t > 0.85) continue;
        const w = ctx.measureText(s.servicio).width + 16;
        const caja = [h[0] - w / 2, h[1] - 29, w, 19];
        if (caja[0] < 4 || caja[0] + w > ancho - 4) continue;
        if (cajas.some((c) => caja[0] < c[0] + c[2] && caja[0] + w > c[0] && caja[1] < c[1] + c[3] && caja[1] + 19 > c[1])) continue;
        cajas.push(caja);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(caja[0], caja[1], w, 19, 10); else ctx.rect(caja[0], caja[1], w, 19);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.fillText(s.servicio, caja[0] + 8, caja[1] + 13.5);
      }
    }

    function marcarDestino(p) {
      // Onda grande por cada solicitud entregada.
      let llegada = 0;
      for (const d of destellos) {
        anillo(p[0], p[1], 6 + d * R * 0.24, 0.9 * (1 - d));
        llegada = Math.max(llegada, 1 - d);
      }
      // Ondas constantes + destello cuando aterriza una señal.
      for (let k = 0; k < 3; k++) {
        const f = (tiempo / 2.4 + k / 3) % 1;
        ctx.strokeStyle = `rgba(200,200,200,${0.7 * (1 - f)})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(p[0], p[1], 5 + f * R * 0.14, 0, 7); ctx.stroke();
      }
      const brillo = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 18 + llegada * 14);
      brillo.addColorStop(0, 'rgba(255,255,255,0.85)'); brillo.addColorStop(1, 'rgba(255,255,255,0)');
      circulo(p[0], p[1], 18 + llegada * 14, brillo);
      circulo(p[0], p[1], 4.5, '#fff');
      ctx.font = `600 ${R > 220 ? 22 : 17}px Outfit, sans-serif`;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(DESTINO[0], p[0] + 12, p[1] + 22);
      ctx.fillStyle = '#fff';
      ctx.fillText(DESTINO[0], p[0] + 12, p[1] + 22);
    }

    function cuadro(ahora) {
      const dt = anterior === null ? 0 : Math.min((ahora - anterior) / 1000, 0.05);
      anterior = ahora;
      if (visible) {
        if (ahora > 1200) {
          tiempo += dt;
          avanzar(dt);
          // El globo se mece alrededor de México para que nunca quede oculto.
          giro = DESTINO[2] + 34 * Math.sin(tiempo * 0.16);
          if (!arrastre) {
            const regreso = Math.exp(-dt * 0.8);
            extraGiro *= regreso; extraIncl *= regreso;
          }
        }
        dibujar();
      }
      requestAnimationFrame(cuadro);
    }

    canvas.addEventListener('pointerdown', (e) => {
      arrastre = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!arrastre) return;
      extraGiro -= (e.clientX - arrastre.x) * 0.3;
      extraIncl = Math.max(-60, Math.min(50, extraIncl + (e.clientY - arrastre.y) * 0.3));
      arrastre = { x: e.clientX, y: e.clientY };
    });
    ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => { arrastre = null; }));

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    new ResizeObserver(medir).observe(canvas);
    giro = DESTINO[2];
    tiempo = 0.001;
    // Arranca con solicitudes ya en camino.
    for (let i = 4; i > 0; i--) lanzar(i * 0.5);
    medir();
    requestAnimationFrame(cuadro);

      };
})();
