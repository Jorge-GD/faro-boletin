/* Faro de Alejandría. Página «Local»: una escalera de memoria y, debajo, una historia guiada que acaba en una recomendación.
   Pregunta 1: pulsa tu peldaño en la escalera. Preguntas 2 y 3: salen una a una y cada respuesta queda escrita. A la derecha,
   una lámina de línea fija que cambia con cada paso. Después, las novedades (con filtros) y las ideas que hay detrás, con su dibujo.
   Nada se mueve solo: cada transición responde a un clic, y con prefers-reduced-motion no hay ninguna.
   No lleva ningún dato escrito: todo sale de datos/local.json (el nombre del modelo, las cifras, los textos, las fuentes y los sellos).
   Sin datos o sin red, la página se queda como resumen en HTML (sin la clase con-js).
   Parámetros de la URL, para enlazar o capturar:
   ?tramo=8|12|16|24|32|mac (marca el peldaño)  ?ram=16|32|64|128 (o la memoria del Mac)  ?uso=programar|documentos|charlar
   ?paso=1..4  ?motor=alternativa  ?conversacion=corta|larga  ?ejemplo=1 (el caso medido, desde un peldaño sin medir)
   ?ir=<id> (baja a ese punto)  ?concepto=<id>&pasoc=N  ?ntipo=<tipo>&ntramo=<peldaño> */
