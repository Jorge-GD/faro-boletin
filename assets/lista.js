/* Faro de Alejandría. La lista de la biblioteca: una sola, por tandas, de lo más nuevo a lo más antiguo.
   El servidor escribe la primera tanda; las demás salen de datos/lista.json. Los menús (tema, herramienta, concepto y estado) son los de
   filtros.js; aquí se añaden la búsqueda y las fechas (?q= &desde= &hasta=). Publica window.FaroLista para el estante y avisa con el
   evento «faro-lista»; si la tabla no llega, el evento sale igual y window.FaroLista no existe. */
(() => {
  'use strict';
  const RAIZ = new URL('../', document.currentScript.src);
  const PROPIOS = ['q', 'desde', 'hasta'];
  const MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  const SEMANA = 'domingo lunes martes miércoles jueves viernes sábado'.split(' ');
  const $ = (s) => document.querySelector(s);
  const raiz = $('#filtros'), lista = $('#lista'), buscador = $('#buscar-biblioteca'), mas = $('.ls-mas'), boton = $('[data-mas]'), rango = $('.ls-rango'), guia = $('[data-guia]');
  if (!raiz || !lista || !buscador) return;

  const TANDA = Number(lista.dataset.paso);
  const direccion = new URLSearchParams(location.search);
  const propios = { q: null, desde: null, hasta: null };
  const oyentes = [];
  let piezas = [], temas = [], vistas = [], aLaVista = TANDA;
  let textos = null, pedido = false, memoria = ['', null];

  const filtros = window.FaroFiltros.montar(raiz, cambio);
  buscador.parentElement.hidden = false;
  if (Object.values(filtros.estado).some(Boolean) || PROPIOS.some((c) => direccion.has(c))) lista.style.visibility = 'hidden'; // que no asome la tanda sin filtrar

  const miles = (n) => n.toLocaleString('es-ES', { useGrouping: 'always' });
  const norma = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fecha = (iso) => new Date(iso + 'T12:00:00Z');
  const esFecha = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(fecha(s)) && fecha(s).toISOString().slice(0, 10) === s;
  function dia(iso, conMes = true) {
    const d = fecha(iso);
    const otroAnio = piezas.length && iso.slice(0, 4) !== piezas[0].fecha.slice(0, 4);
    return d.getUTCDate() + (conMes ? ' de ' + MESES[d.getUTCMonth()] + (otroAnio ? ' de ' + d.getUTCFullYear() : '') : '');
  }
  /* Lo que llega de la dirección se comprueba antes de usarlo; los menús ya comprueban lo suyo en filtros.js */
  function valido(campo, valor) {
    if (!valor) return null;
    if (campo === 'q') return String(valor).slice(0, 200);
    return esFecha(String(valor)) ? String(valor) : null;
  }

  /* ---------- qué piezas pasan ---------- */
  const actual = () => ({ ...filtros.estado, ...propios });
  function halladas(q) {
    const palabras = norma(q).split(/\s+/).filter(Boolean);
    if (!palabras.length) return null;
    const clave = palabras.join(' ') + (textos ? '+' : '');
    if (memoria[0] !== clave) {
      const tiene = (p, w) => p.heno.includes(w) || (textos && (textos[p.id] || '').includes(w));
      memoria = [clave, new Set(piezas.filter((p) => palabras.every((w) => tiene(p, w))).map((p) => p.id))];
    }
    return memoria[1];
  }
  function filtrar(c) {
    const ids = halladas(c.q);
    return piezas.filter((p) => (!c.tema || p.temas.includes(c.tema)) && (!c.herramienta || p.herramientas.includes(c.herramienta)) &&
      (!c.concepto || p.conceptos.includes(c.concepto)) && (!c.estado || p.estado === c.estado) &&
      (!c.desde || p.fecha >= c.desde) && (!c.hasta || p.fecha <= c.hasta) && (!ids || ids.has(p.id)));
  }

  /* ---------- pintar ---------- */
  function nodo(etiqueta, clase, texto) {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto) n.textContent = texto;
    return n;
  }
  /* La misma forma que web_lista.py */
  function renglon(p) {
    const li = nodo('li', p.estado === 'vigente' ? '' : 'ls-vieja'), a = nodo('a', '', p.titulo);
    const pie = nodo('span', 'ls-pie', [p.rotulo, p.fuente, p.min + ' min'].filter(Boolean).join(' · '));
    a.href = 'p/' + p.pagina + '.html';
    if (p.estado !== 'vigente') pie.append(' · ', nodo('b', '', p.estado));
    li.append(a, pie);
    return li;
  }
  /* Añade piezas al final, en su fecha; devuelve el enlace de la primera */
  function anadir(nuevas) {
    let primera = null;
    nuevas.forEach((p) => {
      let seccion = lista.lastElementChild;
      if (!seccion || seccion.dataset.dia !== p.fecha) {
        const titulo = nodo('h2', 'ls-fecha', dia(p.fecha));
        titulo.append(nodo('span', '', SEMANA[fecha(p.fecha).getUTCDay()]));
        seccion = nodo('section', 'ls-dia');
        seccion.dataset.dia = p.fecha;
        seccion.append(titulo, nodo('ul', 'ls-piezas'));
        lista.append(seccion);
      }
      const li = renglon(p);
      seccion.lastElementChild.append(li);
      primera = primera || li.firstChild;
    });
    return primera;
  }
  function pintarPie() {
    const n = Math.min(aLaVista, vistas.length), quedan = vistas.length - n;
    mas.hidden = !vistas.length;
    boton.hidden = !quedan;
    boton.textContent = `Ver ${Math.min(TANDA, quedan)} más`;
    $('[data-cuenta]').textContent = `Se ven ${miles(n)} de ${miles(vistas.length)}`;
  }
  function pintarRango() {
    const { desde: d, hasta: h } = propios;
    rango.hidden = !d && !h;
    if (rango.hidden) return;
    const texto = !h ? 'Desde el ' + dia(d) : !d ? 'Hasta el ' + dia(h) : d === h ? 'El ' + dia(d) : `Del ${dia(d, d.slice(0, 7) !== h.slice(0, 7))} al ${dia(h)}`;
    rango.firstElementChild.textContent = texto;
  }
  function pintarGuia() {
    const id = filtros.estado.concepto;
    guia.hidden = !id;
    if (!id) return;
    const enlace = guia.querySelector('a');
    enlace.href = 'g/' + id + '.html';
    enlace.textContent = filtros.opcion('concepto', id).dataset.nombre;
  }
  function pintar() {
    vistas = filtrar(actual());
    lista.textContent = '';
    anadir(vistas.slice(0, aLaVista));
    lista.style.visibility = '';
    pintarPie();
    pintarRango();
    pintarGuia();
    filtros.ver(miles(vistas.length), miles(piezas.length));
    $('[data-sin-resultados]').hidden = vistas.length > 0;
    $('[data-estado-busqueda]').textContent = propios.q ? `${miles(vistas.length)} ${vistas.length === 1 ? 'pieza coincide' : 'piezas coinciden'}.` : '';
  }
  function guardar() {
    try {
      const u = new URL(location.href);
      u.searchParams.delete('entrada'); // la biblioteca anterior guardaba ahí su pestaña
      PROPIOS.forEach((c) => { if (propios[c]) u.searchParams.set(c, propios[c]); else u.searchParams.delete(c); });
      history.replaceState(null, '', u);
    } catch { /* sin historial, la página funciona igual */ }
  }
  function cambio() {
    if (!piezas.length) return; // la tabla aún no ha llegado: se aplica al llegar
    aLaVista = TANDA;
    guardar();
    pintar();
    oyentes.forEach((fn) => fn());
  }
  /* El texto completo pesa varios megas: solo se pide cuando alguien busca */
  function pedirTextos() {
    if (pedido) return;
    pedido = true;
    fetch(new URL('datos/busqueda.json', RAIZ)).then((r) => r.json()).then((d) => {
      textos = Object.fromEntries(d.piezas.map((p) => [p.id, norma(p.titulo + ' ' + p.texto)]));
      if (propios.q) cambio();
    }).catch(() => { pedido = false; });
  }

  /* ---------- la tabla ---------- */
  function leer(d) {
    const de = (tabla, numeros) => numeros.map((n) => tabla[n]);
    temas = d.temas.map(([id, nombre]) => ({ id, nombre }));
    piezas = d.piezas.map(([id, pagina, titulo, dia_, tema, te, he, co, es, fu, min]) => {
      const suyos = [de(d.temas, te), de(d.herramientas, he), de(d.conceptos, co)];
      const [idsTemas, idsHerramientas, idsConceptos] = suyos.map((filas) => filas.map((f) => f[0]));
      const heno = norma([titulo, d.fuentes[fu], ...suyos.flat().map((f) => f[1])].join(' '));
      return { id, pagina, titulo, fecha: dia_, rotulo: d.temas[tema] ? d.temas[tema][1] : '', temas: idsTemas, herramientas: idsHerramientas, conceptos: idsConceptos, estado: d.estados[es][0], fuente: d.fuentes[fu], min, heno };
    });
  }
  fetch(new URL('datos/lista.json', RAIZ)).then((r) => { if (!r.ok) throw new Error('lista.json: ' + r.status); return r.json(); }).then((d) => {
    leer(d);
    const escrito = buscador.value.trim();                                  // lo tecleado mientras llegaba la tabla manda sobre la dirección
    PROPIOS.forEach((c) => { propios[c] = valido(c, (c === 'q' && escrito) || direccion.get(c)); });
    if (propios.q) { buscador.value = propios.q; pedirTextos(); }
    guardar();
    pintar();
    window.FaroLista = {
      piezas, temas,
      get filtro() { return Object.freeze(actual()); },
      poner: filtros.poner,
      cuantas: (otros) => filtrar({ ...actual(), ...otros }).length,
      alCambiar: (fn) => { oyentes.push(fn); },
    };
    document.dispatchEvent(new Event('faro-lista'));
  }).catch((e) => {
    console.error(e);
    lista.style.visibility = '';
    document.body.classList.add('sin-tabla');                              // nada que reservar: ni buscador ni filtros
    raiz.hidden = true;
    buscador.parentElement.hidden = true;
    const aviso = $('[data-aviso-lista]');
    aviso.textContent = 'No se ha podido cargar la lista completa. Se ven solo las piezas más nuevas.';
    aviso.hidden = false;
    document.dispatchEvent(new Event('faro-lista'));
  });

  buscador.addEventListener('input', () => { propios.q = valido('q', buscador.value); if (propios.q) pedirTextos(); cambio(); });
  boton.addEventListener('click', () => {
    const desde = aLaVista;
    aLaVista += TANDA;
    const primera = anadir(vistas.slice(desde, aLaVista));
    pintarPie();
    if (primera) primera.focus({ preventScroll: true });
  });
  rango.querySelector('button').addEventListener('click', () => {
    propios.desde = propios.hasta = null;
    cambio();
    raiz.querySelector('.filtro-valor').focus();
  });
})();
