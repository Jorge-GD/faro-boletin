/* Faro de Alejandría. Página «Modelos» como historia guiada que es a la vez un asistente.
   Las preguntas se apilan hacia abajo: cada respuesta queda escrita y el paso siguiente aparece debajo.
   A la derecha, una lámina fija que cambia con cada paso. La recomendación cierra el hilo.
   Nada se mueve solo: cada transición (400 a 800 ms) responde a un clic, y con prefers-reduced-motion no hay ninguna.
   Parámetros de la URL, para enlazar o capturar:
   ?herramienta=claude|codex|copilot|antigravity  ?tarea=fallo|refactor|revision|dudas  ?prioridad=poco|acertar
   ?paso=1..4 (abre ese paso con las respuestas ya dadas)  ?esfuerzo=low|medium|high|xhigh|max (lámina del esfuerzo)
   ?detalle=1 (de dónde sale esta recomendación, abierto)  ?guias=1 (guías abiertas)  ?origen=1 (De dónde sale cada recomendación, abierto) */
/* Los datos: un solo fetch. Sin datos o sin red, la página se queda como tabla (sin la clase con-js). */
window.faroModelos = fetch('datos/modelos.json')
  .then(function (r) { return r.ok ? r.json() : null; })
  .then(function (d) { return d && !d.sin_datos ? d : null; })
  .catch(function () { return null; });

