/* ---------- Solicitudes sobre un turno ya publicado ----------
 * Cambio de turno: otro compañero cubre el turno (o lo intercambian). Es oficial cuando el compañero acepta.
 * Permiso por horas: no podrá estar parte del turno. Requiere justificación; la foto es opcional.
 * Inasistencia: no podrá ir a todo el turno. Requiere justificación; la foto es opcional.
 */

var TIPOS = { cambio: 'Cambio de turno', permiso: 'Permiso por horas', inasistencia: 'Inasistencia' };

function turnoPorId_(id) {
  if (!id) return null;
  var r = leer_(HOJA.TURNOS).filter(function (x) { return String(x['ID']) === String(id); })[0];
  return r ? turnoDeFila_(r) : null;
}

function textoTurno_(t) {
  return t ? (DIAS[diaSemana_(t.fecha)] + ' ' + t.fecha.slice(8, 10) + '/' + t.fecha.slice(5, 7) + ' · ' + t.entrada + '–' + t.salida) : '';
}

function solicitudDeFila_(r) {
  return {
    id: String(r['ID']), creada: String(r['Creada']), tipo: String(r['Tipo']), estado: String(r['Estado']),
    usuario: String(r['Usuario']), nombre: String(r['Nombre']), tienda: String(r['Tienda']), fecha: String(r['Fecha']),
    turno: String(r['Turno']), idTurno: String(r['ID turno']), desde: String(r['Desde'] || ''), hasta: String(r['Hasta'] || ''),
    companero: String(r['Compañero'] || ''), nombreCompanero: String(r['Nombre compañero'] || ''),
    turnoCompanero: String(r['Turno del compañero'] || ''), idTurnoCompanero: String(r['ID turno compañero'] || ''),
    motivo: String(r['Motivo / mensaje'] || ''), foto: String(r['Foto'] || ''),
    respondida: String(r['Respondida'] || ''), respuesta: String(r['Respuesta'] || ''), _fila: r._fila
  };
}

function solicitudesListar_(u) {
  var desde = sumarDias_(hoy_(), -60);
  var todas = leer_(HOJA.SOLICITUDES).map(solicitudDeFila_).filter(function (s) { return s.fecha >= desde; });
  var limpiar = function (s) { var c = {}; for (var k in s) if (k !== '_fila') c[k] = s[k]; return c; };
  var hoy = hoy_(), hasta = sumarDias_(lunesDe_(hoy), 13);
  return {
    mias: todas.filter(function (s) { return s.usuario === u.usuario; }).reverse().map(limpiar),
    recibidas: todas.filter(function (s) { return s.companero === u.usuario; }).reverse().map(limpiar),
    misTurnos: turnosDe_({ usuario: u.usuario, desde: hoy, hasta: hasta, soloPublicados: true }).map(limpiarTurno_),
    equipo: equipo_(u.tienda).filter(function (x) { return x.usuario !== u.usuario && mismoContrato_(x, u); }),
    turnosEquipo: turnosDe_({ tienda: u.tienda, desde: hoy, hasta: hasta, soloPublicados: true })
      .filter(function (t) { return t.usuario !== u.usuario; }).map(limpiarTurno_)
  };
}

