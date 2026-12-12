/* Faro de Alejandría. Glosario al pasar el ratón o al pulsar.
   Los términos ya vienen marcados en el HTML (botones .glosario-termino con su data-termino);
   aquí solo se muestra la ficha de cada uno, con los datos de datos/glosario.json. */
(function () {
  'use strict';

  var ORIGEN = document.currentScript.src;
  var MAPA = {};

  /* Ficha flotante: se abre al pasar el ratón (si hay ratón) o al pulsar */
  var ficha = null;
  var activo = null;
  var porRaton = false;

  function crearFicha() {
    ficha = document.createElement('div');
    ficha.className = 'glosario-ficha';
    ficha.setAttribute('role', 'dialog');
    ficha.setAttribute('aria-modal', 'false');
    ficha.hidden = true;
    document.body.appendChild(ficha);
  }

  function colocar(boton) {
    var r = boton.getBoundingClientRect();
    if (window.innerWidth < 640) {
      ficha.style.left = '';
      ficha.style.top = '';
      ficha.classList.add('es-hoja');
      return;
    }
    ficha.classList.remove('es-hoja');
    var ancho = Math.min(380, window.innerWidth - 32);
    var x = Math.max(16, Math.min(r.left, window.innerWidth - ancho - 16));
    var y = r.bottom + 10;
    ficha.style.left = (x + window.scrollX) + 'px';
    ficha.style.top = (y + window.scrollY) + 'px';
  }

  function abrir(boton, raton) {
    var t = MAPA[boton.getAttribute('data-termino')];
    if (!t) return;
    if (!ficha) crearFicha();
    if (activo && activo !== boton) activo.setAttribute('aria-expanded', 'false');
    activo = boton;
    porRaton = raton;
    boton.setAttribute('aria-expanded', 'true');
    ficha.innerHTML = '';
    var h = document.createElement('p');
    h.className = 'glosario-nombre';
    h.id = 'glosario-nombre';
    h.textContent = t.term;
    var s = document.createElement('p');
    s.className = 'glosario-sub';
    s.textContent = t.subtitle;
    var d = document.createElement('p');
    d.textContent = t.explanation;
    var e = document.createElement('p');
    e.className = 'glosario-ejemplo';
    e.textContent = t.example;
    var c = document.createElement('button');
    c.type = 'button';
    c.className = 'glosario-cerrar';
    c.textContent = 'Cerrar';
    c.addEventListener('click', function () { cerrar(true); });
    ficha.setAttribute('aria-labelledby', 'glosario-nombre');
    [h, s, d, e, c].forEach(function (n) { ficha.appendChild(n); });
    ficha.hidden = false;
    colocar(boton);
    if (!raton) c.focus({ preventScroll: true });
  }

  function cerrar(devolverFoco) {
    if (!ficha || ficha.hidden) return;
    ficha.hidden = true;
    if (activo) {
      activo.setAttribute('aria-expanded', 'false');
      if (devolverFoco) activo.focus();
    }
    activo = null;
  }

  var hayRaton = window.matchMedia('(hover: hover) and (pointer: fine)');

  document.addEventListener('pointerover', function (ev) {
    if (!hayRaton.matches || ev.pointerType !== 'mouse') return;
    var b = ev.target.closest && ev.target.closest('.glosario-termino');
    if (b && b !== activo) abrir(b, true);
  });
  document.addEventListener('pointerout', function (ev) {
    if (!porRaton || !activo) return;
    var hacia = ev.relatedTarget;
    if (hacia && (activo.contains(hacia) || (ficha && ficha.contains(hacia)))) return;
    if (ev.target.closest && (ev.target.closest('.glosario-termino') === activo || (ficha && ficha.contains(ev.target)))) cerrar(false);
  });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.glosario-termino');
    if (b) {
      ev.preventDefault();
      if (activo === b && !porRaton) cerrar(false); else abrir(b, false);
      return;
    }
    if (ficha && !ficha.hidden && !ficha.contains(ev.target)) cerrar(false);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && ficha && !ficha.hidden) cerrar(true);
  });

  function arrancar() {
    if (!document.querySelector('.glosario-termino')) return;
    fetch(new URL('../datos/glosario.json', ORIGEN).href).then(function (r) { return r.json(); }).then(function (datos) {
      datos.terminos.forEach(function (t) { MAPA[t.slug] = t; });
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
