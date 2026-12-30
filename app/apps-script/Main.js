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

function api(req) {
  try {
    req = req || {};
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
  } catch (err) {
    var m = String((err && err.message) || err);
    if (m.indexOf('APP:') === 0) return { ok: false, error: m.slice(4) };
    console.error((err && err.stack) || m);
    return { ok: false, error: 'Error del servidor. Intenta de nuevo.' };
  }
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
    porResponder: porResponder
  };
}