function solicitudesCrear_(u, d) {
  var tipo = TIPOS[d.tipo];
  if (!tipo) throw err_('Elige el tipo de solicitud.');
  return conLock_(function () {
    var t = turnoPorId_(d.idTurno);
    if (!t || t.usuario !== u.usuario) throw err_('Ese turno ya no es tuyo. Actualiza la página.');
    if (!semanaPublicada_(lunesDe_(t.fecha))) throw err_('Ese horario todavía no está publicado.');
    if (t.fecha < hoy_()) throw err_('Ese turno ya pasó.');
    var abiertas = leer_(HOJA.SOLICITUDES).map(solicitudDeFila_).filter(function (s) {
      return s.idTurno === t.id && s.usuario === u.usuario && (s.estado === 'Pendiente' || s.estado === 'Registrada');
    });
    if (abiertas.length) throw err_('Ya enviaste una solicitud para ese turno (' + abiertas[0].tipo.toLowerCase() + ').');

    var fila = { 'ID': id_(), 'Creada': ahora_(), 'Tipo': tipo, 'Usuario': u.usuario, 'Nombre': u.nombre, 'Tienda': t.tienda,
      'Fecha': t.fecha, 'Turno': textoTurno_(t), 'ID turno': t.id };
    var motivo = texto_(d.motivo, 500);

    if (d.tipo === 'cambio') {
      var c = buscarUsuario_(d.companero);
      if (!c || !c.activo || c.usuario === u.usuario) throw err_('Elige al compañero con quien quieres cambiar.');
      if (!mismoContrato_(c, u)) throw err_('Solo puedes cambiar con compañeros que también son ' + (u.contrato || 'de tu mismo contrato') + '.');
      var tc = null;
      if (d.idTurnoCompanero) {
        tc = turnoPorId_(d.idTurnoCompanero);
        if (!tc || tc.usuario !== c.usuario || tc.fecha < hoy_()) throw err_('Ese turno de tu compañero ya no está disponible.');
      }
      /* Que el cambio se pueda aplicar: nadie queda con dos turnos el mismo día. */
      var choqueC = turnosDe_({ usuario: c.usuario, desde: t.fecha, hasta: t.fecha }).filter(function (x) { return (!tc || x.id !== tc.id) && seCruzan_(x, t); });
      if (choqueC.length) throw err_(c.nombre + ' ya tiene un turno que se cruza con ese horario (' + choqueC[0].entrada + '–' + choqueC[0].salida + '). Intercambia ese turno suyo o elige a otra persona.');
      if (tc) {
        var choqueU = turnosDe_({ usuario: u.usuario, desde: tc.fecha, hasta: tc.fecha }).filter(function (x) { return x.id !== t.id && seCruzan_(x, tc); });
        if (choqueU.length) throw err_('Ese turno se cruza con otro tuyo del ' + DIAS[diaSemana_(tc.fecha)] + '. Elige otro turno de ' + c.nombre.split(' ')[0] + '.');
      }
      fila['Estado'] = 'Pendiente';
      fila['Compañero'] = c.usuario;
      fila['Nombre compañero'] = c.nombre;
      fila['Turno del compañero'] = tc ? textoTurno_(tc) : 'Solo me cubre';
      fila['ID turno compañero'] = tc ? tc.id : '';
      fila['Motivo / mensaje'] = motivo;
    } else {
      if (motivo.length < 5) throw err_('Escribe el motivo (tu justificación).');
      if (d.tipo === 'permiso') {
        var desde = String(d.desde || ''), hasta = String(d.hasta || '');
        if (!esHora_(desde) || !esHora_(hasta) || minutos_(hasta) <= minutos_(desde)) throw err_('Revisa desde qué hora y hasta qué hora no podrás estar.');
        if (minutos_(desde) < minutos_(t.entrada) || minutos_(hasta) > minutos_(t.salida)) throw err_('Las horas deben estar dentro de tu turno (' + t.entrada + '–' + t.salida + ').');
        fila['Desde'] = desde;
        fila['Hasta'] = hasta;
      }
      fila['Estado'] = 'Registrada';
      fila['Motivo / mensaje'] = motivo;
      if (d.foto) fila['Foto'] = guardarFoto_(d.foto, t.fecha + ' ' + u.nombre + ' - ' + tipo, 'JUSTIFICACIONES');
    }
    agregar_(HOJA.SOLICITUDES, [fila]);
    return { ok: true, estado: fila['Estado'] };
  });
}

