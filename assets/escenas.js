/* Faro de Alejandría. Escenas de Herramientas: para cada patrón de la herramienta elegida, un esquema en lámina de línea
   que enseña DÓNDE se escribe (terminal, sesión del agente o fichero del repositorio) y QUÉ PASA, en 3 o 4 pasos.
   Nada se mueve solo: cada clic en «Ver qué pasa» enseña un paso más, con un fundido de .5 s (ninguno con movimiento reducido).
   Es un esquema, no una salida real: no lleva mensajes literales de la herramienta, solo formas y rótulos genéricos.
   Cada `.patron-esc` de la página ya trae su texto (dónde, pasos y frase) y sus `data-*`; este guion lo lee y lo cambia por el esquema. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  /* El esquema mide 360 x 220 y su marco llega de 4 a 356. Ningún texto sale de su caja: cada uno lleva sus límites en x (por defecto, el marco con
     8 de aire) y `ajusta` los cumple midiendo el texto de verdad: primero lo achica, sin bajar de MIN_PX en pantalla, y si aun así no cabe lo recorta con «…».
     Los textos de un mismo grupo (las líneas de una tarjeta) se achican por igual, hasta REDUCCION_DE_GRUPO, para que no se vean de tamaños distintos. */
  var MARCO = [12, 348], TARJETA = [20, 340], MIN_PX = 12.2, REDUCCION_DE_GRUPO = 0.92, HOLGURA = 0.05;  // la holgura absorbe el redondeo del tamaño
  var contador = 0, idActual = '', enEscena = null, escenas = [];
  function el(tag, attrs, padre) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (padre) padre.appendChild(n);
    return n;
  }
  function limpia(s) { return s.replace(/\s+/g, ' ').trim(); }
  /* Escribe `s` en el texto; en una orden de sesión, la primera palabra «/orden» va en el color de acento. */
  function escribe(t, s, orden) {
    t.textContent = '';
    var m = orden && /^\/\S+/.exec(s);
    if (m) { el('tspan', { class: 'e-ra' }, t).textContent = m[0]; el('tspan', {}, t).textContent = s.slice(m[0].length); }
    else t.textContent = s;
  }
  /* `op.lim` = [izquierda, derecha] de su caja en coordenadas del esquema; `op.orden`, si es la orden de una sesión; `op.grupo`, el grupo que se achica a una. */
  function txt(g, x, y, s, cl, ancla, op) {
    var t = el('text', { x: x, y: y, class: cl || 'e-r', 'text-anchor': ancla || 'start' }, g);
    op = op || {};
    s = limpia(s);
    escribe(t, s, op.orden);
    if (enEscena) enEscena.textos.push({ t: t, x: x, s: s, ancla: ancla || 'start', lim: op.lim || MARCO, orden: op.orden, grupo: op.grupo });
    return t;
  }
  function desplazamiento(t) {  // lo que mueven en x los grupos que contienen el texto
    var dx = 0;
    for (var n = t.parentNode; n && n.nodeName !== 'svg'; n = n.parentNode) {
      var m = /translate\(\s*([-\d.]+)[\s,]+[-\d.]+\s*\)/.exec(n.getAttribute('transform') || '');
      if (m) dx += parseFloat(m[1]);
    }
    return dx;
  }
  function anchoDisponible(r) {
    var dx = desplazamiento(r.t), izq = r.lim[0] - dx, der = r.lim[1] - dx;
    return r.ancla === 'middle' ? 2 * Math.min(r.x - izq, der - r.x) : (r.ancla === 'end' ? r.x - izq : der - r.x);
  }
  function mide(r) {  // vuelve al texto y al tamaño de partida y mira con qué fracción del tamaño cabe
    r.t.style.fontSize = '';
    escribe(r.t, r.s, r.orden);
    r.base = parseFloat(getComputedStyle(r.t).fontSize);
    r.max = anchoDisponible(r);
    r.cabe = Math.min(1, r.max / r.t.getComputedTextLength());
  }
  function ajusta(esc) {
    var ancho = esc.svg.getBoundingClientRect().width;  // oculto no tiene medidas: se ajustará cuando se vea
    if (!ancho) return;
    var piso = MIN_PX * 360 / ancho, grupos = {};
    esc.textos.forEach(function (r) { mide(r); if (r.grupo) grupos[r.grupo] = Math.min(grupos[r.grupo] || 1, r.cabe); });
    esc.textos.forEach(function (r) {
      var fraccion = r.grupo ? Math.max(REDUCCION_DE_GRUPO, grupos[r.grupo]) : r.cabe;
      if (fraccion < 1) r.t.style.fontSize = Math.min(r.base, Math.max(piso, r.base * fraccion)) + 'px';
      for (var n = r.s.length - 1; n > 0 && r.t.getComputedTextLength() > r.max + HOLGURA; n--) escribe(r.t, r.s.slice(0, n).replace(/\s+$/, '') + '…', r.orden);
    });
    esc.tras.forEach(function (f) { f(); });
  }
  function vigila(esc) {
    escenas.push(esc);
    if (window.ResizeObserver) new ResizeObserver(function () { ajusta(esc); }).observe(esc.svg);
    ajusta(esc);
  }
  function reajustar() { escenas.forEach(ajusta); }
  window.addEventListener('resize', reajustar);
  if (document.fonts) {
    document.fonts.ready.then(reajustar);
    document.fonts.addEventListener('loadingdone', reajustar);
  }

  /* ---- Piezas pequeñas de dibujo ---- */
  function doc(g, x, y, cl) {
    el('path', { d: 'M' + x + ' ' + y + 'h12l6 6v16h-18z', class: cl || 'e-p' }, g);
    el('path', { d: 'M' + (x + 12) + ' ' + y + 'v6h6', class: 'e-l' }, g);
    el('path', { d: 'M' + (x + 4) + ' ' + (y + 12) + 'h10M' + (x + 4) + ' ' + (y + 17) + 'h7', class: 'e-g fina' }, g);
  }
  function agente(g, cx, cy, s) {
    var a = el('g', { transform: 'translate(' + cx + ' ' + cy + ') scale(' + (s || 1) + ')' }, g);
    el('rect', { x: -13, y: -10, width: 26, height: 20, rx: 5, class: 'e-p' }, a);
    el('circle', { cx: -5, cy: -1, r: 2, class: 'e-tinta' }, a);
    el('circle', { cx: 5, cy: -1, r: 2, class: 'e-tinta' }, a);
    el('path', { d: 'M-4 5h8M0 -10v-6', class: 'e-l' }, a);
    el('circle', { cx: 0, cy: -18, r: 2.6, class: 'e-af' }, a);
    return a;
  }
  function pruebas(g, x, y) {
    el('rect', { x: x, y: y, width: 20, height: 22, rx: 2, class: 'e-p' }, g);
    el('path', { d: 'M' + (x + 4) + ' ' + (y + 11) + 'l4 4 8 -9', class: 'e-a' }, g);
  }
  function lapiz(g, x, y) {
    el('path', { d: 'M' + (x + 3) + ' ' + (y + 19) + 'l1.5 -6 10 -10 4.5 4.5 -10 10z', class: 'e-p' }, g);
  }
  function lapizTachado(g, x, y) {
    lapiz(g, x, y);
    el('path', { d: 'M' + x + ' ' + (y + 22) + 'L' + (x + 22) + ' ' + y, class: 'e-a' }, g);
  }
  function lupa(g, x, y) {
    el('circle', { cx: x + 9, cy: y + 9, r: 7.5, class: 'e-p' }, g);
    el('path', { d: 'M' + (x + 15) + ' ' + (y + 15) + 'l7 7', class: 'e-l', 'stroke-width': 3 }, g);
  }
  function burbuja(g, x, y, cl) {
    el('path', { d: 'M' + x + ' ' + (y + 3) + 'a3 3 0 0 1 3 -3h16a3 3 0 0 1 3 3v9a3 3 0 0 1 -3 3h-10l-6 5v-5h0a3 3 0 0 1 -3 -3z', class: cl || 'e-p' }, g);
  }
  function burbujaTachada(g, x, y) {
    burbuja(g, x, y);
    el('path', { d: 'M' + (x - 2) + ' ' + (y + 20) + 'L' + (x + 26) + ' ' + (y - 3), class: 'e-a' }, g);
  }
  function vuelta(g, cx, cy, r) {
    el('path', { d: 'M' + cx + ' ' + (cy - r) + 'A' + r + ' ' + r + ' 0 1 0 ' + (cx + r) + ' ' + cy, class: 'e-l' }, g);
    el('path', { d: 'M' + (cx + r - 6) + ' ' + (cy + 8) + 'L' + (cx + r) + ' ' + cy + 'L' + (cx + r + 6) + ' ' + (cy + 8), class: 'e-l' }, g);
  }
  function visto(g, cx, cy, r) {
    el('circle', { cx: cx, cy: cy, r: r, class: 'e-af' }, g);
    el('path', { d: 'M' + (cx - r * 0.45) + ' ' + cy + 'l' + (r * 0.3) + ' ' + (r * 0.35) + ' ' + (r * 0.6) + ' ' + (-r * 0.7), class: 'e-corte' }, g);
  }
  function carpeta(g, x, y, cl) {
    el('path', { d: 'M' + x + ' ' + (y + 3) + 'a2 2 0 0 1 2 -2h9l3 3h12a2 2 0 0 1 2 2v17a2 2 0 0 1 -2 2h-24a2 2 0 0 1 -2 -2z', class: cl || 'e-p' }, g);
  }
  function servidor(g, cx, cy) {
    el('path', { d: 'M' + (cx - 20) + ' ' + (cy - 14) + 'v28a20 6 0 0 0 40 0v-28', class: 'e-p' }, g);
    el('ellipse', { cx: cx, cy: cy - 14, rx: 20, ry: 6, class: 'e-p' }, g);
    el('path', { d: 'M' + (cx - 20) + ' ' + cy + 'a20 6 0 0 0 40 0', class: 'e-l' }, g);
  }
  function flecha(g, d, cl) { return el('path', { d: d, class: cl || 'e-l', 'marker-end': 'url(#' + idActual + ')' }, g); }
  function barras(g, x, y, anchos, paso) {
    anchos.forEach(function (w, i) { el('path', { d: 'M' + x + ' ' + (y + i * (paso || 9)) + 'h' + w, class: 'e-g' }, g); });
  }

  /* ---- Marcos: terminal, sesión del agente y fichero del repositorio ---- */
  function marcoTerminal(svg, pz, cfg) {
    el('rect', { x: 4, y: 4, width: 352, height: 212, rx: 3, class: 'e-p' }, svg);
    el('path', { d: 'M4 28H356', class: 'e-l' }, svg);
    [18, 30, 42].forEach(function (x) { el('circle', { cx: x, cy: 16, r: 3.5, class: 'e-l' }, svg); });
    txt(svg, 56, 20, 'terminal', 'e-r');
    var g0 = pz(0, 0);
    txt(g0, 14, 52, '$', 'e-m e-ra');
    el('rect', { x: 28, y: 40, width: 7, height: 15, class: 'e-af' }, g0);
    var g1 = pz(1);
    txt(g1, 14, 52, '$', 'e-m e-ra');
    txt(g1, 28, 52, cfg.orden, 'e-m', 'start', { lim: [28, 310] });  // hasta la tecla de intro
    var tecla = pz(1, 1);
    el('rect', { x: 318, y: 38, width: 30, height: 20, rx: 4, class: 'e-a' }, tecla);
    el('path', { d: 'M341 44v6h-14m4 -4l-4 4 4 4', class: 'e-a' }, tecla);
    return { x: 14, y: 70 };
  }
  function marcoSesion(svg, pz, cfg) {
    el('rect', { x: 4, y: 4, width: 352, height: 212, rx: 3, class: 'e-p' }, svg);
    el('path', { d: 'M4 28H356', class: 'e-l' }, svg);
    txt(svg, 14, 20, 'sesión del agente', 'e-r');
    var previo = pz(0, 1);
    barras(previo, 24, 52, [150, 110], 12);
    el('path', { d: 'M336 92h-120M336 104h-70', class: 'e-g' }, previo);
    el('rect', { x: 12, y: 168, width: 336, height: 38, rx: 7, class: 'e-a caja-esc' }, svg);
    txt(svg, 348, 162, 'caja de escritura del agente', 'e-r e-ra', 'end');
    txt(svg, 24, 192, '›', 'e-m e-ra');
    var g0 = pz(0, 0);
    el('rect', { x: 38, y: 181, width: 7, height: 15, class: 'e-af' }, g0);
    var g1 = pz(1);
    txt(g1, 38, 192, cfg.orden, 'e-m', 'start', { lim: [38, 342], orden: true });  // dentro de la caja de escritura
    return { x: 14, y: 38 };
  }
  var TOPE_NOMBRE = 244;  // el marco del nombre acaba, como mucho, 6 más allá: deja sitio a la flecha hacia el agente
  function marcoFichero(svg, pz, cfg) {
    el('rect', { x: 4, y: 4, width: 352, height: 212, rx: 3, class: 'e-p' }, svg);
    el('path', { d: 'M4 28H356', class: 'e-l' }, svg);
    txt(svg, 14, 20, 'repositorio', 'e-r');
    var partes = cfg.ruta.split('/');
    var filas = [{ t: 'tu-repo/', d: 0, c: 1 }];
    if (partes.length === 1) filas.push({ t: 'src/', d: 1, c: 1 });
    partes.forEach(function (p, i) { filas.push({ t: p + (i < partes.length - 1 ? '/' : ''), d: i + 1, c: i < partes.length - 1, ruta: true, meta: i === partes.length - 1 }); });
    if (partes.length > 1) filas.push({ t: 'src/', d: 1, c: 1 });
    if (filas.length < 5) filas.push({ t: 'README.md', d: 1 });
    var meta = null;
    filas.forEach(function (f, i) {
      var y = 46 + i * 17, x = 16 + f.d * 14;
      var g = f.ruta ? pz(1) : pz(0);
      if (f.c) el('path', { d: 'M' + x + ' ' + (y - 9) + 'h5l2 2h7v9h-14z', class: 'e-p' }, g);
      else el('path', { d: 'M' + (x + 1) + ' ' + (y - 10) + 'h7l4 4v9h-11z', class: 'e-p' }, g);
      var nombre = txt(g, x + 20, y + 1, f.t, f.meta ? 'e-m e-ra e-neg' : 'e-m', 'start', f.meta ? { lim: [x + 20, TOPE_NOMBRE] } : undefined);
      if (f.meta) {  // el marco del nombre se ajusta a lo que mide el texto, con 6 de aire a la derecha
        var marco = el('rect', { x: x - 4, y: y - 13, width: f.t.length * 7.5 + 30, height: 17, class: 'e-a', 'stroke-width': 1.6 }, g);
        enEscena.tras.push(function () { marco.setAttribute('width', nombre.getComputedTextLength() + 30); });
        meta = { marco: marco, y: y - 4 };
      }
    });
    var tarjeta = pz(2);
    el('rect', { x: 12, y: 126, width: 336, height: 84, class: 'e-p' }, tarjeta);
    txt(tarjeta, 22, 142, cfg.ruta, 'e-m e-ra', 'start', { lim: TARJETA, grupo: 'tarjeta' });
    el('path', { d: 'M12 148H348', class: 'e-l fina' }, tarjeta);
    // cuatro líneas a 13,5 de paso: la última deja aire sobre el borde de la tarjeta
    cfg.contenido.slice(0, 4).forEach(function (l, i) { txt(tarjeta, 22, 162 + i * 13.5, l, 'e-m', 'start', { lim: TARJETA, grupo: 'tarjeta' }); });
    return meta;
  }

  /* ---- Lo que hace el agente (paso 2) y lo que sale (paso 3), en una caja de 332 x 120 ---- */
  function filasTrabajo(g, filas) {
    agente(g, 28, 56);
    txt(g, 28, 86, 'agente', 'e-r', 'middle');
    filas.forEach(function (f, i) {
      var y = 6 + i * 38;
      f[0](g, 78, y);
      txt(g, 112, y + 16, f[1], 'e-r2');
    });
  }
  var FILAS = {
    json: [[doc, 'lee ficheros'], [pruebas, 'ejecuta lo que haga falta'], [burbujaTachada, 'nadie le contesta']],
    plan: [[doc, 'lee el código'], [lapizTachado, 'no edita nada']],
    bucle: [[pruebas, 'comprueba la condición'], [function (g, x, y) { vuelta(g, x + 11, y + 12, 9); }, 'y vuelve a empezar'], [burbujaTachada, 'nadie le contesta']],
    comentarios: [[doc, 'lee los cambios'], [lupa, 'busca fallos'], [burbujaTachada, 'nadie le contesta']]
  };

  var PASO2 = {
    json: function (g) { filasTrabajo(g, FILAS.json); },
    plan: function (g) { filasTrabajo(g, FILAS.plan); },
    bucle: function (g) { filasTrabajo(g, FILAS.bucle); },
    comentarios: function (g) { filasTrabajo(g, FILAS.comentarios); },
    copias: function (g) {
      [50, 166, 282].forEach(function (cx) {
        agente(g, cx, 22, 0.8);
        carpeta(g, cx - 18, 44, 'e-p');
        el('path', { d: 'M' + (cx - 10) + ' ' + 62 + 'h20', class: 'e-g fina' }, g);
      });
    },
    subagentes: function (g) {
      agente(g, 166, 26, 1);
      [60, 166, 272].forEach(function (cx) {
        el('path', { d: 'M166 42L' + cx + ' 70', class: 'e-l fina' }, g);
        agente(g, cx, 92, 0.8);
      });
    },
    visor: function (g) {
      el('rect', { x: 0, y: 0, width: 332, height: 112, class: 'e-p' }, g);
      [['+', 150], [' ', 200], ['-', 110], ['+', 170], [' ', 130]].forEach(function (f, i) {
        var y = 18 + i * 20;
        if (f[0] !== ' ') txt(g, 14, y + 4, f[0] === '+' ? '+' : '−', 'e-m ' + (f[0] === '+' ? 'e-ra' : ''));
        el('path', { d: 'M34 ' + y + 'h' + f[1], class: f[0] === '+' ? 'e-a fina' : 'e-g' }, g);
      });
    },
    mcp: function (g) {
      el('rect', { x: 0, y: 0, width: 208, height: 112, class: 'e-p' }, g);
      barras(g, 14, 22, [120, 150, 96], 20);
      txt(g, 14, 94, '+', 'e-m e-ra');
      el('path', { d: 'M34 90h150', class: 'e-a' }, g);
      txt(g, 226, 46, 'se anota en', 'e-r2');
      txt(g, 226, 62, 'la configuración', 'e-r2');
    }
  };

  var PASO3 = {
    json: function (g) {
      agente(g, 56, 44, 1);
      flecha(g, 'M80 44H148');
      el('rect', { x: 154, y: 0, width: 96, height: 86, class: 'e-p' }, g);
      txt(g, 202, 40, '{ }', 'e-big e-ra', 'middle');
      barras(g, 170, 58, [64, 48, 56], 8);
      txt(g, 202, 108, 'resultado en JSON', 'e-r2', 'middle');
    },
    plan: function (g) {
      el('rect', { x: 0, y: 0, width: 222, height: 112, class: 'e-p' }, g);
      [22, 52, 82].forEach(function (y, i) {
        el('rect', { x: 14, y: y - 8, width: 14, height: 14, class: 'e-l' }, g);
        el('path', { d: 'M40 ' + (y - 1) + 'h' + [150, 110, 164][i], class: 'e-g' }, g);
      });
      el('rect', { x: 240, y: 26, width: 86, height: 36, rx: 18, class: 'e-a' }, g);
      el('path', { d: 'M269 44l6 6 12 -13', class: 'e-a' }, g);
      txt(g, 283, 84, 'tu visto bueno', 'e-r2', 'middle');
      txt(g, 283, 100, 'y espera', 'e-r', 'middle');
    },
    bucle: function (g) {
      vuelta(g, 66, 54, 32);
      txt(g, 66, 106, 'si no, otra vuelta', 'e-r2', 'middle');
      flecha(g, 'M110 54H176');
      visto(g, 220, 54, 26);
      txt(g, 250, 108, 'condición cumplida', 'e-r2', 'middle');
    },
    copias: function (g) {
      [50, 166, 282].forEach(function (cx) { flecha(g, 'M' + cx + ' 70L166 94', 'e-l fina'); });
      doc(g, 156, 94);
      txt(g, 182, 110, 'se junta el resultado', 'e-r2');
    },
    subagentes: function (g) {
      [60, 166, 272].forEach(function (cx) { flecha(g, 'M' + cx + ' 78L' + (166 + (cx - 166) * 0.2) + ' 48', 'e-a'); });
      flecha(g, 'M184 26H214', 'e-a');
      doc(g, 220, 14);
      txt(g, 246, 30, 'un resumen', 'e-r2');
    },
    comentarios: function (g) {
      txt(g, 0, 12, 'lista de comentarios', 'e-r2');
      [26, 56, 86].forEach(function (y, i) {
        burbuja(g, 0, y, i === 0 ? 'e-pa' : 'e-p');
        el('path', { d: 'M40 ' + (y + 8) + 'h' + [240, 190, 262][i], class: 'e-g' }, g);
      });
    },
    visor: function (g) {
      el('rect', { x: 0, y: 48, width: 332, height: 20, class: 'e-pa' }, g);
      burbuja(g, 296, 50, 'e-p');
      txt(g, 286, 63, 'tu comentario', 'e-r2', 'end');
    },
    mcp: function (g) {
      agente(g, 40, 50, 1);
      el('path', { d: 'M60 50H108', class: 'e-l' }, g);
      el('rect', { x: 108, y: 42, width: 16, height: 16, rx: 2, class: 'e-p' }, g);
      el('path', { d: 'M124 46h8M124 54h8M132 50H222', class: 'e-l' }, g);
      servidor(g, 252, 50);
      txt(g, 166, 106, 'el agente puede usar el servidor', 'e-r2', 'middle');
    }
  };

  /* ---- Pasos 2 y 3 de terminal y sesión; los pasos 2 y 3 de fichero van aparte ---- */
  var PERSISTE = { copias: 1, subagentes: 1, visor: 1 };
  var ETQ2 = { copias: ['cada uno en su propia copia', 108], subagentes: ['subagentes, a la vez', 118] };
  function dibujaTerminalOSesion(pz, cfg, o) {
    var t = 'translate(' + o.x + ' ' + o.y + ')', persiste = PERSISTE[cfg.kind];
    var g2 = pz(2, persiste ? 9 : 2); g2.setAttribute('transform', t);
    PASO2[cfg.kind](g2);
    if (ETQ2[cfg.kind]) {
      var ge = pz(2, 2); ge.setAttribute('transform', t);
      txt(ge, 166, ETQ2[cfg.kind][1], ETQ2[cfg.kind][0], 'e-r2', 'middle');
    }
    var g3 = pz(3, persiste ? 9 : 3); g3.setAttribute('transform', t);
    PASO3[cfg.kind](g3);
    if (cfg.marco === 'terminal' && cfg.kind !== 'plan') {
      var g4 = pz(3);
      txt(g4, 14, 208, '$', 'e-m e-ra');
      el('rect', { x: 28, y: 196, width: 7, height: 15, class: 'e-af' }, g4);
    }
  }

  function dibujaFichero(pz, cfg, meta) {
    var g3 = pz(3);
    if (cfg.kind === 'memoria') {
      agente(g3, 290, 66, 1);
      var flecha = el('path', { d: 'M250 ' + (meta.y + 4) + 'L268 66', class: 'e-a', 'marker-end': 'url(#' + cfg.idPunta + ')' }, g3);
      enEscena.tras.push(function () {  // sale del borde derecho del marco del nombre
        var der = parseFloat(meta.marco.getAttribute('x')) + parseFloat(meta.marco.getAttribute('width'));
        flecha.setAttribute('d', 'M' + (der + 4) + ' ' + (meta.y + 4) + 'L268 66');
      });
      txt(g3, 290, 98, 'lo lee al empezar', 'e-r2', 'middle');
      return;
    }
    agente(g3, 304, 62, 1);
    doc(g3, 252, 52);
    lapiz(g3, 262, 56);
    var g3b = pz(3, 3);
    txt(g3b, 298, 98, 'edita un fichero', 'e-r2', 'middle');
    var g4 = pz(4);
    el('path', { d: 'M304 78v20', class: 'e-a', 'marker-end': 'url(#' + cfg.idPunta + ')' }, g4);
    el('rect', { x: 216, y: 100, width: 132, height: 20, class: 'e-p' }, g4);
    txt(g4, 224, 114, '$ tu comando', 'e-m e-ra', 'start', { lim: [224, 324] });  // acaba antes del visto
    visto(g4, 336, 110, 6);
  }

  function construir(cont, cfg) {
    var pasos = cfg.pasos, total = pasos.length, paso = Math.min(cfg.inicial || 0, total);
    var raiz = document.createElement('div');
    raiz.className = 'escena';
    var cab = document.createElement('p'); cab.className = 'escena-cab';
    var lug = document.createElement('span'); lug.className = 'escena-lugar'; lug.textContent = cfg.lugarTexto; cab.appendChild(lug);
    var esq = document.createElement('span'); esq.className = 'escena-esq'; esq.textContent = 'Esquema'; cab.appendChild(esq);
    raiz.appendChild(cab);
    var caja = document.createElement('div'); caja.className = 'escena-svg'; raiz.appendChild(caja);
    var svg = el('svg', { viewBox: '0 0 360 220', class: 'esc esc-' + cfg.marco, 'aria-hidden': 'true', focusable: 'false' }, caja);
    enEscena = { svg: svg, textos: [], tras: [] };
    var d = el('defs', {}, svg);
    cfg.idPunta = idActual = 'e-punta-' + (contador += 1);
    var m = el('marker', { id: cfg.idPunta, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, d);
    el('path', { d: 'M1 1L9 5L1 9', class: 'e-punta' }, m);

    var regs = [];
    function pz(desde, hasta) {
      var g = el('g', { class: 'ez' }, svg);
      regs.push({ g: g, desde: desde, hasta: hasta === undefined ? 9 : hasta });
      return g;
    }
    if (cfg.marco === 'fichero') {
      dibujaFichero(pz, cfg, marcoFichero(svg, pz, cfg));
    } else {
      dibujaTerminalOSesion(pz, cfg, (cfg.marco === 'terminal' ? marcoTerminal : marcoSesion)(svg, pz, cfg));
    }

    var pie = document.createElement('p'); pie.className = 'escena-paso'; pie.setAttribute('aria-live', 'polite'); raiz.appendChild(pie);
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'boton-marco escena-btn'; raiz.appendChild(btn);
    var frase = document.createElement('p'); frase.className = 'escena-frase'; frase.textContent = cfg.frase; raiz.appendChild(frase);

    function pintar() {
      regs.forEach(function (r) {
        r.g.classList.toggle('on', paso >= r.desde && paso <= r.hasta);
        r.g.classList.toggle('ahora', paso === r.desde && paso > 0);
      });
      pie.textContent = '';
      if (paso === 0) { pie.textContent = 'Un esquema en ' + total + ' pasos: pulsa el botón y verás qué pasa.'; }
      else {
        var n = document.createElement('b'); n.textContent = 'Paso ' + paso + ' de ' + total + '. ';
        pie.appendChild(n); pie.appendChild(document.createTextNode(pasos[paso - 1]));
      }
      btn.textContent = paso === 0 ? 'Ver qué pasa' : (paso === total ? 'Otra vez' : 'Siguiente paso');
      raiz.setAttribute('data-paso', String(paso));
    }
    btn.addEventListener('click', function () { paso = paso >= total ? 0 : paso + 1; pintar(); });
    pintar();
    cont.appendChild(raiz);
    vigila(enEscena);
    return raiz;
  }


  /* Lee el texto y los `data-*` de un `.patron-esc` y lo cambia por el esquema con sus pasos. */
  function leerEscena(cont) {
    var d = cont.dataset;
    var cfg = {
      marco: d.marco, kind: d.escena, orden: d.orden || '',
      lugarTexto: cont.querySelector('.escena-lugar').textContent,
      pasos: Array.prototype.map.call(cont.querySelectorAll('.escena-pasos li'), function (li) { return li.textContent; }),
      frase: cont.querySelector('.escena-frase').textContent
    };
    if (d.marco === 'fichero') { cfg.ruta = d.ruta || ''; cfg.contenido = (d.contenido || '').split('\n'); }
    cont.textContent = '';
    construir(cont, cfg);
  }

  Array.prototype.forEach.call(document.querySelectorAll('.patron-esc'), leerEscena);
})();
