/* «Buenas prácticas»: una tarea cada vez, el paso que toca, las preguntas de sí o no y lo que cambia a la medida del lector.
   Sin este guion todo se lee seguido, con el índice arriba. Al paisaje y a la luz solo se les avisa: por dónde va el lector y qué señalar. */
(() => {
  'use strict';
  const uno = (s, d = document) => d.querySelector(s), todos = (s, d = document) => [...d.querySelectorAll(s)];
  const guia = uno('[data-tareas]');
  if (!guia) return;
  const hojas = todos('.tarea', guia), filas = todos('.tareas-lista a', guia), lado = todos('.tareas-lado a', guia), paso = hojas.map(() => 0);
  let abierta = -1, mirada = 0, altura = 0;   // la tarea abierta (-1, el índice), el renglón que se mira y dónde estaba el índice al abrirla

  /* --- Por dónde va: la costa entera es la lista de tareas, y cada paso avanza un poco --- */
  const pasosDe = (i) => todos('[data-paso]', hojas[i]);
  function punto() {
    if (abierta < 0) return mirada / Math.max(1, hojas.length - 1) * .22;
    return (abierta + .8 * paso[abierta] / (pasosDe(abierta).length + 1)) / (hojas.length - .2);
  }
  function senalado() {
    if (abierta < 0) return filas[mirada];
    return pasosDe(abierta)[Math.max(1, paso[abierta]) - 1] || uno('[data-bien] h3', hojas[abierta]);
  }
  function avisa() {
    const a = senalado();
    todos('.iluminada', guia).forEach((x) => x.classList.remove('iluminada'));
    a.classList.add('iluminada');
    document.dispatchEvent(new CustomEvent('paisaje', { detail: { en: punto(), hoja: abierta < 0 ? uno('.tareas-indice') : hojas[abierta] } }));
    document.dispatchEvent(new CustomEvent('luz', { detail: { a } }));
  }

  /* --- El paso que toca: un toque lo marca; otro, sobre el mismo, lo da por hecho --- */
  function pintaPasos() {
    if (abierta < 0) return;
    const h = hojas[abierta], toca = paso[abierta], pasos = pasosDe(abierta), hechos = toca > pasos.length;
    pasos.forEach((li, i) => {
      li.className = i + 1 === toca ? 'toca' : i + 1 < toca ? 'hecho' : '';
      if (i + 1 === toca) uno('button', li).setAttribute('aria-current', 'step'); else uno('button', li).removeAttribute('aria-current');
    });
    h.classList.toggle('en-marcha', toca > 0);
    uno('[data-bien]', h).classList.toggle('toca', hechos);
  }
  guia.addEventListener('click', (ev) => {
    const li = ev.target.closest('[data-paso]');
    if (!li || String(getSelection())) return;
    const i = +li.dataset.paso;
    paso[abierta] = paso[abierta] === i ? i + 1 : i;
    pintaPasos(); avisa();
  });

  /* --- Una tarea cada vez. El destino puede ser la tarea o algo de dentro, como una práctica --- */
  function abre(id, foco) {
    const destino = id ? document.getElementById(id) : null, antes = abierta;
    const nueva = destino ? hojas.indexOf(destino.closest('.tarea')) : -1;
    if (antes < 0 && nueva >= 0) altura = scrollY;
    if (antes >= 0) mirada = antes;
    abierta = nueva;
    guia.classList.toggle('abierta', nueva >= 0);
    hojas.forEach((h, i) => h.classList.toggle('vista', i === nueva));
    lado.forEach((a, i) => (i === nueva ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    pintaPasos();
    const llega = nueva >= 0 ? enTarea(destino) : enIndice(antes);
    if (foco && llega) llega.focus({ preventScroll: true });
    avisa();
  }
  function enTarea(destino) {
    const h = hojas[abierta], estrecha = innerWidth <= 760;
    if (destino === h) {
      scrollTo({ top: estrecha ? guia.getBoundingClientRect().top + scrollY - 4 : 0, behavior: 'instant' });
      return uno('h2', h);
    }
    for (let d = destino; d !== h; d = d.parentElement) if (d.tagName === 'DETAILS') d.open = true;
    destino.scrollIntoView({ block: 'start', behavior: 'instant' });
    return uno('summary', destino) || destino;
  }
  function enIndice(antes) {
    if (antes < 0) return null;
    scrollTo({ top: altura, behavior: 'instant' });
    return filas[antes];
  }
  guia.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    if (a.hash !== location.hash) history.pushState(null, '', a.hash);
    abre(a.hash.slice(1), true);
  });
  addEventListener('popstate', () => abre(location.hash.slice(1), true));
  filas.forEach((a, i) => ['mouseenter', 'focus'].forEach((que) => a.addEventListener(que, () => {
    if (abierta < 0 && mirada !== i) { mirada = i; avisa(); }
  })));

  /* --- Las preguntas de sí o no: con todas contestadas sale una tarea y por qué --- */
  function preguntas(caja) {
    const salidas = JSON.parse(caja.dataset.respuestas), botones = todos('[data-pregunta]', guia), dicho = {};
    const cuales = [...new Set(botones.map((b) => b.dataset.pregunta))];
    botones.forEach((b) => b.addEventListener('click', () => {
      dicho[b.dataset.pregunta] = b.dataset.valor;
      botones.forEach((x) => { if (x.dataset.pregunta === b.dataset.pregunta) x.setAttribute('aria-pressed', x === b); });
      const salida = salidas[cuales.map((c) => dicho[c] || '').join('')];
      if (!salida) return;
      const [id, titulo, motivo] = salida;
      caja.replaceChildren(motivo + ' ', Object.assign(document.createElement('a'), { href: '#' + id, textContent: titulo }));
      mirada = hojas.findIndex((h) => h.id === id); avisa();
    }));
  }
  if (uno('[data-respuestas]', guia)) preguntas(uno('[data-respuestas]', guia));

  /* --- Contar un caso que falta: el mensaje se abre ya escrito en GitHub, y allí se revisa antes de enviarlo --- */
  document.addEventListener('DOMContentLoaded', () => {
    const enlace = uno('[data-falta]', guia), caja = uno('#caso', guia);
    if (!enlace) return;
    const pon = () => { enlace.href = window.Faro.informe('Falta una guía en «Buenas prácticas»', 'Qué se intenta hacer y dónde se atasca:\n\n' + caja.value.trim(), 'lector,falta-guia'); };
    caja.addEventListener('input', pon); pon();
  });

  /* --- A la medida del lector: la línea de su asistente junto a los pasos, el código antes si programa y las preguntas abiertas si empieza --- */
  function acerca(h, herramienta) {
    todos('.tarea-suya', h).forEach((x) => x.remove());
    const linea = todos('.tarea-en', h).find((x) => herramienta && x.dataset.suyo === herramienta);
    if (!linea) return;
    const suya = linea.cloneNode(true);
    suya.className = 'tarea-suya'; suya.removeAttribute('data-suyo'); suya.removeAttribute('data-puesto');
    uno('.tarea-pista', h).after(suya);
  }
  window.FaroMedida.alCambiar(({ herramienta, programar, menudo }) => {
    hojas.forEach((h) => {
      acerca(h, herramienta);
      const codigo = uno('.tarea-codigo', h);
      if (codigo) uno(programar === true ? '.tarea-porque' : '.tarea-vecinas', h).before(codigo);
    });
    if (menudo === false) uno('.tareas-ayuda details', guia).open = true;
  });

  todos('.tarea h2', guia).forEach((h) => { h.tabIndex = -1; });
  history.scrollRestoration = 'manual';
  abre(location.hash.slice(1), false);
})();
