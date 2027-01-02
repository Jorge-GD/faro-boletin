/* «Cómo está hecho»: el faro por dentro. Cada ficha del HTML (`article.ficha-pieza`) es una planta, de abajo arriba; la última es la linterna.
   Sin este guion, o si las fichas no son tantas como las plantas del dibujo, el texto se lee entero como una lista.
   La dirección guarda lo que se mira: ?apertura=0..100 y ?pieza=1..12 (?vista=montado abre la página con el muro puesto). */
(function () {
  'use strict';

  /* Medidas del dibujo (`faro-dentro` y `faro-fuera`, a dos píxeles por unidad): el suelo de cada planta y el radio del muro en ese suelo */
  const ANCHO = 560;
  const ALTO = 1190;
  const CENTRO = 280;
  const PLANTA = 80;
  const SUELOS = [1080, 1000, 920, 840, 760, 680, 600, 520, 440, 360, 280, 190];
  const RADIOS = [217, 205, 193, 182, 172, 162, 152, 144, 136, 129, 124, 146];
  const LINTERNA = SUELOS.length - 1;
  const RADIO_LINTERNA = 72;
  const MURO = 19;

  const ABIERTO = 85;
  const CERRADO = 8;
  const HILADAS = 41;
  const TECHO_MURO = 210;
  const PIE_MURO = 1104;

  const id = (nombre) => document.getElementById(nombre);
  const plano = id('plano');
  const fichas = [...document.querySelectorAll('.ficha-pieza')];
  if (!plano || fichas.length !== SUELOS.length) return;

  const lamina = id('plano-lamina');
  const panel = id('panel-pieza');
  const rango = id('apertura');
  const salida = id('apertura-valor');
  const vistas = [...document.querySelectorAll('[data-vista]')];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');

  function nodo(etiqueta, clase, padre) {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (padre) padre.append(n);
    return n;
  }

  /* ---------- El dibujo: por dentro, la luz de la planta y, encima, el muro ---------- */
  const caja = nodo('div', 'fd', lamina);
  const dibujo = nodo('div', 'fd-dibujo', caja);
  dibujo.setAttribute('aria-hidden', 'true');
  const halo = nodo('div', 'fd-halo', dibujo);
  nodo('div', 'fd-capa fd-dentro', dibujo);
  const luz = nodo('div', 'fd-luz', dibujo);
  const lente = nodo('div', 'fd-lente', dibujo);
  const muro = nodo('div', 'fd-capa fd-fuera', dibujo);
  const SVG = 'http://www.w3.org/2000/svg';
  const canto = document.createElementNS(SVG, 'svg');
  const linea = document.createElementNS(SVG, 'polyline');
  canto.setAttribute('class', 'fd-canto');
  canto.setAttribute('viewBox', '0 0 ' + ANCHO + ' ' + ALTO);
  canto.append(linea);
  dibujo.append(canto);

  /* La torre cabe entera en la ventana; en el teléfono se recorta por el muro para dejar sitio a los nombres */
  function medir() {
    const entre = (minimo, valor, maximo) => Math.max(minimo, Math.min(maximo, valor));
    let escala = 0.84;
    if (innerWidth <= 760) escala = entre(0.4, (innerWidth - 176) / 406, 0.62);
    else if (innerWidth >= 1100) escala = entre(0.62, (innerHeight - 96) / ALTO, 0.92);
    plano.style.setProperty('--t', escala.toFixed(3));
  }

  /* Radio del muro a una altura cualquiera, entre los radios de los dos suelos que la rodean */
  function radio(y) {
    const planta = SUELOS.findIndex((suelo) => suelo <= y);
    if (planta === 0) return RADIOS[0] + (y - SUELOS[0]) * 0.15;
    if (planta < 0 || planta === LINTERNA) return 122;
    const tramo = (y - SUELOS[planta]) / (SUELOS[planta - 1] - SUELOS[planta]);
    return RADIOS[planta] + (RADIOS[planta - 1] - RADIOS[planta]) * tramo;
  }

  /* Cada hilada de piedra sobresale o se mete un poco, y siempre lo mismo */
  function diente(hilada) {
    const s = Math.sin(hilada * 127.1 + 3.7) * 43758.5453;
    return s - Math.floor(s) - 0.5;
  }

  const porcentaje = (x, y) => ((x / ANCHO) * 100).toFixed(2) + '% ' + ((y / ALTO) * 100).toFixed(2) + '%';

  let abierto = ABIERTO;

  function pintarMuro() {
    const a = abierto / 100;
    const alto = (PIE_MURO - TECHO_MURO) / HILADAS;
    const irregular = 26 * Math.min(1, a * 12, (1 - a) * 12);
    const corte = [];
    for (let k = 0; k < HILADAS; k += 1) {
      const y = TECHO_MURO + k * alto;
      const x = CENTRO + radio(y) * (1 - 2 * a) + diente(k) * irregular;
      corte.push([x, y], [x, y + alto]);
    }
    const puesto = a < 0.004;
    const quitado = a > 0.985;
    muro.style.visibility = quitado ? 'hidden' : '';
    canto.style.visibility = quitado || puesto ? 'hidden' : '';
    muro.style.clipPath = puesto ? '' : 'polygon(' + [porcentaje(0, TECHO_MURO), ...corte.map(([x, y]) => porcentaje(x, y)), porcentaje(0, PIE_MURO)].join(', ') + ')';
    linea.setAttribute('points', corte.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' '));
  }

  function pintar() {
    pintarMuro();
    const valor = Math.round(abierto);
    rango.value = valor;
    salida.textContent = valor + ' %';
    rango.setAttribute('aria-valuetext', valor + ' por ciento de apertura');
    vistas.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.vista === 'montado') === abierto < CERRADO)));
  }

  /* ---------- Abrir y cerrar ---------- */
  let elegida = 0;
  let cuadro = 0;

  function guardar() {
    try {
      const u = new URL(location.href);
      u.searchParams.delete('vista');
      u.searchParams.set('apertura', Math.round(abierto));
      u.searchParams.set('pieza', elegida + 1);
      history.replaceState(null, '', u);
    } catch {
      /* Sin historial (página abierta desde el disco) todo lo demás funciona igual */
    }
  }

  function abrir(destino, dura) {
    cancelAnimationFrame(cuadro);
    const desde = abierto;
    let inicio = 0;
    function paso(ahora) {
      inicio = inicio || ahora;
      const q = quieto.matches ? 1 : Math.min(1, (ahora - inicio) / dura);
      abierto = desde + (destino - desde) * q * q * (3 - 2 * q);
      pintar();
      if (q < 1) cuadro = requestAnimationFrame(paso);
      else guardar();
    }
    cuadro = requestAnimationFrame(paso);
  }

  /* ---------- Las plantas ---------- */
  const lista = nodo('ol', 'fd-pisos');
  const botones = fichas.map((ficha, i) => {
    const b = nodo('button', '', nodo('li', '', lista));
    b.type = 'button';
    b.style.setProperty('--techo', SUELOS[i] - PLANTA);
    b.style.setProperty('--r', i === LINTERNA ? RADIO_LINTERNA : RADIOS[i]);
    nodo('span', 'fd-num', b).textContent = i + 1;
    nodo('span', 'fd-nombre', b).textContent = ficha.dataset.nombre;
    b.addEventListener('click', () => elegir(i));
    return b;
  });
  caja.append(lista);

  function alumbrar(i) {
    const arriba = i === LINTERNA;
    luz.classList.toggle('vista', !arriba);
    halo.classList.toggle('vista', arriba);
    lente.classList.toggle('vista', arriba);
    if (arriba) return;
    const suelo = SUELOS[i];
    const techo = suelo - PLANTA + 2;
    const deTecho = radio(techo) - MURO;
    const deSuelo = radio(suelo) - MURO;
    luz.style.clipPath = 'polygon(' + [
      porcentaje(CENTRO - deTecho, techo), porcentaje(CENTRO + deTecho, techo),
      porcentaje(CENTRO + deSuelo, suelo), porcentaje(CENTRO - deSuelo, suelo),
    ].join(', ') + ')';
    luz.style.setProperty('--ly', (((suelo - PLANTA / 2) / ALTO) * 100).toFixed(2) + '%');
  }

  /* El panel es una copia de la ficha del HTML, que es donde está escrito el texto, y un botón para subir a la planta siguiente */
  function escribirPanel(i) {
    const ficha = fichas[i];
    panel.textContent = '';
    panel.append(ficha.querySelector('.rotulo').cloneNode(true));
    nodo('h2', '', panel).textContent = ficha.dataset.nombre;
    panel.append(ficha.querySelector('dl').cloneNode(true));
    if (i === LINTERNA) return;
    const subir = nodo('button', 'fd-subir', panel);
    subir.type = 'button';
    subir.textContent = 'Sube a la planta ' + (i + 2) + ': ' + fichas[i + 1].dataset.nombre;
    subir.addEventListener('click', () => {
      elegir(i + 1);
      (panel.querySelector('.fd-subir') || botones[LINTERNA]).focus({ preventScroll: true });
    });
  }

  function ensenar(i) {
    elegida = i;
    botones.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    escribirPanel(i);
    alumbrar(i);
  }

  function elegir(i) {
    ensenar(i);
    if (abierto < 40) abrir(ABIERTO, 700);
    else guardar();
    const r = panel.getBoundingClientRect();
    if (innerWidth < 1100 && r.top > innerHeight - 160) panel.scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth', block: 'center' });
  }

  lista.addEventListener('keydown', (e) => {
    const paso = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    const desde = botones.indexOf(e.target.closest('button'));
    if (!paso || desde < 0) return;
    e.preventDefault();
    botones[Math.max(0, Math.min(LINTERNA, desde + paso))].focus();
  });
  vistas.forEach((b) => b.addEventListener('click', () => abrir(b.dataset.vista === 'montado' ? 0 : ABIERTO, 1100)));
  rango.addEventListener('input', () => {
    cancelAnimationFrame(cuadro);
    abierto = Number(rango.value);
    pintar();
  });
  rango.addEventListener('change', guardar);
  addEventListener('resize', medir);

  /* ---------- Al llegar ---------- */
  function loQueDiceLaDireccion() {
    const params = new URLSearchParams(location.search);
    const pieza = parseInt(params.get('pieza'), 10);
    const apertura = parseInt(params.get('apertura'), 10);
    if (params.get('vista') === 'montado') abierto = 0;
    if (apertura >= 0 && apertura <= 100) abierto = apertura;
    return pieza >= 1 && pieza <= fichas.length ? pieza - 1 : 0;
  }

  plano.classList.add('con-plano');
  medir();
  ensenar(loQueDiceLaDireccion());
  pintar();
})();
