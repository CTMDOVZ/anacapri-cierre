/* ---------- Jefe de tienda: horario del equipo y registro de aperturas y cierres ----------
 * El jefe modifica el horario de SU tienda y puede ver el de las demás. El gerente modifica todas. El dueño solo las ve.
 * Cada semana: lunes y martes el equipo envía su disponibilidad, de miércoles a sábado el jefe arma la semana
 * siguiente y el domingo se publica sola. Lo ya publicado se puede corregir.
 */

function soloJefe_(u) { if (!esJefe_(u)) throw err_('Esta sección es solo para jefes de tienda.'); }

function puedeEditarTienda_(u, tienda) { return esGerente_(u) || (esJefe_(u) && !!tienda && u.tienda === tienda); }

/* Lunes y martes la semana siguiente está cerrada para el jefe: devuelve el miércoles en que se abre, o ''. */
function abreParaJefe_(u, semana, publicada) {
  var hoy = hoy_(), actual = lunesDe_(hoy);
  return !esGerente_(u) && !publicada && semana > actual && diaSemana_(hoy) < 2 ? sumarDias_(actual, 2) : '';
}

function tiendaVista_(u, pedida) {
  var nombres = tiendas_().map(function (t) { return t.nombre; });
  var tienda = String(pedida || u.tienda || nombres[0] || '');
  if (nombres.indexOf(tienda) < 0) throw err_('Tienda no válida.');
  return { tienda: tienda, tiendas: nombres };
}

/* Huella del horario: si cambia mientras alguien lo edita, no se guarda encima. */
function versionTurnos_(turnos) {
  return hash_(turnos.map(function (t) { return [t.id, t.usuario, t.fecha, t.entrada, t.salida].join('|'); }).sort().join('\n')).slice(0, 16);
}

function equipoHorario_(u, d) {
  if (!esDueno_(u)) soloJefe_(u);
  var v = tiendaVista_(u, d.tienda), tienda = v.tienda;
  var hoy = hoy_(), actual = lunesDe_(hoy), siguiente = sumarDias_(actual, 7), pasada = sumarDias_(actual, -7);
  var semana = (d.semana === siguiente || d.semana === pasada) ? d.semana : actual, hasta = sumarDias_(semana, 6);
  var pub = semanasPublicadas_(tienda), abre = esDueno_(u) ? '' : abreParaJefe_(u, semana, pub[semana]);
  var todos = turnosDe_({ desde: semana, hasta: hasta });
  var turnos = todos.filter(function (t) { return t.tienda === tienda; });
  var conTurno = {};
  turnos.forEach(function (t) { conTurno[t.usuario] = t.nombre; });
  var equipo = usuarios_().filter(function (x) {
    var suyo = conTurno[x.usuario] !== undefined, entra = suyo || (x.activo && x.tienda === tienda && esPersonal_(x));
    if (entra) delete conTurno[x.usuario];
    return entra;
  }).map(function (x) { return { usuario: x.usuario, nombre: x.nombre, contrato: x.contrato, horas: x.horas, jefe: esJefe_(x) }; });
  Object.keys(conTurno).forEach(function (k) { equipo.push({ usuario: k, nombre: conTurno[k], contrato: '', horas: 0, jefe: false }); });
  equipo.sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
  var esDelEquipo = {};
  equipo.forEach(function (x) { esDelEquipo[x.usuario] = true; });
  var abiertas = {};
  leer_(HOJA.SOLICITUDES).map(solicitudDeFila_).forEach(function (s) {
    if (s.estado !== 'Pendiente' && s.estado !== 'Registrada') return;
    var texto = s.tipo + (s.desde ? ' (' + s.desde + '–' + s.hasta + ')' : '') + (s.nombreCompanero ? ' con ' + s.nombreCompanero : '');
    if (s.idTurno) abiertas[s.idTurno] = texto;
  });
  return {
    hoy: hoy, semana: semana, tienda: tienda, tiendas: v.tiendas, editable: semana !== pasada && !abre && puedeEditarTienda_(u, tienda), abre: abre, entrega: sumarDias_(semana, -1), puedePublicar: esGerente_(u), pasada: semana === pasada, publicado: !!pub[semana],
    semanas: [{ lunes: pasada, etiqueta: 'Semana pasada', publicado: !!pub[pasada] }, { lunes: actual, etiqueta: 'Esta semana', publicado: !!pub[actual] }, { lunes: siguiente, etiqueta: 'Próxima semana', publicado: !!pub[siguiente] }],
    dias: [0, 1, 2, 3, 4, 5, 6].map(function (i) { return sumarDias_(semana, i); }),
    atencion: horarioTienda_(tienda),
    equipo: equipo,
    turnos: turnos.map(function (t) { return { id: t.id, usuario: t.usuario, fecha: t.fecha, entrada: t.entrada, salida: t.salida, solicitud: abiertas[t.id] || '' }; }),
    otros: todos.filter(function (t) { return t.tienda !== tienda && esDelEquipo[t.usuario]; })
      .map(function (t) { return { usuario: t.usuario, fecha: t.fecha, entrada: t.entrada, salida: t.salida, tienda: t.tienda }; }),
    noPuede: leer_(HOJA.DISPONIBILIDAD).filter(function (r) { return r['Semana'] === semana && esDelEquipo[r['Usuario']]; }).map(function (r) {
      var todo = r['Todo el día'] === true || /^(s[ií]|true)$/i.test(String(r['Todo el día']));
      return { usuario: r['Usuario'], fecha: String(r['Fecha']), todoElDia: todo, desde: String(r['Desde'] || ''), hasta: String(r['Hasta'] || '') };
    }),
    version: versionTurnos_(turnos)
  };
}

