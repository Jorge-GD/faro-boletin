/* Faro de Alejandría. Portada: ordena, filtra y personaliza la lista que el servidor ya escribió.
   Las piezas están en el HTML (sin este script la página se lee igual, en el orden por temas); aquí se rehace ese orden
   con los filtros (filtros.js) y con lo que el lector marca en Personalizar: sus temas salen primero y de ellos las
   destacadas, y las piezas de sus herramientas suben al principio de su tema.
   El permiso y el almacén son los de faro.js (window.Faro): sin permiso, lo marcado vale solo con la página abierta. */
(function () {
  'use strict';

  function iniciar() {
    var plana = document.getElementById('plana');
    var raiz = document.getElementById('filtros');
    var Faro = window.Faro;
    if (!plana || !raiz || !window.FaroFiltros || !Faro) return;
    var DESTACADAS = Number(plana.getAttribute('data-destacadas')) || 6;

    var items = Array.prototype.map.call(plana.querySelectorAll('.item'), function (li) {
      return {
        el: li, id: li.getAttribute('data-id'), n: Number(li.getAttribute('data-n')),
        temas: (li.getAttribute('data-temas') || '').split(' ').filter(Boolean),
        herramientas: (li.getAttribute('data-herramientas') || '').split(' ').filter(Boolean)
      };
    });
    var fuera = nodo('ul');   /* las piezas que el filtro deja fuera siguen en la página, ocultas, para que sus botones sigan al día */
    fuera.hidden = true;
    plana.insertAdjacentElement('afterend', fuera);

    var mis = { temas: [], herramientas: [] };   /* en el orden en que el lector los marcó */
    var persPanel = document.getElementById('panel-pers');
    var filtros = window.FaroFiltros.montar(raiz, pintar);

    function nombre(grupo, id) { return filtros.opcion(grupo, id).getAttribute('data-nombre'); }
    function esMia(p) { return p.herramientas.some(function (h) { return mis.herramientas.indexOf(h) !== -1; }); }

    /* ---------- el orden: grupos por tema, destacadas y bandas ---------- */
    function temaDe(p) { return p.temas[0] || ''; }
    function agrupar(lista) {
      var por = {}, primera = {};
      lista.slice().sort(function (a, b) { return a.n - b.n; }).forEach(function (p) {
        var t = temaDe(p);
        (por[t] = por[t] || []).push(p);
        if (!(t in primera)) primera[t] = p.n;
      });
      var orden = Object.keys(por).sort(function (a, b) { return por[b].length - por[a].length || primera[a] - primera[b]; });
      return { por: por, orden: orden };
    }
    /* Las tres destacadas: primero las de mis temas (hasta tres, en su orden) y, si faltan, la primera de los temas con más piezas;
       si aun así faltan, más piezas de esos temas. `tipo` es el motivo que se escribe encima del titular. */
    function elegirDestacadas(g, misT, orden) {
      var d = [];
      function poner(t, k, tipo) {
        var p = g.por[t][k];
        if (p) d.push({ p: p, tema: t, tipo: esMia(p) && tipo !== 'mio' ? 'herramienta' : tipo });
      }
      misT.slice(0, DESTACADAS).forEach(function (t) { poner(t, 0, 'mio'); });
      g.orden.forEach(function (t) {
        if (d.length < DESTACADAS && misT.indexOf(t) === -1) poner(t, 0, misT.length ? 'grande' : (d.length ? 'sigue' : 'abre'));
      });
      for (var k = 1; d.length < DESTACADAS; k++) {
        var antes = d.length;
        for (var i = 0; i < orden.length && d.length < DESTACADAS; i++) poner(orden[i], k, 'otra');
        if (d.length === antes) break;
      }
      return d;
    }
    function motivo(d, g) {
      var n = g.por[d.tema].length, p = nodo('p', 'motivo'), t = nodo('b', '', nombre('tema', d.tema));
      var suyo = function (texto) { return nodo('span', 'de-tus', texto); };
      switch (d.tipo) {
        case 'mio': return añadir(p, [suyo('De tus temas'), ' · ', t, ' · ' + n + ' hoy']);
        case 'herramienta': return añadir(p, [suyo('Tu herramienta'), ' · ', t, ' · ' + n + ' hoy']);
        case 'abre': return añadir(p, ['Abre ', t, ' · ' + piezas(n) + ' hoy']);
        case 'sigue': return añadir(p, ['Sigue ', t, ' · ' + piezas(n) + ' hoy']);
        case 'grande': return añadir(p, ['De los temas grandes · ', t, ' · ' + n + ' hoy']);
        default: return añadir(p, ['Otra de ', t, ' · ' + n + ' hoy']);
      }
    }
  function nodo(etiqueta, clase, texto) {
    var n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto) n.textContent = texto;
    return n;
  }
  function añadir(padre, hijos) {
    hijos.forEach(function (h) { padre.appendChild(typeof h === 'string' ? document.createTextNode(h) : h); });
    return padre;
  }
  function piezas(n) { return n + (n === 1 ? ' pieza' : ' piezas'); }

  function partirPlana(destacadas) {
    if (destacadas.length <= 2) return { izq: destacadas, der: [] };
    if (destacadas.length === 3) return { izq: destacadas.slice(0, 1), der: destacadas.slice(1) };
    return { izq: destacadas.slice(0, 2), der: destacadas.slice(2) };
  }

  function ponerPieza(p, grande, aviso, esencial) {
      var articulo = p.el.querySelector('article'), viejo = articulo.querySelector('.motivo');
      if (viejo) viejo.remove();
      if (grande) articulo.insertBefore(aviso, articulo.firstChild);
      p.el.classList.toggle('item-grande', grande);
      p.el.classList.toggle('item-indice', !grande);
      p.el.classList.toggle('item-esencial', Boolean(grande && esencial));
      Array.prototype.forEach.call(p.el.querySelectorAll('[data-herr]'), function (s) {
        s.classList.toggle('herr-mia', mis.herramientas.indexOf(s.getAttribute('data-herr')) !== -1);
      });
      return p.el;
    }
    function banda(tema, lista, conDestacada, mio) {
      var cuenta = nodo('span', 'cuenta cifra'), ul = nodo('ul', 'indice');
      if (mio) añadir(cuenta, [nodo('span', 'de-tus', 'De tus temas'), ' · ']);
      añadir(cuenta, [piezas(lista.length) + (conDestacada ? ' más' : '')]);
      lista.forEach(function (p) { ul.appendChild(ponerPieza(p, false)); });
      return añadir(nodo('section', 'banda'), [añadir(nodo('h2', 'banda-titulo'), [nodo('span', '', nombre('tema', tema)), cuenta]), ul]);
    }

    function pintar() {
      var lista = items.filter(function (p) { return filtros.pasa(p.el); });
      filtros.ver(lista.length, items.length);
      plana.textContent = '';
      fuera.textContent = '';
      items.forEach(function (p) { if (lista.indexOf(p) === -1) fuera.appendChild(p.el); });
      if (!lista.length) {
        var vacio = añadir(nodo('p', 'vacio-resultados'), ['Ninguna pieza de hoy cumple estos filtros. ']);
        var quitar = nodo('button', 'boton', 'Quitar filtros');
        quitar.type = 'button';
        quitar.addEventListener('click', filtros.quitar);
        plana.appendChild(añadir(vacio, [quitar]));
      } else {
        pintarLista(lista);
      }
      pintarMas();
      pintarSinPiezas();
    }
    function pintarLista(lista) {
      var g = agrupar(lista);
      var misT = mis.temas.filter(function (t) { return g.por[t]; });
      var orden = misT.concat(g.orden.filter(function (t) { return misT.indexOf(t) === -1; }));
      orden.forEach(function (t) {   /* mis herramientas suben al principio de su tema; el orden de la edición se conserva dentro de cada grupo */
        g.por[t] = g.por[t].filter(esMia).concat(g.por[t].filter(function (p) { return !esMia(p); }));
      });
      var destacadas = elegirDestacadas(g, misT, orden);
      var arriba = destacadas.map(function (d) { return d.p; });
      var reparto = partirPlana(destacadas);
      var seccion = nodo('section', 'destacadas'), suiza = nodo('div', 'plana-suiza'), ol = nodo('ol', 'destacadas-lista plana-col-izq');
      seccion.setAttribute('aria-labelledby', 'h-dest');
      var h = nodo('h2', 'solo-lector', 'Destacadas de la edición');
      h.id = 'h-dest';
      reparto.izq.forEach(function (d) { ol.appendChild(ponerPieza(d.p, true, motivo(d, g), false)); });
      suiza.appendChild(ol);
      if (reparto.der.length) {
        var aside = nodo('aside', 'esencial-caja'), cab = nodo('div', 'esencial-cabeza'), hEs = nodo('h3', '', 'Lo esencial hoy');
        var rango = nodo('span', 'esencial-rango cifra', '01–' + (reparto.der.length < 10 ? '0' : '') + reparto.der.length);
        var olDer = nodo('ol', 'esencial-lista');
        hEs.id = 'h-esencial';
        aside.setAttribute('aria-labelledby', 'h-esencial');
        reparto.der.forEach(function (d) { olDer.appendChild(ponerPieza(d.p, true, motivo(d, g), true)); });
        suiza.appendChild(añadir(aside, [añadir(cab, [hEs, rango]), olDer]));
      }
      plana.appendChild(añadir(seccion, [h, suiza]));
      var resto = nodo('section', 'resto');
      orden.forEach(function (t) {
        var r = g.por[t].filter(function (p) { return arriba.indexOf(p) === -1; });
        if (r.length) resto.appendChild(banda(t, r, r.length < g.por[t].length, misT.indexOf(t) !== -1));
      });
      if (resto.firstChild) plana.appendChild(resto);
    }

    /* «Más de esto»: la biblioteca con el mismo filtro y cuántas piezas hay en ella */
    function pintarMas() {
      var cont = document.getElementById('mas-de-esto');
      cont.textContent = '';
      [['tema', 'del tema '], ['herramienta', 'con ']].forEach(function (par) {
        var id = filtros.estado[par[0]];
        if (!id) return;
        var n = Number(filtros.opcion(par[0], id).getAttribute('data-biblioteca'));
        var enlace = nodo('a', 'enlace-flecha', n === 1 ? 'Ver la pieza en la biblioteca' : 'Ver las ' + n + ' en la biblioteca');
        enlace.href = 'biblioteca.html?' + par[0] + '=' + encodeURIComponent(id);
        cont.appendChild(añadir(nodo('div', 'cierre-mas'), [
          nodo('h2', '', 'Más de esto'),
          nodo('p', '', 'Hay ' + piezas(n) + ' ' + par[1] + nombre(par[0], id) + ' en toda la biblioteca.'),
          enlace
        ]));
      });
    }
    /* Sin filtros, los temas de los que hoy no hay nada, con su enlace a la biblioteca */
    function pintarSinPiezas() {
      var cont = document.getElementById('sin-piezas');
      cont.textContent = '';
      if (filtros.estado.tema || filtros.estado.herramienta) return;
      var vacios = filtros.opciones('tema').filter(function (b) { return b.disabled; });
      if (!vacios.length) return;
      var partes = ['Hoy no hay piezas de '];
      vacios.forEach(function (b, i) {
        var a = nodo('a', '', b.getAttribute('data-nombre'));
        a.href = 'biblioteca.html?tema=' + encodeURIComponent(b.getAttribute('data-id'));
        if (i) partes.push(' ni de ');
        partes.push(a, ' (' + b.getAttribute('data-biblioteca') + ' en la biblioteca)');
      });
      añadir(cont, partes.concat(['.']));
    }

    /* ---------- Personalizar: mis temas y mis herramientas ---------- */
    function conocidos(grupo, ids) {
      return ids.filter(function (id, i) { return ids.indexOf(id) === i && filtros.opcion(grupo, id); });
    }
    function guardarMis() {
      Faro.escribir(Faro.claves.misTemas, JSON.stringify(mis.temas));
      Faro.escribir(Faro.claves.misHerramientas, JSON.stringify(mis.herramientas));
    }
    function listaDe(casilla) { return casilla.name === 'mis-temas' ? mis.temas : mis.herramientas; }
    function pintarPers() {
      Array.prototype.forEach.call(persPanel.querySelectorAll('input[type="checkbox"]'), function (c) {
        var i = listaDe(c).indexOf(c.value);
        c.checked = i !== -1;
        /* el orden solo cuenta en los temas: las tres primeras dan las destacadas */
        c.parentNode.querySelector('[data-posicion]').textContent = c.name === 'mis-temas' && i !== -1 ? (i + 1) + '.º' : '';
      });
      var resumen = [];
      if (mis.temas.length) resumen.push(mis.temas.length + (mis.temas.length === 1 ? ' tema' : ' temas'));
      if (mis.herramientas.length) resumen.push(mis.herramientas.length + (mis.herramientas.length === 1 ? ' herramienta' : ' herramientas'));
      document.querySelector('[data-pers-resumen]').textContent = resumen.join(' · ');
      persPanel.querySelector('[data-pers-borrar]').disabled = resumen.length === 0;
      persPanel.querySelector('[data-con-permiso]').hidden = !Faro.permitido();
      persPanel.querySelector('[data-sin-permiso]').hidden = Faro.permitido();
    }
    function cambiarMis(casilla) {
      var lista = listaDe(casilla), i = lista.indexOf(casilla.value);
      if (casilla.checked && i === -1) lista.push(casilla.value); else if (!casilla.checked && i !== -1) lista.splice(i, 1);
      guardarMis();
      pintarPers();
      pintar();
    }
    persPanel.addEventListener('change', function (ev) { if (ev.target.matches('input[type="checkbox"]')) cambiarMis(ev.target); });
    persPanel.addEventListener('click', function (ev) {
      if (!ev.target.closest('[data-pers-borrar]')) return;
      mis.temas = [];
      mis.herramientas = [];
      guardarMis();
      pintarPers();
      pintar();
    });
    /* El permiso lo da faro.js (aviso, «Dar permiso» o Privacidad): al darlo se guarda lo marcado, y el panel lo dice */
    var teniaPermiso = Faro.permitido();
    Faro.alCambiar(function () {
      if (Faro.permitido() && !teniaPermiso) guardarMis();
      teniaPermiso = Faro.permitido();
      pintarPers();
    });

    /* En pantallas sin ratón no hay «Marcar como leída»: abrir una pieza la da por leída */
    document.addEventListener('click', function (ev) {
      var enlace = ev.target.closest('.item h3 a');
      if (enlace && window.matchMedia('(hover: none)').matches) Faro.marcarLeida(enlace.closest('.item').getAttribute('data-id'));
    });

    mis.temas = conocidos('tema', Faro.leerLista(Faro.claves.misTemas));
    mis.herramientas = conocidos('herramienta', Faro.leerLista(Faro.claves.misHerramientas));
    pintarPers();
    pintar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
