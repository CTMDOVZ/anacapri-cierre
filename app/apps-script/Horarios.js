/* ---------- Disponibilidad y horarios ---------- */

/* Para probar cualquier día: las cuentas "prueba.…" escritas en el ajuste ven la disponibilidad como si fuera lunes. */
function simulaLunes_(u) {
  if (!u || String(u.usuario).indexOf('prueba.') !== 0) return false;
  return ajuste_('Simular lunes para', '').toLowerCase().split(',').map(function (x) { return x.trim(); }).indexOf(u.usuario) >= 0;
}

/* La disponibilidad se envía los días configurados (lunes y martes) para la semana siguiente. */
function ventanaDisponibilidad_(u) {
  var hoy = simulaLunes_(u) ? lunesDe_(hoy_()) : hoy_();
  var permitidos = ajuste_('Días de disponibilidad', 'lunes,martes').toLowerCase().split(',')
    .map(function (x) { return x.trim().replace('miercoles', 'miércoles').replace('sabado', 'sábado'); })
    .map(function (x) { return DIAS.indexOf(x); }).filter(function (i) { return i >= 0; }).sort();
  var idx = diaSemana_(hoy), lunes = lunesDe_(hoy);
  var abierta = permitidos.indexOf(idx) >= 0;
  var ultimo = permitidos.length ? permitidos[permitidos.length - 1] : 1;
  var abre = null;
  for (var k = 1; k <= 7 && permitidos.length; k++) {
    var f = sumarDias_(hoy, k);
    if (permitidos.indexOf(diaSemana_(f)) >= 0) { abre = f; break; }
  }
  return { abierta: abierta, semana: sumarDias_(lunes, 7), hasta: sumarDias_(lunes, ultimo), abre: abre,
    dias: permitidos.map(function (i) { return DIAS[i]; }) };
}

function envioDisponibilidad_(semana, usuario) {
  return leer_(HOJA.DISP_ENVIOS).filter(function (r) { return r['Semana'] === semana && r['Usuario'] === usuario; })[0] || null;
}

function horarioTienda_(tienda) {
  var t = tiendas_().filter(function (x) { return x.nombre === tienda; })[0];
  return t ? t.horas : ['', '', '', '', '', '', ''];
}

/* Horas que la persona deja libres dentro del horario de la tienda. */
function horasLibres_(semana, bloques, horasTienda) {
  var total = 0;
  for (var i = 0; i < 7; i++) {
    var f = sumarDias_(semana, i), span = String(horasTienda[i] || '').split('-');
    if (span.length !== 2 || !esHora_(span[0]) || !esHora_(span[1])) continue;
    var a = minutos_(span[0]), b = minutos_(span[1]);
    var libres = b - a;
    var delDia = bloques.filter(function (x) { return x.fecha === f; });
    if (delDia.some(function (x) { return x.todoElDia; })) continue;
    var tapado = [];
    delDia.forEach(function (x) {
      var d = Math.max(a, minutos_(x.desde)), h = Math.min(b, minutos_(x.hasta));
      if (h > d) tapado.push([d, h]);
    });
    tapado.sort(function (p, q) { return p[0] - q[0]; });
    var cubierto = 0, finAnt = -1;
    tapado.forEach(function (p) {
      var d = Math.max(p[0], finAnt);
      if (p[1] > d) { cubierto += p[1] - d; finAnt = p[1]; }
    });
    total += Math.max(0, libres - cubierto);
  }
  return Math.round(total / 6) / 10;
}

function maxDiasRestriccion_() { return Math.max(1, Number(ajuste_('Máx. días con restricción', '2')) || 2); }

function disponibilidadObtener_(u) {
  var v = ventanaDisponibilidad_(u);
  var semana = v.semana;
  var envio = envioDisponibilidad_(semana, u.usuario);
  var bloques = leer_(HOJA.DISPONIBILIDAD).filter(function (r) { return r['Semana'] === semana && r['Usuario'] === u.usuario; })
    .map(function (r) {
      var todo = r['Todo el día'] === true || String(r['Todo el día']).toUpperCase() === 'TRUE' || r['Todo el día'] === 'Sí';
      return { fecha: String(r['Fecha']), todoElDia: todo, desde: String(r['Desde'] || ''), hasta: String(r['Hasta'] || '') };
    });
  var horas = horarioTienda_(u.tienda);
  return {
    abierta: v.abierta, semana: semana, hasta: v.hasta, abre: v.abre, diasVentana: v.dias,
    dias: [0, 1, 2, 3, 4, 5, 6].map(function (i) { return { fecha: sumarDias_(semana, i), nombre: DIAS[i], tienda: horas[i] }; }),
    horasContrato: u.horas, contrato: u.contrato, tienda: u.tienda, maxDias: maxDiasRestriccion_(),
    enviado: envio ? { cuando: String(envio['Enviado']),
      comentario: String(envio['Comentario'] || ''), horasLibres: Number(envio['Horas libres (aprox.)']) || 0 } : null,
    bloques: bloques
  };
}