(function () {
  'use strict';

  fetch('datos/local.json')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { return d && !d.sin_datos ? d : null; })
    .catch(function () { return null; })
    .then(function (d) {
      if (!d) return;
      document.body.classList.add('con-js');   // el resumen se esconde y se muestra la escalera
      try { iniciar(adaptar(d)); } catch (error) { document.body.classList.remove('con-js'); throw error; }
    });

  /* De local.json a lo que usa la página. Aquí solo se renombra y se ordena: ningún texto ni cifra nace en este fichero,
     salvo las listas de opciones de la interfaz (la RAM de la tarjeta, la memoria de un Mac y los tipos de novedad). */
  function adaptar(d) {
    var CLASE = { medido: 'propio', autor: 'autor', doc: 'oficial', estudio: 'estudio', criterio: 'criterio' };   // el sello del JSON → la clase del CSS
    var medido = d.tramos.filter(function (t) { return t.estado === 'medido'; })[0];
    var rec = medido.recomendacion, alt = rec.alternativa, memoria = rec.memoria, memAlt = alt.memoria;
    function fuente(f) { return { sello: CLASE[f.sello], texto: f.titulo, url: f.url }; }

    var sellos = {};
    Object.keys(d.sellos).forEach(function (k) { sellos[CLASE[k]] = d.sellos[k]; });
    var sabido = {};
    d.tramos.forEach(function (t) {
      sabido[t.id] = t.de_fuera.map(function (x) { return { sello: CLASE[x.sello], texto: x.texto, fuente: x.fuente.titulo, url: x.fuente.url }; });
    });
    var cif = d.cifras;
    return {
      fechaGuia: d.fecha_guia,
      tramos: d.tramos.map(function (t) { return { id: t.id, nombre: t.nombre, gb: t.gb, unificada: t.tipo === 'unificada', medido: t.estado === 'medido', corto: t.corto || '' }; }),
      tramoMedido: medido.id,
      nombreMedido: medido.nombre,
      sabido: sabido,
      sellos: sellos,
      ramGpu: [16, 32, 64, 128],
      memMac: [
        { v: '16', rot: '16 GB' }, { v: '24', rot: '24 GB' }, { v: '32', rot: '32 a 36 GB' },
        { v: '48', rot: '48 GB' }, { v: '64', rot: '64 GB' }, { v: '96', rot: '96 GB o más' }
      ],
      usos: d.usos.map(function (u) { return { id: u.id, nombre: u.nombre, rot: u.nombre.toLowerCase(), sub: u.nota }; }),
      tipos: [
        { id: 'modelo', nombre: 'Modelo' }, { id: 'cuantizacion', nombre: 'Cuantización' }, { id: 'motor', nombre: 'Motor' },
        { id: 'tecnica', nombre: 'Técnica' }, { id: 'herramienta', nombre: 'Herramienta' }
      ],
      rec: rec,
      claseDe: function (sello) { return CLASE[sello]; },
      /* El caso medido: la receta principal (principal) y la que no pide una tarjeta concreta (alternativa) */
      principal: {
        nombre: rec.motor.nombre, cuantizacion: rec.cuantizacion.nombre, borrador: rec.borrador.nombre,
        toks: rec.velocidad[0].tok_s, tanda: rec.velocidad[0].tanda_min,
        vram: { ocupada: memoria.vram_usada_gb, libre: memoria.vram_libre_gb, kvLargo: memoria.kv_max_gb, kvCorto: memoria.kv_inicio_gb }, ram: memoria.ram_expertos_gb
      },
      alternativa: {
        nombre: alt.motor.nombre, cuantizacion: alt.cuantizacion.nombre, borrador: alt.borrador.nombre,
        toks: alt.velocidad[0].tok_s, tanda: rec.velocidad[1].tanda_min,
        vram: { ocupada: memAlt.vram_usada_gb, libre: memAlt.vram_libre_gb, kv: memAlt.kv_max_gb }, ram: null
      },
      consejoLibre: memoria.libre_recomendado_gb,
      contexto: memoria.contexto_tokens,
      calidad: rec.calidad.puntos.map(function (p) { return { nombre: p.variante, v: p.valor }; }),
      cifras: {
        paquete: cif.paquete_gb, ficheros: cif.ficheros, bits: cif.bits, borrador: cif.borrador, mtp: cif.mtp, aceptacion: cif.aceptacion,
        fuentes: { paquete: fuente(cif.fuentes.paquete), expertos: fuente(cif.fuentes.expertos_cpu), ficheros: fuente(cif.fuentes.ficheros), borrador: fuente(cif.fuentes.borrador) }
      },
      novedades: d.novedades.map(function (n) {
        return {
          fecha: n.fecha, visto: !!n.visto, tipo: n.tipo, titulo: n.titulo, cambia: n.para_ti, tramos: n.tramos[0] === 'todos' ? [] : n.tramos,
          sello: CLASE[n.sello], fuente: { texto: n.fuente, url: n.url }, concepto: n.concepto || null, biblioteca: n.biblioteca ? 'p/' + n.biblioteca + '.html' : null
        };
      }),
      conceptos: d.conceptos.map(function (c) {
        return {
          id: c.id, corto: c.corto, titulo: c.titulo, lead: c.resumen, pasos: c.pasos,
          medido: c.medido.map(function (x) { return { sello: CLASE[x.sello], texto: x.texto }; }),
          fuentes: c.fuentes.map(fuente)
        };
      })
    };
  }

  function iniciar(D) {
    var L = {
      NS: 'http://www.w3.org/2000/svg', NBSP: ' ', D: D, params: new URLSearchParams(window.location.search),
      urlExtra: {},   // lo que añaden otros módulos a la URL: concepto, pasoc, ntipo, ntramo
      sinMovimiento: window.matchMedia('(prefers-reduced-motion: reduce)')
    };

    /* ------------------------------------------------------------------ utilidades de dibujo y de texto */
    (function () {
      L.$ = function (s, r) { return (r || document).querySelector(s); };
      L.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
      L.vaciar = function (n) { while (n.firstChild) n.removeChild(n.firstChild); return n; };
      L.svg = function (tag, attrs, padre, texto) {
        var e = document.createElementNS(L.NS, tag);
        for (var k in attrs) e.setAttribute(k, attrs[k]);
        if (texto != null) e.textContent = texto;
        if (padre) padre.appendChild(e);
        return e;
      };
      L.el = function (tag, attrs, padre, texto) {
        var e = document.createElement(tag);
        for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
        if (texto != null) e.textContent = texto;
        if (padre) padre.appendChild(e);
        return e;
      };
      /* Texto con `código` entre comillas inversas. Devuelve un fragmento. */
      L.rico = function (texto, padre) {
        var f = padre || document.createDocumentFragment();
        String(texto).split(/(`[^`]+`)/).forEach(function (t) {
          if (!t) return;
          if (t.charAt(0) === '`') L.el('code', {}, f, t.slice(1, -1));
          else f.appendChild(document.createTextNode(t));
        });
        return f;
      };
      /* Párrafo con trozos de texto y nodos mezclados */
      L.parr = function (clase, trozos, padre, tag) {
        var p = L.el(tag || 'p', clase ? { 'class': clase } : {}, padre);
        trozos.forEach(function (t) { p.appendChild(typeof t === 'string' ? L.rico(t) : t); });
        return p;
      };
      L.negrita = function (t) { return L.el('b', {}, null, t); };
      L.mayus = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };

      /* Números en español: coma decimal y espacio duro antes de la unidad */
      L.num = function (x, dec) { return Number(x).toFixed(dec == null ? 1 : dec).replace('.', ','); };
      L.gb = function (x, dec) { return L.num(x, dec) + L.NBSP + 'GB'; };
      L.miles = function (x) { return new Intl.NumberFormat('es-ES').format(x); };

      /* Sello de fuente. Cinco tipos; el texto sale del JSON. */
      L.sello = function (tipo, padre) {
        return L.el('span', { 'class': 'sello-tipo ' + tipo }, padre, D.sellos[tipo]);
      };
      /* Fila «sello + fuente enlazada». Sin url, la fuente va como texto. */
      L.fuente = function (tipo, texto, url, padre) {
        var cont = L.el('span', { 'class': 'fuente' }, padre);
        L.sello(tipo, cont);
        if (texto) {
          cont.appendChild(document.createTextNode(' '));
          if (url) L.el('a', { href: url }, cont, texto);
          else L.el('span', { 'class': 'sin-enlace' }, cont, texto);
        }
        return cont;
      };
      L.fuenteDe = function (f, padre) { return L.fuente(f.sello, f.texto, f.url, padre); };

      /* ¿Afecta esta novedad al peldaño? Sin peldaños marcados, afecta a todos por igual. */
      L.afecta = function (n, id) { return !n.tramos.length || n.tramos.indexOf(id) >= 0; };
      L.tramo = function (id) { return D.tramos.filter(function (t) { return t.id === id; })[0]; };
      L.esMac = function (id) { var t = L.tramo(id); return !!t && t.unificada; };
      L.corto = function (t) { return t.nombre.replace(' o más', '+'); };
      /* Nombre del tramo dentro de una frase: «una tarjeta de 16 GB», «un Mac» */
      L.tramoFrase = function (id) {
        var t = L.tramo(id);
        return t.unificada ? 'un ' + t.nombre : 'una tarjeta de ' + t.nombre.replace(' GB', L.NBSP + 'GB');
      };
      L.avisar = function (nombre, detalle) { document.dispatchEvent(new CustomEvent('local:' + nombre, { detail: detalle || {} })); };
    })();

    /* ------------------------------------------------------------------ la escalera de memoria */
    /* La pregunta 1 del hilo, a todo el ancho. Cada peldaño es un botón; pulsarlo contesta la pregunta (el hilo recibe el peldaño
       por L.elegirTramo y llama a L.escalera.marcar para dejarlo marcado). La altura de cada peldaño es proporcional a sus GB.
       Solo el medido lleva recomendación nuestra: los demás van rayados, con su dato de fuera. */
    (function () {
      var el = L.el, svg = L.svg, P = D.principal;
      var botones = {};

      /* La barra pequeña del peldaño medido: tarjeta (pesos y caché KV) y RAM con los expertos, a escala de los datos */
      function barraChica() {
        var s = svg('svg', { 'class': 'pel-barra', viewBox: '0 0 162 30', 'aria-hidden': 'true', focusable: 'false' });
        var V = P.vram, esc = V.ocupada + V.libre, ancho = 160;
        var pesos = (V.ocupada - V.kvLargo) / esc * ancho, kv = V.kvLargo / esc * ancho;
        var ramMax = D.ramGpu.filter(function (x) { return x >= P.ram; })[0] || D.ramGpu[D.ramGpu.length - 1];
        svg('rect', { x: 1, y: 2, width: ancho, height: 10, 'class': 'e-p' }, s);
        svg('rect', { x: 1, y: 2, width: +pesos.toFixed(1), height: 10, 'class': 'e-tinta' }, s);
        svg('rect', { x: +(1 + pesos).toFixed(1), y: 2, width: +kv.toFixed(1), height: 10, 'class': 'e-af' }, s);
        svg('rect', { x: 1, y: 18, width: ancho, height: 10, 'class': 'e-p' }, s);
        svg('rect', { x: 1, y: 18, width: +(P.ram / ramMax * ancho).toFixed(1), height: 10, 'class': 'e-rayado', fill: 'url(#rayado)' }, s);
        return s;
      }

      function peldano(padre, t) {
        var b = el('button', { type: 'button', 'class': 'peldano p' + t.id + (t.medido ? ' medido' : ' hueco'), 'data-tramo': t.id, 'aria-pressed': 'false' }, padre);
        var cab = el('span', { 'class': 'pel-cab' }, b);
        var masGb = / o más$/.test(t.nombre);
        var gb = el('span', { 'class': 'pel-gb' }, cab, t.nombre.replace(/ o más$/, '').replace(' ', L.NBSP));   // «32 GB» no se parte; «o más» baja si no cabe
        if (masGb) el('small', {}, gb, ' o más');
        var est = el('span', { 'class': 'pel-estado' }, cab);
        if (t.medido) L.sello('propio', est); else el('span', { 'class': 'hueco-tag' }, est, 'Sin medir todavía');
        var caben = el('span', { 'class': 'pel-caben' }, cab);
        if (t.medido) {
          caben.appendChild(L.negrita(D.rec.modelo.nombre));
          caben.appendChild(document.createTextNode(' en ' + P.cuantizacion + ', con ' + P.nombre + ' y ' + P.borrador + '. Unos ' + P.toks + L.NBSP + 'tok/s.'));
          cab.appendChild(barraChica());
        } else {
          caben.textContent = t.corto;
        }
        var n = D.novedades.filter(function (x) { return L.afecta(x, t.id); }).length;
        var nov = el('span', { 'class': 'pel-nov' }, cab);
        el('b', {}, nov, String(n));
        nov.appendChild(document.createTextNode(n === 1 ? ' novedad' : ' novedades'));
        el('span', { 'class': 'pel-cuerpo', 'aria-hidden': 'true' }, b);
        b.addEventListener('click', function () { L.elegirTramo(t.id); });
        botones[t.id] = b;
      }

      var cont = L.vaciar(L.$('#escalera-op'));
      D.tramos.forEach(function (t) {
        if (t.unificada) el('span', { 'class': 'o-mac', 'aria-hidden': 'true' }, cont, 'o');
        peldano(cont, t);
      });
      el('div', { 'class': 'suelo suelo-t' }, cont).appendChild(el('span', {}, null, 'memoria de la tarjeta'));
      el('div', { 'class': 'suelo suelo-m' }, cont).appendChild(el('span', {}, null, 'memoria unificada'));

      L.escalera = {
        marcar: function (tramo) {
          Object.keys(botones).forEach(function (id) { botones[id].setAttribute('aria-pressed', id === tramo ? 'true' : 'false'); });
        }
      };
    })();

    /* ------------------------------------------------------------------ las láminas del hilo */
    /* Dibujos de línea que cambian con cada paso, y la barra de memoria.
       Lámina 1: el modelo frente a la memoria de la tarjeta (o la unificada del Mac).
       Lámina 2: lo que no cabe en la tarjeta se queda en la RAM.
       Lámina 3: la caché KV crece con la conversación.
       Lámina 4: la barra de memoria (tarjeta y RAM), medida en el peldaño medido y con huecos a propósito en el resto.
       Las cifras son las del caso medido; lo que no se midió se dibuja como hueco, no como cifra. */
    (function () {
      var svg = L.svg, P = D.principal, A = D.alternativa, FU = D.cifras.fuentes;
      var MODELO_GB = D.cifras.paquete;
      /* Solo hay una lámina en la página a la vez, así que los patrones llevan un id fijo. El relleno va como atributo:
         una referencia url(#id) en una hoja externa no se resuelve igual en todos los navegadores. */
      var RELLENO = { 'seg-peso': 'pat-mod', 'modelo-barra': 'pat-mod', 'seg-kv': 'pat-kv', 'seg-expertos': 'pat-exp', 'expertos-barra': 'pat-exp' };

      function nuevo(alto, etiqueta) {
        var s = svg('svg', { 'class': 'plano-svg lam-svg', viewBox: '0 0 600 ' + alto, role: 'img', 'aria-label': etiqueta });
        var d = svg('defs', {}, s);
        function patron(id, w, h, giro) {
          var a = { id: id, width: w, height: h, patternUnits: 'userSpaceOnUse' };
          if (giro) a.patternTransform = giro;
          return svg('pattern', a, d);
        }
        var pk = patron('pat-kv', 7, 7, 'rotate(45)');
        svg('rect', { 'class': 'pat-fondo', width: 7, height: 7 }, pk); svg('line', { 'class': 'pat-acento', x1: 0, y1: 0, x2: 0, y2: 7 }, pk);
        var pe = patron('pat-exp', 9, 9);
        svg('rect', { 'class': 'pat-fondo', width: 9, height: 9 }, pe); svg('path', { 'class': 'pat-tinta', d: 'M0 .5H9M.5 0V9' }, pe);
        var pm = patron('pat-mod', 100, 8);
        svg('rect', { 'class': 'pat-fondo', width: 100, height: 8 }, pm); svg('line', { 'class': 'pat-tinta', x1: 0, y1: 7.5, x2: 100, y2: 7.5 }, pm);
        return s;
      }
      function rect(g, clase, x, y, w, h) {
        var r = svg('rect', { 'class': clase, x: +x.toFixed(1), y: +y.toFixed(1), width: +w.toFixed(1), height: +h.toFixed(1) }, g);
        var pat = RELLENO[clase.split(' ')[0]];
        if (pat) r.setAttribute('fill', 'url(#' + pat + ')');
        return r;
      }
      function texto(g, clase, x, y, t, ancla) {
        return svg('text', { 'class': clase, x: +x.toFixed(1), y: +y.toFixed(1), 'text-anchor': ancla || 'start' }, g, t);
      }
      function pon(s) { var c = L.$('#lamina-dibujo'); L.vaciar(c).appendChild(s); }
      function titulo(n, t) {
        var e = L.vaciar(L.$('#lamina-titulo'));
        L.el('span', { 'class': 'lam-num' }, e, 'Lámina ' + n);
        e.appendChild(document.createTextNode(' ' + t));
      }
      function pie() { return L.vaciar(L.$('#lamina-pie')); }

      /* Capacidad en GB que se dibuja para la respuesta (null si aún no hay) */
      function capDe(est) {
        if (!est.tramo) return null;
        if (L.esMac(est.tramo)) return est.ram ? Number(est.ram) : null;
        return Number(est.tramo);
      }

      /* Un depósito: borde, y dentro el relleno hasta «lleno» GB. s = unidades por GB. */
      function deposito(g, x, base, w, cap, s, topeAlto) {
        var h = Math.min(cap * s, topeAlto || 1e9), cortado = cap * s > h + 0.5;
        rect(g, 'tanque', x, base - h, w, h);
        if (cortado) {
          svg('path', { 'class': 'tanque-corte', d: 'M' + (x - 6) + ' ' + (base - h + 14) + 'l' + (w + 12) + ' -8M' + (x - 6) + ' ' + (base - h + 22) + 'l' + (w + 12) + ' -8' }, g);
        }
        return { h: h, cortado: cortado };
      }

      /* ---------------------------------------------------------------- Lámina 1 */
      function lamina1(est) {
        var cap = capDe(est), mac = L.esMac(est.tramo);
        var s = 220 / Math.max(MODELO_GB, cap || 16, 8), base = 288, w = 104;
        var capDib = cap || 16, fantasma = !cap;
        var etiqueta = cap
          ? 'El modelo mide ' + L.num(MODELO_GB) + ' GB. ' + (mac ? 'La memoria unificada' : 'La tarjeta') + ' tiene ' + cap + ' GB.' + (MODELO_GB > cap ? ' No cabe entero.' : ' Cabe entero.')
          : 'El modelo mide ' + L.num(MODELO_GB) + ' GB. Aún no sabemos cuánta memoria tienes.';
        var tz = L.tramo(est.tramo || D.tramoMedido);
        titulo(1, 'El modelo frente a tu memoria');
        var f = nuevo(350, etiqueta), g = svg('g', {}, f);
        svg('line', { 'class': 'lam-suelo', x1: 30, y1: base, x2: 570, y2: base }, g);

        // el modelo
        var hm = MODELO_GB * s;
        rect(g, 'modelo-barra', 70, base - hm, w, hm);
        texto(g, 't-grande fondo', 70 + w / 2, base - hm / 2 + 7, L.num(MODELO_GB) + ' GB', 'middle');
        texto(g, 't-rot', 70 + w / 2, base + 28, 'El modelo', 'middle');
        texto(g, 't-sub', 70 + w / 2, base + 50, 'paquete ' + P.cuantizacion, 'middle');

        // la memoria
        var xT = 340;
        if (fantasma) {
          var gh = capDib * s;
          rect(g, 'tanque hueco', xT, base - gh, w, gh);
          texto(g, 't-grande', xT + w / 2, base - gh / 2 + 7, '¿cuánta?', 'middle');
          texto(g, 't-rot', xT + w / 2, base + 28, mac ? 'Tu memoria' : 'Tu tarjeta', 'middle');
          texto(g, 't-sub', xT + w / 2, base + 50, mac ? 'unificada' : 'sin elegir', 'middle');
        } else {
          var d = deposito(g, xT, base, w, cap, s);
          var lleno = Math.min(cap, MODELO_GB) * s;
          rect(g, 'modelo-barra', xT, base - lleno, w, lleno);
          if (MODELO_GB > cap) {
            var fuera = (MODELO_GB - cap) * s;
            rect(g, 'tanque fuera', xT, base - d.h - fuera, w, fuera);
            texto(g, 't-sub', xT + w + 14, base - d.h - fuera / 2 - 4, 'no cabe:', 'start');
            texto(g, 't-rot', xT + w + 14, base - d.h - fuera / 2 + 18, L.num(MODELO_GB - cap) + ' GB', 'start');
          } else {
            rect(g, 'tanque libre', xT, base - d.h, w, d.h - lleno);
            texto(g, 't-sub', xT + w + 14, base - d.h + (d.h - lleno) / 2 + 6, 'sobran ' + L.num(cap - MODELO_GB) + ' GB', 'start');
          }
          texto(g, 't-grande fondo', xT + w / 2, base - Math.min(lleno, d.h) / 2 + 7, L.gb(cap, 0), 'middle');
          texto(g, 't-rot', xT + w / 2, base + 28, mac ? 'Memoria unificada' : 'Tu tarjeta', 'middle');
          texto(g, 't-sub', xT + w / 2, base + 50, tz.nombre, 'middle');
        }
        pon(f);

        var p = pie();
        if (!cap) {
          L.parr('pie-texto', ['Un modelo es un fichero grande, y para trabajar a buena velocidad tiene que caber en memoria. Este mide ', L.negrita(L.gb(MODELO_GB) + '.'), ' ¿Cuánta tienes tú?'], p);
        } else if (mac) {
          L.parr('pie-texto', [MODELO_GB > cap ? 'En ' + L.gb(cap, 0) + ' el modelo no cabe entero.' : 'En ' + L.gb(cap, 0) + ' el modelo cabe entero, con ' + L.gb(cap - MODELO_GB) + ' de sobra.', ' Falta sumar la caché de la conversación y lo que usa el sistema, que comparte esta misma memoria.'], p);
        } else if (MODELO_GB > cap) {
          L.parr('pie-texto', ['Con ', L.negrita(L.gb(cap, 0)), ' de tarjeta, ' + L.gb(MODELO_GB - cap) + ' del modelo se quedan fuera. ¿Adónde van? Al paso siguiente.'], p);
        } else {
          L.parr('pie-texto', ['Con ', L.negrita(L.gb(cap, 0)), ' el modelo cabe entero, pero aún falta la caché de la conversación y el hueco del escritorio.'], p);
        }
        L.parr('pie-chico', ['La altura del dibujo es proporcional a los GB. La resta es una cuenta nuestra, no una medida.'], p);
        L.fuenteDe(FU.paquete, L.el('p', { 'class': 'sellos' }, p));
      }

      /* ---------------------------------------------------------------- Lámina 2 */
      function lamina2(est) {
        if (L.esMac(est.tramo)) return lamina2Mac(est);
        var cap = capDe(est) || 16, ram = est.ram ? Number(est.ram) : null;
        var s = 220 / Math.max(MODELO_GB, cap, 8), base = 288, w = 96;
        var resto = Math.max(0, MODELO_GB - cap);
        var cabe = ram == null ? null : resto <= ram;
        titulo(2, 'Lo que no cabe se queda en la RAM');
        var f = nuevo(350, 'El modelo mide ' + L.num(MODELO_GB) + ' GB. La tarjeta lleva ' + cap + ' GB y la RAM guarda ' + L.num(resto) + ' GB de expertos.' + (ram ? ' La RAM del equipo es de ' + ram + ' GB.' : '')), g = svg('g', {}, f);
        svg('line', { 'class': 'lam-suelo', x1: 30, y1: base, x2: 570, y2: base }, g);
        // el modelo, ya partido
        var hm = MODELO_GB * s;
        rect(g, 'modelo-barra', 40, base - hm, 70, hm);
        svg('line', { 'class': 'lam-guia', x1: 40, y1: base - Math.min(cap, MODELO_GB) * s, x2: 110, y2: base - Math.min(cap, MODELO_GB) * s }, g);
        texto(g, 't-rot', 75, base + 28, 'El modelo', 'middle');
        texto(g, 't-sub', 75, base + 50, L.gb(MODELO_GB), 'middle');
        // la tarjeta
        var xT = 190, d = deposito(g, xT, base, w, cap, s), lleno = Math.min(cap, MODELO_GB) * s;
        rect(g, 'modelo-barra', xT, base - lleno, w, lleno);
        if (lleno < d.h) rect(g, 'tanque libre', xT, base - d.h, w, d.h - lleno);
        texto(g, 't-rot', xT + w / 2, base + 28, 'Tarjeta', 'middle');
        texto(g, 't-sub', xT + w / 2, base + 50, L.gb(cap, 0), 'middle');
        texto(g, 't-sub', xT + w / 2, base - d.h - 10, 'lo más usado', 'middle');
        // la RAM
        var xR = 400, tope = 250;
        var ramCap = ram || 32, dr;
        if (ram) dr = deposito(g, xR, base, w, ramCap, s, tope);
        else { dr = { h: Math.min(ramCap * s, tope) }; rect(g, 'tanque hueco', xR, base - dr.h, w, dr.h); }
        var hr = resto * s;
        if (hr > 0) {
          var ocupa = Math.min(hr, dr.h);
          rect(g, 'expertos-barra', xR, base - ocupa, w, ocupa);
          if (hr > dr.h + 0.5) {
            rect(g, 'tanque fuera', xR, base - hr - 0, w, hr - dr.h);
            texto(g, 't-sub', xR + w / 2, base - hr - 10, 'falta sitio', 'middle');
          } else {
            texto(g, 't-sub', xR + w / 2, base - dr.h - 10, 'los demás expertos', 'middle');
          }
        }
        texto(g, 't-rot', xR + w / 2, base + 28, 'RAM del equipo', 'middle');
        texto(g, 't-sub', xR + w / 2, base + 50, ram ? L.gb(ram, 0) : 'sin elegir', 'middle');
        // flecha del modelo a la tarjeta y de la tarjeta a la RAM
        if (resto > 0) {
          var yF = base - d.h - 40;
          svg('path', { 'class': 'lam-eje', d: 'M' + (xT + w) + ' ' + (yF + 20) + 'C' + (xT + w + 60) + ' ' + (yF - 10) + ' ' + (xR - 60) + ' ' + (yF - 10) + ' ' + (xR + 4) + ' ' + (yF + 24) }, g);
          svg('path', { 'class': 'lam-eje', d: 'M' + (xR - 8) + ' ' + (yF + 12) + 'L' + (xR + 4) + ' ' + (yF + 24) + 'L' + (xR - 12) + ' ' + (yF + 28) }, g);
        }
        pon(f);

        var p = pie();
        if (resto <= 0) {
          L.parr('pie-texto', ['Con ' + L.gb(cap, 0) + ' el modelo cabe entero en la tarjeta. La RAM queda para el sistema y tus programas.'], p);
        } else {
          L.parr('pie-texto', ['Es un modelo de expertos (MoE): la tarjeta lleva lo que más se usa y la ', L.negrita('RAM guarda el resto, ' + L.gb(resto) + ' en este dibujo'), '. El procesador trabaja esos expertos, por eso la RAM cuenta tanto como la tarjeta.'], p);
          if (ram != null) {
            L.parr('pie-texto', [cabe ? 'Con ' + L.gb(ram, 0) + ' de RAM el reparto cabe.' : 'Con ' + L.gb(ram, 0) + ' de RAM faltan ' + L.gb(resto - ram) + ': este reparto no cabe.'], p);
          }
        }
        L.parr('pie-chico', ['La altura es proporcional a los GB; el depósito de la RAM se corta si no cabe en el dibujo. El reparto es una cuenta nuestra, no una medida.'], p);
        var sl = L.el('p', { 'class': 'sellos' }, p);
        L.fuenteDe(FU.expertos, sl);
        L.sello('criterio', sl);
      }

      function lamina2Mac(est) {
        var cap = est.ram ? Number(est.ram) : 32, s = 220 / Math.max(MODELO_GB, cap, 8), base = 288, w = 140;
        titulo(2, 'Una sola memoria para todo');
        var f = nuevo(350, 'El Mac tiene ' + cap + ' GB de memoria unificada. El modelo mide ' + L.num(MODELO_GB) + ' GB.'), g = svg('g', {}, f);
        svg('line', { 'class': 'lam-suelo', x1: 30, y1: base, x2: 570, y2: base }, g);
        var xT = 230, d = deposito(g, xT, base, w, cap, s), lleno = Math.min(cap, MODELO_GB) * s;
        rect(g, 'modelo-barra', xT, base - lleno, w, lleno);
        if (lleno < d.h) { rect(g, 'tanque libre', xT, base - d.h, w, d.h - lleno); }
        texto(g, 't-grande fondo', xT + w / 2, base - lleno / 2 + 7, 'El modelo', 'middle');
        if (MODELO_GB > cap) {
          rect(g, 'tanque fuera', xT, base - d.h - (MODELO_GB - cap) * s, w, (MODELO_GB - cap) * s);
          texto(g, 't-sub', xT + w + 14, base - d.h - 12, 'no cabe: ' + L.gb(MODELO_GB - cap), 'start');
        } else {
          texto(g, 't-sub', xT + w + 14, base - d.h + (d.h - lleno) / 2 + 6, 'sobran ' + L.gb(cap - MODELO_GB), 'start');
        }
        texto(g, 't-rot', xT + w / 2, base + 28, 'Memoria unificada', 'middle');
        texto(g, 't-sub', xT + w / 2, base + 50, L.gb(cap, 0), 'middle');
        texto(g, 't-sub', 150, base - 36, 'procesador y gráficos', 'middle');
        texto(g, 't-sub', 150, base - 14, 'comparten esto', 'middle');
        pon(f);
        var p = pie();
        L.parr('pie-texto', ['En un Mac no hay reparto entre tarjeta y RAM: todo está en la misma memoria, y el sistema también la usa. Por eso la cuenta se hace sobre ', L.negrita(L.gb(cap, 0)), ' y falta restar lo que usa el equipo.'], p);
        L.parr('pie-chico', ['La altura es proporcional a los GB. Es una cuenta nuestra, no una medida: no tenemos medidas en Mac.'], p);
        L.el('p', { 'class': 'sellos' }, p).appendChild(L.sello('criterio'));
      }

      /* ---------------------------------------------------------------- Lámina 3 */
      var USO_ZONA = { programar: [0.12, 0.88, 'depende de cuántos ficheros le des'], documentos: [0.62, 1, 'textos largos'], charlar: [0, 0.18, 'conversación corta'] };
      function lamina3(est) {
        var kvC = P.vram.kvCorto, kvL = P.vram.kvLargo, kvLl = A.vram.kv, ctx = L.miles(D.contexto);
        titulo(3, 'La libreta que crece');
        var f = nuevo(370, 'La caché KV del modelo con ' + P.nombre + ' crece de ' + L.num(kvC) + ' GB al empezar a ' + L.num(kvL) + ' GB con ' + ctx + ' tokens. Con ' + A.nombre + ' se reserva entera, ' + L.num(kvLl, 2) + ' GB, desde el principio.'), g = svg('g', {}, f);
        var x0 = 76, x1 = 560, y0 = 280, y1 = 70;                      // ejes
        var tope = Math.max(1.4, Math.round((Math.max(kvL, kvLl) + 0.2) * 10) / 10);
        var gbY = function (v) { return y0 - (y0 - y1) * v / tope; };
        var fx = function (t) { return x0 + (x1 - x0) * t; };
        // rejilla
        [0, 0.5, 1].forEach(function (v) {
          svg('line', { 'class': v === 0 ? 'lam-suelo' : 'lam-regla', x1: x0, y1: gbY(v), x2: x1, y2: gbY(v) }, g);
          texto(g, 't-eje', x0 - 10, gbY(v) + 5, v === 0 ? '0' : L.num(v, 1).replace(',0', ''), 'end');
        });
        texto(g, 't-eje', 20, 44, 'GB de caché', 'start');
        svg('line', { 'class': 'lam-eje', x1: x0, y1: y0, x2: x0, y2: y1 - 10 }, g);
        texto(g, 't-eje', x0, y0 + 26, '0', 'middle');
        texto(g, 't-eje', x1, y0 + 26, ctx, 'end');
        texto(g, 't-rot', (x0 + x1) / 2, y0 + 54, 'tokens en la conversación →', 'middle');
        // el motor que reserva la caché entera
        svg('line', { 'class': 'lam-planb', x1: x0, y1: gbY(kvLl), x2: x1, y2: gbY(kvLl) }, g);
        texto(g, 't-sub fondo', x0 + 8, gbY(kvLl) - 10, A.nombre + ' la reserva entera: ' + L.num(kvLl, 2) + ' GB', 'start');
        // el motor principal: la caché crece (los dos extremos son medidas; lo de en medio es un trazo, no un dato)
        svg('line', { 'class': 'lam-medio', x1: fx(0), y1: gbY(kvC), x2: fx(1), y2: gbY(kvL) }, g);
        svg('circle', { 'class': 'pt-medido', cx: fx(0), cy: gbY(kvC), r: 6 }, g);
        svg('circle', { 'class': 'pt-medido', cx: fx(1), cy: gbY(kvL), r: 6 }, g);
        texto(g, 't-rot fondo', fx(0) + 12, gbY(kvC) - 34, L.num(kvC) + ' GB al empezar', 'start');
        texto(g, 't-rot fondo', fx(1) - 12, gbY(kvL) - 10, L.num(kvL) + ' GB', 'end');
        texto(g, 't-sub fondo', fx(0.55), gbY(0.62) + 36, P.nombre + ': crece con la conversación', 'start');
        // el uso elegido
        var z = est.uso && USO_ZONA[est.uso];
        if (z) {
          var yb = y0 + 78;
          svg('path', { 'class': 'corchete-uso', d: 'M' + fx(z[0]) + ' ' + (yb - 8) + 'V' + yb + 'H' + fx(z[1]) + 'V' + (yb - 8) }, g);
          texto(g, 't-rot', (fx(z[0]) + fx(z[1])) / 2, yb + 22, z[2], 'middle');
        }
        pon(f);
        var p = pie();
        var cuerpo = {
          programar: 'Para programar, la libreta crece según los ficheros que le des al modelo: puede quedarse corta o llegar lejos.',
          documentos: 'Con documentos largos, la libreta llega al final del dibujo: es el caso que más memoria pide.',
          charlar: 'Charlar apenas la usa: una conversación corta se queda en el principio del dibujo.'
        }[est.uso];
        L.parr('pie-texto', [cuerpo || 'La caché KV es la libreta del modelo. Crece cuantos más tokens tiene delante.', ' Es el tercer trozo de memoria para el que hay que dejar sitio.'], p);
        L.parr('pie-chico', ['Solo los dos extremos de la línea son medidas; lo de en medio es un trazo, no un dato. Cifras de ' + P.nombre + '.'], p);
        L.sello('propio', L.el('p', { 'class': 'sellos' }, p));
      }

      /* ---------------------------------------------------------------- Lámina 4: la barra de memoria */
      /* cfg: { cap, ram, modo: 'medido' | 'hueco' | 'mac', variante: 'principal' | 'alternativa', largo: bool } */
      function lamina4(cfg) {
        var mac = cfg.modo === 'mac', hueco = cfg.modo !== 'medido', ctx = L.miles(D.contexto);
        var cap = cfg.cap, V = cfg.variante === 'alternativa' ? A : P, alterna = cfg.variante === 'alternativa';
        titulo(4, mac ? 'La memoria, sin medir' : hueco ? 'La memoria, con huecos' : 'La memoria, medida');
        var etq = hueco
          ? 'Barra de memoria de ' + cap + ' GB sin medidas nuestras. Los pesos y la RAM se dibujan como huecos.'
          : 'Barra de memoria de la tarjeta de ' + D.nombreMedido + ' con el modelo medido: ' + L.num(V.vram.ocupada) + ' GB ocupados y ' + L.num(V.vram.libre) + ' GB libres.' + (V.ram ? ' Expertos en la RAM: ' + L.num(V.ram) + ' GB.' : '');
        var f = nuevo(hueco ? 345 : 412, etq), g = svg('g', {}, f);
        var X0 = 40, W = 520;

        function regla(y, total, paso, rot, unidad) {
          texto(g, 't-rot', X0, y - 30, rot, 'start');
          for (var v = 0; v <= total + 0.001; v += paso) {
            var x = X0 + (unidad || W / total) * v;
            svg('line', { 'class': 'lam-regla-m', x1: x, y1: y - 2, x2: x, y2: y + 4 }, g);
            if (v % (paso * 2) === 0 || total <= 16) texto(g, 't-eje', x, y - 8, String(v), 'middle');
          }
        }
        function leyenda(y, clase, t, d) {
          rect(g, clase.replace('leyenda-', 'seg-'), X0, y - 15, 26, 16);      // la muestra es el mismo segmento, en pequeño
          texto(g, 't-sub', X0 + 38, y - 2, t, 'start');
          if (d) texto(g, 't-rot', X0 + W, y - 2, d, 'end');
        }

        /* tarjeta */
        var yV = 56, hB = 46;
        var esc = hueco ? cap : V.vram.ocupada + V.vram.libre;           // la medida suma algo más que la capacidad: la tarjeta «de 16» ofrece más
        var unid = W / esc;
        regla(yV - 8 + 6, cap, cap > 16 ? 4 : 2, (mac ? 'Memoria unificada · ' : 'Tarjeta · ') + L.gb(cap, 0), unid);
        svg('rect', { 'class': 'barra-fondo-m', x: X0, y: yV, width: W, height: hB }, g);
        var yL = yV + hB + (hueco ? 36 : 62);
        if (!hueco) {
          var kv = alterna ? V.vram.kv : (cfg.largo ? V.vram.kvLargo : V.vram.kvCorto);
          var pesos = V.vram.ocupada - (alterna ? V.vram.kv : V.vram.kvLargo);
          var libre = esc - pesos - kv;
          var xk = X0 + pesos * unid, xl = xk + kv * unid;
          rect(g, 'seg-peso', X0, yV, pesos * unid, hB);
          rect(g, 'seg-kv', xk, yV, kv * unid, hB);
          rect(g, 'seg-libre', xl, yV, libre * unid, hB);
          var conv = alterna ? '' : cfg.largo ? ' con ' + ctx + ' tokens' : ' al empezar';
          leyenda(yL, 'leyenda-peso', 'Pesos y memoria de trabajo', '≈ ' + L.gb(pesos));
          leyenda(yL + 30, 'leyenda-kv', 'Caché KV' + conv + (alterna ? ', reservada entera' : ''), L.gb(kv, alterna || kv < 1 ? 2 : 1));
          leyenda(yL + 60, 'leyenda-libre', 'Libre', '≈ ' + L.gb(libre) + (libre < D.consejoLibre ? ', menos de ' + L.num(D.consejoLibre) : ''));
          // el mínimo que recomendamos dejar libre, medido desde el borde derecho
          var xm = X0 + W - D.consejoLibre * unid, yc = yV + hB + 8;
          svg('path', { 'class': 'corchete-uso', d: 'M' + xm + ' ' + (yc - 6) + 'V' + yc + 'H' + (X0 + W) + 'V' + (yc - 6) }, g);
          texto(g, 't-sub', X0 + W, yc + 20, 'mínimo que recomendamos libre: ' + L.gb(D.consejoLibre), 'end');
        } else {
          var kvH = mac ? 0 : P.vram.kvLargo, esc2 = mac ? 0 : D.consejoLibre;
          var rest = cap - kvH - esc2;
          if (mac) {
            rect(g, 'seg-hueco', X0, yV, W, hB);
            texto(g, 't-rot', X0 + W / 2, yV + hB / 2 + 6, 'sin medir', 'middle');
          } else {
            rect(g, 'seg-hueco', X0, yV, rest * unid, hB);
            texto(g, 't-rot', X0 + rest * unid / 2, yV + hB / 2 + 6, 'sin medir', 'middle');
            rect(g, 'seg-kv', X0 + rest * unid, yV, kvH * unid, hB);
            rect(g, 'seg-escritorio', X0 + (rest + kvH) * unid, yV, esc2 * unid, hB);
          }
          if (mac) {
            leyenda(yL, 'leyenda-hueco', 'Pesos, caché y sistema', 'sin medir');
          } else {
            leyenda(yL, 'leyenda-hueco', 'Pesos y memoria de trabajo', 'sin medir');
            leyenda(yL + 30, 'leyenda-kv', 'Caché KV con ' + ctx + ' tokens, medida en ' + D.nombreMedido, L.gb(kvH));
            leyenda(yL + 60, 'leyenda-escritorio', 'Hueco para el escritorio, nuestro consejo', L.gb(esc2));
          }
        }

        /* RAM (solo tarjetas) */
        if (!mac) {
          var yR = hueco ? 262 : 286, ramT = Number(cfg.ram) || 32;
          var uR = W / ramT, usada = !hueco && V.ram ? V.ram : null;
          regla(yR + 6, ramT, ramT > 32 ? 16 : 8, 'RAM del equipo · ' + L.gb(ramT, 0));
          svg('rect', { 'class': 'barra-fondo-m', x: X0, y: yR + 14, width: W, height: hB - 12 }, g);
          var yRl = yR + hB + 30;
          if (usada) {
            var ancho = Math.min(usada, ramT) * uR;
            rect(g, 'seg-expertos', X0, yR + 14, ancho, hB - 12);
            if (usada > ramT) {
              texto(g, 't-rot fondo', X0 + W - 8, yR + 14 + (hB - 12) / 2 + 6, 'no cabe: faltan ' + L.gb(usada - ramT), 'end');
              leyenda(yRl, 'leyenda-expertos', 'Expertos del modelo', L.gb(usada));
            } else {
              rect(g, 'seg-libre', X0 + ancho, yR + 14, W - ancho, hB - 12);
              leyenda(yRl, 'leyenda-expertos', 'Expertos del modelo', L.gb(usada));
              leyenda(yRl + 30, 'leyenda-libre', 'Para el sistema y tus programas', '≈ ' + L.gb(ramT - usada) + ', cuenta');
            }
          } else {
            var sinRam = alterna && !hueco ? 'no medida aparte' : 'sin medir';
            rect(g, 'seg-hueco', X0, yR + 14, W, hB - 12);
            texto(g, 't-rot', X0 + W / 2, yR + 14 + (hB - 12) / 2 + 6, sinRam, 'middle');
            leyenda(yRl, 'leyenda-hueco', 'Expertos del modelo', sinRam);
          }
        }
        pon(f);
        return f;
      }

      /* ---------------------------------------------------------------- entrada */
      L.pintarLamina = function (n, est) {
        if (n === 1) lamina1(est);
        else if (n === 2) lamina2(est);
        else if (n === 3) lamina3(est);
      };
      L.lamina4 = lamina4;
      L.laminaPie = pie;
    })();

    /* ------------------------------------------------------------------ el hilo: pasos, recomendación y estado */
    /* La pregunta 1 se contesta pulsando un peldaño de la escalera. Las preguntas 2 y 3 salen una a una; cada respuesta queda escrita
       y la lámina de la derecha cambia en cada paso. La recomendación cierra el hilo. */
    (function () {
      var $ = L.$, $$ = L.$$, el = L.el, parr = L.parr, negrita = L.negrita, svg = L.svg;
      var params = L.params, P = D.principal, A = D.alternativa, R = D.rec, FU = D.cifras.fuentes;
      var ultimaRam = D.ramGpu[D.ramGpu.length - 1];
      var ctx = L.miles(D.contexto);
      var USO = {};
      D.usos.forEach(function (u) { USO[u.id] = u; });
      var CONCEPTO_DE = { modelo: 'moe', cuantizacion: 'cuantizacion', borrador: 'borrador', mtp: 'mtp' };

      function marca(nombre) { return nombre.split(' ')[0]; }   // la primera palabra del nombre de la cuantización rotula el botón

      /* ---------------------------------------------------------------- estado */
      function valida(lista, v) { return lista.indexOf(v) >= 0 ? v : null; }
      var S = {
        tramo: valida(D.tramos.map(function (t) { return t.id; }), params.get('tramo')),
        ram: null, uso: valida(Object.keys(USO), params.get('uso')), paso: 1,
        variante: params.get('motor') === 'alternativa' ? 'alternativa' : 'principal',
        largo: params.get('conversacion') === 'corta' ? false : params.get('conversacion') === 'larga' ? true : null,
        ejemplo: params.get('ejemplo') === '1'
      };
      (function () {
        var r = params.get('ram');
        if (!S.tramo || !r) return;
        var ok = L.esMac(S.tramo) ? D.memMac.map(function (x) { return x.v; }) : D.ramGpu.map(String);
        if (ok.indexOf(r) >= 0) S.ram = r;
      })();
      if (!S.ram) S.uso = null;
      if (!S.tramo) { S.ram = null; S.uso = null; }
      function primeroSinResponder() { return !S.tramo ? 1 : !S.ram ? 2 : !S.uso ? 3 : 4; }
      S.paso = primeroSinResponder();
      if (params.get('paso')) {
        var pp = parseInt(params.get('paso'), 10);
        if (pp >= 1 && pp <= S.paso) S.paso = pp;
      }
      var PASOS = $$('.paso');
      var previa = null;   // la RAM que se ve en la lámina al pasar por encima de una opción del paso 2

      function esLargo() { return S.largo == null ? S.uso !== 'charlar' : S.largo; }
      function modoRec() {
        if (L.esMac(S.tramo)) return 'mac';
        if (S.tramo !== D.tramoMedido) return 'hueco';
        return Number(S.ram) >= P.ram ? 'medido' : 'ramCorta';
      }

      /* ---------------------------------------------------------------- opciones de los pasos */
      function opcion(padre, campo, valor, nombre, sub, claseSub) {
        var b = el('button', { type: 'button', 'class': 'opcion-grande', 'data-campo': campo, 'data-valor': valor, 'aria-pressed': 'false' }, padre);
        el('span', { 'class': 'og-nombre' }, b, nombre);
        el('span', { 'class': 'og-sub' + (claseSub ? ' ' + claseSub : '') }, b, sub || '');
        return b;
      }
      /* Lo que se sabe de cada opción de RAM frente a lo que usó el caso medido */
      function subRam(v) {
        var primera = D.ramGpu.filter(function (x) { return x >= P.ram; })[0];
        if (v < P.ram) return 'Menos de los ' + L.gb(P.ram) + ' que usó ' + P.nombre + '.';
        return v === primera ? 'Llega a los ' + L.gb(P.ram) + ' que usó ' + P.nombre + '.' : '';
      }
      function construirOpciones() {
        var c2 = L.vaciar($('#op2'));
        if (L.esMac(S.tramo)) {
          D.memMac.forEach(function (x) { opcion(c2, 'ram', x.v, x.rot, ''); });
        } else {
          D.ramGpu.forEach(function (v) { opcion(c2, 'ram', String(v), v === ultimaRam ? v + ' GB o más' : v + ' GB', subRam(v)); });
        }
        var c3 = L.vaciar($('#op3'));
        D.usos.forEach(function (u) { opcion(c3, 'uso', u.id, u.nombre, u.sub); });
        $$('.opcion-grande').forEach(function (b) {
          var campo = b.getAttribute('data-campo'), valor = b.getAttribute('data-valor');
          b.addEventListener('click', function () { responder(campo, valor); });
          if (campo === 'ram') {
            var ver = function () { if (S.paso === 2) { previa = { ram: valor }; lamina(false); } };
            var quitar = function () { if (previa) { previa = null; lamina(false); } };
            b.addEventListener('mouseenter', ver); b.addEventListener('focus', ver);
            b.addEventListener('mouseleave', quitar); b.addEventListener('blur', quitar);
          }
        });
      }

      /* ---------------------------------------------------------------- láminas */
      function estLamina() {
        var e = { tramo: S.tramo, ram: S.ram, uso: S.uso };
        if (previa) e.ram = previa.ram;
        return e;
      }
      function controlesLamina4(p) {
        var cont = el('div', { 'class': 'mandos-lamina' }, p);
        function grupo(rot, opciones, actual, onclic, desactivado) {
          var g = el('div', { 'class': 'mando', role: 'group', 'aria-label': rot }, cont);
          el('span', { 'class': 'mando-rot' }, g, rot);
          opciones.forEach(function (o) {
            var b = el('button', { type: 'button', 'class': 'boton', 'aria-pressed': o.v === actual ? 'true' : 'false' }, g, o.t);
            if (desactivado) b.setAttribute('aria-disabled', 'true');
            b.addEventListener('click', function () { if (!desactivado) onclic(o.v); });
          });
        }
        grupo('Motor', [{ v: 'principal', t: P.nombre + ' con ' + marca(P.cuantizacion) }, { v: 'alternativa', t: A.nombre + ' con ' + marca(A.cuantizacion) }], S.variante, function (v) { S.variante = v; render({ sinFoco: true }); });
        grupo('Conversación', [{ v: false, t: 'Recién empezada' }, { v: true, t: 'Con ' + ctx + ' tokens' }], esLargo(), function (v) { S.largo = v; render({ sinFoco: true }); }, S.variante === 'alternativa');
      }
      function lamina4Pie(cfg) {
        var p = L.laminaPie(), alterna = cfg.variante === 'alternativa', V = alterna ? A : P;
        if (cfg.modo === 'medido') {
          controlesLamina4(p);
          var libre;
          if (alterna) {
            parr('pie-texto', [negrita(A.nombre), ' ocupa ' + L.gb(V.vram.ocupada) + ' de la tarjeta y deja ' + L.gb(V.vram.libre) + ' libres. Reserva la caché entera desde el principio, así que la conversación no cambia la barra. ' + R.alternativa.memoria.texto], p);
          } else if (cfg.largo) {
            parr('pie-texto', [negrita(P.nombre), ' ocupa ' + L.gb(V.vram.ocupada) + ' de la tarjeta y deja ' + L.gb(V.vram.libre) + ' libres con ' + ctx + ' tokens, y usa ' + L.gb(V.ram) + ' de RAM.' + (V.vram.libre < D.consejoLibre ? ' Quedan por debajo de los ' + L.gb(D.consejoLibre) + ' que recomendamos dejar libres.' : '') + (cfg.ram < V.ram ? ' Tu RAM, de ' + L.gb(cfg.ram, 0) + ', no llega a esa cifra.' : '')], p);
          } else {
            libre = V.vram.libre + (V.vram.kvLargo - V.vram.kvCorto);
            parr('pie-texto', [negrita(P.nombre), ' al empezar la conversación: la caché ocupa ' + L.gb(V.vram.kvCorto) + ' y quedan unos ' + L.gb(libre) + ' libres. A medida que crece, el hueco se estrecha.' + (cfg.ram < V.ram ? ' Tu RAM, de ' + L.gb(cfg.ram, 0) + ', no llega a los ' + L.gb(V.ram) + ' que usó.' : '')], p);
          }
          parr('pie-chico', ['Medido con un contexto máximo de ' + ctx + ' tokens. Los pesos son lo que queda de restar la caché a lo ocupado. Una tarjeta de «' + D.nombreMedido + '» ofrece algo más de ' + L.gb(Number(D.tramoMedido), 0) + ' útiles.'], p);
          var sl = el('p', { 'class': 'sellos' }, p);
          L.sello('propio', sl); L.sello('criterio', sl);
        } else if (cfg.modo === 'hueco') {
          parr('pie-texto', ['Los huecos están a propósito: no hemos medido ' + L.tramoFrase(S.tramo) + '. Lo único que dibujamos es lo que sí sabemos de este modelo: su caché KV y el margen que recomendamos dejar al escritorio.'], p);
          parr('pie-chico', ['La caché es la que medimos en ' + D.nombreMedido + '. El hueco del escritorio es nuestro consejo, no una medida en este peldaño.'], p);
          L.sello('criterio', el('p', { 'class': 'sellos' }, p));
        } else {
          parr('pie-texto', ['En un Mac todo comparte una sola memoria y no hemos medido ninguna. La barra entera es un hueco: pesos, caché y lo que usa el sistema.'], p);
          L.sello('criterio', el('p', { 'class': 'sellos' }, p));
        }
      }
      function lamina(animar) {
        var n = S.paso;
        if (n < 4) L.pintarLamina(n, estLamina());
        else {
          var modo = modoRec(), cfg;
          if (S.ejemplo) cfg = { modo: 'medido', cap: Number(D.tramoMedido), ram: Number(S.ram) >= P.ram ? Number(S.ram) : primeraRamQueCubre(), variante: S.variante, largo: esLargo() };
          else if (modo === 'medido' || modo === 'ramCorta') cfg = { modo: 'medido', cap: Number(D.tramoMedido), ram: Number(S.ram), variante: S.variante, largo: esLargo() };
          else if (modo === 'mac') cfg = { modo: 'mac', cap: Number(S.ram) };
          else cfg = { modo: 'hueco', cap: Number(S.tramo), ram: Number(S.ram) };
          L.lamina4(cfg);
          lamina4Pie(cfg);
        }
        var caja = $('#lamina');
        if (animar && !L.sinMovimiento.matches) { caja.classList.remove('entra'); void caja.offsetWidth; caja.classList.add('entra'); }
      }
      function primeraRamQueCubre() { return D.ramGpu.filter(function (x) { return x >= P.ram; })[0] || ultimaRam; }

      /* ---------------------------------------------------------------- recomendación */
      function enlaceConcepto(id, texto, padre) {
        var a = el('a', { 'class': 'enlace-concepto', href: '#ideas', 'data-concepto': id }, padre, texto);
        a.addEventListener('click', function (ev) { ev.preventDefault(); L.abrirConcepto(id, true); });
        return a;
      }
      function filaReceta(dl, rotulo, valor, desc, concepto) {
        var f = el('div', { 'class': 'receta-fila' }, dl);
        el('dt', {}, f, rotulo);
        var dd = el('dd', {}, f);
        el('span', { 'class': 'receta-valor' }, dd, valor);
        var p = el('span', { 'class': 'receta-desc' }, dd);
        L.rico(desc, p);
        if (concepto) { p.appendChild(document.createTextNode(' ')); enlaceConcepto(concepto, '¿Qué es?', p); }
      }
      function barraH(valor, max, clase, titulo) {
        var s = svg('svg', { 'class': 'barra ' + clase, viewBox: '0 0 100 10', preserveAspectRatio: 'none', role: 'img', 'aria-label': titulo });
        svg('title', {}, s, titulo);
        svg('rect', { 'class': 'barra-fondo', x: 0, y: 0, width: 100, height: 10 }, s);
        svg('rect', { 'class': 'barra-relleno', x: 0, y: 0, width: +(100 * valor / max).toFixed(1), height: 10 }, s);
        return s;
      }
      function filaBarra(padre, nombre, valor, max, clase, texto) {
        var f = el('div', { 'class': 'barra-fila' }, padre);
        el('span', { 'class': 'barra-nombre' }, f, nombre);
        f.appendChild(barraH(valor, max, clase, nombre + ': ' + texto));
        el('span', { 'class': 'barra-texto' }, f, texto);
      }
      /* Calidad como empate: los puntos caen dentro de una misma banda, la diferencia mínima que se ve con tan pocos casos */
      function dibujoEmpate() {
        var cal = R.calidad, n = D.calidad.length, banda = cal.banda_puntos / 100;
        var s = svg('svg', { 'class': 'plano-svg empate', viewBox: '0 0 600 ' + (76 + 38 * n), role: 'img', 'aria-label': 'Calidad de las ' + n + ' variantes: ' + cal.resultado + '. Los puntos caen dentro de la misma banda de ' + cal.banda_puntos + ' puntos, que es la diferencia mínima que se ve con tan pocos casos.' });
        var x0 = 250, x1 = 570, lo = 0.7, hi = 1.0, X = function (v) { return x0 + (x1 - x0) * (v - lo) / (hi - lo); };
        var ys = D.calidad.map(function (c, i) { return 44 + 38 * i; });
        var minV = Math.min.apply(null, D.calidad.map(function (c) { return c.v; }));
        var alto = 38 * n + 10, base = 30 + 38 * n;
        svg('rect', { 'class': 'banda-empate', x: X(minV - 0.02), y: 20, width: X(minV + banda - 0.02) - X(minV - 0.02), height: alto }, s);
        svg('line', { 'class': 'lam-suelo', x1: x0, y1: base, x2: x1, y2: base }, s);
        D.calidad.forEach(function (c, i) {
          svg('text', { 'class': 't-rot', x: 20, y: ys[i] + 6 }, s, c.nombre);
          svg('line', { 'class': 'lam-guia', x1: x0, y1: ys[i], x2: x1, y2: ys[i] }, s);
          var pt = svg('circle', { 'class': 'pt-calidad', cx: X(c.v), cy: ys[i], r: 8 }, s);
          svg('title', {}, pt, c.nombre);
        });
        svg('text', { 'class': 't-sub', x: +((X(minV - 0.02) + X(minV + banda - 0.02)) / 2).toFixed(1), y: base + 30, 'text-anchor': 'middle' }, s, 'banda de ' + cal.banda_puntos + ' puntos');
        return s;
      }
      function usoNota(padre) {
        var d = D.cifras.borrador, caja = el('div', { 'class': 'rec-uso' }, padre), nombre = R.borrador.nombre;
        if (S.uso === 'programar') {
          parr('', ['El borrador acierta más en código: el autor de ' + nombre + ' mide ' + L.num(d.codigo) + ' tokens aceptados por comprobación, frente a ' + L.num(d.charla) + ' en conversación.'], caja);
        } else if (S.uso === 'documentos') {
          parr('', ['Con documentos largos la caché KV llega a ' + L.gb(P.vram.kvLargo) + ' con ' + ctx + ' tokens. El autor del borrador solo midió con ' + L.miles(d.contexto_tokens) + ' tokens de contexto: no sabemos cuánto acepta con textos más largos.'], caja);
        } else {
          parr('', ['Para charlar, la caché apenas ocupa: ' + L.gb(P.vram.kvCorto) + ' al empezar. El borrador acierta menos en conversación: ' + L.num(d.charla) + ' tokens aceptados por comprobación, frente a ' + L.num(d.codigo) + ' en código (medidas del autor).'], caja);
        }
        var sl = el('p', { 'class': 'sellos' }, caja);
        if (S.uso !== 'programar') L.sello('propio', sl);
        L.fuenteDe(FU.borrador, sl);
      }

      function recMedido(cont) {
        var ram = Number(S.ram) >= P.ram ? Number(S.ram) : primeraRamQueCubre();
        var nm = el('div', { 'class': 'rec-modelo' }, cont);
        el('span', { 'class': 'rm-nombre' }, nm, R.modelo.nombre);
        el('span', { 'class': 'rm-marca' }, nm, 'uso diario');
        parr('rec-sellos', [], cont).appendChild(L.sello(D.claseDe(R.velocidad[0].sello)));
        var dl = el('dl', { 'class': 'receta' }, cont);
        filaReceta(dl, 'Modelo', R.modelo.nombre, R.modelo.texto, CONCEPTO_DE.modelo);
        filaReceta(dl, 'Cuantización', R.cuantizacion.nombre, R.cuantizacion.texto, CONCEPTO_DE.cuantizacion);
        filaReceta(dl, 'Motor', R.motor.nombre, R.motor.texto, null);
        filaReceta(dl, 'Borrador', R.borrador.nombre, R.borrador.texto, CONCEPTO_DE.borrador);
        parr('rec-porque', ['Unos ', negrita(P.toks + ' tok/s'), ' en tareas reales. Usó ' + L.gb(P.vram.ocupada) + ' de la tarjeta y ' + L.gb(P.ram) + ' de RAM. ', negrita('El peldaño depende de la tarjeta y también de la RAM.')], cont);
        parr('rec-chico', [ram - P.ram >= P.ram ? 'Con ' + ram + ' GB de RAM sobra sitio para el sistema y tus programas.' : 'Con ' + ram + ' GB de RAM quedan unos ' + L.gb(ram - P.ram) + ' para el sistema y tus programas. Es una cuenta nuestra: medimos cuánta RAM usa el modelo, no cuánta tiene tu equipo.'], cont);
        parr('rec-consejo', [negrita('Qué pide tu equipo. '), R.requisitos.texto], cont);
        parr('rec-consejo', [negrita('Consejo. '), R.memoria.texto], cont);
        (R.memoria.derivadas || []).forEach(function (d) { L.sello(D.claseDe(d.sello), parr('rec-chico', [d.texto + ' '], cont)); });
        usoNota(cont);

        var vel = el('div', { 'class': 'rec-bloque' }, cont);
        parr('rec-rotulo', [negrita('Velocidad. '), R.por_que], vel);
        filaBarra(vel, P.nombre, P.toks, P.toks, 'b-coste', P.toks + ' tok/s');
        filaBarra(vel, A.nombre, A.toks, P.toks, 'b-acierto', 'unos ' + A.toks + ' tok/s');
        L.sello(D.claseDe(R.velocidad[0].sello), el('p', { 'class': 'sellos' }, vel));

        var cal = el('div', { 'class': 'rec-bloque' }, cont);
        parr('rec-rotulo', [negrita('Calidad: un ' + R.calidad.resultado + '. '), R.calidad.texto], cal);
        cal.appendChild(dibujoEmpate());
        L.sello('propio', el('p', { 'class': 'sellos' }, cal));

        var alt = el('details', { 'class': 'rec-alt', open: '' }, cont);
        el('summary', {}, alt, 'Alternativa con ' + A.nombre + ': unos ' + A.toks + ' tok/s');
        var dl2 = el('dl', { 'class': 'receta' }, alt);
        filaReceta(dl2, 'Modelo', R.modelo.nombre, 'El mismo modelo.', null);
        filaReceta(dl2, 'Cuantización', R.alternativa.cuantizacion.nombre, R.alternativa.cuantizacion.texto, CONCEPTO_DE.cuantizacion);
        filaReceta(dl2, 'Motor', R.alternativa.motor.nombre, R.alternativa.motor.texto, null);
        filaReceta(dl2, 'Borrador', R.alternativa.borrador.nombre, R.alternativa.borrador.texto, CONCEPTO_DE.mtp);
        parr('rec-chico', [R.alternativa.por_que], alt);
        parr('rec-chico', ['Ocupa ' + L.gb(A.vram.ocupada) + ' de la tarjeta y deja ' + L.gb(A.vram.libre) + ' libres. ' + R.alternativa.memoria.texto], alt);
        L.sello(D.claseDe(R.alternativa.velocidad[0].sello), el('p', { 'class': 'sellos' }, alt));

        var fu = el('details', { 'class': 'cifras' }, cont);
        el('summary', {}, fu, 'De dónde sale esta recomendación');
        var sf = el('p', { 'class': 'sellos' }, fu);
        R.fuentes.forEach(function (f) { L.fuente(D.claseDe(f.sello), f.titulo, f.url, sf); sf.appendChild(document.createTextNode(' ')); });
      }

      function huecoCaja(cont, motivo) {
        var caja = el('div', { 'class': 'rec-hueco' }, cont);
        el('p', { 'class': 'rh-titulo' }, caja, 'Sin medir todavía');
        parr('rh-texto', [motivo], caja);
        var lista = D.sabido[S.tramo] || [];
        var bloque = el('div', { 'class': 'sabido' }, cont);
        el('h3', {}, bloque, 'Lo que sí se sabe');
        if (!lista.length) {
          parr('sabido-nada', ['De este peldaño no encontramos otra fuente citable que lo que pesan los ficheros, abajo. Es un hueco: lo mostramos como tal.'], bloque);
        }
        lista.forEach(function (x) {
          var it = el('div', { 'class': 'sabido-item' }, bloque);
          parr('', [x.texto], it);
          L.fuente(x.sello, x.fuente, x.url, el('p', { 'class': 'sellos' }, it));
        });
        ficheros(cont);
        var ej = el('p', { 'class': 'rec-acciones' }, cont);
        var bej = el('button', { type: 'button', 'class': 'boton-marco' }, ej, 'Ver el caso medido, de ' + D.nombreMedido + ', como ejemplo');
        bej.addEventListener('click', function () { S.ejemplo = true; render({ sinFoco: true }); });
      }

      /* Cuánto pesan los ficheros del modelo, frente al hueco que queda para los pesos (cuenta nuestra) */
      function ficheros(cont) {
        var mac = L.esMac(S.tramo), cap = Number(mac ? S.ram : S.tramo), lista = D.cifras.ficheros;
        var hueco = mac ? cap : cap - P.vram.kvLargo - D.consejoLibre;
        var caja = el('details', { 'class': 'cifras', open: '' }, cont);
        el('summary', {}, caja, 'Cuánto pesan los ficheros de este modelo');
        parr('pie-chico', [mac ? 'La línea marca la memoria unificada de tu Mac: el sistema también la usa.' : 'La línea marca lo que queda para los pesos en ' + L.gb(cap, 0) + ': restando ' + L.gb(P.vram.kvLargo) + ' de caché KV y ' + L.gb(D.consejoLibre) + ' para el escritorio. Cuenta nuestra, sin medir.'], caja);
        var mayor = Math.max.apply(null, lista.map(function (f) { return f.gb; }));
        var max = Math.max(mayor + 8, hueco + 4), W = 600, X0 = 190, X1 = 510, H = lista.length * 30 + 44;
        var s = svg('svg', { 'class': 'plano-svg lam-svg ficheros', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Tamaño de los ficheros publicados de este modelo, de ' + lista[0].gb + ' a ' + lista[lista.length - 1].gb + ' GB, frente a ' + L.num(hueco) + ' GB de hueco.' });
        var X = function (gb) { return X0 + (X1 - X0) * gb / max; };
        lista.forEach(function (f, i) {
          var y = 14 + i * 30, cabe = f.gb <= hueco;
          svg('text', { 'class': 't-sub', x: 0, y: y + 14 }, s, f.nombre);
          svg('rect', { 'class': 'fichero-barra' + (cabe ? ' cabe' : ' no-cabe') + (f.medido ? ' medido' : ''), x: X0, y: y, width: +(X(f.gb) - X0).toFixed(1), height: 20 }, s);
          svg('text', { 'class': 't-rot fondo', x: +(X(f.gb) + 8).toFixed(1), y: y + 15 }, s, L.num(f.gb) + ' GB');
        });
        svg('line', { 'class': 'lam-planb', x1: X(hueco), y1: 4, x2: X(hueco), y2: H - 26 }, s);
        svg('text', { 'class': 't-sub fondo', x: Math.min(X(hueco), 590), y: H - 6, 'text-anchor': hueco > max * 0.7 ? 'end' : 'middle' }, s, mac ? 'tu memoria: ' + L.gb(hueco, 0) : 'hueco para pesos: ' + L.gb(hueco));
        caja.appendChild(s);
        parr('pie-chico', ['Las barras llenas caben entre las líneas; las huecas no. Cabe en la cuenta no quiere decir que corra bien: no lo hemos medido.'], caja);
        var sl = el('p', { 'class': 'sellos' }, caja);
        L.fuenteDe(FU.ficheros, sl); L.sello('criterio', sl);
      }

      function pintarRecomendacion() {
        var cont = L.vaciar($('#recomendacion')), modo = modoRec();
        if (S.ejemplo) {
          var av = el('p', { 'class': 'rec-aviso' }, cont);
          av.appendChild(negrita('Es el caso medido, de ' + D.nombreMedido + '. '));
          av.appendChild(document.createTextNode('No es tu peldaño: te lo enseñamos como ejemplo de lo que sería una receta con medidas. '));
          var vb = el('button', { type: 'button', 'class': 'boton' }, av, 'Volver a mi peldaño');
          vb.addEventListener('click', function () { S.ejemplo = false; render({ sinFoco: true }); });
          recMedido(cont);
        } else if (modo === 'medido') {
          recMedido(cont);
        } else if (modo === 'mac') {
          huecoCaja(cont, 'Todavía no hemos probado ningún Mac, de ' + S.ram + ' GB ni de otro tamaño. No te damos una receta: un hueco dice más que una cifra inventada.');
        } else if (modo === 'ramCorta') {
          huecoCaja(cont, 'Tu tarjeta es la del caso medido, pero tu RAM no. ' + P.nombre + ' usó ' + L.gb(P.ram) + ' de RAM, y no caben en ' + S.ram + ' GB. No hemos medido nada con tan poca RAM.');
        } else {
          huecoCaja(cont, 'Todavía no hemos probado ' + L.tramoFrase(S.tramo) + (S.ram ? ' con ' + S.ram + ' GB de RAM' : '') + '. No te damos una receta: un hueco dice más que una cifra inventada.');
        }
        var acc = el('p', { 'class': 'rec-acciones' }, cont);
        var rei = el('button', { type: 'button', 'class': 'boton-marco' }, acc, 'Empezar de nuevo');
        rei.addEventListener('click', reiniciar);
      }

      /* ---------------------------------------------------------------- pasos */
      function render(op) {
        op = op || {};
        var sig = primeroSinResponder();
        if (S.paso > sig) S.paso = sig;
        var mac = L.esMac(S.tramo);
        // el paso 2 cambia de pregunta en un Mac
        $('#q2').textContent = mac ? '¿Cuánta memoria unificada tiene tu Mac?' : '¿Cuánta RAM tiene el equipo?';
        $('#guia2').textContent = mac
          ? 'En un Mac la memoria es una sola y la comparten el procesador y los gráficos. Cuánta tiene depende del chip y de la configuración.'
          : 'La RAM es la memoria normal del equipo, la que no está en la tarjeta. Los modelos de expertos dejan en ella lo que no cabe en la tarjeta. Por eso cuenta tanto como la tarjeta.';
        $('#rot1').textContent = mac ? 'Mi equipo' : 'Mi tarjeta';
        $('#rot2').textContent = mac ? 'Memoria unificada' : 'RAM';
        if (op.reconstruir) construirOpciones();
        PASOS.forEach(function (li) {
          var n = parseInt(li.getAttribute('data-paso'), 10);
          li.classList.toggle('oculto', n > S.paso);
          li.classList.toggle('abierto', n === 1 ? !S.tramo : n === S.paso && n < 4);
          li.classList.toggle('hecho', n === 1 ? !!S.tramo : n < S.paso);
          li.classList.toggle('final', n === 4 && S.paso === 4);
        });
        $$('.opcion-grande').forEach(function (b) {
          var campo = b.getAttribute('data-campo'), v = S[campo] === b.getAttribute('data-valor');
          b.setAttribute('aria-pressed', v ? 'true' : 'false');
        });
        if (S.tramo) $('#r1').textContent = L.tramo(S.tramo).nombre;
        if (S.ram) $('#r2').textContent = mac ? D.memMac.filter(function (x) { return x.v === S.ram; })[0].rot : S.ram === String(ultimaRam) ? S.ram + ' GB o más' : S.ram + ' GB';
        if (S.uso) $('#r3').textContent = USO[S.uso].nombre;
        if (S.paso === 4) pintarRecomendacion();
        lamina(!!op.animar);
        if (op.revelar) {
          var li = $('#paso-' + op.revelar);
          li.classList.remove('revela'); void li.offsetWidth; li.classList.add('revela');
        }
        L.escalera.marcar(S.tramo);
        sincronizarURL();
        L.avisar('tramo', { tramo: S.tramo });
        if (op.foco && !op.sinFoco) irA(op.foco);
      }

      /* La pregunta 1 vive en la escalera: se lleva allí el foco y la vista. Las demás, a su paso del hilo. */
      function irA(n) {
        var destino = n === 1 ? $('#escalera') : $('#paso-' + n);
        var enfocar = n === 1 ? ($('.peldano[aria-pressed="true"]') || $('.peldano')) : $('#q' + n);
        enfocar.focus({ preventScroll: true });
        destino.scrollIntoView({ behavior: L.sinMovimiento.matches ? 'auto' : 'smooth', block: 'start' });
      }

      function responder(campo, valor) {
        var k = campo === 'tramo' ? 1 : campo === 'ram' ? 2 : 3;
        var rec = false;
        // volver a pulsar el peldaño que ya está marcado no cambia nada: solo lleva al paso en que estabas
        if (campo === 'tramo' && valor === S.tramo && S.paso > 1) { irA(S.paso); return; }
        if (campo === 'tramo') {
          if (L.esMac(S.tramo) !== L.esMac(valor)) { S.ram = null; S.uso = null; rec = true; }
          S.ejemplo = false;
        }
        S[campo] = valor;
        S.paso = Math.min(k + 1, primeroSinResponder());
        render({ animar: true, revelar: S.paso, foco: S.paso, reconstruir: rec });
      }
      function reiniciar() {
        S.tramo = null; S.ram = null; S.uso = null; S.paso = 1; S.ejemplo = false; S.largo = null; S.variante = 'principal';
        render({ animar: true, revelar: 1, foco: 1, reconstruir: true });
      }
      L.elegirTramo = function (id) { responder('tramo', id); };

      function sincronizarURL() {
        var q = new URLSearchParams();
        if (S.tramo) q.set('tramo', S.tramo);
        if (S.ram) q.set('ram', S.ram);
        if (S.uso) q.set('uso', S.uso);
        if (S.paso < primeroSinResponder()) q.set('paso', S.paso);
        if (S.variante !== 'principal') q.set('motor', S.variante);
        if (S.largo != null) q.set('conversacion', S.largo ? 'larga' : 'corta');
        if (S.ejemplo) q.set('ejemplo', '1');
        if (params.get('ir')) q.set('ir', params.get('ir'));
        Object.keys(L.urlExtra).forEach(function (k) { if (L.urlExtra[k]) q.set(k, L.urlExtra[k]); });
        try { window.history.replaceState(null, '', '?' + q.toString()); } catch (e) { /* en file:// puede no dejar */ }
      }

      /* ---------------------------------------------------------------- arranque */
      $('#nota-medido').textContent = 'Solo tenemos medidas de una tarjeta de ' + D.nombreMedido + '. De los demás peldaños no las tenemos, y lo decimos en lugar de inventarlas.';
      construirOpciones();
      $$('[data-cambiar]').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = parseInt(b.getAttribute('data-cambiar'), 10);
          if (k === 1) { irA(1); return; }          // la pregunta 1 se cambia pulsando otro peldaño
          S.paso = k; S.ejemplo = false; render({ animar: true, foco: k });
        });
      });
      PASOS.forEach(function (li) { li.addEventListener('animationend', function () { li.classList.remove('revela'); }); });
      L.sincronizarURL = sincronizarURL;
      render({});
      L.estado = S;
    })();

    /* ------------------------------------------------------------------ las ideas que hay detrás */
    /* Cada idea es una escena SVG con elementos marcados con data-desde (y a veces data-hasta): un elemento se ve mientras el paso
       actual esté dentro de su rango. Solo avanza cuando el lector pulsa «Siguiente»; las transiciones son lentas (0,9 s) y con
       prefers-reduced-motion no hay ninguna. Los textos y las cifras salen del JSON. */
    (function () {
      var $ = L.$, el = L.el, svg = L.svg, R = D.rec, A = D.alternativa, FU = D.cifras.fuentes;
      var E = { id: null, paso: 1 };

      function nuevo(alto, etiqueta) {
        return svg('svg', { 'class': 'plano-svg lam-svg escena', viewBox: '0 0 600 ' + alto, role: 'img', 'aria-label': etiqueta });
      }
      /* elemento que aparece en el paso «desde» y se queda hasta «hasta» (o hasta el final) */
      function oc(padre, tag, attrs, desde, hasta, texto, i) {
        var e = svg(tag, attrs, padre, texto);
        e.setAttribute('data-desde', desde);
        if (hasta) e.setAttribute('data-hasta', hasta);
        if (i != null) e.setAttribute('data-i', i);
        return e;
      }
      function t(padre, clase, x, y, texto, ancla) { return svg('text', { 'class': clase, x: x, y: y, 'text-anchor': ancla || 'start' }, padre, texto); }
      function ot(padre, clase, x, y, texto, desde, hasta, ancla) { return oc(padre, 'text', { 'class': clase, x: x, y: y, 'text-anchor': ancla || 'start' }, desde, hasta, texto); }
      function caja(padre, clase, x, y, w, h) { return svg('rect', { 'class': clase, x: x, y: y, width: w, height: h }, padre); }
      function ocaja(padre, clase, x, y, w, h, desde, hasta, i) { return oc(padre, 'rect', { 'class': clase, x: x, y: y, width: w, height: h }, desde, hasta, null, i); }
      function flecha(padre, x1, y1, x2, y2, clase, desde, hasta) {
        var a = Math.atan2(y2 - y1, x2 - x1), k = 8;
        var d = 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + 'M' + (x2 - k * Math.cos(a - .45)).toFixed(1) + ' ' + (y2 - k * Math.sin(a - .45)).toFixed(1) + 'L' + x2 + ' ' + y2 + 'L' + (x2 - k * Math.cos(a + .45)).toFixed(1) + ' ' + (y2 - k * Math.sin(a + .45)).toFixed(1);
        var attrs = { 'class': clase || 'lam-eje', d: d };
        return desde ? oc(padre, 'path', attrs, desde, hasta) : svg('path', attrs, padre);
      }
      function visto(padre, cx, cy, desde, hasta) { return oc(padre, 'path', { 'class': 'marca-ok', d: 'M' + (cx - 9) + ' ' + cy + 'l6 7 l12 -15' }, desde, hasta); }
      function cruz(padre, cx, cy, desde, hasta) { return oc(padre, 'path', { 'class': 'marca-no', d: 'M' + (cx - 8) + ' ' + (cy - 8) + 'l16 16M' + (cx + 8) + ' ' + (cy - 8) + 'l-16 16' }, desde, hasta); }

      /* ---------------------------------------------------------------- escena 1: borrador */
      var P8 = ['cabe', 'en', 'la', 'GPU', 'y', 'un', 'poco', 'más'];
      /* De 8 apuestas, cuántas acierta el borrador de media en cada rango de aceptación del JSON */
      function deOcho(par) { return Math.round((par[0] + par[1]) / 2 * 8 / 100); }
      function escenaBorrador() {
        var AC = D.cifras.aceptacion;
        var s = nuevo(450, 'Un borrador pequeño propone 8 tokens. El modelo grande los comprueba de una vez, se queda con 5 y escribe el sexto él mismo: 6 tokens con una sola pasada.');
        var g = svg('g', {}, s), W = 50, PITCH = 56, X = function (k) { return 22 + k * PITCH; };
        // el modelo grande y su contador de pasadas
        caja(g, 'bloque-grande', 22, 12, 556, 42);
        t(g, 't-rot', 36, 39, 'Modelo grande');
        ['1 pasada = 1 token', 'espera: el borrador propone', '1 pasada: comprueba 8', '1 pasada: se queda con 5', '1 pasada = 6 tokens'].forEach(function (x, i) { ot(g, 't-sub', 564, 39, x, i + 1, i + 1, 'end'); });
        // el borrador
        ocaja(g, 'bloque-borrador', 22, 70, 230, 32, 2);
        ot(g, 't-rot', 36, 92, 'Borrador pequeño', 2);
        // el texto escrito: dos tokens de contexto y, abajo, las nuevas
        var yR = 262, yP = 138;
        t(g, 't-sub', 22, yR - 10, 'Texto escrito');
        ['Un', 'MoE'].forEach(function (w, i) { caja(g, 'tok-caja', X(i), yR, W, 34); t(g, 'tok-txt', X(i) + W / 2, yR + 23, w, 'middle'); });
        ocaja(g, 'tok-caja nueva', X(2), yR, W, 34, 1, 1);
        ot(g, 'tok-txt', X(2) + W / 2, yR + 23, 'cabe', 1, 1, 'middle');
        // las apuestas
        ot(g, 't-sub', X(2), yP - 10, 'Apuestas del borrador', 2, 3);
        ot(g, 't-sub', X(2), yP - 10, 'Apuestas: 5 buenas, 1 mala, 2 descartadas', 4);
        P8.forEach(function (w, i) {
          ocaja(g, 'tok-caja apuesta', X(i + 2), yP, W, 34, 2, null, i);
          ot(g, 'tok-txt', X(i + 2) + W / 2, yP + 23, w, 2, null, 'middle').setAttribute('data-i', i);
          if (i < 5) { ocaja(g, 'tok-ok', X(i + 2), yP, W, 34, 4, null, i); visto(g, X(i + 2) + W / 2, yP + 52, 4); }
          else if (i === 5) { ocaja(g, 'tok-no', X(i + 2), yP, W, 34, 4); cruz(g, X(i + 2) + W / 2, yP + 52, 4); }
          else ocaja(g, 'tok-descarta', X(i + 2), yP, W, 34, 4);
        });
        ocaja(g, 'comprueba', X(2) - 6, yP - 6, 8 * PITCH + 2, 46, 3, 3);
        // pasan al texto: cinco aceptadas y la propia del grande
        for (var i = 0; i < 5; i++) {
          ocaja(g, 'tok-caja nueva', X(i + 2), yR, W, 34, 5, null, i);
          ot(g, 'tok-txt', X(i + 2) + W / 2, yR + 23, P8[i], 5, null, 'middle').setAttribute('data-i', i);
          oc(g, 'line', { 'class': 'lam-guia', x1: X(i + 2) + W / 2, y1: yP + 62, x2: X(i + 2) + W / 2, y2: yR - 4 }, 5);
        }
        ocaja(g, 'tok-caja propia', X(7), yR, W, 34, 5);
        ot(g, 'tok-txt', X(7) + W / 2, yR + 23, 'la', 5, null, 'middle');
        ot(g, 't-sub', X(7) + W / 2, yR + 58, 'la escribe el grande', 5, null, 'middle');
        // cuánto compensa: los rangos de aceptación que midió el autor o medimos nosotros
        var y6 = 366;
        ot(g, 't-sub', 22, y6, 'Si el borrador acierta poco: ' + AC.poca[0] + ' a ' + AC.poca[1] + ' %, ' + deOcho(AC.poca) + ' de 8', 6);
        ot(g, 't-sub', 22, y6 + 46, 'Si acierta mucho: ' + AC.mucha[0] + ' a ' + AC.mucha[1] + ' %, ' + deOcho(AC.mucha) + ' de 8', 6);
        [deOcho(AC.poca), deOcho(AC.mucha)].forEach(function (ok, fila) {
          for (var k = 0; k < 8; k++) ocaja(g, 'celda-acierto' + (k < ok ? ' ok' : ''), 22 + k * 36, y6 + 8 + fila * 46, 30, 18, 6, null, k);
        });
        return s;
      }

      /* ---------------------------------------------------------------- escena 2: MTP */
      function escenaMTP() {
        var M = D.cifras.mtp;
        var s = nuevo(360, 'Un modelo normal predice un token. Con MTP, unas cabezas extra predicen también las dos siguientes, que el modelo comprueba después. En ' + D.nombreMedido + ', con ' + A.cuantizacion + ', sube de ' + M.sin_tok_s + ' a ' + M.con_tok_s + ' tok/s.');
        var g = svg('g', {}, s);
        caja(g, 'bloque-grande', 20, 56, 150, 230);
        [96, 136, 176, 216, 256].forEach(function (y) { svg('line', { 'class': 'lam-regla', x1: 20, y1: y, x2: 170, y2: y }, g); });
        t(g, 't-rot', 95, 318, 'El modelo', 'middle');
        t(g, 't-sub', 95, 44, 'lee el texto escrito', 'middle');
        var filas = [{ y: 90, tok: 'cabe', rot: '+1', desde: 1 }, { y: 160, tok: 'en', rot: '+2', desde: 2 }, { y: 230, tok: 'la', rot: '+3', desde: 2 }];
        filas.forEach(function (f, i) {
          oc(g, 'rect', { 'class': 'cabeza' + (i ? ' extra' : ''), x: 170, y: f.y - 12, width: 36, height: 24 }, f.desde, 3);
          flecha(g, 206, f.y, 270, f.y, i ? 'lam-planb' : 'lam-eje', f.desde, 3);
          ocaja(g, 'tok-caja' + (i ? ' apuesta' : ' nueva'), 280, f.y - 17, 62, 34, f.desde, 3);
          ot(g, 'tok-txt', 311, f.y + 6, f.tok, f.desde, 3, 'middle');
          ot(g, 't-sub', 356, f.y + 6, f.rot, f.desde, 3);
        });
        ot(g, 't-sub', 400, 120, 'cabeza normal', 1, 2);
        ot(g, 't-sub', 400, 190, 'cabezas extra', 2, 2);
        ot(g, 't-sub', 400, 214, 'las entrena', 2, 2);
        ot(g, 't-sub', 400, 236, 'la MTP', 2, 2);
        // paso 3: las apuestas se comprueban
        oc(g, 'path', { 'class': 'corchete-uso', d: 'M388 148H398V242H388M398 195H408' }, 3, 3);
        ot(g, 't-rot', 420, 190, 'apuestas', 3, 3);
        ot(g, 't-sub', 420, 214, 'se comprueban', 3, 3);
        ot(g, 't-sub', 420, 236, 'en la pasada', 3, 3);
        ot(g, 't-sub', 420, 258, 'siguiente', 3, 3);
        visto(g, 311, 160 + 40, 3, 3); visto(g, 311, 230 + 40, 3, 3);
        // paso 4: lo que medimos
        var x0 = 300, esc = 200 / M.con_tok_s, yb = 118;
        ot(g, 't-rot', x0, yb - 14, 'Sin borrador', 4);
        ocaja(g, 'barra-m', x0, yb, M.sin_tok_s * esc, 30, 4);
        ot(g, 't-rot fondo', x0 + M.sin_tok_s * esc + 10, yb + 22, M.sin_tok_s + ' tok/s', 4);
        ot(g, 't-rot', x0, yb + 76, 'Con ' + R.alternativa.borrador.nombre, 4);
        ocaja(g, 'barra-m ahora', x0, yb + 90, M.con_tok_s * esc, 30, 4);
        ot(g, 't-rot fondo', x0 + M.con_tok_s * esc + 10, yb + 112, M.con_tok_s + ' tok/s', 4);
        ot(g, 't-sub', x0, yb + 160, A.cuantizacion, 4);
        ot(g, 't-sub', x0, yb + 182, 'con ' + A.nombre + ', ' + D.nombreMedido, 4);
        return s;
      }

      /* ---------------------------------------------------------------- escena 3: cuantización */
      function escenaCuantizacion(est) {
        var BITS = D.cifras.bits;
        var cap = L.esMac(est.tramo) ? (est.ram ? Number(est.ram) : 16) : est.tramo ? Number(est.tramo) : Number(D.tramoMedido);
        var s = nuevo(430, 'El mismo modelo guardado con menos bits pesa cada vez menos: de ' + L.num(BITS[0].gb) + ' GB a ' + L.num(BITS[BITS.length - 1].gb) + ' GB. La línea marca ' + cap + ' GB de memoria.');
        var g = svg('g', {}, s), x0 = 22, x1 = 560, max = Math.ceil(BITS[0].gb / 10) * 10 + 10, X = function (gb) { return x0 + (x1 - x0) * gb / max; };
        svg('line', { 'class': 'lam-planb', x1: X(cap), y1: 6, x2: X(cap), y2: 340 }, g);
        t(g, 't-sub fondo', X(cap) + 6, 344, 'tu memoria: ' + cap + ' GB');
        BITS.forEach(function (c, i) {
          var y = 26 + i * 62;
          ot(g, 't-sub fondo', x0, y, c.nombre, i + 1);
          ocaja(g, 'fichero-barra', x0, y + 8, +(X(c.gb) - x0).toFixed(1), 24, i + 1);
          ot(g, 't-rot fondo', X(c.gb) + 8, y + 27, L.num(c.gb) + ' GB', i + 1);
        });
        // paso 4: un peso en 4 bits con escala
        var y4 = 372;
        ot(g, 't-sub', x0, y4 - 8, '16 pesos de 4 bits y una escala de 8 bits', 4, 4);
        for (var k = 0; k < 16; k++) ocaja(g, 'celda-bit', x0 + k * 19, y4, 16, 22, 4, 4);
        ocaja(g, 'celda-escala', x0 + 16 * 19 + 10, y4, 36, 22, 4, 4);
        ot(g, 't-sub', x0 + 16 * 19 + 52, y4 + 17, 'escala', 4, 4);
        return s;
      }

      /* ---------------------------------------------------------------- escena 4: expertos en la RAM */
      var EA = [37, 59, 88, 112, 141, 170, 203, 229], EB = [12, 66, 95, 130, 159, 187, 214, 240], EC = [20, 59, 101, 129, 150, 176, 211, 233];
      function enTarjeta(i) { return ((i * 7 + 3) % 5) < 2; }
      function escenaMoE() {
        var s = nuevo(420, 'Un modelo de 256 expertos. Para cada token trabajan 8 más uno compartido. La tarjeta guarda los más usados y la RAM el resto; el procesador trabaja los que están en la RAM.');
        var g = svg('g', {}, s), x0 = 22, y0 = 36, PAS = 20;
        var cx = function (i) { return x0 + (i % 16) * PAS; }, cy = function (i) { return y0 + Math.floor(i / 16) * PAS; };
        t(g, 't-sub', x0, 24, '256 expertos');
        for (var i = 0; i < 256; i++) caja(g, 'celda', cx(i), cy(i), 17, 17);
        // zonas del paso 4 en adelante
        for (var j = 0; j < 256; j++) ocaja(g, enTarjeta(j) ? 'celda-tarjeta' : 'celda-ram', cx(j), cy(j), 17, 17, 4);
        // selecciones
        EA.forEach(function (i) { ocaja(g, 'celda-sel', cx(i), cy(i), 17, 17, 2, 2); });
        ocaja(g, 'celda-comun', cx(255), cy(255), 17, 17, 2, 3);
        EB.forEach(function (i) { ocaja(g, 'celda-sel', cx(i), cy(i), 17, 17, 3, 3); });
        EC.forEach(function (i) { ocaja(g, enTarjeta(i) ? 'celda-sel' : 'celda-sel-ram', cx(i), cy(i), 17, 17, 5); });
        ocaja(g, 'celda-comun', cx(255), cy(255), 17, 17, 5);
        // lo que dice cada paso, a la derecha
        var xr = 362;
        ot(g, 't-rot', xr, 70, 'Cada experto es una', 1, 1); ot(g, 't-rot', xr, 94, 'pieza pequeña', 1, 1);
        ot(g, 't-sub', xr, 130, '16 por 16 = 256', 1, 1);
        ot(g, 't-rot', xr, 70, 'Token «cabe»', 2, 2); ot(g, 't-sub', xr, 104, 'trabajan 8 expertos', 2, 3); ot(g, 't-sub', xr, 128, 'y 1 compartido', 2, 3);
        ot(g, 't-rot', xr, 70, 'Token «en»', 3, 3); ot(g, 't-sub', xr, 160, 'otros 8 distintos', 3, 3);
        ot(g, 't-sub', xr, 104, 'Unos se usan más', 4, 4); ot(g, 't-sub', xr, 128, 'que otros', 4, 4);
        // la leyenda de zonas se ve desde el paso 4
        [['leyenda-tarjeta', 'en la tarjeta', 4], ['leyenda-ram', 'en la RAM', 4]].forEach(function (z, k) {
          ocaja(g, z[0], xr, 214 + k * 34, 24, 18, z[2]);
          ot(g, 't-sub', xr + 34, 229 + k * 34, z[1], z[2]);
        });
        ot(g, 't-sub', xr, 290, 'el reparto es', 4, 4); ot(g, 't-sub', xr, 312, 'ilustrativo', 4, 4);
        ot(g, 't-rot', xr, 70, 'Token «la»', 5, 5);
        ot(g, 't-sub', xr, 104, 'en la tarjeta: lo', 5, 5); ot(g, 't-sub', xr, 126, 'trabaja la GPU', 5, 5);
        ot(g, 't-sub', xr, 164, 'en la RAM: lo trabaja', 5, 5); ot(g, 't-sub', xr, 186, 'el procesador', 5, 5);
        return s;
      }

      var FABRICA = { borrador: escenaBorrador, mtp: escenaMTP, cuantizacion: escenaCuantizacion, moe: escenaMoE };
      var PIES = {
        borrador: 'Los tokens del dibujo son un ejemplo para explicar, no salidas reales. Los porcentajes del último paso son los que medimos.',
        mtp: 'Las dos barras son medidas nuestras en una tarjeta de ' + D.nombreMedido + '. Las cifras están redondeadas.',
        cuantizacion: 'Tamaños de los ficheros reales de este modelo. Los GB son decimales, como en los ficheros.',
        moe: 'El reparto entre tarjeta y RAM es ilustrativo: el real depende del motor.'
      };
      var FUENTE_DEL_PIE = { cuantizacion: FU.ficheros };

      /* ---------------------------------------------------------------- motor de pasos */
      function aplicar(s, paso) {
        L.$$('[data-desde]', s).forEach(function (e) {
          var d = parseInt(e.getAttribute('data-desde'), 10), h = e.getAttribute('data-hasta');
          var v = paso >= d && (h == null || paso <= parseInt(h, 10));
          e.classList.toggle('v', v);
          e.classList.toggle('ahora', v && paso === d);
        });
      }
      function concepto(id) { return D.conceptos.filter(function (c) { return c.id === id; })[0]; }

      function pintar() {
        var c = concepto(E.id), n = c.pasos.length;
        // la escena se rehace si cambia la tarjeta elegida (solo la de cuantización la usa)
        var clave = E.id + (E.id === 'cuantizacion' ? '|' + (L.estado && L.estado.tramo) + '|' + (L.estado && L.estado.ram) : '');
        if (E.clave !== clave) {
          var sv = FABRICA[E.id](L.estado || {});
          L.vaciar($('#c-dibujo')).appendChild(sv);
          E.svg = sv; E.clave = clave;
        }
        aplicar(E.svg, E.paso);
        $('#c-titulo').textContent = c.titulo;
        $('#c-lead').textContent = c.lead;
        $('#c-cuenta').textContent = 'Paso ' + E.paso + ' de ' + n;
        $('#c-paso-texto').textContent = c.pasos[E.paso - 1];
        $('#c-anterior').disabled = E.paso <= 1;
        $('#c-siguiente').disabled = E.paso >= n;
        L.$$('#c-selector .boton').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-concepto') === E.id ? 'true' : 'false'); });
        var med = L.vaciar($('#c-medido'));
        c.medido.forEach(function (x) {
          var li = el('li', {}, med);
          L.sello(x.sello, li);
          li.appendChild(document.createTextNode(' ' + x.texto));
        });
        var fu = L.vaciar($('#c-fuentes'));
        c.fuentes.forEach(function (x) { L.fuenteDe(x, fu); fu.appendChild(document.createTextNode(' ')); });
        var pie = L.vaciar($('#c-pie'));
        el('p', { 'class': 'pie-chico' }, pie, PIES[E.id]);
        if (FUENTE_DEL_PIE[E.id]) L.fuenteDe(FUENTE_DEL_PIE[E.id], el('p', { 'class': 'sellos' }, pie));
        if (!E.inicio) {
          L.urlExtra.concepto = E.id; L.urlExtra.pasoc = E.paso;
          if (L.sincronizarURL) L.sincronizarURL();
        }
      }

      L.abrirConcepto = function (id, bajar) {
        if (!concepto(id)) return;
        if (E.id !== id) { E.id = id; E.paso = 1; }
        pintar();
        if (bajar) {
          var sec = $('#ideas');
          sec.scrollIntoView({ behavior: L.sinMovimiento.matches ? 'auto' : 'smooth', block: 'start' });
          $('#c-titulo').setAttribute('tabindex', '-1');
          $('#c-titulo').focus({ preventScroll: true });
        }
      };

      /* ---------------------------------------------------------------- arranque */
      var sel = $('#c-selector');
      D.conceptos.forEach(function (c) {
        var b = el('button', { type: 'button', 'class': 'boton', 'data-concepto': c.id, 'aria-pressed': 'false' }, sel, c.corto);
        b.addEventListener('click', function () { L.abrirConcepto(c.id, false); });
      });
      $('#c-anterior').addEventListener('click', function () { if (E.paso > 1) { E.paso -= 1; pintar(); } });
      $('#c-siguiente').addEventListener('click', function () { if (E.paso < concepto(E.id).pasos.length) { E.paso += 1; pintar(); } });
      $('#c-reiniciar').addEventListener('click', function () { E.paso = 1; pintar(); });
      document.addEventListener('local:tramo', function () { if (E.id === 'cuantizacion' && E.clave) pintar(); });

      var ini = concepto(L.params.get('concepto')) ? L.params.get('concepto') : D.conceptos[0].id;
      E.id = ini;
      var pc = parseInt(L.params.get('pasoc'), 10);
      E.paso = pc >= 1 && pc <= concepto(ini).pasos.length ? pc : 1;
      E.inicio = true;
      pintar();
      E.inicio = false;
    })();

    /* ------------------------------------------------------------------ las novedades */
    /* Lista con fecha, tipo, fuente, «qué cambia para ti» y los peldaños a los que afecta. Filtros por tipo y por peldaño.
       El peldaño sigue al que eligió el lector en el hilo, hasta que lo cambia a mano. */
    (function () {
      var $ = L.$, el = L.el;
      var N = { tipo: 'todos', tramo: 'todos', manual: false };
      var CONCEPTO_ROT = { borrador: '¿Qué es un borrador?', mtp: '¿Qué es MTP?', cuantizacion: '¿Qué es cuantizar?', moe: '¿Qué son los expertos en la RAM?' };
      var TIPO = {};
      D.tipos.forEach(function (x) { TIPO[x.id] = x.nombre; });
      var fecha = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });

      var tipoValido = D.tipos.some(function (x) { return x.id === L.params.get('ntipo'); });
      if (tipoValido) N.tipo = L.params.get('ntipo');
      var tr = L.params.get('ntramo');
      if (tr && (tr === 'todos' || L.tramo(tr))) { N.tramo = tr; N.manual = true; }

      function visibles() {
        return D.novedades.filter(function (n) {
          if (N.tipo !== 'todos' && n.tipo !== N.tipo) return false;
          return N.tramo === 'todos' || L.afecta(n, N.tramo);
        });
      }

      function chips(padre, lista, actual, campo) {
        L.vaciar(padre);
        lista.forEach(function (x) {
          var b = el('button', { type: 'button', 'class': 'boton', 'data-valor': x.id, 'aria-pressed': x.id === actual ? 'true' : 'false' }, padre, x.nombre);
          b.addEventListener('click', function () {
            N[campo] = x.id;
            if (campo === 'tramo') N.manual = true;
            pintar();
          });
        });
      }

      function afecta(n) {
        var p = el('p', { 'class': 'nov-tramos' });
        el('span', { 'class': 'nov-tramos-rot' }, p, 'Afecta a');
        if (!n.tramos.length) { el('span', { 'class': 'nov-tramo general' }, p, 'Todos los peldaños'); return p; }
        n.tramos.forEach(function (id) {
          el('span', { 'class': 'nov-tramo' + (id === N.tramo ? ' tuyo' : '') }, p, L.corto(L.tramo(id)));
        });
        return p;
      }

      function fila(n) {
        var li = el('li', { 'class': 'nov' });
        var f = el('p', { 'class': 'nov-fecha' }, li);
        var d = new Date(n.fecha + 'T12:00:00');
        if (n.visto) f.appendChild(document.createTextNode('visto el '));
        el('time', { datetime: n.fecha }, f, fecha.format(d).replace('.', ''));
        el('p', { 'class': 'nov-tipo ' + n.tipo }, li, TIPO[n.tipo]);
        var c = el('div', { 'class': 'nov-cuerpo' }, li);
        el('h3', {}, c, n.titulo);
        L.parr('nov-cambia', [L.negrita('Qué cambia para ti. '), n.cambia], c);
        var s = el('p', { 'class': 'sellos' }, c);
        L.fuente(n.sello, n.fuente.texto, n.fuente.url, s);
        if (n.biblioteca) {
          var b = el('span', { 'class': 'fuente' }, s);
          el('span', { 'class': 'etiqueta-bib' }, b, 'En la biblioteca');
          b.appendChild(document.createTextNode(' '));
          el('a', { href: n.biblioteca }, b, 'Leer la pieza');
        }
        if (n.concepto) {
          var a = el('a', { 'class': 'enlace-concepto', href: '#ideas' }, s, CONCEPTO_ROT[n.concepto]);
          a.addEventListener('click', function (ev) { ev.preventDefault(); L.abrirConcepto(n.concepto, true); });
        }
        li.appendChild(afecta(n));
        return li;
      }

      function pintar() {
        chips($('#f-tipo-b'), [{ id: 'todos', nombre: 'Todas' }].concat(D.tipos), N.tipo, 'tipo');
        chips($('#f-tramo-b'), [{ id: 'todos', nombre: 'Todos' }].concat(D.tramos.map(function (t) { return { id: t.id, nombre: L.corto(t) }; })), N.tramo, 'tramo');
        var lista = visibles(), ul = L.vaciar($('#nov-lista'));
        lista.sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0; });
        lista.forEach(function (n) { ul.appendChild(fila(n)); });
        var txt = lista.length + (lista.length === 1 ? ' novedad' : ' novedades');
        if (N.tramo !== 'todos') txt += ' para ' + L.tramoFrase(N.tramo);
        if (N.tipo !== 'todos') txt += ', solo de tipo ' + TIPO[N.tipo].toLowerCase();
        txt += ', de ' + D.novedades.length + ' en total.';
        $('#nov-cuenta').textContent = txt;
        if (!lista.length) {
          var v = el('li', { 'class': 'nov vacia' }, ul);
          L.parr('', ['No hay novedades con esa mezcla de filtros. Quita el tipo o cambia de peldaño.'], v);
        }
        var nota = L.vaciar($('#nov-nota'));
        nota.appendChild(document.createTextNode('Los peldaños de cada novedad los decidimos nosotros. '));
        L.sello('criterio', nota);
        if (N.manual && L.estado && L.estado.tramo && N.tramo !== L.estado.tramo) {
          nota.appendChild(document.createTextNode(' '));
          var r = el('button', { type: 'button', 'class': 'boton' }, nota, 'Seguir a mi peldaño');
          r.addEventListener('click', function () { N.manual = false; N.tramo = L.estado.tramo; pintar(); });
        }
        L.urlExtra.ntipo = N.tipo === 'todos' ? '' : N.tipo;
        L.urlExtra.ntramo = N.manual ? N.tramo : '';
        if (L.sincronizarURL && !N.inicio) L.sincronizarURL();
      }

      document.addEventListener('local:tramo', function (ev) {
        if (!N.manual) N.tramo = ev.detail.tramo || 'todos';
        pintar();
      });
      N.inicio = true;
      if (!N.manual) N.tramo = (L.estado && L.estado.tramo) || 'todos';
      pintar();
      N.inicio = false;

      /* ?ir=<id>: baja a ese punto (la página ya puede estar cargada cuando llegan los datos) */
      var ir = L.params.get('ir');
      if (ir && document.getElementById(ir)) {
        var bajar = function () { document.getElementById(ir).scrollIntoView({ behavior: 'auto', block: 'start' }); };
        if (document.readyState === 'complete') bajar(); else window.addEventListener('load', bajar);
      }
    })();
  }
})();
