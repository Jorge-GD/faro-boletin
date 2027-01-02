/* Los temas, debajo de la orilla: al que se está leyendo se le enciende la luz de su rótulo. */
(() => {
  'use strict';
  const plana = document.getElementById('plana'); if (!plana) return;
  let bandas = [], vivo = 0;
  const medir = () => { bandas = [...plana.querySelectorAll('.banda')]; mover(); };
  function poner() {
    vivo = 0; const linea = innerHeight * 0.45; let aqui = null;
    for (const b of bandas) { const q = b.getBoundingClientRect(); if (q.top <= linea) aqui = q.bottom > 0 ? b : null; }
    bandas.forEach((b) => b.classList.toggle('aqui', b === aqui));
  }
  const mover = () => { if (!vivo) vivo = requestAnimationFrame(poner); };
  addEventListener('scroll', mover, { passive: true }); addEventListener('resize', mover); new MutationObserver(medir).observe(plana, { childList: true, subtree: true }); medir();
})();
