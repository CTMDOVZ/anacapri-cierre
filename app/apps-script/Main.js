/**
 * Anacapri App (dev) · servidor
 * Una sola puerta de entrada: api({accion, token, datos}).
 * La usan la página dentro de Apps Script (google.script.run) y la página publicada fuera de Google (POST).
 */

var VERSION = 'dev-0.1';
var TZ = 'America/Lima';

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.api === 'ping') return json_({ ok: true, data: { version: VERSION, hoy: hoy_() } });
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Anacapri')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Datos no válidos.' }); }
  return json_(api(req));
}

var RUTAS = {
  'sesion': function (u) { return { perfil: perfil_(u) }; },
  'salir': salir_,
  'cuenta.clave': cambiarClave_,
  'inicio': inicio_,
  'disponibilidad.obtener': disponibilidadObtener_,
  'disponibilidad.guardar': disponibilidadGuardar_,
  'horario.obtener': horarioObtener_,
  'equipo.horario': equipoHorario_,
  'equipo.guardar': equipoGuardar_,
  'equipo.publicar': equipoPublicar_,
  'equipo.registro': equipoRegistro_,
  'solicitudes.listar': solicitudesListar_,
  'solicitudes.crear': solicitudesCrear_,
  'solicitudes.responder': solicitudesResponder_,
  'solicitudes.cancelar': solicitudesCancelar_,
  'cierre.config': cierreConfig_,
  'cierre.guardar': cierreGuardar_,
  'cierres.ver': cierresVer_,
  'cierres.foto': cierresFoto_,
  'apertura.config': aperturaConfig_,
  'apertura.guardar': aperturaGuardar_
};

/* El dueño solo mira: cierres y horarios de todas las tiendas. */
var RUTAS_DUENO = ['sesion', 'salir', 'cuenta.clave', 'inicio', 'cierres.ver', 'cierres.foto', 'equipo.horario'];

/* Solo leen (o, como el login, se pueden repetir sin riesgo): si Google falla un momento, se intentan otra vez. */
var REPETIBLES = ['login', 'sesion', 'inicio', 'disponibilidad.obtener', 'horario.obtener', 'equipo.horario', 'equipo.registro',
  'solicitudes.listar', 'cierre.config', 'cierres.ver', 'cierres.foto', 'apertura.config'];

function api(req) {
  req = req || {};
  try { return atender_(req); } catch (err) {
    if (!esAviso_(err) && REPETIBLES.indexOf(String(req.accion || '')) >= 0) {
      console.warn('Se repite ' + req.accion + ': ' + ((err && err.message) || err));
      Utilities.sleep(700);
      try { return atender_(req); } catch (err2) { err = err2; }
    }
    return { ok: false, error: mensajeError_(err) };
  }
}

function esAviso_(err) { return String((err && err.message) || err).indexOf('APP:') === 0; }

function mensajeError_(err) {
  var m = String((err && err.message) || err);
  if (esAviso_(err)) return m.slice(4);
  console.error((err && err.stack) || m);
  if (/permiso necesario para acceder al documento|permission to access the requested document|storage quota|almacenamiento/i.test(m))
    return 'No se guardó: la cuenta de Google de la app no deja guardar, seguramente porque se quedó sin espacio. Avisa al gerente.';
  return 'Google no respondió. Espera un momento y vuelve a intentar.';
}

function atender_(req) {
  asegurarHojas_();
  var accion = String(req.accion || '');
  var datos = req.datos || {};
  if (accion === 'login') return { ok: true, data: login_(datos) };
  var u = usuarioDeToken_(req.token);
  if (!u) return { ok: false, sesion: false, error: 'Tu sesión terminó. Vuelve a entrar.' };
  var fn = RUTAS[accion];
  if (!fn) throw err_('Acción desconocida.');
  if (u.debeCambiar && accion !== 'cuenta.clave' && accion !== 'sesion' && accion !== 'salir') {
    throw err_('Primero cambia tu contraseña.');
  }
  if (esDueno_(u) && RUTAS_DUENO.indexOf(accion) < 0) throw err_('Tu cuenta es solo para ver los cierres y los horarios.');
  return { ok: true, data: fn(u, datos, req.token) };
}

function err_(m) { return new Error('APP:' + m); }

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* Ejecutar UNA vez desde el editor (botón ▶) para dar permisos de Sheets y Drive. */
function autorizar() {
  asegurarHojas_(true);
  carpeta_('FACTURAS', 'Facturas Anacapri (dev)');
  carpeta_('JUSTIFICACIONES', 'Justificaciones Anacapri (dev)');
  carpeta_('APERTURAS', 'Aperturas Anacapri (dev)');
  return 'Listo';
}

/* ---------- Inicio ---------- */

/* Porcentaje usado de la cuenta de Google (Drive + Gmail + Fotos). Al 100 % Google deja leer, pero no guardar nada. */
function espacioUsado_() {
  try {
    var cache = CacheService.getScriptCache(), v = cache.get('espacio');
    if (v === null) {
      var q = Drive.About.get({ fields: 'storageQuota' }).storageQuota;
      v = String(Number(q.limit) ? Math.floor(Number(q.usage) / Number(q.limit) * 1000) / 10 : 0);
      cache.put('espacio', v, 900);
    }
    return Number(v);
  } catch (err) { console.error((err && err.message) || err); return 0; }
}

function inicio_(u) {
  if (esDueno_(u)) return { perfil: perfil_(u), hoy: hoy_() };
  var hoy = hoy_();
  var lunes = lunesDe_(hoy);
  var turnos = turnosDe_({ usuario: u.usuario, desde: hoy, hasta: sumarDias_(lunes, 13), soloPublicados: true }).map(limpiarTurno_);
  var deHoy = turnos.filter(function (t) { return t.fecha === hoy; });
  var proximo = turnos.filter(function (t) { return t.fecha > hoy; })[0] || null;
  var v = ventanaDisponibilidad_(u);
  var envio = v.abierta ? envioDisponibilidad_(v.semana, u.usuario) : null;
  var porResponder = leer_(HOJA.SOLICITUDES).filter(function (s) {
    return s['Compañero'] === u.usuario && s['Estado'] === 'Pendiente';
  }).length;
  return {
    perfil: perfil_(u),
    hoy: hoy,
    turnosHoy: deHoy,
    proximo: proximo,
    publicadoEstaSemana: semanaPublicada_(lunes, u.tienda),
    disponibilidad: { abierta: v.abierta, semana: v.semana, hasta: v.hasta, enviada: !!envio },
    porResponder: porResponder,
    espacio: esGerente_(u) ? espacioUsado_() : 0
  };
}
