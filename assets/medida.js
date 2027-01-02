/* «La web a la medida»: tres respuestas y unos temas que ordenan las guías y las noticias, sin esconder nada.
   El formulario es uno y se abre donde se ha pulsado: en el pie de la página o bajo los filtros de Hoy.
   Lo que otros scripts necesitan lo da window.FaroMedida: valor() y alCambiar(f). El permiso y el almacén son los de faro.js. */
(function () {
  'use strict';
  var VACIA = { herramienta: '', programar: null, menudo: null, temas: [] };
  var estado = VACIA, avisos = [];
  window.FaroMedida = { valor: function () { return estado; }, alCambiar: function (f) { avisos.push(f); } };

  /* Lo guardado puede venir de otra versión o estar tocado a mano: solo pasa lo que tiene la forma esperada. */
  function limpia(v) {
    v = v && typeof v === 'object' ? v : {};
    return {
      herramienta: typeof v.herramienta === 'string' ? v.herramienta : '',
      programar: typeof v.programar === 'boolean' ? v.programar : null,
      menudo: typeof v.menudo === 'boolean' ? v.menudo : null,
      temas: Array.isArray(v.temas) ? v.temas.filter(function (t) { return typeof t === 'string'; }) : []
    };
  }

  document.addEventListener('DOMContentLoaded', function () {
    var Faro = window.Faro, panel = document.getElementById('medida');
    if (!Faro || !panel) return;
    var casa = panel.parentNode, abridor = null, otra = panel.querySelector('[data-medida-otra]');

    /* Quien ya había elegido temas o herramientas en la versión anterior no tiene que repetirlo. */
    function deAntes() {
      return { herramienta: Faro.leerLista(Faro.claves.misHerramientas)[0], temas: Faro.leerLista(Faro.claves.misTemas) };
    }
    function carga() {
      var guardado = null;
      try { guardado = JSON.parse(Faro.leer(Faro.claves.medida)); } catch (_) { /* roto: como si no hubiera */ }
      return limpia(guardado || deAntes());
    }

    function marca() {
      Array.prototype.forEach.call(panel.elements, function (c) {
        if (c.type === 'radio') c.checked = c.name === 'herramienta' ? c.value === estado.herramienta : estado[c.name] === (c.value === 'si');
        if (c.name === 'temas') c.checked = estado.temas.indexOf(c.value) !== -1;
      });
      ajustaOtra();
    }
    function lee() {
      function uno(nombre) { var c = panel.querySelector('[name="' + nombre + '"]:checked'); return c ? c.value : ''; }
      function siNo(nombre) { return { si: true, no: false }[uno(nombre)]; }
      return limpia({
        herramienta: uno('herramienta'), programar: siNo('programar'), menudo: siNo('menudo'),
        temas: Array.prototype.map.call(panel.querySelectorAll('[name="temas"]:checked'), function (c) { return c.value; })
      });
    }
    function ajustaOtra() {
      if (otra) otra.hidden = !panel.querySelector('[name="herramienta"][value="otra"]').checked;
    }

    /* Lo del lector, primero; lo demás sigue detrás en su orden. */
    function ordena() {
      document.querySelectorAll('[data-ordena]').forEach(function (caja) {
        var que = caja.getAttribute('data-ordena'), mios = que === 'temas' ? estado.temas : [estado.herramienta];
        var hijos = Array.prototype.filter.call(caja.children, function (h) { return h.hasAttribute('data-suyo'); });
        hijos.forEach(function (h, i) { if (!h.hasAttribute('data-puesto')) h.setAttribute('data-puesto', i); });
        hijos.sort(function (a, b) {
          var ma = mios.indexOf(a.getAttribute('data-suyo')) !== -1, mb = mios.indexOf(b.getAttribute('data-suyo')) !== -1;
          return ma !== mb ? (ma ? -1 : 1) : a.getAttribute('data-puesto') - b.getAttribute('data-puesto');
        }).forEach(function (h) { caja.appendChild(h); });
      });
    }
    function pon(nuevo) {
      estado = nuevo;
      ordena();
      avisos.forEach(function (f) { f(estado); });
    }

    function sitioDe(boton) {
      var cerca = boton.closest('[data-medida-ambito]');
      return cerca ? cerca.querySelector('[data-medida-sitio]') : casa;
    }
    function abre(boton) {
      if (!panel.hidden && abridor === boton) { cierra(); return; }
      cierra();
      abridor = boton;
      sitioDe(boton).appendChild(panel);
      marca();
      panel.hidden = false;
      boton.setAttribute('aria-expanded', 'true');
      (panel.querySelector('input:checked') || panel.querySelector('input')).focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'nearest' });
    }
    function cierra() {
      if (panel.hidden) return;
      panel.hidden = true;
      if (!abridor) return;
      abridor.setAttribute('aria-expanded', 'false');
      /* al guardar, la franja se retira con su botón: el foco pasa al del pie */
      (abridor.offsetParent ? abridor : document.querySelector('.colofon [data-medida]')).focus({ preventScroll: true });
      abridor = null;
    }

    document.addEventListener('click', function (ev) {
      var boton = ev.target.closest('[data-medida]');
      if (boton) abre(boton);
      else if (ev.target.closest('[data-medida-cerrar]')) cierra();
      else if (ev.target.closest('[data-medida-borrar]')) {
        Faro.quitar(Faro.claves.medida); Faro.quitar(Faro.claves.misTemas); Faro.quitar(Faro.claves.misHerramientas);
        pon(VACIA); cierra(); Faro.anunciar('Respuestas quitadas. La web vuelve a su orden de siempre.');
      }
    });
    panel.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') cierra(); });
    panel.addEventListener('change', ajustaOtra);
    panel.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nuevo = lee();
      Faro.darPermiso();   // el botón dice «Guardar en este navegador»: pulsarlo es dar el permiso
      Faro.escribir(Faro.claves.medida, JSON.stringify(nuevo));
      Faro.quitar(Faro.claves.misTemas); Faro.quitar(Faro.claves.misHerramientas);
      pon(nuevo); cierra(); Faro.anunciarGuardado('Guardado. Lo elegido sale primero.');
    });
    /* «Borrar todo lo guardado», en Privacidad, también se lleva las respuestas. */
    Faro.alCambiar(function () { if (!Faro.permitido() && estado !== VACIA) pon(VACIA); });

    if (otra) {
      otra.querySelector('[data-contar-otra]').href = Faro.informe(
        'Otro asistente en «La web a la medida»', 'Asistente que se usa:\n\nPara qué se usa:\n\n(Este mensaje es público: mejor sin nombres, sin claves y sin datos del trabajo.)', 'lector,asistente');
    }
    pon(Faro.permitido() ? carga() : VACIA);
  });
})();
