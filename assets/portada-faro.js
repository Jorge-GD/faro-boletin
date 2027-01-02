/* Portada con el faro largo, en tinta. La torre es dibujo puro (HTML y CSS); aquí solo van la luz, el mar y los barcos.
   Nada cambia de texto sin un clic. La luz cruza la flota una sola vez al abrir y se para en el barco de la noticia que abre;
   al elegir un tema va a su barco y vuelve a pararse. Detrás del texto, en reposo, no se mueve nada. */
(() => {
  'use strict';
  const raiz = document.querySelector('[data-pf]'); if (!raiz) return;
  const DIBUJOS = ["tinta/mar-1.webp?v=f4b8f29ad8", "tinta/mar-2.webp?v=ce1bd5674c", "tinta/mar-3.webp?v=4ef3edc344", "tinta/barcos.webp?v=3cf77a8276"].map((d) => new URL(d, document.currentScript.src).href);
  const CLIC = 220, LLEGA = 0.13, PASADA = 3;                           // ms del cambio de texto, segundos de inercia de la luz y segundos de la pasada al abrir
  const MASTIL = [[-0.10, 0.92], [-0.04, 0.94], [-0.067, 0.99]];             // lo alto del palo de cada tipo de barco, en anchos de barco
  const LINTERNA = 86 / 220, LINTERNA_MOVIL = [350 / 680, 86 / 774];   // dónde está el fuego dentro de cada dibujo
  const uno = (s) => raiz.querySelector(s), todos = (s) => [...raiz.querySelectorAll(s)];
  const corona = document.querySelector('.pf-a'), movilito = uno('.pf-movil'), roca = uno('.pf-d'), mar = uno('.pf-mar'), haz = uno('.pf-haz'), flota = uno('.pf-barcos'), parar = uno('[data-parar]'), todas = uno('[data-todas]'), plana = document.getElementById('plana'), abre = raiz.dataset.abre;
  const listas = new Map(todos('[data-lista]').map((l) => [l.dataset.lista, l])), botones = todos('[data-ver]');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'), fijo = () => parado || quieto.matches;
  const tope = (v, a, b) => Math.max(a, Math.min(b, v)), mezcla = (a, b, t) => a + (b - a) * t, suave = (v) => { const q = tope(v, 0, 1); return q * q * (3 - 2 * q); };
  const rgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  let actual = 'lo-mejor', parado = false, visible = true, pasada = 0, T = 0;                // pasada: de 0 a 1 mientras la luz recorre la flota
  const G = { lx: 0, ly: 0, W: 0, H: 0, alto: 0 }, c = mar.getContext('2d'), h = haz.getContext('2d'), k2 = flota.getContext('2d');
  const luz = { x: 0, y: 0, vx: 0, vy: 0, r: 60, lista: false };
  let barcos = [], P = {}, hojas = null, senalado = null;

  /* ---------- Dibujos: vienen como tinta sin color y se tiñen con los colores de la página ---------- */
  const pide = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = n; });
  const lienzo = (w, a) => { const l = document.createElement('canvas'); l.width = Math.max(1, Math.round(w)); l.height = Math.max(1, Math.round(a)); return l; };
  function tenir(img, color) { const l = lienzo(img.naturalWidth, img.naturalHeight), x = l.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = rgb(color, 1); x.fillRect(0, 0, l.width, l.height); return l; }
  let crudas = null;
  function tintas() {
    const e = getComputedStyle(raiz), v = (n) => { const t = e.getPropertyValue(n).trim().replace('#', ''); return [0, 2, 4].map((i) => parseInt(t.slice(i, i + 2), 16)); };
    const noche = document.documentElement.dataset.tema === 'noche';
    P = { noche, papel: v('--papel'), tinta: v('--tinta'), acento: v('--acento'), luz: noche ? [255, 232, 168] : [255, 236, 178] };
    if (!crudas) return;
    const [m1, m2, m3, b] = crudas, agua = noche ? [150, 164, 158] : P.tinta;
    hojas = { mar: [m1, m2, m3].map((m) => tenir(m, agua)), claro: [m1, m2, m3].map((m) => tenir(m, noche ? P.luz : P.tinta)),
      trazo: tenir(b, noche ? [10, 15, 15] : P.tinta), vela: tenir(b, noche ? [70, 82, 78] : P.tinta), verde: tenir(b, noche ? [96, 150, 118] : P.acento), fondo: tenir(b, noche ? [150, 160, 150] : [244, 242, 233]), brillo: tenir(b, noche ? [255, 240, 200] : [255, 255, 250]) };
  }

  /* ---------- Medidas: todas las listas ocupan lo mismo y cada barco tiene su sitio ---------- */
  function medir() {
    raiz.style.removeProperty('--alto-grande'); raiz.style.removeProperty('--alto-fila');
    let grande = 0, fila = 0;
    for (const l of listas.values()) {
      const tapada = l.hidden; l.hidden = false;
      for (const x of l.children) { const a = x.getBoundingClientRect().height; if (x.classList.contains('pf-grande')) grande = Math.max(grande, a); else fila = Math.max(fila, a); }
      l.hidden = tapada;
    }
    raiz.style.setProperty('--alto-grande', Math.ceil(grande) + 'px'); if (innerWidth > 760) raiz.style.setProperty('--alto-fila', Math.ceil(fila) + 'px');
    raiz.style.setProperty('--bajo', uno('.pf-bajo').offsetHeight + parseFloat(getComputedStyle(uno('.pf-bajo')).marginTop) + 'px'); raiz.style.setProperty('--sube', Math.round(raiz.getBoundingClientRect().top + scrollY) + 'px');
    const dpr = Math.min(2, devicePixelRatio || 1), techo = G.techo; G.W = mar.offsetWidth; G.H = mar.offsetHeight; G.alto = haz.offsetHeight;
    mar.width = G.W * dpr; mar.height = G.H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); flota.width = mar.width; flota.height = mar.height; k2.setTransform(dpr, 0, 0, dpr, 0, 0); haz.width = Math.ceil(G.W / 2); haz.height = Math.ceil(G.alto / 2); h.setTransform(0.5, 0, 0, 0.5, 0, 0);
    const r = haz.getBoundingClientRect(), movil = innerWidth <= 760, m = (movil ? movilito : corona).getBoundingClientRect(), q = movil ? LINTERNA_MOVIL : [0.5, LINTERNA];
    G.lx = m.left - r.left + m.width * q[0]; G.ly = m.top - r.top + m.height * q[1]; G.e = movil ? m.width / 680 : m.width / 160; G.techo = G.alto - G.H; G.ox = raiz.getBoundingClientRect().left - r.left; G.ancho = raiz.offsetWidth;
    G.orilla = movil ? G.ox : roca.getBoundingClientRect().left - r.left + 628 * G.e; G.hz = movil ? 0 : Math.round(G.H * 0.30);   // donde acaba la roca empiezan los barcos; hz: el horizonte, para que los nombres queden en el cielo
    colocar(); if (luz.lista) luz.y += G.techo - techo; if (!luz.lista || fijo()) { const f = foco(); luz.x = f.x; luz.y = f.y; luz.r = f.r; luz.lista = true; encender(1); }
    tintas(); pintar(); medida = firma();
  }
  /* Dónde está el faro respecto a la luz. Si no es donde se midió (cambian las letras, el aviso o los filtros), se mide otra vez. */
  let medida = '';
  function firma() { const r = haz.getBoundingClientRect(), m = (innerWidth <= 760 ? movilito : corona).getBoundingClientRect(); return [raiz.offsetWidth, raiz.offsetHeight, haz.offsetHeight, Math.round(m.left - r.left), Math.round(m.top - r.top), Math.round(raiz.getBoundingClientRect().top + scrollY)].join(); }
  const repasar = () => { if (medida && raiz.offsetWidth && firma() !== medida) medir(); };

  /* Dos filas: delante los temas con más piezas, detrás los de menos. La superficie del barco va con el número de piezas.
     El nombre sale de lo alto del palo hacia la derecha. Se busca el tamaño mayor en que ningún nombre pisa otro nombre ni otro barco. */
  const ALTO = 20;                                                          // lo que ocupa un nombre
  function colocar() {
    const movil = innerWidth <= 760, antes = new Map(barcos.map((b) => [b.tema, b])), todosB = todos('[data-barco]').map((el) => { el.classList.add('listo'); const n = +el.dataset.n; return { el, tema: el.dataset.barco, n, rot: el.firstChild.offsetWidth, tipo: n >= 8 ? 2 : n >= 3 ? 1 : 0 }; });
    const orden = [...todosB].sort((a, b) => b.n - a.n), delante = new Set(orden.slice(0, Math.ceil(orden.length / 2))), filas = [todosB.filter((b) => !delante.has(b)), todosB.filter((b) => delante.has(b))];
    filas.forEach((f, i) => f.forEach((b, j) => { b.fila = i; b.j = j; b.fase = j * 1.9 + i; }));
    const serie = []; for (let j = 0; j < Math.max(filas[0].length, filas[1].length); j++) { if (filas[0][j]) serie.push(filas[0][j]); if (filas[1][j]) serie.push(filas[1][j]); }
    const desde = movil ? G.ox : G.orilla, hasta = G.ox + G.ancho, tope1 = movil ? 0.74 : 1.18, cielo = movil ? 80 : 0;   // cielo: por encima no va ningún nombre; en el móvil ahí están las rocas
    const probar = (k, salto) => {                                          // las x mínimas para un tamaño y un escalón entre vecinos; devuelve lo que ocupan
      for (const b of serie) { b.w = 31 * Math.sqrt(b.n) * k; b.palo = MASTIL[b.tipo][0] * b.w; b.alto = MASTIL[b.tipo][1] * b.w; }
      const fondo = Math.max(...filas[0].map((b) => b.alto)) + ALTO + 3;
      for (const b of serie) { b.y = b.fila ? G.H - 13 - (b.j % 2 ? 0 : salto) : Math.max(cielo + fondo + salto, G.hz + 34) - (b.j % 2 ? 0 : salto);
        b.cajas = [[-b.w * 0.5, b.y - b.alto, b.w * 0.5, b.y + 5], [b.palo, b.y - b.alto - ALTO, b.palo + b.rot + 3, b.y - b.alto + 3]]; }
      let fin = 0; serie.forEach((b, i) => { b.x = Math.max(b.w * 0.5, ...serie.slice(0, i).map((a) => a.x + separa(a, b))); fin = Math.max(fin, b.x + b.cajas[1][2], b.x + b.w * 0.5); });
      return serie.some((b) => b.y - b.alto - ALTO < cielo) ? Infinity : fin;
    };
    const separa = (a, b) => { let d = (a.w + b.w) * 0.3; for (const p of a.cajas) for (const q of b.cajas) if (p[1] < q[3] && q[1] < p[3]) d = Math.max(d, p[2] - q[0] + 7); return d; };
    let k = tope1, salto = 0, ocupa = Infinity;
    buscar: for (k = tope1; k > 0.4; k -= 0.03) for (salto of [6, 0, 12, 18, 24]) { ocupa = probar(k, salto); if (ocupa <= hasta - desde) break buscar; }
    const aire = Math.max(0, hasta - desde - ocupa) / serie.length;
    serie.forEach((b, i) => { const v = antes.get(b.tema), e = b.el.style; b.luz = v ? v.luz : 0; b.verde = v ? v.verde : 0; b.x += desde + aire * (i + 0.5);
      e.setProperty('--x', b.x - b.w / 2 - 4 + 'px'); e.setProperty('--w', b.w + 8 + 'px'); e.setProperty('--y', b.y - b.alto + 'px'); e.setProperty('--h', b.alto + 8 + 'px'); e.setProperty('--nx', b.w / 2 + 4 + b.palo + 'px'); });
    barcos = serie.sort((a, b) => a.y - b.y); raiz.dataset.flota = `${k.toFixed(2)}/${salto}/${Math.round(aire)}`;
  }

  /* ---------- Dónde va la luz ---------- */
  const sobre = (b) => ({ x: b.x, y: G.techo + b.y - 3, r: b.w * 0.62 + 34 });
  function foco() {
    const suyo = barcos.find((x) => x.tema === (actual === 'lo-mejor' ? abre : actual)) || barcos[0]; if (!suyo) return { x: G.ox + G.ancho * 0.3, y: G.alto - 60, r: 80 };
    const f = sobre(suyo); if (pasada >= 1 || fijo()) return f;
    const xs = barcos.map((x) => x.x), a = Math.min(...xs), z = Math.max(...xs), de = Math.abs(f.x - a) >= Math.abs(z - f.x) ? a : z, q = suave(pasada);   // sale del lado más lejano y se para en su barco: no va y vuelve
    return { x: mezcla(de, f.x, q), y: mezcla(G.alto - G.H * 0.30, f.y, q), r: mezcla(84, f.r, q) };
  }
  function mover(dt) {                                                      // muelle con freno justo: llega sin pasarse
    const f = foco(), w = 1 / (pasada < 1 ? 0.22 : LLEGA), paso = (v, m, d) => { const e = Math.exp(-w * dt), a = v - m, b = (d + w * a) * dt; return [m + (a + b) * e, (d - w * b) * e]; };
    [luz.x, luz.vx] = paso(luz.x, f.x, luz.vx); [luz.y, luz.vy] = paso(luz.y, f.y, luz.vy); luz.r += (f.r - luz.r) * Math.min(1, dt * 7);
    luz.anda = pasada < 1 || Math.hypot(f.x - luz.x, f.y - luz.y) + Math.abs(f.r - luz.r) > 0.3; if (!luz.anda) { Object.assign(luz, f, { vx: 0, vy: 0 }); }
  }

  /* ---------- Pintura ---------- */
  function franjas(x, cuales, ox, oy) {
    const alturas = [120, 190, 230], sitios = [0, 0.15, 0.40], e = tope(G.W / 1500, 0.55, 0.8);
    const tira = (l, X, Y, a) => { const t = l.trama || (l.trama = x.createPattern(l, 'repeat-x')); t.setTransform(new DOMMatrix([e, 0, 0, a / l.height, X, Y])); x.fillStyle = t; x.fillRect(ox, Y, G.W, a); };   // como trama y no a trozos: así no se ve la junta
    cuales.forEach((l, i) => {
      const w = l.width * e, a = alturas[i] * e * (i ? 1.12 : 1), vaiven = Math.sin(T * (0.32 + i * 0.09) + i * 2) * (3 + i * 5) + T * (1.2 + i * 1.6), y = G.hz + (G.H - G.hz) * sitios[i] + Math.sin(T * (0.5 + i * 0.13) + i) * (0.6 + i * 1.1);
      tira(l, ox - ((vaiven + i * 311) % w), oy + y, a);
      if (i === 2 && y + a < G.H + 10) tira(l, ox - ((vaiven * 0.8 + 900) % w), oy + y + a * 0.62, a);
    });
  }
  /* El nombre ondea en lo alto del palo: una pincelada que nace en el mástil, se afina y pasa por debajo de las letras */
  function gallardete(b) {
    const giro = Math.sin(T * 0.62 + b.fase * 1.3) * 0.022, x0 = b.x + b.palo + Math.sin(giro) * b.alto, y0 = b.y - b.alto + Math.sin(T * 0.9 + b.fase) * 1.5, x1 = b.x + b.palo + b.rot + 3, y1 = b.y - b.alto - 1, suyo = b.tema === actual, g = suyo ? 4.4 : b === senalado ? 3.6 : 2.4, m = (x0 + x1) / 2;
    k2.fillStyle = rgb(suyo ? P.acento : P.tinta, suyo || b === senalado ? 1 : P.noche ? 0.6 : 0.78); k2.beginPath(); k2.moveTo(x0, y0 - g * 0.55); k2.bezierCurveTo(m - 8, y1 - g * 0.2, m, y1 + 0.4 - g * 0.3, x1, y1 - 0.3); k2.bezierCurveTo(m, y1 + 0.8 + g * 0.35, m - 8, y1 + 1 + g * 0.6, x0, y0 + g * 0.6); k2.closePath(); k2.fill();
  }
  function barco(b) {
    const L = b.luz, e = b.w / 300, y = b.y + Math.sin(T * 0.9 + b.fase) * 1.5, capa = (l, k, a) => { if (a > 0.01) { k2.globalAlpha = a; k2.drawImage(l, k * 340, b.tipo * 360, 340, 360, -170 * e, -322 * e, 340 * e, 360 * e); } };
    k2.save(); k2.translate(b.x, y); k2.rotate(Math.sin(T * 0.62 + b.fase * 1.3) * 0.022);
    capa(hojas.fondo, 2, 1); capa(hojas.brillo, 2, L * 0.9); capa(hojas.vela, 1, (P.noche ? 0.75 : 0.42) * (1 - L * 0.85)); capa(hojas.verde, 1, b.verde); if (b.verde > 0.01) capa(hojas.verde, 1, b.verde * 0.8);
    capa(hojas.trazo, 0, b === senalado || L > 0.3 ? 1 : 0.88); k2.restore(); k2.globalAlpha = 1;
  }
  /* Una estela sin barco, en el hueco más ancho de la fila de delante. No es un tema ni lleva dato: es lo raro de esta página. */
  function estela(x) {
    const f = barcos.filter((b) => b.fila).sort((a, b) => a.x - b.x), huecos = f.slice(1).map((b, i) => ({ x: f[i].x + f[i].w / 2, an: b.x - b.w / 2 - f[i].x - f[i].w / 2, y: Math.min(b.y, f[i].y) - Math.max(20, Math.min(b.alto, f[i].alto) * 0.5) })).sort((a, b) => b.an - a.an), h0 = huecos[0];
    if (!h0 || h0.an < 60) return;
    const L = Math.min(150, h0.an * 0.72), y = h0.y + Math.sin(T * 0.9) * 1.2; x.save(); x.translate(h0.x + (h0.an + L) / 2, y); x.fillStyle = rgb(P.noche ? [150, 164, 158] : P.tinta, P.noche ? 0.6 : 0.5);
    for (const [l, abre] of [[L, 0.1], [L * 0.62, 0.045]]) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-l * 0.4, s * L * abre * 0.75, -l, s * L * abre); x.quadraticCurveTo(-l * 0.45, s * (L * abre * 0.75 + 3.4), 0, 0); x.fill(); }
    x.restore();
  }
  const charco = lienzo(2, 2), cx = charco.getContext('2d');
  function pintar(conHaz = true) {                                        // con la luz parada solo se repinta el mar: el haz pasa por detrás del texto y ahí no se toca nada
    if (!hojas || !G.W) return;
    c.clearRect(0, 0, G.W, G.H); c.globalAlpha = P.noche ? 0.5 : 0.86; franjas(c, hojas.mar, 0, 0); c.globalAlpha = 1; estela(c);
    // la mancha de luz: papel limpio con las olas mas marcadas; de noche, olas doradas
    const lx = luz.x, ly = luz.y - G.techo - 5, rx = luz.r * 1.25, ry = luz.r * 0.40, d = c.createRadialGradient(0, 0, 0, 0, 0, 1), an = Math.atan2(luz.y - G.ly, luz.x - G.lx), gira = Math.cos(an) * 0.10;
    (P.noche ? [[0, 0.17], [0.5, 0.1], [1, 0]] : [[0, 0.62], [0.5, 0.46], [1, 0]]).forEach(([q, a]) => d.addColorStop(q, rgb(P.luz, a)));
    c.save(); c.translate(lx, ly); c.rotate(-gira); c.scale(rx, ry); c.fillStyle = d; c.beginPath(); c.arc(0, 0, 1, 0, 6.3); c.fill(); c.restore();
    const cw = Math.ceil(rx * 2.2), ca = Math.ceil(ry * 2.4); if (charco.width !== cw || charco.height !== ca) { charco.width = cw; charco.height = ca; } cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, cw, ca); franjas(cx, hojas.claro, cw / 2 - lx, ca / 2 - ly);
    cx.globalCompositeOperation = 'destination-in'; cx.save(); cx.translate(cw / 2, ca / 2); cx.scale(rx, ry); const g = cx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(0.6, '#000'); g.addColorStop(1, 'transparent'); cx.fillStyle = g; cx.fillRect(-2, -2, 4, 4); cx.restore();
    c.globalAlpha = P.noche ? 0.46 : 0.42; c.drawImage(charco, lx - cw / 2, ly - ca / 2); c.globalAlpha = 1;
    orilla(c); if (conHaz) pintarHaz(an); k2.clearRect(0, 0, G.W, G.H); barcos.forEach((b) => { barco(b); gallardete(b); });
  }
  function orilla(x) { const g = x.createLinearGradient(0, G.H - 46, 0, G.H); g.addColorStop(0, 'transparent'); g.addColorStop(1, '#000'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, G.H - 46, G.W, 46); x.globalCompositeOperation = 'source-over'; }
  /* El haz: un abanico desde la linterna hasta la mancha, con vetas de pincel. Nace fuerte y se va apagando: por detrás del texto pasa casi transparente. */
  const VETAS = Array.from({ length: 23 }, (_, i) => 0.72 + 0.28 * Math.abs(Math.sin(i * 2.7) * Math.cos(i * 1.3 + 1)));
  const aparte = lienzo(2, 2), a2 = aparte.getContext('2d');
  function pintarHaz(an) {
    const dist = Math.hypot(luz.x - G.lx, luz.y - G.ly), semi = Math.atan(luz.r * 1.02 / dist) * mezcla(1, 0.62, Math.abs(Math.cos(an)) ** 2), v = semi / (2 * Math.PI), llega = (G.techo + G.hz - G.ly) / Math.max(0.2, Math.sin(an)) / dist;
    if (aparte.width !== haz.width || aparte.height !== haz.height) { aparte.width = haz.width; aparte.height = haz.height; }
    const capa = (paradas, largo) => {                                      // un abanico por su perfil a lo largo del haz
      a2.setTransform(0.5, 0, 0, 0.5, 0, 0); a2.globalCompositeOperation = 'source-over'; a2.clearRect(0, 0, G.W, G.alto); const g = a2.createConicGradient(an - Math.PI, G.lx, G.ly); paradas.forEach(([q, col]) => g.addColorStop(tope(0.5 + q, 0, 1), col)); a2.fillStyle = g; a2.fillRect(0, 0, G.W, G.alto);
      a2.globalCompositeOperation = 'destination-in'; const r = a2.createRadialGradient(G.lx, G.ly, 0, G.lx, G.ly, dist * 1.06); let previo = 0; largo.forEach(([q, a]) => { previo = Math.max(previo, tope(q, 0, 1)); r.addColorStop(previo, `rgba(0,0,0,${a})`); }); a2.fillStyle = r; a2.fillRect(0, 0, G.W, G.alto);
      h.save(); h.setTransform(1, 0, 0, 1, 0, 0); h.drawImage(aparte, 0, 0); h.restore();
    };
    h.clearRect(0, 0, G.W, G.alto); const cerca = 60 * G.e / dist, lejos = 190 * G.e / dist, m = innerWidth <= 760;   // en el móvil el haz no cruza texto y casi todo lo tapa la torre: allí va más entero
    if (!P.noche) capa([[-0.5, rgb(P.tinta, 0)], [-v * 3.4 - 0.012, rgb(P.tinta, 0)], [-v * 1.08, rgb(P.tinta, 0.17)], [-v * 0.92, rgb(P.tinta, 0)], [v * 0.92, rgb(P.tinta, 0)], [v * 1.08, rgb(P.tinta, 0.17)], [v * 3.4 + 0.012, rgb(P.tinta, 0)], [0.5, rgb(P.tinta, 0)]], m ? [[0, 0.8], [cerca, 0.7], [lejos, 0.5], [0.8, 0.4], [1, 0]] : [[0, 0.8], [cerca, 0.7], [lejos, 0.24], [llega, 0.16], [0.9, 0.1], [1, 0]]);
    capa([[-0.5, rgb(P.luz, 0)], [-v * 1.12, rgb(P.luz, 0)], ...VETAS.map((a, i) => { const q = i / 22 * 2 - 1; return [q * v, rgb(P.luz, a * Math.pow(1 - Math.abs(q), P.noche ? 0.6 : 0.28))]; }), [v * 1.12, rgb(P.luz, 0)], [0.5, rgb(P.luz, 0)]],
      P.noche ? m ? [[0, 0.6], [cerca, 0.36], [lejos, 0.24], [0.8, 0.18], [1, 0]] : [[0, 0.6], [cerca, 0.34], [lejos, 0.12], [llega, 0.09], [0.9, 0.06], [1, 0]] : m ? [[0, 0.95], [cerca, 0.85], [lejos, 0.72], [0.8, 0.6], [1, 0]] : [[0, 0.9], [cerca, 0.72], [lejos, 0.34], [llega, 0.27], [0.9, 0.2], [1, 0]]);
    const pie = h.createLinearGradient(0, G.alto - 46, 0, G.alto); pie.addColorStop(0, 'transparent'); pie.addColorStop(1, '#000'); h.globalCompositeOperation = 'destination-out'; h.fillStyle = pie; h.fillRect(0, G.alto - 46, G.W, 46); h.globalCompositeOperation = 'source-over';
    // el fuego: un núcleo y un resplandor
    const R = 50 * G.e, f = h.createRadialGradient(G.lx, G.ly, 0, G.lx, G.ly, R); (P.noche ? [[0, [255, 248, 224], 1], [0.16, [255, 240, 196], 0.95], [0.4, P.luz, 0.24], [1, P.luz, 0]] : [[0, [255, 250, 226], 1], [0.15, [255, 236, 172], 0.95], [0.42, [250, 228, 160], 0.3], [1, [250, 232, 176], 0]]).forEach(([q, col, a]) => f.addColorStop(q, rgb(col, a))); h.fillStyle = f; h.beginPath(); h.arc(G.lx, G.ly, R, 0, 6.3); h.fill();
  }

  /* ---------- Cambio de lista: siempre se puede interrumpir ---------- */
  let vivas = [];
  const marcar = () => { botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ver === actual))); rotular(); };
  function ver(tema, ms) {
    if (tema === actual || !listas.has(tema)) return;
    vivas.forEach((a) => a.cancel()); vivas = []; const sale = listas.get(actual), entra = listas.get(tema); actual = tema; pasada = 1; luz.anda = true; marcar();
    for (const l of listas.values()) { l.hidden = l !== entra; l.classList.remove('sale'); }
    if (innerWidth <= 760) medir();                                         // en el móvil cada lista tiene su altura y la escena va debajo
    if (fijo()) { Object.assign(luz, foco(), { vx: 0, vy: 0 }); encender(1); pintar(); }
    if (quieto.matches || !raiz.animate) return;
    sale.hidden = false; sale.classList.add('sale'); const fin = sale.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.45, fill: 'forwards', easing: 'ease-out' }); vivas.push(fin);
    fin.finished.then(() => { if (actual !== sale.dataset.lista) { sale.hidden = true; sale.classList.remove('sale'); } fin.cancel(); }).catch(() => {});
    [...entra.children].forEach((li, n) => vivas.push(li.animate([{ opacity: 0, transform: 'translateX(10px)' }, { opacity: 1, transform: 'none' }], { delay: ms * (0.22 + n * 0.05), duration: ms * 0.6, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.3,1)' })));
  }
  function encender(q) { barcos.forEach((b) => { const d = Math.hypot(b.x - luz.x, (b.y + G.techo - luz.y) * 2.2) / (luz.r * 1.15), m = suave(1.35 - d); b.luz += (m - b.luz) * q; b.verde = (b.verde || 0) + ((b.tema === actual ? 1 : 0) - (b.verde || 0)) * q; }); }

  /* ---------- Reloj ---------- */
  let antes = 0, resto = 0, vuelta = 0;
  function bucle(ahora) {
    const dt = Math.min(80, ahora - (antes || ahora)); antes = ahora;
    if (ahora - vuelta > 250) { vuelta = ahora; repasar(); }
    if (visible && !document.hidden && !fijo() && !raiz.closest('[hidden]')) {
      resto += dt; if (resto >= (luz.anda ? 15 : 31)) { const s = resto / 1000, movia = luz.anda; resto = 0; T += s; pasada = Math.min(1, pasada + s / PASADA); mover(s); encender(Math.min(1, s * 7)); pintar(movia || luz.anda); }
    }
    if (visible && !fijo()) requestAnimationFrame(bucle); else setTimeout(() => requestAnimationFrame(bucle), 300);   // con el mar parado o fuera de la ventana no hace falta mirar cada fotograma
  }

  /* ---------- Mandos ---------- */
  parar.hidden = quieto.matches; parar.addEventListener('click', () => { parado = !parado; pasada = 1; raiz.classList.toggle('parada', parado); parar.textContent = parado ? 'Mover el mar' : 'Parar el mar'; if (parado) { Object.assign(luz, foco(), { vx: 0, vy: 0, anda: false }); encender(1); pintar(); } });
  /* La lista completa sigue debajo, con sus filtros. Desde aquí se abre en el tema que se está leyendo. */
  const filtro = (t) => document.querySelector(`#filtros [data-op="tema"][data-id="${t === 'lo-mejor' ? '' : t}"]`), filtrado = () => document.querySelector('#filtros .filtro-uno[data-grupo="tema"]').classList.contains('activo');
  const total = +raiz.dataset.total, arriba = listas.get('lo-mejor').children.length, debajo = total > arriba ? total - arriba : total;   // las que la lista enseña sin filtro: todas menos las que ya abren la página
  function rotular() { const b = barcos.find((x) => x.tema === actual), n = b ? b.n : debajo; todas.hidden = !plana || !filtro(actual); todas.textContent = !b ? (n === total ? `Ver las ${n} piezas` : n === 1 ? 'Ver la otra' : `Ver las otras ${n}`) : n === 1 ? `Ver la de ${b.el.querySelector('b').textContent} en la lista` : `Ver las ${n} de ${b.el.querySelector('b').textContent}`; }
  function filtrar(t) { const foco0 = document.activeElement; filtro(t).click(); if (foco0 && foco0.focus) foco0.focus({ preventScroll: true }); }
  todas.addEventListener('click', () => { const y = scrollY; if (actual !== 'lo-mejor' || filtrado()) filtrar(actual); scrollTo({ top: y, behavior: 'instant' }); document.getElementById('filtros').scrollIntoView({ behavior: quieto.matches ? 'instant' : 'smooth', block: 'start' }); });
  const pedir = (t) => { const y = scrollY; ver(t, CLIC); if (filtrado()) { filtrar(t); scrollTo({ top: y, behavior: 'instant' }); } };
  botones.forEach((b) => b.addEventListener('click', () => { pedir(b.dataset.ver); if (innerWidth <= 760) b.parentNode.parentNode.scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }); }));
  todos('[data-barco]').forEach((el) => { el.addEventListener('click', () => pedir(el.dataset.barco)); el.addEventListener('pointerenter', () => { senalado = barcos.find((b) => b.el === el) || null; if (fijo()) pintar(false); }); el.addEventListener('pointerleave', () => { senalado = null; if (fijo()) pintar(false); }); });
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(raiz);
  new MutationObserver(() => { tintas(); pintar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
  const mide = new ResizeObserver(() => requestAnimationFrame(repasar)); mide.observe(document.body); mide.observe(raiz);
  Promise.all([...DIBUJOS.map(pide), document.fonts ? document.fonts.ready : null]).then((r) => {
    if (r.slice(0, 4).every(Boolean)) crudas = r.slice(0, 4);
    medir(); raiz.classList.add('viva'); marcar(); requestAnimationFrame(bucle);   // hasta aquí los lienzos no se ven: su medida cambia
  });
})();
