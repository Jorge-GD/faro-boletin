/* Faro de Alejandría. Criba: filtrar las decisiones del día por grupo y por palabra.
   Las filas ya vienen en el HTML; aquí solo se ocultan las que no cuadran con el filtro y la búsqueda. */
(function () {
  'use strict';

  var filas = Array.prototype.slice.call(document.querySelectorAll('.tabla-criba tbody tr'));
  var botones = Array.prototype.slice.call(document.querySelectorAll('[data-filtro]'));
  var buscador = document.getElementById('buscar-criba');
  var contador = document.querySelector('[data-contador-filas]');
  var filtro = 'todas';

  function norma(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  function aplicar() {
    var q = norma(buscador ? buscador.value : '').trim();
    var vistas = 0;
    filas.forEach(function (f) {
      var ok = (filtro === 'todas' || f.getAttribute('data-decision') === filtro) && (!q || norma(f.textContent).indexOf(q) !== -1);
      f.hidden = !ok;
      if (ok) vistas += 1;
    });
    botones.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filtro') === filtro ? 'true' : 'false'); });
    if (contador) contador.textContent = vistas === filas.length ? 'Se ven las ' + filas.length + ' filas.' : 'Se ven ' + vistas + ' de ' + filas.length + ' filas.';
  }

  botones.forEach(function (b) { b.addEventListener('click', function () { filtro = b.getAttribute('data-filtro'); aplicar(); }); });
  if (buscador) buscador.addEventListener('input', aplicar);
  aplicar();
})();