function disponibilidadGuardar_(u, d) {
  var v = ventanaDisponibilidad_(u);
  if (!v.abierta) throw err_('La disponibilidad solo se puede enviar ' + v.dias.join(' y ') + '.');
  var semana = v.semana, fechas = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return sumarDias_(semana, i); });
  var bloques = (d.bloques || []).map(function (b) {
    var f = String(b.fecha || '');
    if (fechas.indexOf(f) < 0) throw err_('Hay un día que no es de la semana que toca.');
    if (b.todoElDia) return { fecha: f, todoElDia: true, desde: '', hasta: '' };
    var desde = String(b.desde || ''), hasta = String(b.hasta || '');
    if (!esHora_(desde) || !esHora_(hasta)) throw err_('Revisa las horas del ' + DIAS[fechas.indexOf(f)] + '.');
    if (minutos_(hasta) <= minutos_(desde)) throw err_('El ' + DIAS[fechas.indexOf(f)] + ': la hora "hasta" debe ser después de "desde".');
    return { fecha: f, todoElDia: false, desde: desde, hasta: hasta };
  });
  if (bloques.length > 40) throw err_('Son demasiados bloques. Simplifica tu disponibilidad.');
  var diasMarcados = {};
  bloques.forEach(function (b) { diasMarcados[b.fecha] = true; });
  var max = maxDiasRestriccion_();
  if (Object.keys(diasMarcados).length > max) throw err_('Ya alcanzaste el máximo de ' + max + ' días con restricción. Quita uno para poder marcar otro.');
  var libres = horasLibres_(semana, bloques, horarioTienda_(u.tienda));
  var enviado = ahora_();
  conLock_(function () {
    var viejas = leer_(HOJA.DISPONIBILIDAD).filter(function (r) { return r['Semana'] === semana && r['Usuario'] === u.usuario; })
      .map(function (r) { return r._fila; });
    borrarFilas_(HOJA.DISPONIBILIDAD, viejas);
    var viejos = leer_(HOJA.DISP_ENVIOS).filter(function (r) { return r['Semana'] === semana && r['Usuario'] === u.usuario; })
      .map(function (r) { return r._fila; });
    borrarFilas_(HOJA.DISP_ENVIOS, viejos);
    agregar_(HOJA.DISPONIBILIDAD, bloques.map(function (b) {
      return [semana, u.usuario, u.nombre, u.tienda, b.fecha, DIAS[fechas.indexOf(b.fecha)], b.todoElDia ? 'Sí' : '', b.desde, b.hasta, enviado];
    }));
    agregar_(HOJA.DISP_ENVIOS, [{ 'Semana': semana, 'Usuario': u.usuario, 'Nombre': u.nombre, 'Tienda': u.tienda, 'Contrato': u.contrato,
      'Horas semana': u.horas, 'Comentario': texto_(d.comentario, 300), 'Horas libres (aprox.)': libres, 'Enviado': enviado }]);
  });
  return disponibilidadObtener_(u);
}

/* ---------- Turnos publicados ---------- */

/* El horario de cada semana se entrega el domingo anterior: desde ese día se publica solo. */
function yaSeEntrega_(lunes) { return hoy_() >= sumarDias_(lunes, -1); }

/* Semanas publicadas de una tienda: {lunes: true}. Son las que ya se entregaron y tienen turnos, más las que el
 * gerente publicó antes (hoja Semanas; una fila sin tienda vale para todas). Con filas, solo mira esa hoja. */
function semanasPublicadas_(tienda, filas) {
  var set = {};
  if (!filas) leer_(HOJA.TURNOS).forEach(function (r) {
    if (r['Tienda'] !== tienda || !r['Fecha'] || !r['Usuario']) return;
    var lunes = lunesDe_(String(r['Fecha']));
    if (!set[lunes] && yaSeEntrega_(lunes)) set[lunes] = true;
  });
  (filas || leer_(HOJA.SEMANAS)).forEach(function (r) {
    var t = String(r['Tienda'] || '');
    if (/publicad/i.test(String(r['Estado'])) && (!t || t === tienda)) set[String(r['Semana'])] = true;
  });
  return set;
}

