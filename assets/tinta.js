/* Lo común a las páginas de tinta: abrir debajo y copiar una orden. Sin este guion las filas de detalle salen escritas y abiertas.
   `.abrir[aria-controls]` enseña la fila `.detalle` de ese id; en cada tabla hay una sola abierta. Si es un enlace, con Ctrl o con el botón central sigue siendo un enlace. */
(function () {
  'use strict';
  const COPIADA_MS = 1800;
  const detalleDe = (llave) => document.getElementById(llave.getAttribute('aria-controls'));

  function poner(llave, abierta) {
    llave.setAttribute('aria-expanded', String(abierta));
    detalleDe(llave).classList.toggle('abierto', abierta);
  }

  function pulsar(llave) {
    const abierta = llave.getAttribute('aria-expanded') !== 'true';
    llave.closest('table').querySelectorAll('.abrir[aria-expanded="true"]').forEach((otra) => poner(otra, false));
    poner(llave, abierta);
  }

  /* `#ancla` abre lo que nombra: la propia fila de detalle o la primera celda de la fila que lleva ese id */
  function abrirLoQueDiceLaDireccion() {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }   // `#%` no nombra nada
    const destino = id && document.getElementById(id);
    if (!destino) return;
    const llave = destino.matches('.detalle') ? document.querySelector('.abrir[aria-controls="' + CSS.escape(id) + '"]') : destino.matches('tr') && destino.querySelector('.abrir');
    if (llave && llave.getAttribute('aria-expanded') !== 'true') pulsar(llave);
    if (llave) destino.scrollIntoView({ block: 'nearest' });
  }

  function copiarAMano(texto) {
    const area = document.createElement('textarea');
    area.value = texto;
    area.setAttribute('readonly', '');
    area.className = 'solo-lector';
    document.body.appendChild(area);
    area.select();
    const copiada = document.execCommand('copy');
    area.remove();
    return copiada ? Promise.resolve() : Promise.reject(new Error('sin portapapeles'));
  }

  function copiar(boton) {
    const texto = boton.closest('.orden-tinta').querySelector('pre').textContent;
    const conPortapapeles = navigator.clipboard ? navigator.clipboard.writeText(texto).catch(() => copiarAMano(texto)) : copiarAMano(texto);
    const decir = (palabra) => { boton.textContent = palabra; };
    conPortapapeles.then(() => decir('Copiada'), () => decir('No se pudo copiar'));
    window.setTimeout(() => decir('Copiar'), COPIADA_MS);
  }

  document.querySelectorAll('.abrir[aria-controls]').forEach((llave) => llave.setAttribute('aria-expanded', 'false'));
  document.addEventListener('click', (ev) => {
    const llave = ev.target.closest('.abrir[aria-controls]');
    if (llave && !(ev.ctrlKey || ev.metaKey || ev.shiftKey)) { ev.preventDefault(); pulsar(llave); }
    const boton = ev.target.closest('[data-copiar]');
    if (boton) copiar(boton);
  });
  window.addEventListener('hashchange', abrirLoQueDiceLaDireccion);
  abrirLoQueDiceLaDireccion();
})();
