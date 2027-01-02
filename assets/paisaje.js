/* El paisaje: la costa de Alejandría en tres planos, detrás del texto. Sigue a la lectura despacio y se para con ella.
   Una página puede decir en qué punto de la costa está con el aviso «paisaje»: { en: 0…1, hoja: elemento con el texto }. */
(() => {
  'use strict';
  const fondo = document.querySelector('.paisaje');
  if (!fondo) return;

  const TOPE = 96;          // px por segundo, lo más deprisa que anda el plano de cerca
  const SUAVE = .62;        // segundos que tarda en alcanzar a la lectura
  const POR_PIXEL = .08;    // cuánto anda por cada píxel de página
  const PAGINA = 240;       // y lo más que anda en una página entera
  const SALTO = 150;        // más lejos no corre: se desvanece y aparece allí
  const PLANOS = [{ clase: 'lejos', viaja: .52, tinta: .29 }, { clase: 'medio', viaja: .81, tinta: .43 }, { clase: 'cerca', viaja: 1, tinta: .6 }];
  const PARTES = [{ clase: 'suelo', sube: false, de: .28, hasta: 1, queda: .24 }, { clase: 'alto', sube: true, de: 0, hasta: .7, queda: .04 }];   // qué franja es y cuánta tinta le queda bajo el texto
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const entre = (x, a, b) => Math.min(b, Math.max(a, x));
  const acerca = (x, meta, dt, tau) => meta + (x - meta) * Math.exp(-dt / tau);

  let en = +(fondo.dataset.desde || 0), hoja = document.querySelector('main'); const franja = document.querySelectorAll('.aviso, .medida-sitio');
  let ancho = 0, x = 0, v = 0, meta = 0, luz = 0, luzMeta = 1, velo = 0, salta = false, antes = 0, pedido = 0, tinte = 0, listo = false;

  // --- Cada plano se tiñe una vez y sale en dos imágenes: el suelo y lo alto, para poder apartar lo alto donde hay texto.
  // Son imágenes y no lienzos porque mover un lienzo obliga a entregarlo entero en cada fotograma.
  for (const plano of PLANOS) {
    plano.img = new Image();
    plano.img.src = getComputedStyle(fondo.querySelector('.paisaje-' + plano.clase)).maskImage.replace(/^url\(["']?|["']?\)$/g, '');
  }
  const piezas = PARTES.flatMap((parte) => PLANOS.map((plano) => {
    const el = new Image();
    el.alt = ''; el.className = 'paisaje-' + parte.clase; el.dataset.plano = plano.clase;
    return { el: fondo.appendChild(el), plano, parte };
  }));
  function recorta({ plano: { img, tinta }, parte: { sube, de, hasta } }, color) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), w = c.width = img.naturalWidth, h = img.naturalHeight;
    c.height = Math.round(h * (hasta - de)); g.translate(0, -h * de);
    const borde = g.createLinearGradient(0, h * .7, 0, h * .28);
    borde.addColorStop(0, sube ? 'transparent' : '#000'); borde.addColorStop(1, sube ? '#000' : 'transparent');
    g.globalAlpha = tinta; g.drawImage(img, 0, 0); g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = borde; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, w, h);
    return new Promise((ok, mal) => c.toBlob((b) => {
      const lee = new FileReader();
      lee.onload = () => ok(lee.result); lee.onerror = mal; lee.readAsDataURL(b);
    }, 'image/webp', .9));
  }
  async function tine() {
    const este = ++tinte, color = getComputedStyle(fondo).color, hechas = await Promise.all(piezas.map((p) => recorta(p, color)));
    if (este !== tinte) return;
    await Promise.all(piezas.map(({ el }, i) => { el.src = hechas[i]; return el.decode(); }));
  }

  // --- Adónde va: el punto de la costa que toca, más un poco por lo leído
  function mira() {
    const caja = fondo.getBoundingClientRect(), baja = document.documentElement.scrollHeight - innerHeight, sitio = ancho - innerWidth;
    const leido = quieto.matches ? 0 : scrollY * Math.min(POR_PIXEL, PAGINA / Math.max(1, baja));
    meta = entre(en * sitio + leido, 0, sitio);
    const fin = Math.max(...[hoja, ...franja].map((e) => e.getBoundingClientRect().bottom));
    luzMeta = 1 - entre((fin - caja.top) / caja.height / .16, 0, 1);
    if (quieto.matches) { x = meta; v = 0; luz = luzMeta; velo = 1; salta = false; }
    anda();
  }
  function pinta() {
    for (const { el, plano, parte } of piezas) {
      el.style.transform = `translate3d(${(-x * plano.viaja).toFixed(2)}px, 0, 0)`;
      el.style.opacity = (velo * (parte.queda + (1 - parte.queda) * luz)).toFixed(3);
    }
  }

  // --- Un solo movimiento amortiguado: arranca y frena sin tirones, y no pasa de TOPE
  function sigue(dt) {
    const w = 2 / SUAVE, e = w * dt, freno = 1 / (1 + e + .48 * e * e + .235 * e ** 3);
    const falta = entre(x - meta, -TOPE * SUAVE, TOPE * SUAVE), empuje = (v + w * falta) * dt, destino = x - falta;
    v = (v - w * empuje) * freno; x = destino + (falta + empuje) * freno;
  }
  function cuadro(t) {
    const dt = entre((t - antes) / 1000, .001, .034); antes = t; pedido = 0;
    velo = acerca(velo, salta ? 0 : 1, dt, salta ? .11 : .45); luz = acerca(luz, luzMeta, dt, .4);
    if (salta && velo < .02) { x = meta - Math.sign(meta - x) * 26; v = 0; luz = luzMeta; salta = false; }
    if (!salta) sigue(dt);
    const parado = !salta && Math.abs(x - meta) < .15 && Math.abs(v) < 1.5 && velo > .99 && Math.abs(luz - luzMeta) < .004;
    if (parado) { x = meta; v = 0; velo = 1; luz = luzMeta; }
    pinta(); if (!parado) pedido = requestAnimationFrame(cuadro);
  }
  function anda() { if (listo && !pedido) { antes = performance.now(); pedido = requestAnimationFrame(cuadro); } }

  function mide() { ancho = piezas[0].el.offsetWidth; mira(); }
  document.addEventListener('paisaje', (ev) => {
    const lejos = ev.detail.en !== en; en = ev.detail.en; hoja = ev.detail.hoja || hoja; if (!listo) return;
    mira(); if (lejos && !quieto.matches && Math.abs(meta - x) > SALTO) salta = true;
  });
  Promise.all(PLANOS.map((p) => p.img.decode())).then(tine).then(() => {
    listo = true; mide(); x = meta; luz = luzMeta; pinta();
    let toca = 0; addEventListener('scroll', () => { toca ||= requestAnimationFrame(() => { toca = 0; mira(); }); }, { passive: true });
    addEventListener('resize', mide); new ResizeObserver(mira).observe(document.body);
    new MutationObserver(() => { velo = 0; pinta(); tine().then(mira); }).observe(document.documentElement, { attributeFilter: ['data-tema'] });
  }).catch(() => { /* sin dibujo se lee igual */ });
})();