function semanaPublicada_(lunes, tienda) { return !!semanasPublicadas_(tienda)[lunes]; }

function turnoDeFila_(r) {
  var entrada = String(r['Entrada'] || ''), salida = String(r['Salida'] || '');
  return {
    id: String(r['ID'] || ''), semana: String(r['Semana'] || lunesDe_(String(r['Fecha']))), fecha: String(r['Fecha']),
    tienda: String(r['Tienda'] || ''), usuario: normUsuario_(r['Usuario']), nombre: String(r['Nombre'] || r['Usuario'] || ''),
    entrada: entrada, salida: salida,
    horas: Number(r['Horas']) || (esHora_(entrada) && esHora_(salida) ? horasEntre_(entrada, salida) : 0),
    nota: String(r['Nota'] || ''), _fila: r._fila
  };
}

/* filtro: {usuario, tienda, desde, hasta, soloPublicados} */
function turnosDe_(filtro) {
  var filas = filtro.soloPublicados ? leer_(HOJA.SEMANAS) : null, pub = {};
  return leer_(HOJA.TURNOS).filter(function (r) { return r['Fecha'] && r['Usuario']; }).map(turnoDeFila_).filter(function (t) {
    if (filas && !yaSeEntrega_(lunesDe_(t.fecha)) && !(pub[t.tienda] = pub[t.tienda] || semanasPublicadas_(t.tienda, filas))[lunesDe_(t.fecha)]) return false;
    if (filtro.usuario && t.usuario !== filtro.usuario) return false;
    if (filtro.tienda && t.tienda !== filtro.tienda) return false;
    if (filtro.desde && t.fecha < filtro.desde) return false;
    if (filtro.hasta && t.fecha > filtro.hasta) return false;
    return true;
  }).sort(function (a, b) { return (a.fecha + a.entrada).localeCompare(b.fecha + b.entrada); });
}

function limpiarTurno_(t) { var c = {}; for (var k in t) if (k !== '_fila') c[k] = t[k]; return c; }

function horarioObtener_(u, d) {
  var hoy = hoy_(), actual = lunesDe_(hoy), siguiente = sumarDias_(actual, 7);
  var tienda = (esGerente_(u) && d.tienda) ? String(d.tienda) : u.tienda;
  var pub = semanasPublicadas_(tienda);
  var semanas = [{ lunes: actual, publicado: !!pub[actual], etiqueta: 'Esta semana' },
                 { lunes: siguiente, publicado: !!pub[siguiente], etiqueta: 'Próxima semana' }];
  var semana = (d.semana === siguiente || d.semana === actual) ? d.semana
    : ((pub[siguiente] && (!pub[actual] || diaSemana_(hoy) === 6)) ? siguiente : actual);  /* sin elegir: la que sirve más */
  var base = { hoy: hoy, semana: semana, semanas: semanas, tienda: tienda, miUsuario: u.usuario,
    tiendas: esGerente_(u) ? tiendas_().map(function (t) { return t.nombre; }) : [u.tienda],
    dias: [0, 1, 2, 3, 4, 5, 6].map(function (i) { return { fecha: sumarDias_(semana, i), nombre: DIAS[i] }; }),
    horasContrato: u.horas };
  if (!pub[semana]) { base.publicado = false; base.turnos = []; return base; }
  var hasta = sumarDias_(semana, 6);
  var turnos = turnosDe_({ tienda: tienda, desde: semana, hasta: hasta });
  turnosDe_({ usuario: u.usuario, desde: semana, hasta: hasta, soloPublicados: true }).forEach(function (t) {
    if (!turnos.some(function (x) { return x.id === t.id; })) turnos.push(t);
  });
  var abiertas = {};
  leer_(HOJA.SOLICITUDES).forEach(function (s) {
    if (['Pendiente', 'Registrada'].indexOf(String(s['Estado'])) >= 0 && s['ID turno']) {
      abiertas[s['ID turno']] = { tipo: String(s['Tipo']), estado: String(s['Estado']) };
    }
  });
  base.publicado = true;
  base.turnos = turnos.map(function (t) { var c = limpiarTurno_(t); c.solicitud = abiertas[t.id] || null; return c; });
  return base;
}
