/* Guardadas: el cesto. Un rollo por pieza guardada, sacado de la lista, que sigue siendo el control. */
(() => {
  'use strict';
  const panel = document.querySelector('[data-panel-hoy="favoritos"]'), lista = document.getElementById('lista-favoritos'); if (!panel || !lista) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'), dedo = matchMedia('(hover: none)');
  const nodo = (t, c, p) => { const n = document.createElement(t); if (c) n.className = c; if (p) p.append(n); return n; };
  const dib = Object.fromEntries(Object.entries({
    fondo: ["tinta/cesto-fondo-dia.webp?v=3be3a43a87", "tinta/cesto-fondo-noche.webp?v=31e6ee2091"],
    frente: ["tinta/cesto-frente-dia.webp?v=0be0bc9aa3", "tinta/cesto-frente-noche.webp?v=5bbdc24209"],
    rollos: ["tinta/rollos-pie-dia.webp?v=02dc219dbf", "tinta/rollos-pie-noche.webp?v=88950a0003"]
  }).map(([k, v]) => [k, v.map((u) => { const i = new Image(); i.dataset.src = new URL(u, document.currentScript.src).href; return i; })]));
  /* Los dibujos se piden al abrir el panel: quien no guarda nada no los descarga */
  const traer = () => Object.values(dib).flat().forEach((i) => { if (!i.src) i.src = i.dataset.src; });
  /* Los 14 sitios del cesto: x de la base, plano y giro en grados. Se llenan del centro a los lados. */
  const SITIOS = [[210, 0, 0], [173, 1, -8.8], [246, 1, 7.5], [190, 0, -3.8], [229, 0, 3.8], [155, 0, -13.8], [265, 0, 13.8], [209, 1, 1.2], [173, 0, -8.8], [247, 0, 8.8], [191, 1, -5], [227, 1, 5], [147, 1, -16.2], [273, 1, 16.2]];
  const ALTO = [194, 173, 178, 224, 206, 182, 200, 156, 227, 236, 146, 151, 158, 151];   // de la base a la punta, cada rollo de la tira
  const X0 = 30, ANCHO = 360, BAJO = 380;                                                   // recorte del dibujo de 420 × 380
  const caja = nodo('div', 'ce'), lienzo = nodo('canvas', '', caja), pie = nodo('p', 'dib-pie', caja), g = lienzo.getContext('2d');
  lienzo.setAttribute('aria-hidden', 'true'); pie.setAttribute('aria-hidden', 'true'); lista.before(caja);
  /* Lo que ya estaba guardado al abrir la página no cae: solo lo que se guarde después */
  let antes = new Set(); try { if (localStorage.getItem('faro-permiso') === 'si') antes = new Set(JSON.parse(localStorage.getItem('faro-favoritos'))); } catch (_) {}
  const casilla = (id) => [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 100003, 7) % 14;
  let rollos = [], cerca = null, tocado = false, marcha = 0;   // tocado: elegido con el dedo en el dibujo
  const renglon = (id) => { const b = id && lista.querySelector(`[data-fav="${CSS.escape(id)}"]`); return b ? b.closest('li') : null; };
  const vivos = () => rollos.filter((r) => !r.sale);

  function mirar() {
    if (panel.hidden) return;
    traer();
    const ids = [...lista.querySelectorAll('li [data-fav]')].map((b) => b.dataset.fav), caben = ids.slice(0, SITIOS.length), ahora = performance.now();
    vivos().forEach((r) => { if (!caben.includes(r.id)) { r.sale = true; r.t0 = ahora; antes.delete(r.id); } });
    caben.forEach((id) => {
      if (vivos().some((r) => r.id === id)) return;
      const ocupados = new Set(vivos().map((r) => r.sitio)), sitio = SITIOS.findIndex((_, i) => !ocupados.has(i));
      rollos.push({ id, sitio, cara: casilla(id), t0: antes.has(id) ? -1e9 : ahora, sale: false, sube: 0 }); antes.delete(id);
    });
    if (cerca && !renglon(cerca)) cerca = null;
    senalar(cerca, tocado); contar(ids.length); mover();
  }
  function contar(total = lista.querySelectorAll('li [data-fav]').length) {
    pie.textContent = ''; const li = renglon(cerca);
    if (li) { nodo('b', '', pie).textContent = li.querySelector('a').textContent; if (tocado) pie.append(' Otro toque la abre.'); }
    else if (total > SITIOS.length) pie.textContent = `El cesto está lleno con las ${SITIOS.length} últimas. Hay ${total} piezas guardadas.`;
    else if (total) pie.textContent = 'Un rollo por cada pieza guardada.';
  }
  function senalar(id, conDedo = false) {
    cerca = id; tocado = conDedo;
    lista.querySelectorAll('li').forEach((li) => li.classList.toggle('ce-aqui', li === renglon(id)));
    lienzo.classList.toggle('sobre', Boolean(id)); contar(); mover();
  }

  function mover() { if (!marcha) marcha = requestAnimationFrame(paso); }
  let previo = 0;
  function paso(ahora) {
    const d = previo ? Math.min(50, ahora - previo) : 16; let sigue = false;
    rollos = rollos.filter((r) => !(r.sale && (quieto.matches || ahora - r.t0 > 450)));
    rollos.forEach((r) => {
      const fin = r.id === cerca && !r.sale ? 1 : 0; r.sube = quieto.matches ? fin : r.sube + Math.max(-d / 220, Math.min(d / 220, fin - r.sube));
      if (r.sube !== fin || (!quieto.matches && ahora - r.t0 < 600)) sigue = true;
    });
    pintar(ahora); previo = sigue ? ahora : 0; marcha = sigue ? requestAnimationFrame(paso) : 0;
  }
  /* Lo de atrás primero: es el orden de pintado y, al revés, el de señalar */
  const enOrden = () => [...rollos].sort((a, b) => SITIOS[a.sitio][1] - SITIOS[b.sitio][1] || a.sitio - b.sitio);
  function pintar(ahora = performance.now()) {
    if (panel.hidden) return;
    const vacio = !rollos.length, arriba = vacio ? 150 : 56; lienzo.style.aspectRatio = `${ANCHO} / ${BAJO - arriba}`;
    const j = document.documentElement.dataset.tema === 'noche' ? 1 : 0, dpr = Math.min(2, devicePixelRatio || 1), k = lienzo.clientWidth * dpr / ANCHO, w = Math.round(ANCHO * k), h = Math.round((BAJO - arriba) * k); if (!w) return;
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    const base = () => g.setTransform(k, 0, 0, k, -X0 * k, -arriba * k), entero = (i) => { base(); if (i.complete && i.naturalWidth) g.drawImage(i, 0, 0, 420, 380); };
    entero(dib.fondo[j]);
    const tira = dib.rollos[j];
    /* El encendido se pinta el último de los rollos: se ve entero aunque estuviera detrás de otro */
    if (tira.complete && tira.naturalWidth) enOrden().sort((a, b) => (a.id === cerca) - (b.id === cerca)).forEach((r) => {
      const [x, plano, giro] = SITIOS[r.sitio], q = quieto.matches ? 1 : Math.max(0, Math.min(1, (ahora - r.t0) / (r.sale ? 450 : 550)));
      const salto = r.sale ? -60 * q * q : -70 * (1 - q * q);
      base(); g.translate(x, 322 + 12 * plano + salto - 18 * r.sube); g.rotate(giro * Math.PI / 180);
      g.globalAlpha = r.sale ? 1 - q : Math.min(1, q * 2.5);
      if (r.sube) { g.shadowColor = j ? `rgba(255,232,168,${.95 * r.sube})` : `rgba(214,150,20,${.95 * r.sube})`; g.shadowBlur = 14 * k; g.filter = `brightness(${1 + .12 * r.sube}) sepia(${.35 * r.sube})`; }
      g.drawImage(tira, r.cara * 180, 0, 180, 540, -45, -262, 90, 270);
      g.shadowColor = 'transparent'; g.filter = 'none'; g.globalAlpha = 1;
    });
    entero(dib.frente[j]);
  }
  /* El rollo bajo el puntero: solo lo que asoma por encima del borde del cesto */
  function bajo(e) {
    const c = lienzo.getBoundingClientRect(), k = ANCHO / c.width, x = X0 + (e.clientX - c.left) * k, y = BAJO - (c.bottom - e.clientY) * k;
    if (y > 222 - 27 * ((x - 210) / 143) ** 2) return null;
    const r = enOrden().reverse().find((o) => {
      if (o.sale) return false;
      const [bx, plano, giro] = SITIOS[o.sitio], a = -giro * Math.PI / 180, dx = x - bx, dy = y - (322 + 12 * plano - 18 * o.sube), u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(u) <= 16 && v <= 0 && v >= -ALTO[o.cara];
    });
    return r ? r.id : null;
  }
  lienzo.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { const id = bajo(e); if (id !== cerca) senalar(id); } });
  lienzo.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') senalar(null); });
  lienzo.addEventListener('click', (e) => { const id = bajo(e); if (dedo.matches && id !== cerca) { senalar(id, true); return; } const li = renglon(id); if (li) li.querySelector('a').click(); });
  const de = (n) => { const li = n && n.closest && n.closest('li'), b = li && li.querySelector('[data-fav]'); return b ? b.dataset.fav : null; };
  lista.addEventListener('pointerover', (e) => senalar(de(e.target))); lista.addEventListener('pointerleave', () => senalar(null));
  lista.addEventListener('focusin', (e) => senalar(de(e.target))); lista.addEventListener('focusout', (e) => { if (!lista.contains(e.relatedTarget)) senalar(null); });
  new MutationObserver(mirar).observe(lista, { childList: true }); new MutationObserver(mirar).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => pintar()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
  Object.values(dib).flat().forEach((i) => i.addEventListener('load', () => pintar())); addEventListener('resize', () => pintar()); mirar();
})();