/* Recibe cómo debe quedar la semana completa de la tienda y aplica solo lo que cambió. */
function equipoGuardar_(u, d) {
  soloJefe_(u);
  var tienda = String(d.tienda || ''), semana = String(d.semana || '');
  if (!puedeEditarTienda_(u, tienda)) throw err_('Solo puedes modificar el horario de tu tienda.');
  var hoy = hoy_(), actual = lunesDe_(hoy);
  if (semana !== actual && semana !== sumarDias_(actual, 7)) throw err_('Solo puedes modificar esta semana o la próxima.');
  if (abreParaJefe_(u, semana, semanaPublicada_(semana, tienda))) throw err_('El horario de la próxima semana se arma de miércoles a sábado.');
  var hasta = sumarDias_(semana, 6);
  var res = conLock_(function () {
    var todos = turnosDe_({ desde: semana, hasta: hasta });
    var antes = todos.filter(function (t) { return t.tienda === tienda; });
    if (versionTurnos_(antes) !== String(d.version || '')) throw err_('El horario cambió mientras lo editabas. Carga el actual y vuelve a hacer tus cambios.');
    var porId = {}, personas = {};
    antes.forEach(function (t) { porId[t.id] = t; });
    usuarios_().forEach(function (x) { personas[x.usuario] = x; });

    var vistos = {}, pedidos = d.turnos || [];
    if (!Array.isArray(pedidos) || pedidos.length > 300) throw err_('Datos no válidos.');
    var despues = pedidos.map(function (x) {
      var n = { id: String(x.id || ''), usuario: normUsuario_(x.usuario), fecha: String(x.fecha || ''), entrada: String(x.entrada || ''), salida: String(x.salida || '') };
      if (n.id && (!porId[n.id] || vistos[n.id])) throw err_('Hay un turno que ya no existe. Carga el horario actual.');
      if (n.id) vistos[n.id] = true;
      n.viejo = n.id ? porId[n.id] : null;
      n.cambio = !n.viejo || ['usuario', 'fecha', 'entrada', 'salida'].some(function (k) { return n.viejo[k] !== n[k]; });
      if (!n.cambio) { n.nombre = n.viejo.nombre; return n; }
      if (!esFecha_(n.fecha) || n.fecha < semana || n.fecha > hasta) throw err_('Hay un turno fuera de la semana.');
      if (n.fecha < hoy || (n.viejo && n.viejo.fecha < hoy)) throw err_('Los días que ya pasaron no se pueden modificar.');
      if (!esHora_(n.entrada) || !esHora_(n.salida) || minutos_(n.salida) <= minutos_(n.entrada)) throw err_('Revisa las horas: la salida debe ser después de la entrada.');
      var p = personas[n.usuario];
      if (!p || !p.activo) throw err_('Hay un turno de una persona que ya no está activa.');
      var eraSuyo = antes.some(function (t) { return t.usuario === n.usuario; });
      if (!eraSuyo && (p.tienda !== tienda || !esPersonal_(p))) throw err_(p.nombre + ' no es de esta tienda.');
      n.nombre = p.nombre;
      return n;
    });
    var quitados = antes.filter(function (t) { return !vistos[t.id]; });
    if (quitados.some(function (t) { return t.fecha < hoy; })) throw err_('Los días que ya pasaron no se pueden modificar.');

    /* Nadie queda con dos turnos a la misma hora, tampoco en otra tienda. */
    var otros = todos.filter(function (t) { return t.tienda !== tienda; });
    despues.forEach(function (n, i) {
      if (!n.cambio) return;
      var ch = despues.filter(function (x, k) { return k !== i && x.usuario === n.usuario && seCruzan_(x, n); })[0]
        || otros.filter(function (x) { return x.usuario === n.usuario && seCruzan_(x, n); })[0];
      if (ch) throw err_(n.nombre + ' queda con dos turnos que chocan el ' + DIAS[diaSemana_(n.fecha)] + (ch.tienda ? ' (tiene otro en ' + ch.tienda + ')' : '') + '.');
    });

    var marca = u.nombre + ' ' + ahora_().slice(0, 16), tocados = {}, nuevos = [], cambiados = 0;
    var h = libro_().getSheetByName(HOJA.TURNOS);
    var cab = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim(); });
    despues.forEach(function (n) {
      if (!n.cambio) return;
      var fila = { 'Semana': semana, 'Fecha': n.fecha, 'Día': DIAS[diaSemana_(n.fecha)], 'Tienda': tienda, 'Usuario': n.usuario, 'Nombre': n.nombre,
        'Entrada': n.entrada, 'Salida': n.salida, 'Horas': horasEntre_(n.entrada, n.salida) };
      if (!n.viejo) { fila['ID'] = 'T-' + id_(); fila['Nota'] = 'Creado por ' + marca; nuevos.push(fila); return; }
      cambiados++;
      tocados[n.id] = true;
      fila['Nota'] = ((n.viejo.nota ? n.viejo.nota + ' · ' : '') + 'Modificado por ' + marca + ' (antes: ' + n.viejo.nombre + ', ' + textoTurno_(n.viejo) + ')').slice(-900);
      var r = h.getRange(n.viejo._fila, 1, 1, cab.length), vals = r.getValues()[0];
      cab.forEach(function (c, k) { if (fila[c] !== undefined) vals[k] = fila[c]; });
      r.setValues([vals]);
    });
    agregar_(HOJA.TURNOS, nuevos);
    borrarFilas_(HOJA.TURNOS, quitados.map(function (t) { tocados[t.id] = true; return t._fila; }));

    /* Un pedido de cambio sobre un turno que el jefe movió ya no se puede aplicar. */
    var canceladas = 0;
    leer_(HOJA.SOLICITUDES).map(solicitudDeFila_).forEach(function (s) {
      if (s.estado !== 'Pendiente' || !(tocados[s.idTurno] || tocados[s.idTurnoCompanero])) return;
      actualizar_(HOJA.SOLICITUDES, s._fila, { 'Estado': 'Cancelada', 'Respondida': ahora_(), 'Respuesta': 'El jefe de tienda cambió el horario.' });
      canceladas++;
    });
    SpreadsheetApp.flush();
    return { cambiados: cambiados, creados: nuevos.length, quitados: quitados.length, canceladas: canceladas };
  });
  var out = equipoHorario_(u, { tienda: tienda, semana: semana });
  out.resultado = res;
  return out;
}

