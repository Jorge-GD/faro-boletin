/* Faro de Alejandría. Biblioteca: el estante, un dibujo que se puede usar.
   Ocho huecos, uno por tema, siempre del mismo tamaño. Cada rollo vale N piezas y N crece con la biblioteca (1, 2, 5, 10, 20…), así que
   el estante se lee igual con doscientas piezas que con veinte mil. El hueco es el botón de su tema y debajo salen sus conceptos.
   Los datos y los filtros son los de window.FaroLista (lista.js); si no llegan, el estante se retira y la lista sigue. */
(() => {
  'use strict';
  const BASE = document.currentScript.src;
  const raiz = document.getElementById('dibujo-biblioteca');
  const opciones = (grupo) => [...document.querySelectorAll(`#filtros .op[data-op="${grupo}"]:not([data-id=""])`)].map((b) => ({ id: b.dataset.id, nombre: b.dataset.nombre }));
  const temas = opciones('tema');
  if (!raiz) return;
  if (!temas.length) { raiz.remove(); return; }

  /* Un hueco mide 168×180 px de página. El mueble del dibujo es más alto: se le quitan el aire de arriba, un tramo del fondo y parte de la sombra */
  const ANCHO = 168, ALTO = 180, SUELO = 150;
  const PASO = 15.6, LADO = 19.5, FILA = 13.5, FILAS = 7, COLUMNAS = 8;
  const CENTRO = [96, 92, 92, 92, 92, 92, 92, 81];
  const DIBUJOS = {
    dia: { mueble: 'tinta/estanteria-dia.webp', cabos: 'tinta/cabos-dia.webp', luz: 'tinta/cabos-luz-dia.webp' },
    noche: { mueble: 'tinta/estanteria-noche.webp', cabos: 'tinta/cabos-noche.webp', luz: 'tinta/cabos-luz-noche.webp' },
  };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'), movil = matchMedia('(max-width: 760px)');
  const miles = (n) => n.toLocaleString('es-ES', { useGrouping: 'always' });
  const momento = () => (document.documentElement.dataset.tema === 'noche' ? 'noche' : 'dia');
  const lista = () => window.FaroLista;

  function nodo(etiqueta, clase, padre, texto) {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto) n.textContent = texto;
    if (padre) padre.append(n);
    return n;
  }
  const mueble = nodo('ul', 'eb-mueble', raiz), conceptos = nodo('div', 'eb-conceptos', raiz), pie = nodo('p', 'dib-pie', raiz);
  conceptos.setAttribute('role', 'group');
  conceptos.hidden = true;
  const huecos = temas.map((t, n) => {
    const boton = nodo('button', 'eb-hueco', nodo('li', '', mueble)), lienzo = nodo('canvas', '', boton);
    const nombre = nodo('span', 'eb-nombre', boton, t.nombre + ' '), cifra = nodo('span', 'cifra', nombre);
    nodo('span', 'solo-lector', nombre, ' piezas');
    boton.type = 'button';
    boton.setAttribute('aria-pressed', 'false');
    lienzo.setAttribute('aria-hidden', 'true');
    /* Quitar el tema quita también su concepto, que solo se ve debajo de él */
    boton.addEventListener('click', () => lista().poner(lista().filtro.tema === t.id ? { tema: null, concepto: null } : { tema: t.id }));
    return { ...t, n, boton, lienzo, cifra, rollos: [] };
  });

  /* ---------- el dibujo ---------- */
  const imagenes = {}, recortes = {};
  /* Solo se descargan los dibujos del momento que se ve; los otros, al cambiar entre día y noche */
  function dibujos() {
    const cual = momento();
    if (!imagenes[cual]) {
      imagenes[cual] = Object.fromEntries(Object.entries(DIBUJOS[cual]).map(([k, u]) => {
        const i = new Image();
        i.addEventListener('load', todos);
        i.src = new URL(u, BASE);
        return [k, i];
      }));
    }
    return imagenes[cual];
  }
  const cargada = (img) => img.complete && img.naturalWidth > 0;
  /* El mueble recortado: la parte de arriba y la de abajo, fundidas en el fondo del hueco */
  function recorte(img) {
    const cual = momento();
    if (recortes[cual] || !cargada(img)) return recortes[cual];
    const lienzo = (alto) => Object.assign(document.createElement('canvas'), { width: 2688, height: alto });
    const todo = lienzo(ALTO * 2), bajo = lienzo(226), b = bajo.getContext('2d');
    b.drawImage(img, 0, 406, 2688, 226, 0, 0, 2688, 226);
    const fundido = b.createLinearGradient(0, 0, 0, 40);
    fundido.addColorStop(0, 'transparent');
    fundido.addColorStop(1, '#000');
    b.globalCompositeOperation = 'destination-in';
    b.fillStyle = fundido;
    b.fillRect(0, 0, 2688, 226);
    const g = todo.getContext('2d');
    g.drawImage(img, 0, 20, 2688, 206, 0, 0, 2688, 206);
    g.drawImage(bajo, 0, ALTO * 2 - 226);
    return (recortes[cual] = todo);
  }
  function pintar(h) {
    const l = h.lienzo, k = l.clientWidth * Math.min(2, devicePixelRatio || 1) / ANCHO;
    if (!k) return;
    const W = Math.round(ANCHO * k), H = Math.round(ALTO * k), g = l.getContext('2d'), dibujo = dibujos();
    if (l.width !== W || l.height !== H) { l.width = W; l.height = H; }
    g.setTransform(W / ANCHO, 0, 0, H / ALTO, 0, 0);
    g.clearRect(0, 0, ANCHO, ALTO);
    /* En dos filas de cuatro, el último de cada fila lleva el costado derecho del mueble */
    const trozo = !movil.matches ? h.n % 8 : h.n % 4 === 3 ? 7 : h.n % 4, fondo = recorte(dibujo.mueble);
    if (fondo) g.drawImage(fondo, trozo * 336, 0, 336, ALTO * 2, 0, 0, ANCHO, ALTO);
    const pon = (img, o, cuanto) => {
      if (cuanto < .01 || !cargada(img)) return;
      g.globalAlpha = cuanto;
      g.drawImage(img, o.cara * 56, 0, 56, 56, CENTRO[trozo] + o.dx - LADO / 2, o.y - LADO / 2, LADO, LADO);
    };
    h.rollos.forEach((o) => { pon(dibujo.cabos, o, o.ve * (1 - o.luz)); pon(dibujo.luz, o, o.ve * o.luz); });
    g.globalAlpha = 1;
  }
  function todos() { huecos.forEach(pintar); }

  /* ---------- los rollos ---------- */
  /* Los sitios de un hueco, de abajo arriba: filas de 8 y de 7, al tresbolillo */
  const sitios = [];
  for (let fila = 0; fila < FILAS; fila += 1) {
    for (let col = 0; col < COLUMNAS - fila % 2; col += 1) sitios.push({ dx: (col - (COLUMNAS - 1) / 2) * PASO + (fila % 2) * PASO / 2, y: SUELO - LADO / 2 - fila * FILA });
  }
  let valor = 1, marcha = 0;
  function llenar() {
    const { piezas } = lista(), ultima = piezas[0].fecha;
    huecos.forEach((h) => {
      const suyas = piezas.filter((p) => p.temas.includes(h.id));
      h.total = suyas.length;
      h.nuevas = suyas.filter((p) => p.fecha === ultima).length;
    });
    const lleno = Math.max(...huecos.map((h) => h.total));
    for (let d = 1; valor * sitios.length < lleno; d *= 10) valor = [d, 2 * d, 5 * d].find((v) => v * sitios.length >= lleno) || valor;
    huecos.forEach((h) => { h.rollos = sitios.slice(0, Math.ceil(h.total / valor)).map((s, k) => ({ ...s, cara: (k * 7 + h.n * 5) % 12, luz: 0, ve: 1 })); });
  }
  function mirar() {
    const f = lista().filtro, acotado = Object.values(f).some(Boolean);
    huecos.forEach((h) => {
      const pasan = lista().cuantas({ tema: h.id }), suyo = !f.tema || f.tema === h.id;
      let conLuz = 0;
      if (!acotado) conLuz = h.nuevas && Math.max(1, Math.round(h.nuevas / valor));
      else if (suyo) conLuz = Math.ceil(pasan / valor);
      h.rollos.forEach((o, k) => {
        o.aLuz = Number(k < conLuz);
        o.aVe = !acotado || k < conLuz ? 1 : suyo ? .28 : .36;
      });
      h.cifra.textContent = pasan === h.total ? miles(h.total) : `${miles(pasan)} de ${miles(h.total)}`;
      h.boton.setAttribute('aria-pressed', String(f.tema === h.id));
    });
    linea(f);
    pie.textContent = `Cada rollo ${valor === 1 ? 'es una pieza' : `vale por ${miles(valor)} piezas`}. Con luz, ${acotado ? 'lo que pasa los filtros' : 'lo de la última edición'}. Una pieza puede estar en varios temas.`;
    encender();
  }
  /* La luz pasa de un estado a otro en menos de medio segundo; la lista de debajo ya ha cambiado */
  function encender() {
    cancelAnimationFrame(marcha);
    const antes = huecos.map((h) => h.rollos.map((o) => [o.luz, o.ve]));
    let t0 = 0;
    const paso = (t) => {
      t0 = t0 || t;
      const k = quieto.matches ? 1 : Math.min(1, (t - t0) / 450);
      huecos.forEach((h, i) => {
        h.rollos.forEach((o, j) => {
          const [luz, ve] = antes[i][j];
          o.luz = luz + (o.aLuz - luz) * k;
          o.ve = ve + (o.aVe - ve) * k;
        });
        pintar(h);
      });
      if (k < 1) marcha = requestAnimationFrame(paso);
    };
    marcha = requestAnimationFrame(paso);
  }

  /* ---------- los conceptos del tema elegido ---------- */
  /* De más a menos, como una línea de texto. Los botones se reutilizan: el foco no se pierde al pulsar */
  const botones = new Map();
  function boton(c) {
    if (!botones.has(c.id)) {
      const b = nodo('button');
      b.type = 'button';
      b.addEventListener('click', () => lista().poner({ concepto: lista().filtro.concepto === c.id ? null : c.id }));
      botones.set(c.id, b);
    }
    return botones.get(c.id);
  }
  function linea(f) {
    conceptos.hidden = !f.tema;
    if (!f.tema) return;
    const hay = opciones('concepto').map((c) => ({ ...c, n: lista().cuantas({ concepto: c.id }) })).filter((c) => c.n || c.id === f.concepto).sort((a, b) => b.n - a.n);
    const foco = conceptos.contains(document.activeElement) && document.activeElement;
    conceptos.setAttribute('aria-label', 'Conceptos de ' + temas.find((t) => t.id === f.tema).nombre);
    conceptos.textContent = '';
    nodo('span', 'eb-rot', conceptos, hay.length ? 'Conceptos:' : 'Ningún concepto coincide.');
    hay.forEach((c) => {
      const b = boton(c);
      b.textContent = c.nombre + ' ';
      nodo('span', 'cifra', b, miles(c.n));
      b.setAttribute('aria-pressed', String(f.concepto === c.id));
      conceptos.append(' ', b);
    });
    if (foco && foco.isConnected) foco.focus({ preventScroll: true });
  }

  /* Hasta que llega la lista no se enseñan huecos que no responderían; el sitio queda reservado */
  function empezar() {
    if (!lista() || !lista().piezas.length) { raiz.remove(); return; }
    raiz.style.visibility = '';
    llenar();
    mirar();
    lista().alCambiar(mirar);
    new MutationObserver(todos).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
    new ResizeObserver(todos).observe(mueble);
  }
  raiz.style.visibility = 'hidden';
  if (lista()) empezar(); else document.addEventListener('faro-lista', empezar, { once: true });
})();
