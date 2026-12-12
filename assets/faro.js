/* ==========================================================================
   Faro de Alejandría
   Guardado local con permiso, piezas guardadas y leídas, aviso, privacidad,
   «Informar de un problema», tema y marca de fin de edición. Sin dependencias.
   Lo que otros scripts de la página necesitan del permiso y del almacén lo da window.Faro.
   Las rutas de los datos se calculan desde la de este script: el sitio puede
   servirse bajo una subruta.
   ========================================================================== */
(function () {
  'use strict';

  var CLAVES = {
    permiso: 'faro-permiso', favoritos: 'faro-favoritos', leidas: 'faro-leidas', tema: 'faro-tema',
    misTemas: 'faro-mis-temas', misHerramientas: 'faro-mis-herramientas'
  };
  var AHORA_NO = 'faro-ahora-no';
  var MAX_INFORME = 1500;
  var RAIZ = new URL('../', document.currentScript.src);
  var DESTINO_INFORMES = document.body.getAttribute('data-informar-en') || '';
  var PIEZA = {};

  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function fechaLarga(iso) {
    var p = iso.split('-');
    return Number(p[2]) + ' de ' + MESES[Number(p[1]) - 1] + ' de ' + p[0];
  }

  /* ------------------------------------------------------------------------
     Almacén: nada se escribe sin permiso
     ------------------------------------------------------------------------ */
  function leer(clave) { try { return window.localStorage.getItem(clave); } catch (_) { return null; } }
  function leerLista(clave) {
    try { var v = JSON.parse(leer(clave) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; }
  }

  var estado = { permiso: null, favoritos: [], leidas: [] };
  if (leer(CLAVES.permiso) === 'si') estado.permiso = 'si';
  else { try { if (window.sessionStorage.getItem(AHORA_NO) === '1') estado.permiso = 'no'; } catch (_) {} }
  if (estado.permiso === 'si') {
    estado.favoritos = leerLista(CLAVES.favoritos);
    estado.leidas = leerLista(CLAVES.leidas);
  }

  function permitido() { return estado.permiso === 'si'; }
  function escribir(clave, valor) {
    if (!permitido()) return;
    try { window.localStorage.setItem(clave, valor); } catch (_) {}
  }
  function guardarListas() {
    escribir(CLAVES.favoritos, JSON.stringify(estado.favoritos));
    escribir(CLAVES.leidas, JSON.stringify(estado.leidas));
  }
  function darPermiso() {
    estado.permiso = 'si';
    try { window.localStorage.setItem(CLAVES.permiso, 'si'); window.sessionStorage.removeItem(AHORA_NO); } catch (_) {}
    guardarListas();
    escribir(CLAVES.tema, document.documentElement.getAttribute('data-tema') || 'dia');
    ocultarAviso();
    pintarTodo();
  }
  function rechazarPermiso() {
    estado.permiso = 'no';
    try { window.sessionStorage.setItem(AHORA_NO, '1'); } catch (_) {}
    ocultarAviso();
    pintarTodo();
  }
  function borrarTodo() {
    try {
      Object.keys(CLAVES).forEach(function (k) { window.localStorage.removeItem(CLAVES[k]); });
      window.sessionStorage.removeItem(AHORA_NO);
    } catch (_) {}
    estado.permiso = null;
    estado.favoritos = [];
    estado.leidas = [];
    pintarTodo();
  }

  /* ------------------------------------------------------------------------
     Utilidades
     ------------------------------------------------------------------------ */
  var avisoBreve = null;
  var temporizador = null;
  function anunciar(texto) {
    if (!avisoBreve) {
      avisoBreve = document.createElement('div');
      avisoBreve.className = 'aviso-breve';
      avisoBreve.setAttribute('role', 'status');
      avisoBreve.setAttribute('aria-live', 'polite');
      document.body.appendChild(avisoBreve);
    }
    avisoBreve.textContent = texto;
    avisoBreve.classList.add('visible');
    window.clearTimeout(temporizador);
    temporizador = window.setTimeout(function () { avisoBreve.classList.remove('visible'); }, 3000);
  }
  function crear(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  function abrirDialogo(d) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }

  /* ------------------------------------------------------------------------
     Tema: día por defecto; solo se recuerda con permiso
     ------------------------------------------------------------------------ */
  function pintarTema() {
    var noche = document.documentElement.getAttribute('data-tema') === 'noche';
    document.querySelectorAll('[data-cambiar-tema]').forEach(function (b) {
      b.setAttribute('aria-pressed', noche ? 'true' : 'false');
      b.textContent = noche ? 'Pasar a día' : 'Pasar a noche';
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', noche ? '#232a28' : '#e8e5da');
  }
  function cambiarTema() {
    var noche = document.documentElement.getAttribute('data-tema') === 'noche';
    var nuevo = noche ? 'dia' : 'noche';
    document.documentElement.setAttribute('data-tema', nuevo);
    escribir(CLAVES.tema, nuevo);
    pintarTema();
  }

  /* ------------------------------------------------------------------------
     Aviso de almacenamiento: banda bajo la navegación
     ------------------------------------------------------------------------ */
  var aviso = null;
  function montarAviso() {
    if (estado.permiso !== null) return;
    var nav = document.querySelector('.cabecera');
    if (!nav) return;
    aviso = crear(
      '<section class="aviso" aria-labelledby="aviso-titulo">' +
        '<div class="hoja">' +
          '<p><b id="aviso-titulo">Recordar tus marcas en este navegador,</b> con tu permiso.</p>' +
          '<div class="aviso-botones">' +
            '<button type="button" class="boton" data-aviso="si">De acuerdo</button>' +
            '<button type="button" class="boton" data-aviso="no">Ahora no</button>' +
            '<button type="button" class="boton" data-privacidad>Qué se guarda</button>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
    nav.insertAdjacentElement('afterend', aviso);
  }
  function ocultarAviso() { if (aviso) aviso.hidden = true; }

  /* ------------------------------------------------------------------------
     Favoritos y leídas
     ------------------------------------------------------------------------ */
  var dlgPermiso = null;
  var favPendiente = null;
  function montarDialogoPermiso() {
    dlgPermiso = crear(
      '<dialog class="dialogo" aria-labelledby="dp-titulo">' +
        '<div class="dialogo-cuerpo">' +
          '<h2 id="dp-titulo">Guardar necesita permiso</h2>' +
          '<p>Las piezas guardadas viven en el almacenamiento local de este navegador. Ahora mismo Faro no tiene permiso para escribir en él.</p>' +
          '<p>Si lo activas, recordará las piezas guardadas, las leídas y el tema. Se puede borrar todo desde Privacidad, al pie de cada página.</p>' +
          '<div class="dialogo-pie">' +
            '<button type="button" class="boton" data-dp="no">Ahora no</button>' +
            '<button type="button" class="boton-lleno" data-dp="si">Activar y guardar</button>' +
          '</div>' +
        '</div>' +
      '</dialog>'
    );
    document.body.appendChild(dlgPermiso);
    dlgPermiso.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-dp]');
      if (!b) return;
      dlgPermiso.close();
      if (b.getAttribute('data-dp') === 'si') {
        darPermiso();
        if (favPendiente) alternarFavorito(favPendiente);
      } else {
        anunciar('No se ha guardado nada.');
      }
      favPendiente = null;
    });
  }
  function alternarFavorito(id) {
    var i = estado.favoritos.indexOf(id);
    if (i === -1) { estado.favoritos.push(id); anunciar('Pieza guardada.'); }
    else { estado.favoritos.splice(i, 1); anunciar('Pieza quitada de guardadas.'); }
    guardarListas();
    pintarTodo();
  }
  function alternarLeida(id) {
    var i = estado.leidas.indexOf(id);
    if (i === -1) estado.leidas.push(id); else estado.leidas.splice(i, 1);
    guardarListas();
    pintarTodo();
  }
  function pintarBotones() {
    document.querySelectorAll('[data-fav]').forEach(function (b) {
      var on = estado.favoritos.indexOf(b.getAttribute('data-fav')) !== -1;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? 'Guardada' : 'Guardar';
    });
    document.querySelectorAll('[data-leida]').forEach(function (b) {
      var id = b.getAttribute('data-leida');
      var on = estado.leidas.indexOf(id) !== -1;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? 'Leída' : 'Marcar como leída';
      var fila = document.querySelector('.relacion tr[data-id="' + id + '"]');
      if (fila) fila.classList.toggle('leida', on);
    });
    document.querySelectorAll('.item[data-id]').forEach(function (item) {
      var id = item.getAttribute('data-id');
      var guardada = estado.favoritos.indexOf(id) !== -1;
      var leida = estado.leidas.indexOf(id) !== -1;
      item.classList.toggle('leida', leida);
      item.querySelector('[data-marcas]').textContent = (guardada ? ' · Guardada' : '') + (leida ? ' · Leída' : '');
    });
    document.querySelectorAll('[data-num-favoritos]').forEach(function (n) { n.textContent = String(estado.favoritos.length); });
    var quedan = document.querySelector('[data-quedan]');
    if (quedan) {
      var ids = Array.prototype.map.call(document.querySelectorAll('.pieza[data-id], .item[data-id]'), function (p) { return p.getAttribute('data-id'); });
      var leidas = ids.filter(function (id) { return estado.leidas.indexOf(id) !== -1; }).length;
      quedan.textContent = leidas === 0 ? '' : leidas === ids.length
        ? 'Leídas las ' + ids.length + ' piezas de hoy.'
        : 'Leídas ' + leidas + ' de ' + ids.length + '.';
    }
  }

  /* Vista de piezas guardadas en Hoy: los datos de cada pieza salen de datos/piezas.json */
  function pintarFavoritos() {
    var lista = document.getElementById('lista-favoritos');
    if (!lista) return;
    if (!estado.favoritos.length) {
      lista.innerHTML = '';
      var vacio = document.createElement('li');
      vacio.className = 'vacio';
      vacio.textContent = permitido()
        ? 'No hay piezas guardadas. El botón «Guardar» de cada pieza las trae aquí.'
        : 'Sin permiso para guardar no se recuerda ninguna pieza. Se puede activar en el aviso de arriba o en Privacidad.';
      lista.appendChild(vacio);
      return;
    }
    var dominios = {};
    try { dominios = JSON.parse(lista.getAttribute('data-dominios') || '{}'); } catch (_) {}
    lista.innerHTML = '';
    estado.favoritos.forEach(function (id) {
      var p = PIEZA[id];
      if (!p) return;
      var nota = p.estado === 'enfriandose' ? ' Caducó el ' + fechaLarga(p.vigente_hasta) + '.'
        : p.estado === 'superada' ? ' Superada por otra pieza.'
        : ' Vigente hasta el ' + fechaLarga(p.vigente_hasta) + '.';
      var li = document.createElement('li');
      var fecha = document.createElement('span');
      fecha.className = 'fecha';
      fecha.textContent = fechaLarga(p.fecha);
      var enlace = document.createElement('a');
      enlace.href = new URL('p/' + p.slug + '.html', RAIZ).href;
      enlace.textContent = p.titulo;
      var rotulo = document.createElement('span');
      rotulo.className = 'rotulo';
      rotulo.textContent = (dominios[p.dominio] || '') + '.' + nota;
      var contenedor = document.createElement('span');
      var boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton';
      boton.setAttribute('data-fav', id);
      boton.textContent = 'Guardada';
      contenedor.appendChild(boton);
      [fecha, enlace, rotulo, contenedor].forEach(function (n) { li.appendChild(n); });
      lista.appendChild(li);
    });
  }
  function cargarPiezas() {
    if (!document.getElementById('lista-favoritos')) return;
    fetch(new URL('datos/piezas.json', RAIZ).href).then(function (r) { return r.json(); }).then(function (datos) {
      datos.piezas.forEach(function (p) { PIEZA[p.id] = p; });
      pintarFavoritos();
    }).catch(function () {});
  }
  function iniciarVistaHoy() {
    var botones = document.querySelectorAll('[data-vista-hoy]');
    if (!botones.length) return;
    function poner(v) {
      document.querySelectorAll('[data-panel-hoy]').forEach(function (p) { p.hidden = p.getAttribute('data-panel-hoy') !== v; });
      botones.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-vista-hoy') === v ? 'true' : 'false'); });
    }
    botones.forEach(function (b) { b.addEventListener('click', function () { poner(b.getAttribute('data-vista-hoy')); }); });
    poner('edicion');
  }

  /* ------------------------------------------------------------------------
     Informar de un problema: construye el enlace y lo enseña antes de abrir.
     El título lleva el identificador de la pieza; el cuerpo, su versión, su
     receta y su slug, y no pasa de MAX_INFORME caracteres.
     ------------------------------------------------------------------------ */
  var TIPOS = [
    { id: 'resumen-incorrecto', texto: 'El resumen dice algo que el original no dice' },
    { id: 'cifra', texto: 'Una cifra no cuadra' },
    { id: 'traduccion', texto: 'Traducción o redacción' },
    { id: 'enlace-roto', texto: 'Enlace roto' },
    { id: 'criba', texto: 'No debió entrar, o debió entrar' },
    { id: 'otro', texto: 'Otra cosa' }
  ];
  var dlgInforme = null;
  var contexto = null;
  function montarDialogoInforme() {
    dlgInforme = crear(
      '<dialog class="dialogo" aria-labelledby="di-titulo">' +
        '<div class="dialogo-cuerpo">' +
          '<div data-paso="1">' +
            '<h2 id="di-titulo">Informar de un problema</h2>' +
            '<dl class="contexto-informe" data-contexto></dl>' +
            '<fieldset><legend>Qué falla</legend><div class="opciones">' +
              TIPOS.map(function (t, i) {
                return '<label class="opcion"><input type="radio" name="tipo" value="' + t.id + '"' + (i === 0 ? ' checked' : '') + '>' + t.texto + '</label>';
              }).join('') +
            '</div></fieldset>' +
            '<div class="campo"><label for="di-comentario">Comentario (opcional)</label>' +
            '<textarea id="di-comentario" name="comentario" autocomplete="off" placeholder="Por ejemplo: la tabla dice 40 % y el original dice 43 %…"></textarea></div>' +
            '<div class="dialogo-pie">' +
              '<button type="button" class="boton" data-di="cerrar">Cancelar</button>' +
              '<button type="button" class="boton-lleno" data-di="preparar">Preparar la incidencia</button>' +
            '</div>' +
          '</div>' +
          '<div data-paso="2" hidden>' +
            '<h2 id="di-titulo-2" tabindex="-1">Antes de abrirla</h2>' +
            '<p>Esto es lo que se abrirá en otra pestaña. Desde aquí no se envía nada: la incidencia la crea quien la abre, con su cuenta.</p>' +
            '<pre class="vista-previa" data-previa></pre>' +
            '<code class="enlace-issue" data-url></code>' +
            '<div class="dialogo-pie">' +
              '<button type="button" class="boton" data-di="volver">Corregir</button>' +
              '<a class="boton-lleno" data-di="abrir" target="_blank" rel="noopener noreferrer" href="#">Abrir la incidencia</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</dialog>'
    );
    document.body.appendChild(dlgInforme);
    dlgInforme.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-di]');
      if (!b) return;
      var a = b.getAttribute('data-di');
      if (a === 'cerrar') dlgInforme.close();
      if (a === 'preparar') prepararInforme();
      if (a === 'volver') paso(1);
      if (a === 'abrir') window.setTimeout(function () { dlgInforme.close(); }, 60);
    });
  }
  function paso(n) {
    dlgInforme.querySelector('[data-paso="1"]').hidden = n !== 1;
    dlgInforme.querySelector('[data-paso="2"]').hidden = n !== 2;
    if (n === 2) dlgInforme.querySelector('#di-titulo-2').focus();
    else dlgInforme.querySelector('input[name="tipo"]:checked').focus();
  }
  function abrirInforme(origen) {
    contexto = {
      id: origen.getAttribute('data-pieza') || '',
      titulo: origen.getAttribute('data-titulo') || '',
      version: origen.getAttribute('data-version') || '',
      receta: origen.getAttribute('data-receta') || '',
      slug: origen.getAttribute('data-slug') || '',
      fecha: document.body.getAttribute('data-edicion') || '',
      pagina: window.location.pathname.split('/').pop() || 'index.html'
    };
    var filas = [];
    if (contexto.titulo) filas.push(['Pieza', contexto.titulo]);
    if (contexto.fecha) filas.push(['Edición', contexto.fecha]);
    if (contexto.version) filas.push(['Versión', contexto.version + (contexto.receta ? ', receta ' + contexto.receta : '')]);
    filas.push(['Página', contexto.pagina]);
    var contenedor = dlgInforme.querySelector('[data-contexto]');
    contenedor.innerHTML = '';
    filas.forEach(function (f) {
      var fila = document.createElement('div');
      var dt = document.createElement('dt');
      var dd = document.createElement('dd');
      dt.textContent = f[0];
      dd.textContent = f[1];
      fila.appendChild(dt);
      fila.appendChild(dd);
      contenedor.appendChild(fila);
    });
    dlgInforme.querySelector('textarea').value = '';
    dlgInforme.querySelector('input[name="tipo"]').checked = true;
    dlgInforme.querySelector('[data-paso="1"]').hidden = false;
    dlgInforme.querySelector('[data-paso="2"]').hidden = true;
    abrirDialogo(dlgInforme);
  }
  function prepararInforme() {
    var tipoId = dlgInforme.querySelector('input[name="tipo"]:checked').value;
    var tipo = TIPOS.filter(function (t) { return t.id === tipoId; })[0];
    var comentario = dlgInforme.querySelector('textarea').value.trim();
    var c = contexto;
    var titulo = c.id ? '[' + c.id + '] ' + c.titulo : '[' + tipo.id + '] Página ' + c.pagina;
    var cuerpo = [
      '**Qué falla:** ' + tipo.texto,
      c.titulo ? '**Pieza:** ' + c.titulo : null,
      c.version ? '**Versión:** ' + c.version : null,
      c.receta ? '**Receta:** ' + c.receta : null,
      c.slug ? '**Slug:** ' + c.slug : null,
      c.fecha ? '**Edición:** ' + c.fecha : null,
      '**Página:** ' + c.pagina,
      '',
      '**Comentario:**',
      comentario || '(sin comentario)'
    ].filter(function (l) { return l !== null; }).join('\n');
    cuerpo = cuerpo.slice(0, MAX_INFORME);
    var etiquetas = 'lector,' + tipo.id;
    var url = DESTINO_INFORMES + (DESTINO_INFORMES.indexOf('?') === -1 ? '?' : '&') + 'title=' + encodeURIComponent(titulo) +
      '&body=' + encodeURIComponent(cuerpo) + '&labels=' + encodeURIComponent(etiquetas);
    dlgInforme.querySelector('[data-previa]').textContent = 'Título: ' + titulo + '\nEtiquetas: ' + etiquetas + '\n\n' + cuerpo;
    dlgInforme.querySelector('[data-url]').textContent = url;
    dlgInforme.querySelector('[data-di="abrir"]').setAttribute('href', url);
    paso(2);
  }

  /* ------------------------------------------------------------------------
     Privacidad
     ------------------------------------------------------------------------ */
  var dlgPrivacidad = null;
  function montarDialogoPrivacidad() {
    dlgPrivacidad = crear(
      '<dialog class="dialogo" aria-labelledby="dpr-titulo">' +
        '<div class="dialogo-cuerpo">' +
          '<h2 id="dpr-titulo">Privacidad</h2>' +
          '<p>Faro no tiene cuentas, analítica, publicidad ni contenido de terceros. Lo único que puede guardar está en este navegador y no sale de él.</p>' +
          '<ul class="lista-privacidad" data-priv-lista></ul>' +
          '<p class="rotulo" data-priv-nota></p>' +
          '<div class="dialogo-pie">' +
            '<button type="button" class="boton" data-priv="borrar">Borrar todo lo guardado</button>' +
            '<button type="button" class="boton" data-priv="activar">Activar el guardado</button>' +
            '<button type="button" class="boton-lleno" data-priv="cerrar">Cerrar</button>' +
          '</div>' +
        '</div>' +
      '</dialog>'
    );
    document.body.appendChild(dlgPrivacidad);
    dlgPrivacidad.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-priv]');
      if (!b) return;
      var a = b.getAttribute('data-priv');
      if (a === 'cerrar') dlgPrivacidad.close();
      if (a === 'borrar') { borrarTodo(); anunciar('Borrado. Este navegador ya no guarda nada de Faro.'); }
      if (a === 'activar') { darPermiso(); anunciar('Guardado activado.'); }
    });
  }
  function pintarPrivacidad() {
    if (!dlgPrivacidad) return;
    var tema = leer(CLAVES.tema);
    var filas = [
      ['Permiso para guardar', CLAVES.permiso, permitido() ? 'Activado' : estado.permiso === 'no' ? 'Ahora no' : 'Sin decidir'],
      ['Piezas guardadas', CLAVES.favoritos, estado.favoritos.length + (permitido() ? '' : ', sin guardar')],
      ['Piezas leídas', CLAVES.leidas, estado.leidas.length + (permitido() ? '' : ', sin guardar')],
      ['Tema', CLAVES.tema, permitido() && tema ? (tema === 'noche' ? 'Negativo' : 'Positivo') : 'No se guarda'],
      ['Tus temas', CLAVES.misTemas, permitido() ? String(leerLista(CLAVES.misTemas).length) : 'No se guarda'],
      ['Tus herramientas', CLAVES.misHerramientas, permitido() ? String(leerLista(CLAVES.misHerramientas).length) : 'No se guarda']
    ];
    var lista = dlgPrivacidad.querySelector('[data-priv-lista]');
    lista.innerHTML = '';
    filas.forEach(function (f) {
      var li = document.createElement('li');
      var izquierda = document.createElement('span');
      izquierda.appendChild(document.createTextNode(f[0]));
      izquierda.appendChild(document.createElement('br'));
      var codigo = document.createElement('code');
      codigo.textContent = f[1];
      izquierda.appendChild(codigo);
      var derecha = document.createElement('span');
      derecha.textContent = f[2];
      li.appendChild(izquierda);
      li.appendChild(derecha);
      lista.appendChild(li);
    });
    dlgPrivacidad.querySelector('[data-priv-nota]').textContent = '«Ahora no» solo se recuerda mientras la pestaña siga abierta, para no repetir el aviso.';
    dlgPrivacidad.querySelector('[data-priv="activar"]').hidden = permitido();
  }

  /* ------------------------------------------------------------------------
     Notas al margen: abiertas en escritorio, plegadas en móvil
     ------------------------------------------------------------------------ */
  function iniciarNotas() {
    var mq = window.matchMedia('(min-width: 1100px)');
    function aplicar() {
      document.querySelectorAll('details.notas-plegables').forEach(function (d) {
        if (mq.matches) d.setAttribute('open', ''); else d.removeAttribute('open');
      });
    }
    aplicar();
    if (mq.addEventListener) mq.addEventListener('change', aplicar);
  }

  /* ------------------------------------------------------------------------
     Marca de fin de edición: tapa cerrada sobre la pila (dibujo isométrico)
     ------------------------------------------------------------------------ */
  var NS = 'http://www.w3.org/2000/svg';
  var COS = 0.866;
  var SEN = 0.5;
  function el(tag, attrs, padre) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (padre) padre.appendChild(n);
    return n;
  }
  function poli(pts) {
    return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + ' Z';
  }
  function placa(g, ox, oy, w, d, t) {
    function iso(x, y, z) { return [ox + (x - y) * COS, oy + (x + y) * SEN - z]; }
    el('path', { class: 'cara-izq', d: poli([iso(0, d, t), iso(w, d, t), iso(w, d, 0), iso(0, d, 0)]) }, g);
    el('path', { class: 'cara-der', d: poli([iso(w, 0, t), iso(w, d, t), iso(w, d, 0), iso(w, 0, 0)]) }, g);
    el('path', { class: 'cara-sup', d: poli([iso(0, 0, t), iso(w, 0, t), iso(w, d, t), iso(0, d, t)]) }, g);
    return iso;
  }
  function iniciarMarcasFin() {
    document.querySelectorAll('[data-marca-fin]').forEach(function (fig) {
      var svg = el('svg', { viewBox: '0 0 120 96', class: 'plano-svg', 'aria-hidden': 'true' });
      [0, 1, 2].forEach(function (k) { placa(el('g', {}, svg), 60, 46 - k * 9, 46, 46, 7); });
      var g = el('g', {}, svg);
      var iso = placa(g, 60, 19, 46, 46, 5);
      var a = iso(10, 23, 5), b = iso(36, 23, 5);
      el('path', { class: 'grabado-acento', d: 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) }, g);
      fig.appendChild(svg);
    });
  }

  /* ------------------------------------------------------------------------
     Eventos y arranque
     ------------------------------------------------------------------------ */
  var alCambiar = [];
  function pintarTodo() {
    pintarFavoritos();
    pintarBotones();
    pintarPrivacidad();
    alCambiar.forEach(function (f) { f(); });
  }
  /* Lo que comparten los demás scripts: el permiso, el almacén que solo escribe con permiso y avisar al cambiar. */
  window.Faro = {
    claves: CLAVES,
    permitido: permitido,
    leerLista: function (clave) { return permitido() ? leerLista(clave) : []; },
    escribir: escribir,
    alCambiar: function (f) { alCambiar.push(f); },
    /* En pantallas sin ratón no hay botón «Marcar como leída»: abrir la pieza la da por leída. */
    marcarLeida: function (id) {
      if (estado.leidas.indexOf(id) !== -1) return;
      estado.leidas.push(id);
      guardarListas();
      pintarTodo();
    }
  };

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var av = t.closest('[data-aviso]');
    if (av) {
      if (av.getAttribute('data-aviso') === 'si') { darPermiso(); anunciar('Hecho. Este navegador recordará lo guardado y lo leído.'); }
      else { rechazarPermiso(); anunciar('No se guarda nada.'); }
      return;
    }
    var fav = t.closest('[data-fav]');
    if (fav) {
      var id = fav.getAttribute('data-fav');
      if (!permitido() && estado.favoritos.indexOf(id) === -1) { favPendiente = id; abrirDialogo(dlgPermiso); }
      else alternarFavorito(id);
      return;
    }
    var le = t.closest('[data-leida]');
    if (le) {
      if (!permitido()) { anunciar('Marcada solo en esta visita: sin permiso no se recuerda.'); }
      alternarLeida(le.getAttribute('data-leida'));
      return;
    }
    if (t.closest('[data-cambiar-tema]')) { cambiarTema(); return; }
    var inf = t.closest('[data-informar]');
    if (inf) { abrirInforme(inf); return; }
    if (t.closest('[data-privacidad]')) { pintarPrivacidad(); abrirDialogo(dlgPrivacidad); }
  });

  function arrancar() {
    montarAviso();
    montarDialogoPermiso();
    if (DESTINO_INFORMES) montarDialogoInforme();
    montarDialogoPrivacidad();
    pintarTema();
    iniciarNotas();
    iniciarVistaHoy();
    iniciarMarcasFin();
    cargarPiezas();
    pintarTodo();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
