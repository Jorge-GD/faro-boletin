/* Faro de Alejandría. Herramientas: lo que añade el JavaScript a una página que ya se lee entera sin él.
   Parte 1: solo se ve una estación cada vez, con su dibujo y los botones Anterior y Siguiente; el plano de la izquierda las enlaza.
   Parte 2: una idea cada vez, con su lámina dibujada y sus cuatro pasos. Parte 3: solo la herramienta elegida, la matriz plegada
   tras «Comparar herramientas» y un botón para copiar cada orden. Nada se mueve solo: cada transición la pone un clic,
   y con movimiento reducido no hay ninguna.
   Parámetros de la URL, para enlazar: ?estacion=1..8  &concepto=harness|loop|context|orquestacion  &paso=1..4  &herramienta=<id>
   y, en el ancla, #p-<herramienta>-<patrón> para ir a una orden. La página escribe estacion cuando se mira el recorrido
   y concepto y paso cuando se miran las ideas; con concepto en la dirección se abren las ideas. */
(function () {
  'use strict';

  if (!document.body.classList.contains('pagina-herramientas')) return;
  var NS = 'http://www.w3.org/2000/svg';
  var params = new URLSearchParams(window.location.search);
  var sinMov = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ORDEN_ICONOS = ['memoria', 'plan', 'objetivo', 'agentes', 'ganchos', 'revision', 'sin_interfaz', 'mcp'];
  var PASOS_POR_IDEA = 4;

  function $(id) { return document.getElementById(id); }
  function todos(selector, desde) { return Array.prototype.slice.call((desde || document).querySelectorAll(selector)); }
  function el(tag, attrs, padre) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (padre) padre.appendChild(n);
    return n;
  }
  function h(tag, clase, texto, padre) {
    var n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== null && texto !== undefined) n.textContent = texto;
    if (padre) padre.appendChild(n);
    return n;
  }
  function limitar(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function irA(nodo) { nodo.scrollIntoView({ behavior: sinMov.matches ? 'auto' : 'smooth', block: 'start' }); }

  /* ------------------------------------------------------------------
     Los dibujos de las estaciones, en una caja de 84 x 72 centrada en (0,0)
     ------------------------------------------------------------------ */
  var GLIFOS = [
    function (g) {
      [0, 1, 2].forEach(function (i) { el('rect', { x: -22 + i * 8, y: -26 + i * 8, width: 36, height: 44, class: 'grabado' + (i === 2 ? ' papel' : '') }, g); });
      [0, 1, 2, 3].forEach(function (l) { el('path', { d: 'M-4 ' + (-8 + l * 7) + 'h' + (l === 3 ? 12 : 22), class: 'grabado' }, g); });
    },
    function (g) {
      el('rect', { x: -26, y: -28, width: 52, height: 56, class: 'grabado papel' }, g);
      [0, 1, 2].forEach(function (l) {
        var y = -16 + l * 17;
        el('rect', { x: -18, y: y - 5, width: 10, height: 10, class: 'grabado' }, g);
        el('path', { d: 'M-2 ' + y + 'h' + (l === 1 ? 14 : 20), class: 'grabado' }, g);
      });
      el('path', { d: 'M-17 -17l3 4 6 -8', class: 'grabado-acento' }, g);
    },
    function (g) {
      el('circle', { cx: 0, cy: 0, r: 24, class: 'grabado' }, g);
      el('circle', { cx: 0, cy: 0, r: 15, class: 'grabado' }, g);
      el('circle', { cx: 0, cy: 0, r: 6, class: 'grabado-relleno-acento' }, g);
      el('path', { d: 'M-34 -24a40 40 0 0 1 22 -14', class: 'grabado-acento' }, g);
      el('path', { d: 'M-17 -37l5 -1 -2 5', class: 'grabado-acento' }, g);
    },
    function (g) {
      el('circle', { cx: -30, cy: 0, r: 5, class: 'grabado papel' }, g);
      [-20, 0, 20].forEach(function (y) {
        el('path', { d: 'M-25 0 C-8 0 -12 ' + y + ' 8 ' + y + 'h20', class: 'grabado' }, g);
        el('path', { d: 'M22 ' + (y - 4) + 'l6 4 -6 4', class: 'grabado' }, g);
        el('rect', { x: 32, y: y - 4, width: 8, height: 8, class: 'grabado-relleno' }, g);
      });
    },
    function (g) {
      el('path', { d: 'M-34 -28h68', class: 'grabado' }, g);
      el('path', { d: 'M-12 -28v-4M12 -28v-4', class: 'grabado' }, g);
      el('path', { d: 'M0 -28v34a11 11 0 0 0 22 0v-9', class: 'grabado' }, g);
      el('path', { d: 'M17 -8l5 -6 5 6', class: 'grabado' }, g);
      el('rect', { x: -30, y: 6, width: 26, height: 16, class: 'grabado papel' }, g);
      el('path', { d: 'M-25 14h16', class: 'grabado-acento' }, g);
    },
    function (g) {
      el('circle', { cx: -6, cy: -6, r: 20, class: 'grabado papel' }, g);
      el('path', { d: 'M9 9l20 20', class: 'grabado', 'stroke-width': 4 }, g);
      el('path', { d: 'M-16 -6l7 8 12 -15', class: 'grabado-acento' }, g);
    },
    function (g) {
      el('rect', { x: -36, y: -26, width: 72, height: 52, class: 'grabado papel' }, g);
      el('path', { d: 'M-36 -14h72', class: 'grabado' }, g);
      el('path', { d: 'M-28 -2l8 6 -8 6', class: 'grabado-acento' }, g);
      el('path', { d: 'M-12 12h14', class: 'grabado-acento' }, g);
      el('path', { d: 'M6 -2h22M6 6h16', class: 'grabado' }, g);
    },
    function (g) { /* MCP: servidores enchufados */
      [-18, 0, 18].forEach(function (y) {
        el('path', { d: 'M-22 ' + (y - 6) + 'v12a22 6 0 0 0 44 0v-12', class: 'grabado papel' }, g);
        el('ellipse', { cx: 0, cy: y - 6, rx: 22, ry: 6, class: 'grabado papel' }, g);
      });
      el('path', { d: 'M-34 0h-6', class: 'grabado-acento' }, g);
    }
  ];

  /* ------------------------------------------------------------------
     Los dibujos de las cuatro láminas, en una caja de 520 x 470
     ------------------------------------------------------------------ */
  var idPunta = 'punta';
  var reg = [];
  function tx(g, x, y, lineas, clase, ancla) {
    var t = el('text', { x: x, y: y, class: clase || 'tt', 'text-anchor': ancla || 'middle' }, g);
    String(lineas).split('|').forEach(function (l, k) { el('tspan', { x: x, dy: k === 0 ? 0 : 18 }, t).textContent = l; });
    return t;
  }
  function pz(svg, desde, hasta) {
    var g = el('g', { class: 'pz' }, svg);
    reg.push({ g: g, desde: desde, hasta: hasta || 9 });
    return g;
  }
  function caja(g, x, y, w, hh, cl) { return el('rect', { x: x, y: y, width: w, height: hh, class: cl || 'caja' }, g); }
  function flecha(g, d, cl) { return el('path', { d: d, class: cl || 'fl', 'marker-end': 'url(#' + idPunta + ')' }, g); }
  function polar(cx, cy, r, a) { var t = a * Math.PI / 180; return [cx + r * Math.sin(t), cy - r * Math.cos(t)]; }
  function arco(cx, cy, r, a0, a1) {
    var p0 = polar(cx, cy, r, a0), p1 = polar(cx, cy, r, a1);
    return 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
  }
  function punta(svg) {
    var d = el('defs', {}, svg);
    var m = el('marker', { id: idPunta, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 8, markerHeight: 8, orient: 'auto-start-reverse' }, d);
    el('path', { d: 'M1 1L9 5L1 9', class: 'punta' }, m);
  }

  var DIBUJOS = {
    harness: function (svg) {
      var cx = 246, cy = 225;
      el('circle', { cx: cx, cy: cy, r: 44, class: 'caja' }, svg);
      tx(svg, cx, cy + 5, 'Modelo', 'tt');
      var rot = [['Instrucciones', cx, 96, 'middle'], ['Comprobaciones|automáticas', cx + 120, cy - 4, 'start'], ['Estado del trabajo', cx, 362, 'middle'], ['Herramientas', cx - 120, cy + 5, 'end']];
      for (var k = 0; k < 4; k += 1) {
        var a0 = 90 * k - 39, a1 = 90 * k + 39;
        el('path', { d: arco(cx, cy, 100, a0, a1), class: 'arco-base' }, svg);
        var g = pz(svg, k + 1);
        el('path', { d: arco(cx, cy, 100, a0, a1), class: 'arco-fuerte' }, g);
        tx(svg, rot[k][1], rot[k][2], rot[k][0], 'tt etq', rot[k][3]);
      }
      var g1 = pz(svg, 1);
      tx(g1, 504, 24, 'el agente|se equivoca', 'tt peq', 'end');
      flecha(g1, 'M446 58L336 140', 'fl');
      var g2 = pz(svg, 1);
      tx(g2, 14, 424, 'arreglas el anillo,|no solo el fallo', 'tt peq', 'start');
      flecha(g2, 'M92 396C100 352 135 330 168 308', 'fl discontinua');
    },
    loop: function (svg) {
      tx(svg, 260, 26, 'tú diseñas el círculo, no cada vuelta', 'tt peq');
      var N = [[190, 55, 'Encuentra|el trabajo'], [340, 190, 'El agente|lo hace'], [190, 325, 'Otro lo|comprueba'], [40, 190, 'Anota|el estado']];
      var A = ['M336 80C382 80 410 120 410 184', 'M410 246C410 312 382 350 336 350', 'M184 350C138 350 110 312 110 246', 'M110 184C110 120 138 80 184 80'];
      N.forEach(function (n, i) {
        var g = pz(svg, i + 1);
        caja(g, n[0], n[1], 140, 50, 'caja');
        tx(g, n[0] + 70, n[1] + 22, n[2], 'tt etq');
        if (i > 0) { var ga = pz(svg, i + 1); flecha(ga, A[i - 1], 'fl'); }
      });
      var gv = pz(svg, 4); flecha(gv, A[3], 'fl');
      var gn = pz(svg, 4);
      caja(gn, 210, 183, 100, 64, 'caja papel');
      tx(gn, 260, 211, 'estado|en disco', 'tt peq');
      ['M260 183V105', 'M260 247V325', 'M310 215H340', 'M210 215H180'].forEach(function (d) { el('path', { d: d, class: 'fl fina' }, gn); });
      var gd = pz(svg, 4);
      flecha(gd, 'M70 246V388', 'fl discontinua');
      tx(gd, 62, 322, 'si se|cumple', 'tt peq', 'end');
      caja(gd, 12, 392, 160, 46, 'caja salida');
      tx(gd, 92, 411, 'Condición cumplida:|para', 'tt peq');
      tx(svg, 210, 410, 'tope de turnos', 'tt peq', 'start');
      caja(svg, 210, 420, 290, 14, 'barra-marco');
      var r = el('rect', { x: 210, y: 420, width: 290, height: 14, class: 'barra-llena' }, svg);
      reg.push({ barra: r });
    },
    context: function (svg) {
      tx(svg, 160, 40, 'Contexto del modelo', 'tt etq');
      caja(svg, 30, 56, 260, 366, 'ventana');
      var linea = pz(svg, 1);
      el('path', { d: 'M30 112H290', class: 'fl discontinua fina' }, linea);
      var foco = pz(svg, 3);
      tx(foco, 160, 90, 'se pierde el foco', 'tt peq');
      var P = [['Instrucciones', 372, 38, 1, null], ['Ficheros leídos', 306, 66, 1, 'sub'], ['Herramientas', 250, 56, 2, 'mcp'], ['Resultados', 154, 96, 2, 'notas'], ['Más resultados', 112, 42, 3, null]];
      P.forEach(function (p) {
        var g = pz(svg, p[3]);
        var r = caja(g, 40, p[1], 240, p[2], 'caja pieza' + (p[4] ? ' saca-' + p[4] : ''));
        tx(g, 160, p[1] + p[2] / 2 + 5, p[0], 'tt');
        if (p[4]) reg.push({ saca: g, clase: p[4] });
      });
      var S = [[352, 'un subagente lo|busca y resume', 'Varios agentes'], [272, 'menos|herramientas', 'MCP'], [192, 'notas|en un fichero', 'Memoria']];
      S.forEach(function (s) {
        var g = pz(svg, 4);
        flecha(g, 'M290 ' + s[0] + 'H334', 'fl');
        tx(g, 344, s[0] - 4, s[1], 'tt etq', 'start');
        tx(g, 344, s[0] + 40, 'estación: ' + s[2], 'tt peq gris', 'start');
      });
    },
    orquestacion: function (svg) {
      var arriba = el('g', { class: 'orq-top' }, svg);
      caja(arriba, 150, 44, 220, 84, 'caja orq-caja');
      var tTop = tx(arriba, 260, 76, 'Orquestador', 'tt etq');
      var tSub = tx(arriba, 260, 100, 'planifica y reparte', 'tt peq');
      var tNivel = tx(arriba, 260, 120, 'fuerte', 'tt nivel');
      reg.push({ nivel: tNivel });
      var E = [30, 190, 350];
      var rectas = el('g', { class: 'vias vias-fuerte' }, svg), tuercen = el('g', { class: 'vias vias-debil' }, svg);
      [[205, 100], [260, 260], [315, 420]].forEach(function (p, i) {
        flecha(rectas, 'M' + p[0] + ' 130L' + p[1] + ' 246', 'fl');
        var xs = [196, 270, 330][i], xe = p[1];
        flecha(tuercen, 'M' + p[0] + ' 130L' + xs + ' 168L' + (xe - 38 + i * 38) + ' 192L' + xe + ' 246', 'fl discontinua');
      });
      E.forEach(function (x) {
        caja(svg, x, 250, 140, 56, 'caja');
        tx(svg, x + 70, 272, 'Ejecutor', 'tt etq');
        tx(svg, x + 70, 296, 'rápido y barato', 'tt peq gris');
      });
      var gb = pz(svg, 2);
      tx(gb, 260, 340, 'acierto del conjunto en un estudio', 'tt peq');
      caja(gb, 100, 352, 240, 18, 'barra-marco');
      var llena = el('rect', { x: 100, y: 352, width: 240, height: 18, class: 'barra-llena' }, gb);
      var val = tx(gb, 352, 366, 'dos de cada tres', 'tt etq', 'start');
      var tit = el('title', {}, val);
      reg.push({ orqbarra: llena, orqval: val, orqtit: tit });
      var gt = pz(svg, 2);
      tx(gt, 260, 394, 'Estudio PEAR, tareas que no son de código', 'tt peq gris');
      var fijo = pz(svg, 1);
      el('rect', { x: 20, y: 412, width: 480, height: 46, class: 'caja hueco' }, fijo);
      tx(fijo, 260, 440, 'coste total con el débil al mando: sin dato publicado', 'tt peq');
      reg.push({ orqorq: svg });
    }
  };

  function glifo(id, tam) {
    var s = el('svg', { viewBox: '-44 -40 88 80', width: tam, height: tam * 80 / 88, class: 'glifo', 'aria-hidden': 'true', focusable: 'false' });
    GLIFOS[ORDEN_ICONOS.indexOf(id)](el('g', {}, s));
    return s;
  }

  /* ------------------------------------------------------------------
     Lo que ya está en la página: estaciones, ideas, herramientas
     ------------------------------------------------------------------ */
  document.body.classList.add('con-js');
  var viaje = $('viaje');
  var estaciones = todos('[data-estacion]');
  var itemsMetro = todos('.metro-item');
  var ideas = todos('.idea');
  var pestanas = todos('.con-tab');
  var herramientas = todos('.herr-btn').map(function (b) { return b.getAttribute('data-herr'); });
  var columnas = todos('.herr-col');
  var botonesHerr = todos('.herr-btn');
  var nombresDeIdea = ideas.map(function (i) { return i.querySelector('h3').textContent; });

  var en = params.get('estacion') ? limitar((parseInt(params.get('estacion'), 10) || 1) - 1, 0, estaciones.length - 1) : 0;
  var cIdx = Math.max(0, ideas.map(function (i) { return i.getAttribute('data-concepto'); }).indexOf(params.get('concepto')));
  var paso = limitar(parseInt(params.get('paso'), 10) || 1, 1, PASOS_POR_IDEA);
  var herr = herramientas.indexOf(params.get('herramienta')) >= 0 ? params.get('herramienta') : herramientas[0];
  var patronMarcado = null;
  var modoActual = 'recorrido';

  function guardar() {
    var q = new URLSearchParams();
    if (modoActual === 'ideas') {  // solo lo que el lector está mirando: una dirección con «concepto» abre las ideas al recargar
      q.set('concepto', ideas[cIdx].getAttribute('data-concepto'));
      q.set('paso', String(paso));
    } else {
      q.set('estacion', String(en + 1));
    }
    q.set('herramienta', herr);
    try { window.history.replaceState(null, '', '?' + q.toString() + window.location.hash); } catch (_) { /* sin historial */ }
  }
  function modo(m) { modoActual = m; viaje.setAttribute('data-modo', m); }

  /* ---- Parte 1: el plano vertical y la estación activa ---- */
  var ESTACIONES_DE_RUTA = estaciones.length - 1;

  function esLateral(i) { return itemsMetro[i].classList.contains('lateral'); }
  function nombreDeEstacion(i) { return estaciones[i].querySelector('h3').textContent; }

  estaciones.forEach(function (art, i) {
    var dib = h('div', 'est-dibujo');
    dib.appendChild(glifo(art.getAttribute('data-icono'), 150));
    art.insertBefore(dib, art.firstChild);
    var mandos = h('div', 'mandos');
    mandos.setAttribute('role', 'group'); mandos.setAttribute('aria-label', 'Moverse por el recorrido');
    var ant = h('button', 'boton-marco', 'Anterior', mandos); ant.type = 'button'; ant.disabled = i === 0;
    h('p', 'mandos-pos rotulo', esLateral(i) ? 'ramal MCP' : (i + 1) + ' de ' + ESTACIONES_DE_RUTA, mandos);
    var sig = h('button', 'boton-lleno', i === estaciones.length - 1 ? 'Siguiente: cuatro ideas' : 'Siguiente', mandos); sig.type = 'button';
    art.querySelector('.est-texto').insertAdjacentElement('afterend', mandos);
    ant.addEventListener('click', function () { irEstacion(i - 1); });
    sig.addEventListener('click', function () { if (i === estaciones.length - 1) irA($('conceptos')); else irEstacion(i + 1); });
  });
  itemsMetro.forEach(function (li, i) {
    li.querySelector('.metro-ico').appendChild(glifo(estaciones[i].getAttribute('data-icono'), 44));
    li.querySelector('.metro-btn').addEventListener('click', function (ev) { ev.preventDefault(); irEstacion(i); irA($('recorrido')); });
  });

  function textoActual() {
    $('metro-actual').textContent = modoActual === 'ideas'
      ? 'Idea ' + (cIdx + 1) + ' de ' + ideas.length + ': ' + nombresDeIdea[cIdx] + '. Las estaciones con aro son las que mejora.'
      : (esLateral(en) ? 'Ramal MCP: ' : 'Estación ' + (en + 1) + ' de ' + ESTACIONES_DE_RUTA + ': ') + nombreDeEstacion(en);
  }
  function pintarMetro() {
    var tocadas = todos('.toca-fila a', ideas[cIdx]).map(function (a) { return a.getAttribute('href').slice(5); });
    itemsMetro.forEach(function (li, i) {
      var id = estaciones[i].id.slice(4);
      li.classList.toggle('hecha', modoActual === 'recorrido' && !esLateral(i) && i < en);
      li.classList.toggle('activa', modoActual === 'recorrido' && i === en);
      li.classList.toggle('toca', tocadas.indexOf(id) >= 0);
      li.querySelector('.metro-btn').setAttribute('aria-current', modoActual === 'recorrido' && i === en ? 'step' : 'false');
    });
  }
  function irEstacion(i) {
    modo('recorrido');
    en = limitar(i, 0, estaciones.length - 1);
    estaciones.forEach(function (art, k) { art.classList.toggle('activa', k === en); });
    pintarMetro();
    textoActual();
    guardar();
  }

  /* ---- Parte 2: una idea cada vez, con su lámina ---- */
  var dibujos = {};
  ideas.forEach(function (idea) {
    var id = idea.getAttribute('data-concepto');
    reg = [];
    idPunta = 'punta-' + id;
    var svg = el('svg', { viewBox: '0 0 520 470', class: 'sv sv-' + id, 'aria-hidden': 'true', focusable: 'false' }, idea.querySelector('.con-svg'));
    punta(svg);
    DIBUJOS[id](svg);
    dibujos[id] = reg;
  });

  function pintarDibujo() {
    var idea = ideas[cIdx], id = idea.getAttribute('data-concepto');
    dibujos[id].forEach(function (r) {
      if (r.g) {
        r.g.classList.toggle('on', paso >= r.desde && paso <= r.hasta);
        r.g.classList.toggle('ahora', paso === r.desde);
      } else if (r.barra) {
        r.barra.style.transform = 'scaleX(' + (paso * 0.25) + ')';
      } else if (r.saca) {
        r.saca.classList.toggle('saca', paso >= 4);
      } else if (r.orqbarra) {
        var debil = paso === 3;
        r.orqbarra.style.transform = 'scaleX(' + (debil ? 0.3381 : 0.6437) + ')';
        r.orqval.firstChild.textContent = debil ? 'uno de cada tres' : 'dos de cada tres';
        r.orqtit.textContent = debil ? 'En el estudio: 34 % de acierto' : 'En el estudio: 64 % de acierto';
      } else if (r.nivel) {
        r.nivel.textContent = paso === 3 ? 'débil' : 'fuerte';
      } else if (r.orqorq) {
        r.orqorq.classList.toggle('debil', paso === 3);
      }
    });
    var alt = idea.querySelector('.solo-lector');
    if (!alt.hasAttribute('data-lamina')) alt.setAttribute('data-lamina', alt.textContent);
    alt.textContent = alt.getAttribute('data-lamina') + ' Paso ' + paso + ' de ' + PASOS_POR_IDEA + ': ' + idea.querySelectorAll('[data-paso]')[paso - 1].textContent.trim();
    idea.querySelector('.con-svg').setAttribute('data-paso', String(paso));
  }

  ideas.forEach(function (idea, i) {
    var texto = idea.querySelector('.con-texto'), lista = idea.querySelector('.pasos-lista');
    var tira = h('div', 'pasos');
    tira.setAttribute('role', 'group'); tira.setAttribute('aria-label', 'Pasos de la lámina');
    for (var k = 1; k <= PASOS_POR_IDEA; k += 1) {
      var b = h('button', 'paso-btn', String(k), tira);
      b.type = 'button';
      b.setAttribute('aria-label', 'Paso ' + k + ' de ' + PASOS_POR_IDEA);
      b.setAttribute('data-k', String(k));
    }
    tira.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) irConcepto(i, parseInt(b.getAttribute('data-k'), 10)); });
    lista.insertAdjacentElement('beforebegin', tira);
    var tras = lista;
    if (idea.getAttribute('data-concepto') === 'orquestacion') {
      var sw = h('div', 'conmutador');
      sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Quién planifica');
      h('span', 'rotulo', 'Quién planifica', sw);
      [['Fuerte arriba', 2], ['Débil arriba', 3]].forEach(function (o) {
        var bt = h('button', 'boton', o[0], sw);
        bt.type = 'button'; bt.setAttribute('data-k', String(o[1]));
        bt.addEventListener('click', function () { irConcepto(i, o[1]); });
      });
      lista.insertAdjacentElement('afterend', sw);
      tras = sw;
    }
    var mandos = h('div', 'mandos mandos-con');
    var ant = h('button', 'boton-marco', 'Anterior', mandos); ant.type = 'button';
    h('p', 'mandos-pos rotulo', '', mandos);
    var ultima = i === ideas.length - 1;
    var sig = h('button', 'boton-lleno', '', mandos); sig.type = 'button';
    tras.insertAdjacentElement('afterend', mandos);
    ant.addEventListener('click', function () { if (paso > 1) irConcepto(i, paso - 1); else irConcepto(i - 1, PASOS_POR_IDEA); });
    sig.addEventListener('click', function () {
      if (paso < PASOS_POR_IDEA) irConcepto(i, paso + 1);
      else if (!ultima) irConcepto(i + 1, 1);
      else irA($('elige'));
    });
  });

  function irConcepto(i, p) {
    modo('ideas');
    cIdx = limitar(i, 0, ideas.length - 1);
    paso = limitar(p || 1, 1, PASOS_POR_IDEA);
    ideas.forEach(function (idea, k) {
      var activa = k === cIdx;
      idea.classList.toggle('activa', activa);
      if (!activa) return;
      todos('[data-paso]', idea).forEach(function (li, n) { li.classList.toggle('activo', n === paso - 1); });
      todos('.paso-btn', idea).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === String(paso) ? 'true' : 'false'); });
      todos('.conmutador .boton', idea).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === String(paso) ? 'true' : 'false'); });
      var mandos = idea.querySelector('.mandos-con');
      mandos.querySelector('.boton-marco').disabled = k === 0 && paso === 1;
      mandos.querySelector('.mandos-pos').textContent = 'Paso ' + paso + ' de ' + PASOS_POR_IDEA;
      mandos.querySelector('.boton-lleno').textContent = k === ideas.length - 1 && paso === PASOS_POR_IDEA ? 'Siguiente: tu herramienta' : (paso === PASOS_POR_IDEA ? 'Siguiente idea' : 'Siguiente');
    });
    pestanas.forEach(function (t, k) { t.setAttribute('aria-current', k === cIdx ? 'true' : 'false'); });
    pintarDibujo();
    pintarMetro();
    textoActual();
    guardar();
  }
  pestanas.forEach(function (t, i) { t.addEventListener('click', function (ev) { ev.preventDefault(); irConcepto(i, 1); }); });

  /* Desde una estación, a las ideas que la mejoran; desde una idea, a las estaciones que mejora. */
  todos('.est-cuerpo .chips a').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      irConcepto(ideas.indexOf($(a.getAttribute('href').slice(1))), 1);
      irA($('conceptos'));
    });
  });
  todos('.toca-fila a').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      irEstacion(estaciones.indexOf($(a.getAttribute('href').slice(1))));
      irA($('recorrido'));
    });
  });

  /* ---- Parte 3: elige tu herramienta ---- */
  function copiar(texto, boton, aviso) {
    function ok() {
      boton.textContent = 'Copiada';
      aviso.textContent = 'Copiada';
      window.setTimeout(function () { boton.textContent = 'Copiar'; aviso.textContent = ''; }, 1800);
    }
    function respaldo() {
      var ta = document.createElement('textarea');
      ta.value = texto; ta.setAttribute('readonly', ''); ta.className = 'copia-oculta';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (_) { /* sin portapapeles */ }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(ok, respaldo);
    else respaldo();
  }
  todos('.orden-fila').forEach(function (fila) {
    var pre = fila.nextElementSibling;  // el bloque de código que viene justo debajo
    var que = fila.querySelector('.rotulo').textContent;
    var btn = h('button', 'boton copiar', 'Copiar', fila); btn.type = 'button';
    btn.setAttribute('aria-label', 'Copiar: ' + que);
    var av = h('span', 'solo-lector', '', fila); av.setAttribute('role', 'status');
    btn.addEventListener('click', function () { copiar(pre.textContent, btn, av); });
  });

  var celdas = todos('a.celda');
  function pintarHerr() {
    botonesHerr.forEach(function (b) { b.setAttribute('aria-current', b.getAttribute('data-herr') === herr ? 'true' : 'false'); });
    columnas.forEach(function (c) { c.classList.toggle('activa', c.id === 'herr-' + herr); });
    todos('.patron').forEach(function (p) { p.classList.toggle('marcado', p.id === 'p-' + herr + '-' + patronMarcado); });
    celdas.forEach(function (c) {
      var sel = c.getAttribute('data-herr') === herr && (!patronMarcado || c.getAttribute('data-patron') === patronMarcado);
      c.setAttribute('aria-current', sel ? 'true' : 'false');
    });
    todos('.col-btn').forEach(function (b) { b.setAttribute('aria-current', b.getAttribute('data-herr') === herr ? 'true' : 'false'); });
    var primera = celdas.filter(function (c) { return c.getAttribute('data-herr') === herr && c.getAttribute('data-patron') === (patronMarcado || c.getAttribute('data-patron')); })[0] || celdas[0];
    celdas.forEach(function (c) { c.tabIndex = c === primera ? 0 : -1; });
  }
  function elegirHerr(id, patron) {
    herr = id;
    patronMarcado = patron || null;
    pintarHerr();
    guardar();
    if (patron) { var art = $('p-' + id + '-' + patron); if (art) irA(art); } else irA($('elige'));
  }
  botonesHerr.forEach(function (b) { b.addEventListener('click', function (ev) { ev.preventDefault(); herr = b.getAttribute('data-herr'); patronMarcado = null; pintarHerr(); guardar(); }); });
  /* Cualquier enlace a una orden (matriz, estación, ficha corta) elige su herramienta y baja a ella. */
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('a[href^="#p-"]');
    if (!a) return;
    var m = /^#p-([a-z]+)-([a-z_]+)$/.exec(a.getAttribute('href'));
    if (!m) return;
    ev.preventDefault();
    elegirHerr(a.closest('.est-orden') ? herr : m[1], m[2]);  // desde una estación no se cambia la herramienta elegida
  });
  todos('.col-btn').forEach(function (b) { b.addEventListener('click', function (ev) { ev.preventDefault(); elegirHerr(b.getAttribute('data-herr'), null); }); });
  $('matriz-tabla').addEventListener('keydown', function (ev) {
    var b = ev.target.closest('a.celda');
    if (!b) return;
    var patrones = [];
    celdas.forEach(function (c) { if (patrones.indexOf(c.getAttribute('data-patron')) < 0) patrones.push(c.getAttribute('data-patron')); });
    var pi = patrones.indexOf(b.getAttribute('data-patron')), hi = herramientas.indexOf(b.getAttribute('data-herr'));
    var dp = 0, dh = 0;
    if (ev.key === 'ArrowDown') dp = 1; else if (ev.key === 'ArrowUp') dp = -1;
    else if (ev.key === 'ArrowRight') dh = 1; else if (ev.key === 'ArrowLeft') dh = -1;
    else return;
    ev.preventDefault();
    var pn = patrones[limitar(pi + dp, 0, patrones.length - 1)], hn = herramientas[limitar(hi + dh, 0, herramientas.length - 1)];
    var sig = celdas.filter(function (c) { return c.getAttribute('data-patron') === pn && c.getAttribute('data-herr') === hn; })[0];
    celdas.forEach(function (c) { c.tabIndex = -1; });
    sig.tabIndex = 0; sig.focus();
  });

  /* La matriz, plegada: sin JavaScript está siempre a la vista. */
  var cmpBtn = $('comparar-btn'), cmpZona = $('comparar-zona');
  function abrirComparar(abrir) {
    cmpZona.hidden = !abrir;
    cmpBtn.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    cmpBtn.textContent = abrir ? 'Ocultar la comparación' : 'Comparar herramientas';
  }
  cmpBtn.parentNode.hidden = false;
  cmpBtn.addEventListener('click', function () { abrirComparar(cmpZona.hidden); });
  abrirComparar(false);

  document.addEventListener('click', function () { document.body.classList.add('usuario'); }, true);
  document.addEventListener('keydown', function () { document.body.classList.add('usuario'); }, true);

  /* ---- Arranque: la URL manda; si no, la primera estación, la primera idea y la primera herramienta ---- */
  var ancla = window.location.hash.slice(1);
  var porAncla = /^p-([a-z]+)-([a-z_]+)$/.exec(ancla);
  irConcepto(cIdx, paso);
  irEstacion(en);
  if (params.get('concepto')) { modo('ideas'); pintarMetro(); textoActual(); guardar(); }
  if (porAncla && herramientas.indexOf(porAncla[1]) >= 0) { herr = porAncla[1]; patronMarcado = porAncla[2]; }
  pintarHerr();
  if (porAncla && $(ancla)) window.setTimeout(function () { irA($(ancla)); }, 0);
  else if ($(ancla) && $(ancla).hasAttribute('data-estacion')) { irEstacion(estaciones.indexOf($(ancla))); window.setTimeout(function () { irA($('recorrido')); }, 0); }
  else if ($(ancla) && $(ancla).classList.contains('idea')) { irConcepto(ideas.indexOf($(ancla)), 1); window.setTimeout(function () { irA($('conceptos')); }, 0); }
})();
