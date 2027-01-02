/* Faro de Alejandría. La línea de filtros: el módulo que usan la portada y la biblioteca.
   El servidor escribe los menús (nombres y contadores), cada uno con su grupo (tema, herramienta…); aquí se abren sus paneles, se guarda
   el filtro en la dirección (?tema=<id>&herramienta=<id>…) y se restaura al cargar. Quien lo usa decide qué hace con el filtro: recibe
   el aviso de cada cambio y mira `estado`, o pregunta con pasa(elemento) si una pieza (data-temas, data-herramientas) se ve.
   Sin dependencias; no guarda nada en el navegador, solo en la dirección. */
(function () {
  'use strict';

  function montar(raiz, alCambiar) {
    var cajas = Array.prototype.slice.call(raiz.querySelectorAll('.filtro-uno'));
    var GRUPOS = Array.prototype.map.call(raiz.querySelectorAll('.filtro-uno'), function (c) { return c.getAttribute('data-grupo'); });
    var estado = {};

    /* El id viene de la dirección: se compara como texto y nunca se mete en un selector (unas comillas lo romperían). */
    function opcion(grupo, id) {
      return Array.prototype.filter.call(raiz.querySelectorAll('[data-op="' + grupo + '"]'), function (b) {
        return b.getAttribute('data-id') === id;
      })[0] || null;
    }
    function opciones(grupo) {
      return Array.prototype.slice.call(raiz.querySelectorAll('[data-op="' + grupo + '"]:not([data-id=""])'));
    }
    function panelDe(caja) { return caja.querySelector('.panel'); }
    function disparadorDe(caja) { return caja.querySelector('button[aria-controls]'); }

    /* ---------- la dirección ---------- */
    function leerUrl() {
      var q = new URLSearchParams(window.location.search);
      GRUPOS.forEach(function (g) {
        var id = q.get(g);
        estado[g] = id && opcion(g, id) ? id : null;
      });
    }
    function escribirUrl() {
      try {
        var u = new URL(window.location.href);
        GRUPOS.forEach(function (g) { if (estado[g]) u.searchParams.set(g, estado[g]); else u.searchParams.delete(g); });
        window.history.replaceState(null, '', u.toString());
      } catch (_) {}
    }

    /* ---------- lo que se ve ---------- */
    function pintar() {
      GRUPOS.forEach(function (g) {
        var id = estado[g];
        var caja = raiz.querySelector('[data-grupo="' + g + '"]');
        caja.querySelector('[data-valor]').textContent = opcion(g, id || '').getAttribute('data-nombre');
        caja.classList.toggle('activo', Boolean(id));
        caja.querySelector('.filtro-quitar').hidden = !id;
        Array.prototype.forEach.call(caja.querySelectorAll('.op'), function (b) {
          b.setAttribute('aria-pressed', String(b.getAttribute('data-id') === (id || '')));
        });
      });
    }
    /* Cambia varios menús de una vez y avisa una sola: { tema: 'x', concepto: null }. Lo que no existe se queda sin filtro. */
    function poner(cambios) {
      Object.keys(cambios).forEach(function (g) {
        if (GRUPOS.indexOf(g) !== -1) estado[g] = cambios[g] && opcion(g, cambios[g]) ? cambios[g] : null;
      });
      escribirUrl();
      pintar();
      alCambiar();
    }
    function elegir(grupo, id) {
      var uno = {};
      uno[grupo] = id;
      poner(uno);
    }
    function quitar() {
      GRUPOS.forEach(function (g) { estado[g] = null; });
      poner({});
    }
    function tiene(elemento, atributo, id) {
      return (elemento.getAttribute(atributo) || '').split(' ').indexOf(id) !== -1;
    }
    function pasa(elemento) {
      return (!estado.tema || tiene(elemento, 'data-temas', estado.tema)) &&
        (!estado.herramienta || tiene(elemento, 'data-herramientas', estado.herramienta));
    }
    function ver(n, total) {
      raiz.querySelector('[data-n-ven]').textContent = n;
      raiz.querySelector('[data-n-total]').textContent = total;
    }

    /* ---------- los paneles: uno abierto cada vez ---------- */
    function cerrar(salvo) {
      cajas.forEach(function (c) {
        if (c === salvo) return;
        panelDe(c).hidden = true;
        disparadorDe(c).setAttribute('aria-expanded', 'false');
      });
    }
    function abrir(caja) {
      cerrar(caja);
      var panel = panelDe(caja);
      panel.hidden = false;
      panel.style.left = '0px';
      disparadorDe(caja).setAttribute('aria-expanded', 'true');
      var r = panel.getBoundingClientRect(), tope = document.documentElement.clientWidth - 12;
      if (r.right > tope) panel.style.left = Math.min(0, tope - r.right) + 'px';
      var primero = panel.querySelector('[aria-pressed="true"]:not(:disabled)') || panel.querySelector('.op:not(:disabled), input');
      if (primero) primero.focus();
    }
    function cajaAbierta() {
      return cajas.filter(function (c) { return !panelDe(c).hidden; })[0] || null;
    }

    document.addEventListener('click', function (ev) {
      var caja = ev.target.closest('.filtro-uno');
      if (!caja || !raiz.contains(caja)) return cerrar(null);
      var b = ev.target.closest('button');
      if (!b) return;
      if (b === disparadorDe(caja)) {
        if (panelDe(caja).hidden) abrir(caja); else cerrar(null);
      } else if (b.hasAttribute('data-op')) {
        cerrar(null);
        elegir(b.getAttribute('data-op'), b.getAttribute('data-id'));
        disparadorDe(caja).focus();
      } else if (b.hasAttribute('data-quitar-uno')) {
        elegir(b.getAttribute('data-quitar-uno'), null);
      } else if (b.hasAttribute('data-cerrar-panel')) {
        cerrar(null);
        disparadorDe(caja).focus();
      }
    });
    document.addEventListener('keydown', function (ev) {
      var abierta = ev.key === 'Escape' && cajaAbierta();
      if (!abierta) return;
      cerrar(null);
      disparadorDe(abierta).focus();
    });
    /* Al salir el foco de un panel con el teclado, se cierra */
    document.addEventListener('focusin', function (ev) {
      var caja = ev.target.closest('.filtro-uno');
      if (!caja || !raiz.contains(caja)) cerrar(null);
    });

    leerUrl();
    pintar();
    raiz.hidden = false;
    return { estado: estado, pasa: pasa, ver: ver, quitar: quitar, poner: poner, opcion: opcion, opciones: opciones };
  }

  window.FaroFiltros = { montar: montar };
})();
