/* Faro de Alejandría. Biblioteca: cambiar de entrada, filtrar por tema y herramienta, y buscar.
   Las cinco entradas ya vienen escritas en el HTML (paneles con data-panel); aquí solo se muestra una cada vez y se
   filtran las piezas con los filtros (filtros.js, el mismo de la portada: ?tema=<id>&herramienta=<id>) y con la búsqueda.
   Cada pieza lleva en data-buscar su título, su fuente, su tema, sus guías y sus herramientas; el texto del resumen se
   suma cuando llega datos/busqueda.json. */
(function () {
  'use strict';

  var RAIZ = new URL('../', document.currentScript.src);
  var ENTRADAS = ['tema', 'concepto', 'herramienta', 'fecha', 'estado'];
  var params = new URLSearchParams(window.location.search);
  var pestanas = Array.prototype.slice.call(document.querySelectorAll('.uneros [role="tab"]'));
  var paneles = Array.prototype.slice.call(document.querySelectorAll('[data-panel]'));
  var filas = Array.prototype.slice.call(document.querySelectorAll('.entrada[data-id]'));
  var grupos = Array.prototype.slice.call(document.querySelectorAll('.grupo'));
  var todas = {};
  filas.forEach(function (f) { todas[f.getAttribute('data-id')] = true; });
  var buscador = document.getElementById('buscar-biblioteca');
  var estado = document.querySelector('[data-estado-busqueda]');
  var sinResultados = document.querySelector('[data-sin-resultados]');
  var textos = {};
  var filtros = window.FaroFiltros.montar(document.getElementById('filtros'), function () { pintar(); });
  var entrada = ENTRADAS.indexOf(params.get('entrada')) === -1 ? 'tema' : params.get('entrada');

  function norma(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  function coincide(fila, palabras) {
    var heno = fila.getAttribute('data-buscar') + ' ' + (textos[fila.getAttribute('data-id')] || '');
    return palabras.every(function (p) { return heno.indexOf(p) !== -1; });
  }

  function pintar() {
    var q = norma(buscador ? buscador.value : '').trim();
    var palabras = q ? q.split(/\s+/) : [];
    var unicas = {};
    var filtrando = Boolean(filtros.estado.tema || filtros.estado.herramienta);
    filas.forEach(function (f) {
      var ok = filtros.pasa(f) && coincide(f, palabras);
      f.hidden = !ok;
      if (ok) unicas[f.getAttribute('data-id')] = true;
    });
    grupos.forEach(function (g) {
      var vistas = g.querySelectorAll('.entrada:not([hidden])').length;
      var cifra = g.querySelector('.cifra');
      if (cifra) cifra.textContent = vistas + (vistas === 1 ? ' pieza' : ' piezas');
      g.hidden = vistas === 0 && (Boolean(q) || filtrando);
    });
    paneles.forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== entrada; });
    pestanas.forEach(function (t) {
      var activa = t.getAttribute('data-entrada') === entrada;
      t.setAttribute('aria-selected', activa ? 'true' : 'false');
      t.tabIndex = activa ? 0 : -1;
    });
    var cuantas = Object.keys(unicas).length;
    filtros.ver(cuantas, Object.keys(todas).length);
    if (estado) estado.textContent = q ? cuantas + (cuantas === 1 ? ' pieza coincide.' : ' piezas coinciden.') : '';
    if (sinResultados) sinResultados.hidden = !(q || filtrando) || cuantas > 0;
  }

  function guardarUrl() {
    try {
      var u = new URL(window.location.href);
      u.searchParams.set('entrada', entrada);
      if (buscador && buscador.value) u.searchParams.set('q', buscador.value); else u.searchParams.delete('q');
      window.history.replaceState(null, '', u.toString());
    } catch (_) {}
  }

  pestanas.forEach(function (t, i) {
    t.addEventListener('click', function () { entrada = t.getAttribute('data-entrada'); pintar(); guardarUrl(); });
    t.addEventListener('keydown', function (ev) {
      var d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      ev.preventDefault();
      var siguiente = pestanas[(i + d + pestanas.length) % pestanas.length];
      siguiente.focus();
      siguiente.click();
    });
  });
  if (buscador) {
    if (params.get('q')) buscador.value = params.get('q');
    buscador.addEventListener('input', function () { pintar(); guardarUrl(); });
  }
  pintar();

  fetch(new URL('datos/busqueda.json', RAIZ).href).then(function (r) { return r.json(); }).then(function (datos) {
    datos.piezas.forEach(function (p) { textos[p.id] = norma(p.titulo + ' ' + p.texto); });
    pintar();
  }).catch(function () {});
})();