(function () {
  'use strict';

  function diaDe(iso) { return iso.slice(8, 10) + '-' + iso.slice(5, 7) + '-' + iso.slice(0, 4); }

  function iniciar(D) {
    var NS = 'http://www.w3.org/2000/svg';
    var NBSP = ' ';
    var params = new URLSearchParams(window.location.search);
    var sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
    var estrecho = window.matchMedia('(max-width: 599px)');   // en móvil el mapa de la lámina 4 pone el nombre del modelo encima de su fila

    function $(s, r) { return (r || document).querySelector(s); }
    function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    function crear(tag, attrs, padre, texto) {
      var e = document.createElementNS(NS, tag);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (texto != null) e.textContent = texto;
      if (padre) padre.appendChild(e);
      return e;
    }
    function html(tag, attrs, padre, texto) {
      var e = document.createElement(tag);
      for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
      if (texto != null) e.textContent = texto;
      if (padre) padre.appendChild(e);
      return e;
    }
    function vaciar(n) { while (n.firstChild) n.removeChild(n.firstChild); }
    function mayus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    /* párrafo con trozos de texto y nodos mezclados */
    function parr(clase, trozos, padre, tag) {
      var p = html(tag || 'p', clase ? { 'class': clase } : {}, padre);
      trozos.forEach(function (t) { p.appendChild(typeof t === 'string' ? document.createTextNode(t) : t); });
      return p;
    }
    function negrita(t) { return html('b', {}, null, t); }

    /* ------------------------------------------------------------------ formatos */
    function coma(s) { return String(s).replace('.', ','); }
    function usd(x) {
      if (x == null) return '—';
      return (x < 1 ? coma(Number(x.toPrecision(2))) : coma(x.toFixed(2))) + NBSP + '$';
    }
    function cred(x) { return x == null ? '—' : (x < 100 ? coma(Number(x.toFixed(1))) : String(Math.round(x))); }
    /* el porcentaje con un decimal, redondeado a la mitad hacia arriba como en el texto de los datos (0,6265 es 62,7 %, no 62,6 %) */
    function pct1(x) { return coma((Math.floor((Math.round(x * 10000) + 5) / 10) / 10).toFixed(1)) + NBSP + '%'; }

    /* ------------------------------------------------------------------ datos */
    var HERR = { claude: 'Claude Code', codex: 'Codex', copilot: 'GitHub Copilot', antigravity: 'Antigravity CLI' };
    var GUIA = { claude: 'guia-claude', codex: 'guia-codex', copilot: 'guia-copilot', antigravity: 'guia-antigravity' };
    var TAREA = { fallo: 'arreglar un fallo', refactor: 'cambio grande o refactor', revision: 'revisar código', dudas: 'dudas y cambios pequeños' };
    var PRIO = { poco: 'gastar poco', acertar: 'acertar a la primera' };
    var ESF = ['low', 'medium', 'high', 'xhigh', 'max'];
    var ESP = { low: 'bajo', medium: 'medio', high: 'alto', xhigh: 'muy alto', max: 'máximo' };
    function corto(n) { return n.replace(/^Claude /, ''); }
    function fuente(id) { return D.fuentes.filter(function (f) { return f.id === id; })[0]; }

    var TAMANOS = [['rapido', 'Rápido', 'el rápido'], ['equilibrado', 'Equilibrado', 'el equilibrado'], ['listo', 'El más listo', 'el más listo']];
    /* Los tamaños de una herramienta. Si el rápido y el equilibrado son el mismo modelo (solo hay dos tamaños útiles), sale una sola entrada. */
    function niveles(h) {
      var n = D.niveles[HERR[h]], lista = [];
      TAMANOS.forEach(function (t) {
        var datos = n[t[0]], modelo = datos.modelo, previo = lista.filter(function (x) { return x.modelo === modelo; })[0];
        if (previo) { previo.rotulo = previo.rotulo + ' y ' + t[1].toLowerCase(); previo.como = previo.como + ' y ' + t[2]; return; }
        lista.push({ clave: t[0], rotulo: t[1], como: t[2], modelo: modelo, corto: corto(modelo), coste: datos.coste_palabra, precio: datos.precio_salida_usd_millon });
      });
      return lista;
    }
    function frasesTamanos(nv) {
      return nv.map(function (n) { return n.corto + ' (' + n.como + ')'; }).join(', ').replace(/, ([^,]*)$/, ' y $1');
    }
    var ESCALA = D.escala_coste.franjas.map(function (f) { return f.palabra; });   // de barato a caro, por el precio de salida
    /* razón de coste (opción / referencia) en palabras; umbrales fijos de reglas.md */
    function palCoste(r) {
      if (r >= 2.5) return Math.round(r) + ' veces más';
      if (r >= 1.75) return 'el doble';
      if (r >= 1.15) return 'algo más';
      if (r > 1 / 1.15) return 'lo mismo';
      if (r > 1 / 1.75) return 'algo menos';
      if (r > 1 / 2.5) return 'la mitad';
      return Math.round(1 / r) + ' veces menos';
    }
    function defectoDe(h) {
      var l = D.esfuerzo.por_defecto.filter(function (x) { return x.herramienta === HERR[h]; });
      return l.filter(function (x) { return x.esfuerzo; })[0] || l[0] || null;
    }

    /* ------------------------------------------------------------------ estado */
    function valida(tabla, v) { return v && tabla[v] ? v : null; }
    var S = {
      herr: valida(HERR, params.get('herramienta')),
      tarea: valida(TAREA, params.get('tarea')),
      prio: valida(PRIO, params.get('prioridad')),
      paso: 1,
      esf: ESF.indexOf(params.get('esfuerzo')) >= 0 ? params.get('esfuerzo') : 'max',
      def: { tarea: false, prio: false }
    };
    if (!S.herr) { S.tarea = null; S.prio = null; }
    function primeroSinResponder() { return !S.herr ? 1 : !S.tarea ? 2 : !S.prio ? 3 : 4; }
    S.paso = primeroSinResponder();
    if (params.get('paso')) {
      var pp = parseInt(params.get('paso'), 10);
      if (pp >= 1 && pp <= S.paso) S.paso = pp;
    }

    /* ------------------------------------------------------------------ sellos */
    var TIPOS = { oficial: 'Doc. oficial', estudio: 'Estudio', criterio: 'Criterio', fabricante: 'Lo dice el fabricante' };
    function sello(tipo, texto, url) {
      var cont = url ? html('a', { 'class': 'sello-enlace', href: url }) : html('span', { 'class': 'sello-enlace' });
      html('span', { 'class': 'sello-tipo ' + tipo }, cont, TIPOS[tipo]);
      cont.appendChild(document.createTextNode(' ' + texto));
      return cont;
    }
    function filaSellos(lista) {
      var p = html('p', { 'class': 'sellos' });
      lista.forEach(function (s) { p.appendChild(s); });
      html('span', { 'class': 'verificado' }, p, 'Verificado el ' + diaDe(D.fecha_datos));
      if (D.sin_comprobar) { html('span', { 'class': 'sin-comprobar' }, p, D.sin_comprobar.texto + '.'); }
      return p;
    }
    var URL_TB = 'https://www.tbench.ai/leaderboard';

    /* ------------------------------------------------------------------ barras (las láminas 2 y 3 llenan rectángulos SVG, sin estilos en línea) */
    /* En SVG, el ancho CSS en px son unidades del dibujo: la barra de una lámina mide 480. */
    function llenar(rect, unidades, animar) {
      if (animar && !sinMovimiento.matches) {
        rect.style.width = '0px';
        window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { rect.style.width = unidades + 'px'; }); });
      } else rect.style.width = unidades + 'px';
    }

    /* ================================================================== LÁMINAS */
    var LAM = { titulo: $('#lamina-titulo'), dibujo: $('#lamina-dibujo'), pie: $('#lamina-pie'), caja: $('#lamina') };

    function nuevoSvg(alto, etiqueta) {
      var svg = crear('svg', { 'class': 'plano-svg lam-svg', viewBox: '0 0 600 ' + alto, role: 'img', 'aria-label': etiqueta });
      return svg;
    }
    function tituloLamina(n, texto) {
      vaciar(LAM.titulo);
      html('span', { 'class': 'lam-num' }, LAM.titulo, 'Lámina ' + n);
      LAM.titulo.appendChild(document.createTextNode(' ' + texto));
    }
    function flecha(g, x1, y1, x2, y2, clase) {
      crear('line', { 'class': clase || 'lam-eje', x1: x1, y1: y1, x2: x2, y2: y2 }, g);
      var a = Math.atan2(y2 - y1, x2 - x1), t = 8;
      var p1 = [x2 - t * Math.cos(a - .45), y2 - t * Math.sin(a - .45)], p2 = [x2 - t * Math.cos(a + .45), y2 - t * Math.sin(a + .45)];
      crear('path', { 'class': 'lam-punta' + (clase ? ' ' + clase : ''), d: 'M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'L' + x2 + ' ' + y2 + 'L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) }, g);
    }

    /* ---- Lámina 1: los tres tamaños ---- */
    function lamina1(h) {
      var nv = h ? niveles(h) : null, N = nv ? nv.length : 3;
      tituloLamina(1, N === 3 ? 'Los tres tamaños de modelo' : 'Los dos tamaños que compensan');
      var etq = nv ? HERR[h] + (N === 3 ? ' tiene tres tamaños: ' : ' tiene dos tamaños que compensan: ') + nv.map(function (n) { return n.rotulo.toLowerCase() + ', ' + n.corto + ', ' + n.coste; }).join('; ') + '.'
                   : 'Tres escalones: rápido, equilibrado y el más listo. Pasa por encima de una herramienta para ver sus modelos.';
      var svg = nuevoSvg(410, etq);
      var base = 296, xs = N === 3 ? [120, 300, 480] : [190, 410], ancho = N === 3 ? 140 : 170;
      var g = crear('g', { 'class': 'lam-escalones' }, svg);
      crear('line', { 'class': 'lam-suelo', x1: 40, y1: base, x2: 570, y2: base }, g);
      for (var i = 0; i < N; i++) {
        var alto = (N === 3 ? [90, 150, 210] : [130, 210])[i];   // escalones iguales: la altura no es un dato
        crear('rect', { 'class': 'escalon' + (nv ? '' : ' vacio') + (i === N - 1 ? ' listo' : ''), x: xs[i] - ancho / 2, y: base - alto, width: ancho, height: alto }, g);
        crear('text', { 'class': 't-nombre', x: xs[i], y: base - alto - 12, 'text-anchor': 'middle' }, g, nv ? nv[i].corto : '¿cuál?');
        crear('text', { 'class': 't-rot', x: xs[i], y: base + 26, 'text-anchor': 'middle' }, g, nv ? nv[i].rotulo : TAMANOS[i][1]);
        crear('text', { 'class': 't-sub', x: xs[i], y: base + 47, 'text-anchor': 'middle' }, g, nv ? nv[i].coste : '');
      }
      flecha(g, 175, 384, 560, 384);
      crear('text', { 'class': 't-eje', x: 60, y: 388 }, g, 'cuesta más por token');
      vaciar(LAM.dibujo); LAM.dibujo.appendChild(svg);

      var pie = LAM.pie;
      vaciar(pie);
      if (nv) {
        var p = parr('pie-texto', [negrita(HERR[h]), ' trae ' + frasesTamanos(nv) + '.'], pie);
        p.setAttribute('role', 'status');
      } else {
        parr('pie-texto', ['Cuanto más a la derecha, más grande es el modelo y más cuesta cada token. Pasa por encima de una herramienta para ver sus modelos.'], pie);
      }
      var largas = D.aviso_largas, hk = nv && largas ? nv.filter(function (n) { return n.modelo === largas.modelo; })[0] : null;
      if (hk) parr('pie-chico', [corto(hk.modelo) + ' es ' + hk.coste + ' por token hasta ' + largas.umbral + '; por encima cuesta ' + largas.veces + ' veces más.'], pie);
      parr('pie-chico', ['Cada escalón es un tamaño de la guía oficial. El coste es el precio por token: no es lo que cuesta una tarea.'], pie);
      var ss = [];
      if (h) ss.push(sello('oficial', 'Guía de ' + HERR[h], fuente(GUIA[h]).url));
      ss.push(sello('oficial', 'Precios de GitHub Docs', fuente('copilot-precios').url));
      pie.appendChild(filaSellos(ss));
    }

    /* ---- Lámina 2: el esfuerzo, con la curva real de Terminal-Bench ---- */
    var CURVA = D.esfuerzo.curvas_tb.filter(function (c) { return c.modelo === D.esfuerzo.ejemplo.modelo; })[0].puntos;
    var CURVA_MAX_USD = Math.max.apply(null, CURVA.map(function (p) { return p.usd_tarea; }));
    function puntoCurva(e) { return CURVA.filter(function (p) { return p.esfuerzo === e; })[0]; }
    function solapan(a, b) { return !(a[1] < b[0] || b[1] < a[0]); }
    function palAcierto(p, ref) {
      var d = (p.acierto - ref.acierto) * 100;
      if (Math.abs(d) <= 3 || solapan(p.ic95, ref.ic95)) return 'casi igual';
      return (Math.abs(d) <= 8 ? 'algo ' : 'bastante ') + (d < 0 ? 'menos' : 'más');
    }
    var L2 = {};
    function lamina2() {
      tituloLamina(2, 'Qué es el esfuerzo');
      var svg = nuevoSvg(420, 'Cinco niveles de esfuerzo: bajo, medio, alto, muy alto y máximo. Para ' + D.esfuerzo.ejemplo.modelo + ', pasar de alto a máximo cuesta más y no acierta más.');
      var g = crear('g', {}, svg);
      var X = function (i) { return 60 + 120 * i; };
      crear('line', { 'class': 'lam-suelo', x1: X(0), y1: 70, x2: X(4), y2: 70 }, g);
      crear('text', { 'class': 't-sub', x: 300, y: 132, 'text-anchor': 'middle' }, g, 'Pulsa un nivel para compararlo con «alto»');
      L2.muescas = {};
      ESF.forEach(function (e, i) {
        var m = crear('g', { 'class': 'muesca' + (e === 'max' ? ' tope' : ''), role: 'button', tabindex: '0', 'aria-pressed': 'false', 'aria-label': 'Esfuerzo ' + ESP[e] }, g);
        crear('circle', { cx: X(i), cy: 70, r: 18, 'class': 'muesca-zona' }, m);
        crear('circle', { cx: X(i), cy: 70, r: 10, 'class': 'muesca-punto' }, m);
        crear('text', { 'class': 't-rot', x: X(i), y: 104, 'text-anchor': 'middle' }, m, ESP[e]);
        m.addEventListener('click', function () { fijarEsfuerzo(e, true); });
        m.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fijarEsfuerzo(e, true); } });
        L2.muescas[e] = m;
      });
      crear('text', { 'class': 't-sub', x: X(2), y: 40, 'text-anchor': 'middle' }, g, 'referencia');
      crear('line', { 'class': 'lam-guia', x1: X(2), y1: 46, x2: X(2), y2: 56 }, g);
      crear('text', { 'class': 't-sub t-no', x: X(4) + 4, y: 40, 'text-anchor': 'end' }, g, 'no lo recomendamos');
      crear('line', { 'class': 'lam-guia', x1: X(4), y1: 46, x2: X(4), y2: 56 }, g);

      function fila(y, rotulo, id) {
        crear('text', { 'class': 't-rot', x: 60, y: y }, g, rotulo);
        var pista = crear('rect', { 'class': 'pista', x: 60, y: y + 12, width: 480, height: 26 }, g);
        var sel = crear('rect', { 'class': 'sel-fill ' + id, x: 60, y: y + 12, width: 0, height: 26 }, g);
        var tick = crear('line', { 'class': 'rel-tick', x1: 60, y1: y + 6, x2: 60, y2: y + 44 }, g);
        var tit = crear('title', {}, sel, '');
        var grande = crear('text', { 'class': 't-grande', x: 60, y: y + 66 }, g, '');
        var chico = crear('text', { 'class': 't-sub', x: 60, y: y + 92 }, g, '');
        return { pista: pista, sel: sel, tick: tick, tit: tit, grande: grande, chico: chico };
      }
      L2.acierto = fila(160, 'Acierta', 'b-acierto');
      L2.coste = fila(288, 'Cuesta', 'b-coste');
      vaciar(LAM.dibujo); LAM.dibujo.appendChild(svg);
      L2.svg = svg;

      var pie = LAM.pie; vaciar(pie);
      var f = parr('pie-texto', [''], pie); f.id = 'esf-frase'; f.setAttribute('role', 'status'); L2.frase = f;
      parr('pie-ejemplo', [negrita('Ejemplo real. '), D.esfuerzo.ejemplo.texto_palabras], pie);
      var det = html('details', { 'class': 'cifras', id: 'cifras-esfuerzo' }, pie);
      html('summary', {}, det, 'Ver las cifras exactas de ' + D.esfuerzo.ejemplo.modelo);
      parr('pie-chico', [D.esfuerzo.ejemplo.texto_llano], det);
      var tw = html('div', { 'class': 'tabla-ancha' }, det);
      var t = html('table', { 'class': 'tabla-mini' }, tw);
      var tr = html('tr', {}, html('thead', {}, t));
      ['Esfuerzo', 'Tareas resueltas', 'Margen (95 %)', 'Por tarea'].forEach(function (c) { html('th', { scope: 'col' }, tr, c); });
      var tb = html('tbody', {}, t);
      CURVA.forEach(function (p) {
        var r = html('tr', {}, tb);
        html('th', { scope: 'row' }, r, ESP[p.esfuerzo]);
        html('td', {}, r, pct1(p.acierto));
        html('td', {}, r, pct1(p.ic95[0]) + ' a ' + pct1(p.ic95[1]));
        html('td', {}, r, usd(p.usd_tarea));
      });
      parr('pie-chico', ['Terminal-Bench usa tareas largas (de 30 a 80 minutos). Sirve para ver cómo responde el esfuerzo; no mide «arreglar un fallo». Fable 5.1 y Opus 5, medidos con todos los esfuerzos, también se estancan en alto.'], det);
      if (params.get('detalle') === '1') det.open = true;
      pie.appendChild(filaSellos([sello('estudio', 'Terminal-Bench 4.1', D.esfuerzo.ejemplo.fuente_url)]));
      fijarEsfuerzo(S.esf, false, true);
    }
    function fijarEsfuerzo(e, animar, inicial) {
      S.esf = e;
      var ref = puntoCurva('high'), p = puntoCurva(e);
      ESF.forEach(function (k) {
        var m = L2.muescas[k]; m.classList.toggle('actual', k === e); m.setAttribute('aria-pressed', k === e ? 'true' : 'false');
      });
      var a = L2.acierto, c = L2.coste;
      llenar(a.sel, p.acierto * 480, animar);
      llenar(c.sel, p.usd_tarea / CURVA_MAX_USD * 480, animar);
      var xa = 60 + 480 * ref.acierto, xc = 60 + 480 * ref.usd_tarea / CURVA_MAX_USD;
      a.tick.setAttribute('x1', xa); a.tick.setAttribute('x2', xa);
      c.tick.setAttribute('x1', xc); c.tick.setAttribute('x2', xc);
      a.tit.textContent = ESP[e] + ': ' + pct1(p.acierto) + ' de las tareas resueltas';
      c.tit.textContent = ESP[e] + ': ' + usd(p.usd_tarea) + ' por tarea';
      var n = Math.round(p.acierto * 10);
      a.grande.textContent = 'Acierta ' + n + ' de cada 10 tareas';
      var pa = palAcierto(p, ref), r = p.usd_tarea / ref.usd_tarea, pc = palCoste(r);
      var esRef = e === 'high';
      a.chico.textContent = esRef ? 'es la referencia' : pa + ' que en «alto»';
      c.grande.textContent = esRef ? 'Cuesta lo que cuesta «alto»' : 'Cuesta ' + (pc === 'lo mismo' ? 'lo mismo' : pc) + ' que «alto»';
      c.chico.textContent = esRef ? 'es la referencia' : '';
      L2.frase.textContent = esRef
        ? 'Tomamos «alto» como referencia: acierta ' + n + ' de cada 10 tareas.'
        : 'Con esfuerzo ' + ESP[e] + ', frente a «alto»: acierta ' + pa + ' y cuesta ' + pc + '.';
      if (!inicial) L2.frase.classList.add('cambia');
    }

    /* ---- Lámina 3: un duelo real (los datos de `duelos`; Antigravity no tiene y repite los tamaños) ---- */
    /* Dos pares de barras: «Acierta» (sobre el 100 %, con su margen del 95 %) y «Cuesta por tarea» (contra el que más gasta). El acento marca al barato, el que recomendamos. */
    function lamina3(h) {
      var d = D.duelos[HERR[h]];
      if (!d) { lamina1(h); tituloLamina(3, 'Los tamaños de ' + HERR[h]); return; }
      tituloLamina(3, 'Un duelo real');
      var c = d.cifras, tope = Math.max(c.barato.usd_tarea, c.caro.usd_tarea);
      var svg = nuevoSvg(414, corto(d.barato) + ' frente a ' + corto(d.caro) + ' con ' + d.agente + ' y esfuerzo ' + d.esfuerzo + '. ' + d.texto);
      var g = crear('g', {}, svg);
      crear('text', { 'class': 't-sub', x: 60, y: 26 }, g, 'Con ' + d.agente + ' y esfuerzo ' + d.esfuerzo);
      /* una barra: el nombre a la izquierda, la cifra a la derecha y la pista debajo; `margen` dibuja bajo la barra su margen del 95 % como un bigote */
      function barra(y, lado, rol, valor, fraccion, titulo, margen) {
        var caro = lado === 'caro';
        crear('text', { 'class': 't-nombre' + (caro ? ' caro' : ''), x: 60, y: y }, g, corto(d[lado]) + ' \u00b7 ' + rol);
        crear('text', { 'class': 't-nombre duelo-valor' + (caro ? ' caro' : ''), x: 540, y: y, 'text-anchor': 'end' }, g, valor);
        crear('rect', { 'class': 'pista', x: 60, y: y + 8, width: 480, height: 18 }, g);
        var relleno = crear('rect', { 'class': 'duelo-fill ' + lado, x: 60, y: y + 8, width: 0, height: 18 }, g);
        crear('title', {}, relleno, titulo);
        llenar(relleno, 480 * fraccion, !!S.anim);
        if (!margen) return;
        var x0 = (60 + 480 * margen[0]).toFixed(1), x1 = (60 + 480 * margen[1]).toFixed(1), cy = y + 38;
        var bigote = crear('g', { 'class': 'duelo-bigote ' + lado + (S.anim && !sinMovimiento.matches ? ' entra' : '') }, g);   // aparece cuando la barra ha crecido
        crear('path', { d: 'M' + x0 + ' ' + (cy - 6) + 'V' + (cy + 6) + 'M' + x0 + ' ' + cy + 'H' + x1 + 'M' + x1 + ' ' + (cy - 6) + 'V' + (cy + 6) }, bigote);
        crear('title', {}, bigote, titulo);
      }
      var ROL = { barato: 'el barato', caro: 'el caro' };
      crear('text', { 'class': 't-rot', x: 60, y: 72 }, g, 'Acierta (tareas resueltas)');
      ['barato', 'caro'].forEach(function (lado, i) {
        var f = c[lado];
        barra(108 + 66 * i, lado, ROL[lado], pct1(f.acierto), f.acierto,
              pct1(f.acierto) + ' de las tareas resueltas, margen del 95' + NBSP + '%: de ' + pct1(f.ic95[0]) + ' a ' + pct1(f.ic95[1]), f.ic95);
      });
      crear('line', { 'class': 'lam-guia', x1: 60, y1: 246, x2: 540, y2: 246 }, g);
      crear('text', { 'class': 't-rot', x: 60, y: 284 }, g, 'Cuesta por tarea');
      ['barato', 'caro'].forEach(function (lado, i) {
        var f = c[lado];
        barra(320 + 56 * i, lado, ROL[lado], usd(f.usd_tarea), f.usd_tarea / tope, usd(f.usd_tarea) + ' por tarea');
      });
      vaciar(LAM.dibujo); LAM.dibujo.appendChild(svg);

      var pie = LAM.pie; vaciar(pie);
      html('p', { 'class': 'pie-frase', role: 'status' }, pie, d.conclusion);
      parr('pie-chico', ['La línea bajo cada barra de «Acierta» es su margen del 95' + NBSP + '%. Como se solapan, acierta casi lo mismo.'], pie);
      if (h === 'copilot') parr('pie-chico', ['Medido con ' + d.agente + ', no con GitHub Copilot: Copilot no tiene medidas propias de cada modelo.'], pie);
      pie.appendChild(filaSellos([sello('estudio', 'Terminal-Bench 4.1', d.fuente.url)]));
    }
    /* ---- Lámina 4: el mapa de la elección ---- */
    function lamina4(r) {
      var h = S.herr, nv = niveles(h);
      tituloLamina(4, 'Dónde estás en el mapa');
      var filas = nv.slice().reverse();           // el más listo arriba
      var modeloB = r.plan_b.modelo, extra = !filas.some(function (n) { return n.modelo === modeloB; });
      var nf = filas.length + (extra ? 1 : 0), E = estrecho.matches;
      var X = function (i) { return E ? 70 + 115 * i : 230 + 76 * i; }, Y = function (j) { return E ? 150 + 112 * j : 110 + 72 * j; };
      var alto = E ? Y(nf - 1) + 66 : Y(nf - 1) + 106;
      var svg = nuevoSvg(alto, 'Mapa de tamaños (filas) y esfuerzos (columnas). Tu elección: ' + r.etiqueta + '. Plan B: ' + r.plan_b.etiqueta + '.');
      var g = crear('g', {}, svg);
      var defecto = defectoDe(h);
      // columna del máximo, rayada
      crear('rect', { 'class': 'banda-max', x: X(4) - 38, y: 62, width: 76, height: Y(nf - 1) - 62 + (E ? 24 : 44) }, g);
      ESF.forEach(function (e, i) {
        crear('text', { 'class': 't-rot' + (e === 'max' ? ' t-no' : ''), x: X(i), y: 44, 'text-anchor': 'middle' }, g, ESP[e]);
        if (defecto && defecto.esfuerzo === e) {
          crear('path', { 'class': 'marca-defecto', d: 'M' + (X(i) - 6) + ' 54 L' + (X(i) + 6) + ' 54 L' + X(i) + ' 64 Z' }, g);
        }
      });
      crear('text', { 'class': 't-sub t-no', x: 592, y: 24, 'text-anchor': 'end' }, g, 'no lo recomendamos');
      if (!E) crear('text', { 'class': 't-eje', x: 20, y: 24 }, g, 'tamaño');
      crear('text', { 'class': 't-eje', x: E ? 20 : X(0) - 38, y: 24 }, g, 'esfuerzo →');
      var pos = {};
      function fila(j, n, extraFila) {
        var y = Y(j);
        crear('line', { 'class': 'lam-regla', x1: 20, y1: y + (E ? 46 : 36), x2: 580, y2: y + (E ? 46 : 36) }, g);
        crear('text', { 'class': 't-nombre', x: 20, y: y - (E ? 50 : 4) }, g, n.corto);
        crear('text', { 'class': 't-sub', x: 20, y: y + (E ? -26 : 22) }, g, extraFila ? 'otra familia, para revisar' : mayus(n.rotulo.toLowerCase()));
        ESF.forEach(function (e, i) {
          var existe = (D.mapa[HERR[h]][n.modelo] || []).indexOf(e) >= 0;   // los esfuerzos que admite la herramienta en ese modelo
          if (existe) crear('circle', { 'class': 'celda' + (e === 'max' ? ' max' : ''), cx: X(i), cy: y, r: 3 }, g);
        });
        pos[n.modelo] = y;
      }
      filas.forEach(function (n, j) { fila(j, n, false); });
      if (extra) fila(filas.length, { corto: corto(modeloB), modelo: modeloB, rotulo: 'otra' }, true);
      var ie = ESF.indexOf(r.esfuerzo), ib = ESF.indexOf(r.plan_b.esfuerzo);
      var x1 = X(ie), y1 = pos[r.modelo], x2 = X(ib), y2 = pos[modeloB];
      // flecha del plan B
      var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      if (len > 1) {
        var ux = dx / len, uy = dy / len;
        flecha(g, x1 + ux * 22, y1 + uy * 22, x2 - ux * 24, y2 - uy * 24, 'lam-planb');
      }
      crear('circle', { 'class': 'planb', cx: x2, cy: y2, r: 17 }, g);
      crear('circle', { 'class': 'eleccion', cx: x1, cy: y1, r: 17 }, g);
      crear('text', { 'class': 't-eje fuerte', x: x1, y: y1 + 36, 'text-anchor': 'middle' }, g, E ? 'elección' : 'tu elección');
      crear('text', { 'class': 't-eje', x: x2, y: y2 + 36, 'text-anchor': 'middle' }, g, 'plan B');
      vaciar(LAM.dibujo); LAM.dibujo.appendChild(svg);

      var pie = LAM.pie; vaciar(pie);
      var texto = defecto && defecto.esfuerzo
        ? ['El círculo lleno es tu elección; el punteado, el plan B. El triángulo marca el esfuerzo con el que ' + HERR[h] + ' arranca por defecto: ' + ESP[defecto.esfuerzo] + '.']
        : ['El círculo lleno es tu elección; el punteado, el plan B. La columna rayada, el esfuerzo máximo, no se usa.'];
      parr('pie-texto', texto, pie);
      var ss = [sello('oficial', 'Guía de ' + HERR[h], fuente(GUIA[h]).url)];
      if (r.reglas.esfuerzo.sello === 'Criterio') ss.push(sello('criterio', 'Criterio de Faro'));
      pie.appendChild(filaSellos(ss));
    }

    /* ================================================================== RECOMENDACIÓN */
    function recomendacion() {
      return D.recomendaciones.filter(function (r) { return r.herramienta === HERR[S.herr] && r.tarea_id === S.tarea && r.prioridad === S.prio; })[0];
    }
    function textoCopia(r) {
      return HERR[S.herr] + ': ' + r.etiqueta + '. Plan B: ' + r.plan_b.etiqueta + '. (Faro de Alejandría, datos del ' + diaDe(D.fecha_datos) + ')';
    }
    var TIPO_DE_SELLO = { 'Doc. oficial': 'oficial', 'Estudio': 'estudio', 'Criterio': 'criterio', 'Lo dice el fabricante': 'fabricante' };
    function sellosDe(texto) { return texto.split(' + ').map(function (t) { return TIPO_DE_SELLO[t]; }).filter(Boolean); }
    function precioSalida(h, modelo) {
      var n = D.niveles[HERR[h]];
      return TAMANOS.map(function (t) { return n[t[0]]; }).filter(function (x) { return x.modelo === modelo; })[0].precio_salida_usd_millon;
    }
    var FUENTE_DE = { 'code.claude.com': 'Guía de Claude Code', 'platform.claude.com': 'Guía de Anthropic', 'learn.chatgpt.com': 'Guía de Codex',
                      'docs.github.com': 'Guía de GitHub', 'antigravity.google': 'Guía de Antigravity', 'www.tbench.ai': 'Terminal-Bench 4.1',
                      'microsoft.ai': 'Anuncio de Microsoft' };
    function dominio(url) { var d = url.replace(/^https:\/\//, '').split('/')[0]; return FUENTE_DE[d] || d; }   // el sello lleva el nombre de la fuente, no su dirección
    /* una fuente de la tarjeta: sello, frase (entre comillas si es literal de la guía) y enlace */
    function fuenteLi(c, padre) {
      var li = html('li', { 'class': 'origen-cita' }, padre);
      li.appendChild(sello(TIPO_DE_SELLO[c.sello] || 'criterio', dominio(c.url), c.url));
      li.appendChild(document.createTextNode(' '));
      if (c.literal) html('q', { lang: 'en' }, li, c.cita);
      else {   // el sello ya dice «Terminal-Bench 4.1»: la frase no lo repite
        var f = c.cita.replace(/^Terminal-Bench 4\.1 \(tbench\.ai\)[,:] /, '');
        li.appendChild(document.createTextNode(f.charAt(0).toUpperCase() + f.slice(1)));
      }
      return li;
    }

    /* ---- Lo que va más allá de la recomendación: el aviso de Haiku, «Para probar» y «¿Y si combinas dos modelos?» ---- */
    function usaHaiku(modelo) { return !!D.aviso_largas && modelo === D.aviso_largas.modelo; }
    function pegar(t) { return t.replace(/ ([$%])/g, NBSP + '$1').replace(/± /g, '±' + NBSP); }   // la cifra no se separa de su unidad
    function marcas(sellos) {   // los sellos de una frase, sin enlace: sus fuentes van al final, en «De dónde sale»
      var s = html('span', { 'class': 'sellos-en-linea' });
      sellosDe(sellos).forEach(function (t) {
        html('span', { 'class': 'sello-tipo ' + t }, s, TIPOS[t]);
        s.appendChild(document.createTextNode(' '));
      });
      return s;
    }
    function frase(padre, x, clase) {
      var p = html('p', { 'class': clase || 'extra-frase' }, padre);
      p.appendChild(marcas(x.sello));
      p.appendChild(document.createTextNode(pegar(x.texto)));
      return p;
    }
    function fuentesDe(padre, lista, titulo) {
      var det = html('details', { 'class': 'cifras' }, padre);
      html('summary', {}, det, titulo);
      var ul = html('ul', { 'class': 'origen-citas' }, det);
      lista.forEach(function (c) { fuenteLi(c, ul); });
    }
    function avisoLargas(padre) {
      var a = D.aviso_largas, caja = html('div', { 'class': 'aviso-ojo', role: 'note' }, padre);
      parr('aviso-titulo', [html('span', { 'class': 'marca-ojo' }, null, a.marca), ' ' + a.titulo], caja);
      a.lineas.forEach(function (l) { parr('aviso-linea', [pegar(l)], caja); });
      parr('sellos', [sello('oficial', 'Precios de GitHub Docs', a.fuentes[0].url)], caja);
    }
    function aPrueba(cont) {
      var a = D.a_prueba && D.a_prueba[HERR[S.herr]];
      if (!a) return;
      var sec = html('section', { 'class': 'rec-extra rec-aprueba', 'aria-labelledby': 'aprueba-titulo' }, cont);
      html('h3', { id: 'aprueba-titulo' }, sec, a.titulo);
      var cuerpo = [a.llegada].concat(a.promesas, [a.precios], a.oferta ? [a.oferta] : []);
      cuerpo.forEach(function (x) { frase(sec, x); });
      html('h4', {}, sec, a.por_que_no.titulo);
      a.por_que_no.motivos.forEach(function (x) { frase(sec, x); });
      parr('extra-prueba', [negrita(a.pruebalo)], sec);
      fuentesDe(sec, [].concat.apply([], cuerpo.concat(a.por_que_no.motivos).map(function (x) { return x.fuentes; })), 'De dónde sale «' + a.titulo + '»');
    }
    function modo(padre, m) {
      var d = html('div', { 'class': 'modo' }, padre);
      var cab = html('h4', {}, d, m.nombre + ' ');
      cab.appendChild(marcas(m.sello));
      parr('modo-papel', [negrita('Planifica o revisa: '), m.planifica], d);
      parr('modo-papel', [negrita('Hace el trabajo: '), m.ejecuta], d);
      parr('modo-lugar', [negrita('Dónde se escribe: '), m.lugar], d);
      var pasos = html('ol', { 'class': 'modo-pasos' }, d);
      m.pasos.forEach(function (x) { html('li', {}, pasos, pegar(x)); });
      m.ordenes.forEach(function (o) {
        if (o.rotulo) html('p', { 'class': 'orden-rotulo' }, d, o.rotulo + ':');
        html('code', {}, html('pre', { 'class': 'orden-pre' }, d), o.texto);
      });
      if (m.aviso) parr('rec-chico', [m.aviso], d);
      var med = html('p', { 'class': 'modo-medido' }, d);
      med.appendChild(negrita('Qué se ha medido. '));
      med.appendChild(marcas(m.medido.sello));
      med.appendChild(document.createTextNode(pegar(m.medido.texto)));
      if (m.oferta) frase(d, m.oferta, 'modo-oferta');
      fuentesDe(d, m.fuentes.concat(m.medido.fuentes, m.oferta ? m.oferta.fuentes : []), 'De dónde sale ' + m.nombre);
    }
    function combinar(cont) {
      var c = D.combinar, sec = html('section', { 'class': 'rec-extra rec-combinar', 'aria-labelledby': 'combinar-titulo' }, cont);
      html('h3', { id: 'combinar-titulo' }, sec, '¿Y si combinas dos modelos?');
      parr('', [c.frase], sec);
      parr('', [html('a', { href: c.enlace.url }, null, c.enlace.texto + '.')], sec);
      c.por_herramienta[HERR[S.herr]].forEach(function (m) { modo(sec, m); });
    }

    function pintarRecomendacion() {
      var r = recomendacion(), cont = $('#recomendacion');
      vaciar(cont);
      if (!r) { html('p', {}, cont, 'No hay recomendación para esta combinación.'); return null; }
      var h = S.herr;

      // el modelo y el esfuerzo, en grande
      var cab = html('p', { 'class': 'rec-modelo' }, cont);
      html('span', { 'class': 'rm-nombre' }, cab, corto(r.modelo));
      html('span', { 'class': 'rm-esfuerzo' }, cab, 'esfuerzo ' + r.esfuerzo_palabra);
      if (r.es_por_defecto === true) html('span', { 'class': 'rm-marca' }, cab, 'el que viene por defecto');

      parr('rec-porque', [r.por_que], cont);

      // cuánto cuesta, en palabras, con su escala (el precio por token; no lo que cuesta una tarea)
      var bloqueCoste = html('div', { 'class': 'rec-coste' }, cont);
      parr('rec-rotulo', ['Cuánto cuesta: ', negrita(r.coste_palabra), ', por el precio por token' + (usaHaiku(r.modelo) ? ', hasta ' + D.aviso_largas.umbral : '')], bloqueCoste);
      var esc = html('ol', { 'class': 'escala', 'aria-label': 'Escala de coste' }, bloqueCoste);
      ESCALA.forEach(function (n) {
        html('li', n === r.coste_palabra ? { 'class': 'actual', 'aria-current': 'true' } : {}, esc, n);
      });
      if (h === 'copilot') parr('rec-chico', ['En Copilot, ', negrita(cred(precioSalida(h, r.modelo) * 100) + ' créditos'), ' por millón de tokens de salida' + (usaHaiku(r.modelo) ? ', hasta ' + D.aviso_largas.umbral : '') + ' (1 crédito = 0,01 $).'], bloqueCoste);
      if (usaHaiku(r.modelo) || usaHaiku(r.plan_b.modelo)) avisoLargas(cont);

      // frente al plan B, solo con palabras
      var fp = r.frente_plan_b;
      var cmp = html('div', { 'class': 'rec-frente' }, cont);
      var fr = parr('rec-rotulo', [negrita(fp.rotulo), ': acierta ' + fp.acierta + ' y cuesta ' + fp.cuesta + '.'], cmp);
      fr.setAttribute('title', fp.base.acierta.texto + ' ' + fp.base.cuesta.texto);

      // plan B
      var b = html('div', { 'class': 'rec-planb' }, cont);
      parr('', [negrita('Si no lo resuelve. '), r.plan_b.texto.replace(/^Si no lo resuelve, /, '').replace(/^p/, 'P')], b);
      r.notas.forEach(function (n) { parr('rec-chico', [n], b); });

      // el máximo
      var mx = html('div', { 'class': 'rec-max' }, cont);
      parr('', [negrita('¿Y el esfuerzo máximo? '), D.nota_maximo.texto], mx);
      mx.appendChild(filaSellos(D.nota_maximo.fuentes.map(function (c) { return sello(TIPO_DE_SELLO[c.sello], dominio(c.url), c.url); })));

      // esfuerzo por defecto
      var df = defectoDe(h);
      if (df && df.esfuerzo && r.es_por_defecto !== true && df.esfuerzo !== r.esfuerzo) {
        parr('rec-chico', [HERR[h] + ' arranca en esfuerzo ' + ESP[df.esfuerzo] + '. Para esta tarea te recomendamos ' + r.esfuerzo_palabra + ': cámbialo al empezar.'], cont);
      }

      // acciones
      var ac = html('div', { 'class': 'rec-acciones' }, cont);
      var bc = html('button', { type: 'button', 'class': 'boton-lleno', id: 'copiar' }, ac, 'Copiar la recomendación');
      var aviso = html('span', { 'class': 'aviso-copia', id: 'aviso-copia', role: 'status' }, ac);
      bc.addEventListener('click', function () {
        var fin = function (ok) { aviso.textContent = ok ? 'Copiada' : 'No se pudo copiar'; setTimeout(function () { aviso.textContent = ''; }, 2200); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(textoCopia(r)).then(function () { fin(true); }, function () { fin(false); });
        else fin(false);
      });
      var nuevo = html('button', { type: 'button', 'class': 'boton-marco', id: 'reiniciar' }, ac, 'Empezar de nuevo');
      nuevo.addEventListener('click', reiniciar);
      var verOrigen = html('button', { type: 'button', 'class': 'boton', id: 'ver-origen' }, ac, 'Ver de dónde sale cada recomendación');
      verOrigen.addEventListener('click', function () { abrirOrigen(true); });

      // de dónde sale esta recomendación: las citas y el precio
      var det = html('details', { 'class': 'cifras' }, cont);
      html('summary', {}, det, 'De dónde sale esta recomendación');
      var lista = html('ul', { 'class': 'origen-citas' }, det);
      r.fuentes.forEach(function (c) { fuenteLi(c, lista); });
      parr('pie-chico', [r.coste_base.texto], det);
      if (params.get('detalle') === '1') det.open = true;

      // guías oficiales
      var g = html('details', { 'class': 'cifras guias' }, cont);
      html('summary', {}, g, 'Qué dicen las guías oficiales de ' + HERR[h]);
      if (df) {
        var pd = parr('guia-fila', [negrita('Esfuerzo por defecto. '), df.esfuerzo ? HERR[h] + ' arranca en esfuerzo ' + ESP[df.esfuerzo] + '. ' : (df.nota || '') + ' ']);
        html('q', { lang: 'en' }, pd, df.cita);
        pd.appendChild(document.createTextNode(' '));
        pd.appendChild(sello('oficial', 'Fuente', df.url));
        g.appendChild(pd);
      }
      D.discrepancias.filter(function (x) { return x.herramienta === HERR[h]; }).forEach(function (x) {
        var item = html('div', { 'class': 'guia-fila' }, g);
        parr('', [negrita(x.guia + ': '), x.dice], item);
        var cita = html('p', { 'class': 'guia-cita' }, item);
        html('q', { lang: 'en' }, cita, x.cita);
        parr('guia-coincide', [({ si: 'Coincide con nuestra regla. ', parcial: 'Coincide en parte. ', no: 'No coincide. ' })[x.coincide] || '', x.nuestra_regla], item);
        item.appendChild(sello('oficial', 'Fuente', x.url));
      });
      if (params.get('guias') === '1') g.open = true;

      // sellos de la recomendación: los de la regla del modelo y los de la del esfuerzo
      var tipos = sellosDe(r.reglas.modelo.sello).concat(sellosDe(r.reglas.esfuerzo.sello)).filter(function (t, i, a) { return a.indexOf(t) === i; });
      var NOMBRE = { oficial: 'Guía de ' + HERR[h], estudio: 'Terminal-Bench 4.1', criterio: 'Criterio de Faro' };
      var URLS = { oficial: fuente(GUIA[h]).url, estudio: URL_TB, criterio: null };
      var ss = tipos.map(function (t) { return sello(t, NOMBRE[t], URLS[t]); });
      ss.push(sello('oficial', 'Precios de GitHub Docs', fuente('copilot-precios').url));
      cont.appendChild(filaSellos(ss));
      aPrueba(cont);
      combinar(cont);
      return r;
    }

    /* ================================================================== PASOS */
    var PASOS = $$('.paso');
    function rellenarOpciones() {
      $$('.opcion-grande[data-campo="herr"]').forEach(function (b) {
        var nv = niveles(b.getAttribute('data-valor'));
        $('.og-sub', b).textContent = nv.map(function (n) { return n.corto; }).join(' · ');
      });
    }

    function lamina(animar) {
      if (S.paso === 1) lamina1(S.herr);
      else if (S.paso === 2) lamina2();
      else if (S.paso === 3) lamina3(S.herr);
      else lamina4(recomendacion());
      if (animar && !sinMovimiento.matches) {
        LAM.caja.classList.remove('entra'); void LAM.caja.offsetWidth; LAM.caja.classList.add('entra');
      }
    }

    function guiaDuelo() {
      var d = D.duelos[HERR[S.herr]], p = $('#guia-duelo');
      vaciar(p);
      if (!d) { p.appendChild(document.createTextNode('En ' + HERR[S.herr] + ' no hay un duelo medido que enseñarte. A veces lo más caro no compensa. Por eso te preguntamos qué prefieres.')); return; }
      p.appendChild(document.createTextNode('Un duelo real, medido en Terminal-Bench: '));
      p.appendChild(negrita(d.texto));
      if (S.herr === 'copilot') p.appendChild(document.createTextNode(' Está medido con ' + d.agente + ', no con GitHub Copilot.'));
      p.appendChild(document.createTextNode(' A veces lo más caro no compensa. Por eso te preguntamos qué prefieres.'));
    }

    function render(op) {
      op = op || {};
      S.anim = !!op.animar;
      var sig = primeroSinResponder();
      if (S.paso > sig) S.paso = sig;
      PASOS.forEach(function (li) {
        var n = parseInt(li.getAttribute('data-paso'), 10);
        li.classList.toggle('oculto', n > S.paso);
        li.classList.toggle('abierto', n === S.paso && n < 4);
        li.classList.toggle('hecho', n < S.paso);
        li.classList.toggle('final', n === 4 && S.paso === 4);
      });
      $$('.opcion-grande').forEach(function (b) {
        var v = S[b.getAttribute('data-campo')] === b.getAttribute('data-valor');
        b.setAttribute('aria-pressed', v ? 'true' : 'false');
      });
      // lo escrito
      if (S.herr) {
        $('#r1').textContent = HERR[S.herr];
        var nv = niveles(S.herr);
        $('#n1').textContent = nv.length === 3
          ? HERR[S.herr] + ' tiene tres tamaños de modelo: rápido (' + nv[0].corto + '), equilibrado (' + nv[1].corto + ') y el más listo (' + nv[2].corto + ').'
          : HERR[S.herr] + ' tiene dos tamaños que compensan: ' + frasesTamanos(nv) + '. Los demás modelos que ofrece no añaden un tamaño más.';
      }
      function escrito(id, texto, porDefecto) {
        var e = $(id); e.textContent = texto;
        if (porDefecto) html('span', { 'class': 'escrito-defecto' }, e, ' (lo más habitual, lo hemos puesto nosotros)');
      }
      if (S.tarea) escrito('#r2', mayus(TAREA[S.tarea]), S.def.tarea);
      if (S.prio) escrito('#r3', mayus(PRIO[S.prio]), S.def.prio);
      if (S.paso === 3 && S.herr) guiaDuelo();
      var rec = null;
      if (S.paso === 4) rec = pintarRecomendacion();
      lamina(!!op.animar);
      saltarTexto();
      if (op.revelar) {
        var li = $('#paso-' + op.revelar);
        li.classList.remove('revela'); void li.offsetWidth; li.classList.add('revela');
      }
      sincronizarURL();
      if (op.foco) {
        var h2 = $('#q' + op.foco);
        h2.focus({ preventScroll: true });
        var li2 = $('#paso-' + op.foco);
        li2.scrollIntoView({ behavior: sinMovimiento.matches ? 'auto' : 'smooth', block: 'start' });
      }
    }

    function saltarTexto() {
      var b = $('#saltar'), a = $('#saltar-ayuda');
      var p = $('.prisa');
      p.classList.toggle('oculto', S.paso === 4);
      if (!S.herr) {
        b.textContent = 'Saltar al final';
        a.textContent = 'Abre «De dónde sale cada recomendación», al final de la página.';
      } else {
        b.textContent = 'Saltar a la recomendación';
        var faltan = [];
        if (!S.tarea) faltan.push('«arreglar un fallo»');
        if (!S.prio) faltan.push('«acertar a la primera»');
        a.textContent = faltan.length ? 'Lo que falte lo rellenamos con lo más habitual: ' + faltan.join(' y ') + '. Podrás cambiarlo.' : '';
      }
    }

    function responder(campo, valor) {
      S[campo] = valor;
      var k = campo === 'herr' ? 1 : campo === 'tarea' ? 2 : 3;
      if (campo === 'tarea') S.def.tarea = false;
      if (campo === 'prio') S.def.prio = false;
      S.paso = k + 1;
      render({ animar: true, revelar: S.paso, foco: S.paso });
    }

    function reiniciar() {
      S.herr = null; S.tarea = null; S.prio = null; S.paso = 1; S.def = { tarea: false, prio: false };
      render({ animar: true, revelar: 1, foco: 1 });
    }

    function abrirOrigen(mover) {
      var d = $('#origen'); d.open = true;
      if (mover) {
        d.scrollIntoView({ behavior: sinMovimiento.matches ? 'auto' : 'smooth', block: 'start' });
        $('summary', d).focus({ preventScroll: true });
      }
    }

    function sincronizarURL() {
      var q = new URLSearchParams();
      if (S.herr) q.set('herramienta', S.herr);
      if (S.tarea) q.set('tarea', S.tarea);
      if (S.prio) q.set('prioridad', S.prio);
      if (S.paso < primeroSinResponder()) q.set('paso', S.paso);
      if (S.paso === 2 && S.esf !== 'max') q.set('esfuerzo', S.esf);
      if ($('#origen').open) q.set('origen', '1');
      ['detalle', 'guias', 'tactil'].forEach(function (k) { if (params.get(k)) q.set(k, params.get(k)); });
      try { window.history.replaceState(null, '', '?' + q.toString()); } catch (e) { /* en file:// puede no dejar */ }
    }

    /* ------------------------------------------------------------------ arranque */
    function arrancar() {
      rellenarOpciones();
      $$('.opcion-grande').forEach(function (b) {
        var campo = b.getAttribute('data-campo'), valor = b.getAttribute('data-valor');
        b.addEventListener('click', function () { responder(campo, valor); });
        if (campo === 'herr') {
          var ver = function () { if (S.paso === 1) lamina1(valor); };
          var quitar = function () { if (S.paso === 1) lamina1(S.herr); };
          b.addEventListener('mouseenter', ver); b.addEventListener('focus', ver);
          b.addEventListener('mouseleave', quitar); b.addEventListener('blur', quitar);
        }
      });
      $$('[data-cambiar]').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = parseInt(b.getAttribute('data-cambiar'), 10);
          S.paso = k; render({ animar: true, foco: k });
        });
      });
      $('#saltar').addEventListener('click', function () {
        if (!S.herr) { abrirOrigen(true); return; }
        if (!S.tarea) { S.tarea = 'fallo'; S.def.tarea = true; }
        if (!S.prio) { S.prio = 'acertar'; S.def.prio = true; }
        S.paso = 4;
        render({ animar: true, revelar: 4, foco: 4 });
      });
      PASOS.forEach(function (li) { li.addEventListener('animationend', function () { li.classList.remove('revela'); }); });
      $('#origen').addEventListener('toggle', sincronizarURL);
      estrecho.addEventListener('change', function () { render({}); });
      if (params.get('tactil') === '1') document.documentElement.classList.add('tactil');
      if (params.get('origen') === '1') $('#origen').open = true;
      render({});
    }
    arrancar();
  }

  window.faroModelos.then(function (D) {
    if (!D) return;
    document.body.classList.add('con-js');   // la tabla se esconde y el asistente se muestra
    try { iniciar(D); } catch (error) { document.body.classList.remove('con-js'); throw error; }
  });
})();
