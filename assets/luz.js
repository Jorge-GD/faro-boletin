/* La luz: sale del faro de la cabecera y señala lo que toca. Va detrás del texto, no ocupa sitio y se para al llegar.
   La página dice qué señalar con el aviso «luz»: { a: elemento }. */
(() => {
  'use strict';
  const capa = document.querySelector('.senal'), torre = document.querySelector('.pf-a');
  if (!capa || !torre) return;

  const SUAVE = .5;                     // segundos que tarda en alcanzar lo que señala
  const LINTERNA = [.5, .6];            // dónde está la lumbre dentro del dibujo de la torre
  const HAZ = [1000, 200], CHARCO = [600, 60];   // el tamaño en que se pintan las dos capas; aquí solo se estiran
  const [halo, haz, charco] = capa.children;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const claves = ['x', 'y', 'w', 'h'], es = { x: 0, y: 0, w: 0, h: 0 }, v = { x: 0, y: 0, w: 0, h: 0 };
  let meta = null, senala = null, foco = { x: 0, y: 0 }, antes = 0, pedido = 0;

  function mide() {
    if (!senala || !senala.isConnected) return false;
    const t = torre.getBoundingClientRect(), r = senala.getBoundingClientRect(), y = scrollY;
    if (!r.width || !t.width) return false;
    foco = { x: t.left + t.width * LINTERNA[0], y: t.top + y + t.height * LINTERNA[1] };
    meta = { x: r.left - 12, y: r.top + y - 5, w: Math.min(r.width + 24, innerWidth - r.left + 12), h: r.height + 10 };
    halo.style.transform = `translate(${foco.x}px, ${foco.y}px) scale(${(t.width / 100).toFixed(3)})`;
    return true;
  }
  function pinta() {
    const px = es.x + Math.min(64, es.w * .2), py = es.y + es.h * .7, dx = px - foco.x, dy = py - foco.y, largo = Math.hypot(dx, dy);
    haz.style.transform = `translate3d(${foco.x.toFixed(2)}px, ${foco.y.toFixed(2)}px, 0) rotate(${Math.atan2(dy, dx).toFixed(5)}rad) scale(${(largo / HAZ[0]).toFixed(4)}, ${((Math.min(es.h, 60) + 26) / HAZ[1]).toFixed(4)})`;
    charco.style.transform = `translate3d(${es.x.toFixed(2)}px, ${es.y.toFixed(2)}px, 0) scale(${(es.w / CHARCO[0]).toFixed(4)}, ${(es.h / CHARCO[1]).toFixed(4)})`;
  }

  // --- Un solo movimiento amortiguado, como el del paisaje: arranca y frena sin tirones, y cambia de destino sin parar
  function cuadro(t) {
    const dt = Math.min(.034, Math.max(.001, (t - antes) / 1000)), w = 2 / SUAVE, e = w * dt, freno = 1 / (1 + e + .48 * e * e + .235 * e ** 3);
    antes = t; pedido = 0; let parado = true;
    for (const c of claves) {
      const falta = es[c] - meta[c], empuje = (v[c] + w * falta) * dt;
      v[c] = (v[c] - w * empuje) * freno; es[c] = meta[c] + (falta + empuje) * freno;
      if (Math.abs(es[c] - meta[c]) > .2 || Math.abs(v[c]) > 2) parado = false;
    }
    if (parado) llega();
    pinta(); if (!parado) pedido = requestAnimationFrame(cuadro);
  }
  function llega() { Object.assign(es, meta); claves.forEach((c) => { v[c] = 0; }); }

  function apunta(yaMismo) {
    if (!mide()) { capa.classList.remove('encendida'); return; }
    if (yaMismo || quieto.matches || !capa.classList.contains('encendida')) { llega(); pinta(); capa.classList.add('encendida'); return; }
    if (!pedido) { antes = performance.now(); pedido = requestAnimationFrame(cuadro); }
  }
  document.addEventListener('luz', (ev) => { senala = ev.detail.a; apunta(false); });
  let ancho = 0;
  new ResizeObserver(() => { const otro = innerWidth !== ancho; ancho = innerWidth; if (senala) apunta(otro); }).observe(document.body);
})();