/* El compañero acepta o rechaza un cambio de turno. Si acepta, el horario cambia en ese momento. */
function solicitudesResponder_(u, d) {
  return conLock_(function () {
    var s = leer_(HOJA.SOLICITUDES).map(solicitudDeFila_).filter(function (x) { return x.id === String(d.id); })[0];
    if (!s || s.companero !== u.usuario) throw err_('No encontramos esa solicitud.');
    if (s.estado !== 'Pendiente') throw err_('Esa solicitud ya fue ' + s.estado.toLowerCase() + '.');
    var respuesta = texto_(d.respuesta, 300);
    if (!d.acepta) {
      actualizar_(HOJA.SOLICITUDES, s._fila, { 'Estado': 'Rechazada', 'Respondida': ahora_(), 'Respuesta': respuesta });
      return { ok: true, estado: 'Rechazada' };
    }
    var pide = buscarUsuario_(s.usuario);
    if (pide && !mismoContrato_(pide, u)) throw err_('Solo se puede cambiar entre compañeros con el mismo contrato (Part con Part, Full con Full).');
    var ta = turnoPorId_(s.idTurno);
    if (!ta || ta.usuario !== s.usuario) throw err_('El turno de ' + s.nombre + ' ya cambió. No se puede aplicar.');
    if (ta.fecha < hoy_()) throw err_('Ese turno ya pasó.');
    var tb = null;
    if (s.idTurnoCompanero) {
      tb = turnoPorId_(s.idTurnoCompanero);
      if (!tb || tb.usuario !== u.usuario) throw err_('Tu turno ofrecido ya cambió. No se puede aplicar.');
    }
    var choqueB = turnosDe_({ usuario: u.usuario, desde: ta.fecha, hasta: ta.fecha })
      .filter(function (x) { return (!tb || x.id !== tb.id) && seCruzan_(x, ta); });
    if (choqueB.length) throw err_('Ese turno se cruza con otro tuyo (' + choqueB[0].entrada + '–' + choqueB[0].salida + '). No se puede aplicar.');
    if (tb) {
      var choqueA = turnosDe_({ usuario: s.usuario, desde: tb.fecha, hasta: tb.fecha }).filter(function (x) { return x.id !== ta.id && seCruzan_(x, tb); });
      if (choqueA.length) throw err_(s.nombre + ' ya tiene un turno que se cruza con el tuyo. No se puede intercambiar.');
    }
    var cambio = 'Cambio aceptado ' + ahora_().slice(0, 16);
    actualizar_(HOJA.TURNOS, ta._fila, { 'Usuario': u.usuario, 'Nombre': u.nombre, 'Nota': (ta.nota ? ta.nota + ' · ' : '') + cambio + ' (antes: ' + s.nombre + ')' });
    if (tb) {
      var a = buscarUsuario_(s.usuario);
      actualizar_(HOJA.TURNOS, tb._fila, { 'Usuario': s.usuario, 'Nombre': a ? a.nombre : s.nombre, 'Nota': (tb.nota ? tb.nota + ' · ' : '') + cambio + ' (antes: ' + u.nombre + ')' });
    }
    actualizar_(HOJA.SOLICITUDES, s._fila, { 'Estado': 'Aceptada', 'Respondida': ahora_(), 'Respuesta': respuesta });
    agregar_(HOJA.CAMBIOS, [{ 'Fecha del cambio': ahora_(), 'ID solicitud': s.id, 'Tienda': ta.tienda, 'Contrato': u.contrato,
      'Pidió el cambio': s.nombre, 'Turno que entregó': textoTurno_(ta), 'Aceptó': u.nombre,
      'Turno que entregó a cambio': tb ? textoTurno_(tb) : 'Solo cubrió', 'Mensaje': s.motivo || '', 'Respuesta': respuesta }]);
    return { ok: true, estado: 'Aceptada' };
  });
}

function solicitudesCancelar_(u, d) {
  return conLock_(function () {
    var s = leer_(HOJA.SOLICITUDES).map(solicitudDeFila_).filter(function (x) { return x.id === String(d.id); })[0];
    if (!s || s.usuario !== u.usuario) throw err_('No encontramos esa solicitud.');
    if (s.estado !== 'Pendiente') throw err_('Solo puedes cancelar un cambio que tu compañero aún no responde.');
    actualizar_(HOJA.SOLICITUDES, s._fila, { 'Estado': 'Cancelada', 'Respondida': ahora_() });
    return { ok: true };
  });
}

/* Dos turnos chocan solo si son el mismo día y sus horas se cruzan (apertura y cierre el mismo día sí se puede). */
function seCruzan_(a, b) {
  return a.fecha === b.fecha && minutos_(a.entrada) < minutos_(b.salida) && minutos_(b.entrada) < minutos_(a.salida);
}