/* El gerente puede publicar una semana antes del domingo, SOLO para esa tienda. */
function equipoPublicar_(u, d) {
  soloJefe_(u);
  var tienda = String(d.tienda || ''), semana = String(d.semana || '');
  if (!esGerente_(u)) throw err_('El horario se publica solo el domingo.');
  var actual = lunesDe_(hoy_());
  if (semana !== actual && semana !== sumarDias_(actual, 7)) throw err_('Solo puedes publicar esta semana o la próxima.');
  conLock_(function () {
    if (semanaPublicada_(semana, tienda)) return;
    var turnos = turnosDe_({ tienda: tienda, desde: semana, hasta: sumarDias_(semana, 6) });
    if (!turnos.length) throw err_('Agrega al menos un turno antes de publicar.');
    if (versionTurnos_(turnos) !== String(d.version || '')) throw err_('El horario cambió mientras lo veías. Carga el actual, revísalo y publícalo.');
    var datos = { 'Semana': semana, 'Estado': 'Publicado', 'Publicado el': ahora_().slice(0, 16), 'Tienda': tienda, 'Publicado por': u.nombre };
    var fila = leer_(HOJA.SEMANAS).filter(function (r) { return String(r['Semana']) === semana && r['Tienda'] === tienda; })[0];
    if (fila) actualizar_(HOJA.SEMANAS, fila._fila, datos); else agregar_(HOJA.SEMANAS, [datos]);
    SpreadsheetApp.flush();
  });
  return equipoHorario_(u, { tienda: tienda, semana: semana });
}

/* Quién abrió y quién cerró, día por día (últimos 14 días). */
function equipoRegistro_(u, d) {
  soloJefe_(u);
  var v = esGerente_(u) ? tiendaVista_(u, d.tienda) : { tienda: tiendaPermitida_(u), tiendas: [u.tienda] };
  var hoy = hoy_(), desde = sumarDias_(hoy, -13), dias = {}, lista = [];
  for (var i = 0; i < 14; i++) { var f = sumarDias_(hoy, -i); dias[f] = { fecha: f, aperturas: [], cierres: [] }; lista.push(dias[f]); }
  leer_(HOJA.APERTURAS).forEach(function (r) {
    var x = dias[String(r['Fecha'])];
    if (!x || r['Tienda'] !== v.tienda) return;
    x.aperturas.push({ nombre: String(r['Nombre']), hora: String(r['Hora de llegada']).slice(0, 5), pendientes: String(r['Tareas pendientes'] || ''),
      observaciones: String(r['Observaciones'] || '') });
  });
  cierresDeTienda_(v.tienda).forEach(function (r) {
    var x = dias[String(r['Fecha de cierre'])];
    if (!x) return;
    x.cierres.push({ tipo: tipoCierre_(r), nombre: String(r['Encargado']), hora: String(r['Enviado']).slice(11, 16), alertas: String(r['Alertas'] || '') });
  });
  return { hoy: hoy, desde: desde, tienda: v.tienda, tiendas: v.tiendas, dias: lista };
}
