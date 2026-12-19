/* Faro de Alejandría. Plano de «Cómo está hecho»: las piezas apiladas de las fuentes (abajo) a la web (arriba), en perspectiva isométrica.
   Las piezas salen de las fichas del HTML (article.ficha-pieza); el control de apertura va de «montado» (cerradas, con la carcasa) a «despiece».
   Parámetros de la dirección, para enlazar o capturar: ?vista=montado|despiece  ?apertura=0..100  ?pieza=1..N */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var COS = 0.866, SEN = 0.5, W = 200, T = 22, OX = 196, M = 10;
  var APERTURA_POR_VISTA = { montado: 0, despiece: 70 };
  var params = new URLSearchParams(window.location.search);
  var raiz = document.getElementById('plano');
  var lamina = document.getElementById('plano-lamina');
  var panel = document.getElementById('panel-pieza');
  var rango = document.getElementById('apertura');
  var salida = document.getElementById('apertura-valor');
  var botonesVista = Array.prototype.slice.call(document.querySelectorAll('[data-vista]'));
  var fichas = Array.prototype.slice.call(document.querySelectorAll('.ficha-pieza'));
  if (!raiz || !lamina || !panel || !rango || !fichas.length) return;

  var PZS = fichas.map(function (f) {
    return { nombre: f.getAttribute('data-nombre'), capa: f.getAttribute('data-capa'), ficha: f };
  });
  var hora = raiz.getAttribute('data-hora') || '';

  function iso(x, y, z) { return [OX + (x - y) * COS, (x + y) * SEN - z]; }
  function poli(ps) { return 'M' + ps.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + ' Z'; }
  function el(tag, attrs, padre) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (padre) padre.appendChild(n);
    return n;
  }

  /* Grabado de la cara superior de cada pieza, en coordenadas planas 0..200. Nueve dibujos que se reparten por orden. */
  var GRABADOS = [
    function (g) {
      for (var f = 0; f < 5; f += 1) for (var c = 0; c < 6; c += 1) el('circle', { cx: 39 + c * 27, cy: 40 + f * 30, r: 5, class: 'grabado' }, g);
    },
    function (g) {
      [0, 1, 2].forEach(function (i) { el('rect', { x: 40 + i * 14, y: 36 + i * 14, width: 92, height: 112, class: 'grabado' }, g); });
      for (var l = 0; l < 5; l += 1) el('path', { d: 'M82 ' + (100 + l * 12) + 'h' + (l === 4 ? 30 : 52), class: 'grabado' }, g);
    },
    function (g) {
      el('rect', { x: 40, y: 40, width: 80, height: 80, class: 'grabado' }, g);
      el('rect', { x: 80, y: 80, width: 80, height: 80, class: 'grabado' }, g);
      el('path', { d: 'M80 80l80 80M160 80l-80 80', class: 'grabado' }, g);
    },
    function (g) {
      el('rect', { x: 34, y: 34, width: 132, height: 132, class: 'grabado' }, g);
      for (var f = 0; f < 5; f += 1) for (var c = 0; c < 5; c += 1) {
        var lleno = (f === 1 && c === 3) || (f === 2 && c === 1) || (f === 3 && c === 4) || (f === 4 && c === 2) || (f === 0 && c === 0) || (f === 2 && c === 4);
        el('rect', { x: 46 + c * 23, y: 46 + f * 23, width: 14, height: 14, class: lleno ? 'grabado-relleno' : 'grabado' }, g);
      }
    },
    function (g) {
      el('path', { d: 'M56 30h68l26 26v114H56z M124 30v26h26', class: 'grabado' }, g);
      for (var l = 0; l < 6; l += 1) el('path', { d: 'M72 ' + (76 + l * 14) + 'h' + (l % 2 ? 46 : 62), class: 'grabado' }, g);
    },
    function (g) {
      el('rect', { x: 56, y: 56, width: 88, height: 88, class: 'grabado' }, g);
      el('rect', { x: 76, y: 76, width: 48, height: 48, class: 'grabado-relleno' }, g);
      for (var p = 0; p < 5; p += 1) {
        var o = 66 + p * 17;
        el('path', { d: 'M' + o + ' 56v-18M' + o + ' 144v18M56 ' + o + 'h-18M144 ' + o + 'h18', class: 'grabado' }, g);
      }
    },
    function (g) {
      for (var l = 0; l < 3; l += 1) {
        var y = 52 + l * 40;
        el('path', { d: 'M44 ' + y + 'l10 10 18 -20', class: 'grabado' }, g);
        el('path', { d: 'M90 ' + (y + 2) + 'h66', class: 'grabado' }, g);
      }
    },
    function (g) {
      el('ellipse', { cx: 76, cy: 56, rx: 32, ry: 12, class: 'grabado' }, g);
      el('path', { d: 'M44 56v70a32 12 0 0 0 64 0v-70', class: 'grabado' }, g);
      el('path', { d: 'M44 90a32 12 0 0 0 64 0', class: 'grabado' }, g);
      el('path', { d: 'M122 70h22l8 8h20v74h-50z', class: 'grabado' }, g);
      el('path', { d: 'M122 100h50', class: 'grabado' }, g);
    },
    function (g) {
      el('rect', { x: 30, y: 36, width: 140, height: 128, class: 'grabado' }, g);
      el('path', { d: 'M30 58h140', class: 'grabado' }, g);
      el('circle', { cx: 42, cy: 47, r: 3, class: 'grabado-relleno' }, g);
      el('circle', { cx: 53, cy: 47, r: 3, class: 'grabado-relleno' }, g);
      for (var l = 0; l < 4; l += 1) el('path', { d: 'M48 ' + (82 + l * 20) + 'h' + (l === 0 ? 70 : 100), class: 'grabado' }, g);
    }
  ];

  var estrecho = window.matchMedia('(max-width: 640px)');
  var sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  var vista = params.get('vista') === 'montado' ? 'montado' : 'despiece';
  var apertura = params.has('apertura') ? Number(params.get('apertura')) : APERTURA_POR_VISTA[vista];
  if (!isFinite(apertura)) apertura = APERTURA_POR_VISTA[vista];
  apertura = Math.max(0, Math.min(100, Math.round(apertura)));
  var activa = -1;
  var animacion = null;
  var grupos = [];
  var carcasa = null;
  var svg = null;
  var L = null;

  function nombreCorto(p) { return p.nombre.length > 16 ? p.nombre.split(' ')[0] : p.nombre; }

  function dibujar() {
    var e = estrecho.matches;
    /* En estrecho: globos y nombres mayores y sin subtítulo, para que se lean a 390 px */
    L = e ? { gx: 410, r: 20, num: 22, tx: 444, nombre: 30 } : { gx: 466, r: 13, num: 13, tx: 490, nombre: 17 };
    lamina.textContent = '';
    grupos = [];
    svg = el('svg', { class: 'plano-svg', role: 'group', 'aria-labelledby': 'plano-titulo' });
    el('title', { id: 'plano-titulo' }, svg).textContent = 'Plano de Faro: ' + PZS.length + ' piezas apiladas, de las fuentes (abajo) a la web (arriba). Cada pieza es un botón.';
    PZS.forEach(function (p, i) {
      var g = el('g', { class: 'pz', role: 'button', tabindex: '0', 'aria-label': 'Pieza ' + (i + 1) + ': ' + p.nombre, 'aria-pressed': 'false', 'data-i': String(i) }, svg);
      el('path', { class: 'cara-izq', d: poli([iso(0, W, T), iso(W, W, T), iso(W, W, 0), iso(0, W, 0)]) }, g);
      el('path', { class: 'cara-der', d: poli([iso(W, 0, T), iso(W, W, T), iso(W, W, 0), iso(W, 0, 0)]) }, g);
      el('path', { class: 'cara-sup', d: poli([iso(0, 0, T), iso(W, 0, T), iso(W, W, T), iso(0, W, T)]) }, g);
      GRABADOS[i % GRABADOS.length](el('g', { transform: 'matrix(' + COS + ' ' + SEN + ' ' + (-COS) + ' ' + SEN + ' ' + OX + ' ' + (-T) + ')', 'aria-hidden': 'true' }, g));
      if (!e) {
        el('text', { class: 'rotulo-cara', transform: 'matrix(' + COS + ' ' + SEN + ' 0 1 ' + (OX - W * COS).toFixed(1) + ' ' + (W * SEN - T).toFixed(1) + ')', x: '12', y: '15', 'aria-hidden': 'true' }, g).textContent = nombreCorto(p);
      }
      var ll = el('g', { class: 'llamada', 'aria-hidden': 'true' }, g);
      var ay = W * SEN - T / 2;
      el('circle', { class: 'ancla', cx: (OX + W * COS).toFixed(1), cy: ay, r: 2.5 }, ll);
      el('line', { x1: (OX + W * COS + 5).toFixed(1), y1: ay, x2: L.gx - L.r, y2: ay }, ll);
      el('circle', { class: 'globo-svg', cx: L.gx, cy: ay, r: L.r }, ll);
      /* El tamaño va por CSSOM: la política de seguridad bloquea el atributo style. */
      var num = el('text', { class: 'num-svg', x: L.gx, y: ay + L.num * 0.35 }, ll);
      num.style.fontSize = L.num + 'px';
      num.textContent = String(i + 1);
      var nombre = el('text', { class: 'nombre-svg', x: L.tx, y: e ? ay + L.nombre * 0.34 : ay + 1 }, ll);
      nombre.style.fontSize = L.nombre + 'px';
      nombre.textContent = e ? nombreCorto(p) : p.nombre;
      var sub = null;
      if (!e) {
        sub = el('text', { class: 'sub-svg', x: L.tx, y: ay + 19 }, ll);
        sub.textContent = p.capa;
      }
      grupos.push({ g: g, sub: sub, ll: ll });
    });

    /* Carcasa: lo que se ve desde fuera, con el plano montado */
    var HC = PZS.length * T + 8;
    carcasa = el('g', { class: 'carcasa', 'aria-hidden': 'true' }, svg);
    el('path', { class: 'cara-izq', d: poli([iso(-M, W + M, HC), iso(W + M, W + M, HC), iso(W + M, W + M, -4), iso(-M, W + M, -4)]) }, carcasa);
    el('path', { class: 'cara-der', d: poli([iso(W + M, -M, HC), iso(W + M, W + M, HC), iso(W + M, W + M, -4), iso(W + M, -M, -4)]) }, carcasa);
    el('path', { class: 'cara-sup', d: poli([iso(-M, -M, HC), iso(W + M, -M, HC), iso(W + M, W + M, HC), iso(-M, W + M, HC)]) }, carcasa);
    var tapa = el('g', { transform: 'matrix(' + COS + ' ' + SEN + ' ' + (-COS) + ' ' + SEN + ' ' + OX + ' ' + (-HC) + ')' }, carcasa);
    el('rect', { x: 20, y: 24, width: 160, height: 150, class: 'grabado' }, tapa);
    el('path', { d: 'M20 48h160', class: 'grabado' }, tapa);
    el('path', { d: 'M38 74h90M38 96h124M38 118h110M38 140h70', class: 'grabado-acento' }, tapa);
    var o2 = iso(-M, W + M, HC);
    var lateral = el('g', { transform: 'matrix(' + COS + ' ' + SEN + ' 0 1 ' + o2[0].toFixed(1) + ' ' + o2[1].toFixed(1) + ')' }, carcasa);
    el('text', { x: 18, y: 46, class: 'texto-carcasa-fuerte' }, lateral).textContent = 'Faro de Alejandría';
    el('text', { x: 18, y: 68, class: 'texto-carcasa' }, lateral).textContent = hora ? 'Una edición al día, a las ' + hora : 'Una edición al día';
    el('text', { x: 18, y: 88, class: 'texto-carcasa' }, lateral).textContent = 'Sin cuentas ni seguimiento';
    lamina.appendChild(svg);
    pintarApertura();
  }

  /* La apertura separa las piezas; la vista «montado» muestra además la carcasa mientras están casi cerradas */
  function pintarApertura() {
    var gap = apertura * 0.6;
    var paso = T + gap;
    grupos.forEach(function (o, i) {
      o.g.setAttribute('transform', 'translate(0 ' + (-i * paso).toFixed(1) + ')');
      if (o.sub) o.sub.style.display = paso < 40 ? 'none' : '';
      o.ll.style.display = paso < 2 * L.r - 2 ? 'none' : ''; /* cerradas del todo, los globos se pisarían */
    });
    var op = vista === 'montado' ? Math.max(0, 1 - apertura / 22) : 0;
    carcasa.style.opacity = String(op);
    carcasa.style.display = op === 0 ? 'none' : '';
    var arriba = -(PZS.length * T + (PZS.length - 1) * gap) - 14;
    var abajo = W + 30;
    var ancho = op > 0 && estrecho.matches ? OX + W * COS + 24 : estrecho.matches ? 700 : 770;
    svg.setAttribute('viewBox', '0 ' + arriba.toFixed(0) + ' ' + ancho + ' ' + (abajo - arriba).toFixed(0));
    rango.value = String(Math.round(apertura));
    salida.textContent = Math.round(apertura) + ' %';
    rango.setAttribute('aria-valuetext', Math.round(apertura) + ' por ciento de apertura');
  }

  function guardarUrl() {
    try {
      var u = new URL(window.location.href);
      u.searchParams.set('vista', vista);
      u.searchParams.set('apertura', String(Math.round(apertura)));
      if (activa >= 0) u.searchParams.set('pieza', String(activa + 1)); else u.searchParams.delete('pieza');
      window.history.replaceState(null, '', u.toString());
    } catch (_) {}
  }

  function irA(destino, animar) {
    if (animacion) window.cancelAnimationFrame(animacion);
    if (!animar || sinMovimiento.matches) { apertura = destino; pintarApertura(); guardarUrl(); return; }
    var desde = apertura;
    var inicio = null;
    function paso(ts) {
      if (inicio === null) inicio = ts;
      var t = Math.min(1, (ts - inicio) / 420);
      apertura = desde + (destino - desde) * (1 - Math.pow(1 - t, 3));
      pintarApertura();
      if (t < 1) animacion = window.requestAnimationFrame(paso); else { apertura = destino; guardarUrl(); }
    }
    animacion = window.requestAnimationFrame(paso);
  }

  function ponerVista(v, animar) {
    vista = v;
    botonesVista.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-vista') === v ? 'true' : 'false'); });
    irA(APERTURA_POR_VISTA[v], animar);
  }

  /* El panel de la pieza elegida es una copia de su ficha del HTML: el texto no se vuelve a escribir aquí */
  function pintarPanel(i) {
    var ficha = PZS[i].ficha;
    panel.textContent = '';
    var rotulo = ficha.querySelector('.rotulo').cloneNode(true);
    var titulo = document.createElement('h2');
    titulo.textContent = PZS[i].nombre;
    panel.appendChild(rotulo);
    panel.appendChild(titulo);
    panel.appendChild(ficha.querySelector('dl').cloneNode(true));
  }

  function seleccionar(i) {
    activa = i;
    grupos.forEach(function (o, k) {
      o.g.classList.toggle('activa', k === i);
      o.g.setAttribute('aria-pressed', k === i ? 'true' : 'false');
    });
    pintarPanel(i);
    guardarUrl();
  }

  lamina.addEventListener('click', function (ev) { var g = ev.target.closest('.pz'); if (g) seleccionar(Number(g.getAttribute('data-i'))); });
  lamina.addEventListener('keydown', function (ev) {
    var g = ev.target.closest('.pz');
    if (!g) return;
    var i = Number(g.getAttribute('data-i'));
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); seleccionar(i); }
    else if (ev.key === 'ArrowUp' || ev.key === 'ArrowRight') { ev.preventDefault(); grupos[Math.min(PZS.length - 1, i + 1)].g.focus(); }
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowLeft') { ev.preventDefault(); grupos[Math.max(0, i - 1)].g.focus(); }
  });
  botonesVista.forEach(function (b) { b.addEventListener('click', function () { ponerVista(b.getAttribute('data-vista'), true); }); });
  rango.addEventListener('input', function () {
    if (animacion) window.cancelAnimationFrame(animacion);
    apertura = Number(rango.value);
    pintarApertura();
  });
  rango.addEventListener('change', guardarUrl);
  if (estrecho.addEventListener) estrecho.addEventListener('change', function () { dibujar(); if (activa >= 0) seleccionar(activa); });

  raiz.classList.add('con-plano');
  botonesVista.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-vista') === vista ? 'true' : 'false'); });
  dibujar();
  var pz = parseInt(params.get('pieza'), 10);
  seleccionar(pz >= 1 && pz <= PZS.length ? pz - 1 : 0);
})();
