/* Faro de Alejandría. Portada: ordena, filtra y adapta la lista que el servidor ya escribió.
   Las piezas están en el HTML (sin este script la página se lee igual, en el orden por temas); aquí se rehace ese orden
   con los filtros (filtros.js) y con lo respondido en «La web a la medida» (medida.js): los temas preferidos salen primero, y las
   piezas de la herramienta que se usa suben al principio de su tema. Las recomendadas de arriba no cambian: son las de la edición, y
   solo se repiten en la lista cuando hay un filtro puesto. */
(function () {
  'use strict';
  var BIBLIOTECA = new URL('../biblioteca.html', document.currentScript.src).href;   /* vale igual desde una edición pasada */

  function iniciar() {
    var plana = document.getElementById('plana');
    var raiz = document.getElementById('filtros');
    var Faro = window.Faro, medida = window.FaroMedida;
    if (!plana || !raiz || !window.FaroFiltros || !Faro || !medida) return;

    var fuera = document.getElementById('destacadas');   /* las que ya abren la página y las que el filtro deja fuera: siguen en el HTML, ocultas, para que sus botones sigan al día */
    var objetos = JSON.parse(plana.getAttribute('data-objetos'));
    var items = Array.prototype.map.call(document.querySelectorAll('#plana .item, #destacadas .item'), function (li) {
      return {
        el: li, arriba: fuera.contains(li), id: li.getAttribute('data-id'), n: Number(li.getAttribute('data-n')),
        temas: (li.getAttribute('data-temas') || '').split(' ').filter(Boolean),
        herramientas: (li.getAttribute('data-herramientas') || '').split(' ').filter(Boolean)
      };
    });
    var mis = { temas: [], herramientas: [] };
    var filtros = window.FaroFiltros.montar(raiz, pintar);

    function nombre(grupo, id) { return filtros.opcion(grupo, id).getAttribute('data-nombre'); }
    function esMia(p) { return p.herramientas.some(function (h) { return mis.herramientas.indexOf(h) !== -1; }); }

    /* ---------- el orden: grupos por tema y bandas ---------- */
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

    function primera(p) { return p.el.hasAttribute('data-primera'); }
    function ponerPieza(p, abre) {
      p.el.classList.toggle('so-primera', abre);
      Array.prototype.forEach.call(p.el.querySelectorAll('[data-herr]'), function (s) {
        s.classList.toggle('herr-mia', mis.herramientas.indexOf(s.getAttribute('data-herr')) !== -1);
      });
      return p.el;
    }
    /* La misma banda que escribe el servidor (web_bandas._banda): el objeto, el rótulo, la que abre y el resto en columnas */
    function banda(tema, lista, mio) {
      var cuenta = nodo('span', 'cuenta cifra'), ul = nodo('ul', 'indice');
      if (mio) añadir(cuenta, [nodo('span', 'de-tus', 'Tema preferido'), ' · ']);
      añadir(cuenta, [conDestacada(tema) ? lista.length + ' más' : piezas(lista.length)]);
      lista = lista.filter(primera).concat(lista.filter(function (p) { return !primera(p); }));
      ul.appendChild(ponerPieza(lista[0], true));
      if (lista.length > 1) {
        var resto = nodo('ul', 'so-resto' + (lista.length < 6 ? ' so-pocas' : lista.length > 10 ? ' so-muchas' : ''));
        lista.slice(1).forEach(function (p) { resto.appendChild(ponerPieza(p, false)); });
        ul.appendChild(añadir(nodo('li', 'so-hueco'), [resto]));
      }
      var caja = nodo('section', 'banda'), cabeza = añadir(nodo('header', 'ba-cabeza'), [nodo('span', 'ba-luz')]);
      caja.setAttribute('data-tema', tema);
      if (objetos[tema]) {
        var objeto = nodo('span', 'objeto');
        objeto.setAttribute('data-objeto', objetos[tema]);
        objeto.setAttribute('aria-hidden', 'true');
        cabeza.appendChild(objeto);
      }
      var rotulo = añadir(nodo('h2', 'banda-titulo'), [nodo('span', '', nombre('tema', tema)), cuenta]);
      return añadir(caja, [añadir(cabeza, [rotulo]), ul]);
    }

    function filtrando() { return Boolean(filtros.estado.tema || filtros.estado.herramienta); }
    function conDestacada(tema) { return !filtrando() && items.some(function (p) { return p.arriba && temaDe(p) === tema; }); }

    function pintar() {
      var pasan = items.filter(function (p) { return filtros.pasa(p.el); });
      var lista = pasan.filter(function (p) { return filtrando() || !p.arriba; });
      filtros.ver(pasan.length, items.length);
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
      var resto = nodo('section', 'resto');
      orden.forEach(function (t) { resto.appendChild(banda(t, g.por[t], misT.indexOf(t) !== -1)); });
      plana.appendChild(resto);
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
        enlace.href = BIBLIOTECA + '?' + par[0] + '=' + encodeURIComponent(id);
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
      if (filtrando()) return;
      var vacios = filtros.opciones('tema').filter(function (b) { return b.disabled; });
      if (!vacios.length) return;
      var partes = ['Hoy no hay piezas de '];
      vacios.forEach(function (b, i) {
        var a = nodo('a', '', b.getAttribute('data-nombre'));
        a.href = BIBLIOTECA + '?tema=' + encodeURIComponent(b.getAttribute('data-id'));
        if (i) partes.push(' ni de ');
        partes.push(a, ' (' + b.getAttribute('data-biblioteca') + ' en la biblioteca)');
      });
      añadir(cont, partes.concat(['.']));
    }

    /* ---------- lo respondido en «La web a la medida» ---------- */
    function conocidos(grupo, ids) {
      return ids.filter(function (id, i) { return ids.indexOf(id) === i && filtros.opcion(grupo, id); });
    }
    function adapta(respuestas) {
      mis.temas = conocidos('tema', respuestas.temas);
      mis.herramientas = conocidos('herramienta', [respuestas.herramienta].filter(Boolean));
      pintar();
    }

    /* En pantallas sin ratón no hay «Marcar como leída»: abrir una pieza la da por leída */
    document.addEventListener('click', function (ev) {
      var enlace = ev.target.closest('.item h3 a');
      if (enlace && window.matchMedia('(hover: none)').matches) Faro.marcarLeida(enlace.closest('.item').getAttribute('data-id'));
    });

    medida.alCambiar(adapta);
    adapta(medida.valor());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
