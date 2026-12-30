/* ---------- Hojas del libro "Anacapri App (dev)" ---------- */

var HOJA = {
  USUARIOS: 'Usuarios',
  SESIONES: 'Sesiones',
  TIENDAS: 'Tiendas',
  AJUSTES: 'Ajustes',
  DISPONIBILIDAD: 'Disponibilidad',
  DISP_ENVIOS: 'Disponibilidad envíos',
  SEMANAS: 'Semanas',
  TURNOS: 'Turnos',
  SOLICITUDES: 'Solicitudes',
  CAMBIOS: 'Cambios de turno',
  CHECKLIST: 'Checklist apertura',
  APERTURAS: 'Aperturas',
  CONFIG: 'Configuración',
  CIERRES: 'Cierres',
  HELADOS: 'Helados',
  INSUMOS: 'Insumos',
  COMPRAS: 'Compras',
  MOVIMIENTOS: 'Movimientos de caja'
};

/* Títulos de cada hoja. "texto" = columnas que se guardan como texto (fechas y horas), para que Sheets no las convierta. */
var ESQUEMA = {
  'Usuarios': { cab: ['Usuario', 'Nombre', 'Rol', 'Contrato', 'Horas semana', 'Tienda', 'Activo', 'Debe cambiar clave', 'Sal', 'Clave (hash)', 'Creado', 'Último acceso'],
    texto: [1, 2, 9, 10, 11, 12], nota: 'Rol: Colaborador, Encargado, Jefe de tienda, Dueño (solo ve los cierres de todas las tiendas) o Gerente. Contrato: Full (48 h) o Part (24 h). Para dar de baja a alguien, desmarca Activo.' },
  'Sesiones': { cab: ['Token (hash)', 'Usuario', 'Creada', 'Expira'], texto: [1, 2, 3, 4] },
  'Tiendas': { cab: ['Tienda', 'Dirección', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], texto: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    nota: 'Horario de atención al público por día, en formato 11:30-22:00. Vacío = cerrado.' },
  'Ajustes': { cab: ['Ajuste', 'Valor', 'Qué significa'], texto: [1, 2, 3] },
  'Disponibilidad': { cab: ['Semana', 'Usuario', 'Nombre', 'Tienda', 'Fecha', 'Día', 'Todo el día', 'Desde', 'Hasta', 'Enviado'],
    texto: [1, 2, 3, 4, 5, 6, 8, 9, 10], nota: 'Una fila por cada bloque en que la persona NO puede trabajar.' },
  'Disponibilidad envíos': { cab: ['Semana', 'Usuario', 'Nombre', 'Tienda', 'Contrato', 'Horas semana', 'Comentario', 'Horas libres (aprox.)', 'Enviado'],
    texto: [1, 2, 3, 4, 5, 7, 8, 10] },
  'Semanas': { cab: ['Semana', 'Estado', 'Publicado el', 'Nota', 'Tienda', 'Publicado por'], texto: [1, 2, 3, 4, 5, 6],
    nota: 'Estado: Borrador o Publicado. La gente solo ve los turnos de las semanas publicadas. Tienda vacía = todas las tiendas.' },
  'Turnos': { cab: ['ID', 'Semana', 'Fecha', 'Día', 'Tienda', 'Usuario', 'Nombre', 'Entrada', 'Salida', 'Horas', 'Nota'],
    texto: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11] },
  'Solicitudes': { cab: ['ID', 'Creada', 'Tipo', 'Estado', 'Usuario', 'Nombre', 'Tienda', 'Fecha', 'Turno', 'ID turno', 'Desde', 'Hasta',
    'Compañero', 'Nombre compañero', 'Turno del compañero', 'ID turno compañero', 'Motivo / mensaje', 'Foto', 'Respondida', 'Respuesta'],
    texto: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] },
  'Cambios de turno': { cab: ['Fecha del cambio', 'ID solicitud', 'Tienda', 'Contrato', 'Pidió el cambio', 'Turno que entregó',
    'Aceptó', 'Turno que entregó a cambio', 'Mensaje', 'Respuesta'], texto: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    nota: 'Registro de cada cambio de turno aceptado. Se llena solo; no hace falta editarlo.' },
  'Checklist apertura': { cab: ['Orden', 'Tarea', 'Tienda (vacío = todas)'], texto: [2, 3] },
  'Aperturas': { cab: ['ID', 'Fecha', 'Enviado', 'Tienda', 'Usuario', 'Nombre', 'Hora de llegada', 'Fondo de caja (S/)', 'Tareas hechas',
    'Tareas pendientes', 'Observaciones', 'Foto'], texto: [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12] },
  'Configuración': { cab: ['Tipo', 'Nombre', 'Unidad', 'Miraflores', 'Punta Hermosa', 'Asia', 'San Isidro'] },
  'Cierres': { cab: ['ID', 'Fecha de cierre', 'Enviado', 'Tienda', 'Encargado', 'Efectivo en caja (S/)', '¿Cuadró con POS?',
    'Faltó / Sobró', 'Diferencia (S/)', 'Motivo diferencia', 'N° compras', 'Total compras (S/)', '¿Falta sencillo?', 'Sencillo pedido',
    '¿Urgente?', 'Sabores sin stock', 'Insumos sin stock', 'Alertas', 'N° retiros', 'Total retiros (S/)', 'N° ingresos',
    'Total ingresos (S/)', 'Foto cierre Izipay', 'Usuario'], texto: [1, 2, 3] },
  'Helados': { cab: ['ID', 'Fecha de cierre', 'Tienda', 'Sabor', 'Cantidad', '¿Sin stock?', '¿Sabor nuevo?'], texto: [1, 2] },
  'Insumos': { cab: ['ID', 'Fecha de cierre', 'Tienda', 'Insumo', 'Unidad', 'Cantidad', '¿Sin stock?'], texto: [1, 2] },
  'Compras': { cab: ['ID', 'Fecha de cierre', 'Tienda', 'Encargado', 'Qué se compró', 'Sacado de caja (S/)', 'Costo (S/)',
    'Vuelto devuelto (S/)', 'Diferencia (S/)', '¿Cuadra?', '¿Registrada en POS?', 'Foto factura'], texto: [1, 2] },
  'Movimientos de caja': { cab: ['ID', 'Fecha de cierre', 'Tienda', 'Encargado del cierre', 'Tipo', 'Monto (S/)', 'Quién', 'Hora', 'Nota'],
    texto: [1, 2, 8] }
};

var ESQUEMA_V = '5';

var INICIAL = {
  'Tiendas': [
    ['San Isidro', 'Bernardo Monteagudo 204', '11:30-22:00', '11:30-22:00', '11:30-22:00', '11:30-22:00', '10:00-22:30', '10:00-22:30', '10:00-21:30'],
    ['Miraflores', 'Coronel Inclán 300', '12:00-22:00', '12:00-22:00', '12:00-22:00', '12:00-22:00', '12:00-22:30', '12:00-22:30', '12:00-21:30'],
    ['Punta Hermosa', 'Isla Ballesta 609', '10:30-22:00', '10:30-22:00', '10:30-22:00', '10:30-22:00', '10:30-23:00', '10:30-23:00', '10:30-22:00'],
    ['Asia', 'Boulevard de Asia', '12:00-22:00', '12:00-22:00', '12:00-22:00', '12:00-22:00', '12:00-22:00', '12:00-22:00', '12:00-21:00']
  ],
  'Ajustes': [
    ['Días de disponibilidad', 'lunes,martes', 'Días en que la gente puede enviar su disponibilidad para la semana siguiente.'],
    ['Máx. días con restricción', '2', 'Cuántos días por semana puede alguien marcar que no puede (todo el día o algunas horas).'],
    ['Horas Full', '48', 'Horas por semana de un contrato Full.'],
    ['Horas Part', '24', 'Horas por semana de un contrato Part.'],
    ['Días de sesión', '30', 'Cuántos días dura abierta la sesión en un celular.'],
    ['Simular lunes para', '', 'Solo para pruebas: cuentas "prueba.…" que ven la disponibilidad abierta cualquier día.']
  ],
  'Checklist apertura': [
    [1, 'Llegué y marqué mi ingreso', ''],
    [2, 'Prendí luces, música y equipos (POS, vitrina, máquina de café)', ''],
    [3, 'Revisé la temperatura de la vitrina y las congeladoras', ''],
    [4, 'Armé la vitrina con los sabores del día', ''],
    [5, 'Conté el fondo de caja', ''],
    [6, 'Limpié mesas, mostrador y vidrios', ''],
    [7, 'Revisé que haya conos, vasos, cucharitas y servilletas', ''],
    [8, 'Abrí la puerta a la hora', '']
  ]
};

function libro_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('LIBRO_ID');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw err_('El sistema no está configurado.');
  props.setProperty('LIBRO_ID', ss.getId());
  return ss;
}

/* Crea las hojas que falten (una sola vez por versión del esquema). */
function asegurarHojas_(forzar) {
  var props = PropertiesService.getScriptProperties();
  if (!forzar && props.getProperty('ESQUEMA_V') === ESQUEMA_V) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = libro_();
    ss.setSpreadsheetTimeZone(TZ);
    var usuariosNueva = !ss.getSheetByName(HOJA.USUARIOS);
    Object.keys(ESQUEMA).forEach(function (nombre) {
      var e = ESQUEMA[nombre];
      var h = ss.getSheetByName(nombre);
      var nueva = !h;
      if (!h) h = ss.insertSheet(nombre);
      var actual = h.getRange(1, 1, 1, e.cab.length).getValues()[0];
      for (var k = 0; k < e.cab.length; k++) {
        if (!actual[k]) h.getRange(1, k + 1).setValue(e.cab[k]).setFontWeight('bold').setBackground('#2F4E7A').setFontColor('#FFFFFF');
      }
      if (h.getFrozenRows() < 1) h.setFrozenRows(1);
      (e.texto || []).forEach(function (c) { h.getRange(2, c, h.getMaxRows() - 1, 1).setNumberFormat('@'); });
      if (nueva && INICIAL[nombre]) h.getRange(2, 1, INICIAL[nombre].length, INICIAL[nombre][0].length).setValues(INICIAL[nombre]);
      if (nueva && e.nota) h.getRange(1, 1).setNote(e.nota);
    });
    var u = ss.getSheetByName(HOJA.USUARIOS);
    if (usuariosNueva) u.getRange(2, 7, u.getMaxRows() - 1, 2).insertCheckboxes();  /* solo al crearla: no tocar a los usuarios que ya existen */
    var basura = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
    if (basura && ss.getSheets().length > 1 && basura.getLastRow() === 0) ss.deleteSheet(basura);
    props.setProperty('ESQUEMA_V', ESQUEMA_V);
  } finally {
    lock.releaseLock();
  }
}

/* Lee una hoja como lista de objetos {Título: valor}, con _fila = número de fila. */
function leer_(nombre) {
  var h = libro_().getSheetByName(nombre);
  var n = h.getLastRow();
  if (n < 2) return [];
  var datos = h.getRange(1, 1, n, h.getLastColumn()).getValues();
  var cab = datos[0].map(function (x) { return String(x).trim(); });
  var out = [];
  for (var i = 1; i < datos.length; i++) {
    var o = { _fila: i + 1 }, vacia = true;
    for (var k = 0; k < cab.length; k++) {
      if (!cab[k]) continue;
      var v = datos[i][k];
      if (v instanceof Date) v = Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
      if (v !== '' && v !== null) vacia = false;
      o[cab[k]] = typeof v === 'string' ? v.trim() : v;
    }
    if (!vacia) out.push(o);
  }
  return out;
}

/* Filas de un cierre (su ID va en la primera columna), sin leer la hoja entera. */
function filasDe_(nombre, id) {
  var h = libro_().getSheetByName(nombre), n = h.getLastRow(), a = -1, b = -1;
  if (n < 2 || !id) return [];
  h.getRange(2, 1, n - 1, 1).getValues().forEach(function (r, i) { if (String(r[0]) === id) { if (a < 0) a = i; b = i; } });
  if (a < 0) return [];
  var ancho = h.getLastColumn(), cab = h.getRange(1, 1, 1, ancho).getValues()[0].map(function (x) { return String(x).trim(); });
  return h.getRange(a + 2, 1, b - a + 1, ancho).getValues().filter(function (r) { return String(r[0]) === id; }).map(function (r) {
    var o = {};
    cab.forEach(function (c, k) { if (c) o[c] = r[k]; });
    return o;
  });
}

/* Agrega filas al final. Cada fila es un objeto {Título: valor} o una lista en el orden de los títulos. */
function agregar_(nombre, filas) {
  if (!filas.length) return;
  var h = libro_().getSheetByName(nombre);
  var cab = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim(); });
  var matriz = filas.map(function (f) {
    if (Array.isArray(f)) { var r = f.slice(); while (r.length < cab.length) r.push(''); return r.slice(0, cab.length); }
    return cab.map(function (c) { return f[c] === undefined ? '' : f[c]; });
  });
  h.getRange(h.getLastRow() + 1, 1, matriz.length, cab.length).setValues(matriz);
}

/* Cambia celdas de una fila ya existente: cambios = {Título: valor}. */
function actualizar_(nombre, fila, cambios) {
  var h = libro_().getSheetByName(nombre);
  var cab = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim(); });
  Object.keys(cambios).forEach(function (c) {
    var k = cab.indexOf(c);
    if (k >= 0) h.getRange(fila, k + 1).setValue(cambios[c]);
  });
}

function borrarFilas_(nombre, filas) {
  var h = libro_().getSheetByName(nombre);
  filas.slice().sort(function (a, b) { return b - a; }).forEach(function (f) { h.deleteRow(f); });
}

function ajuste_(clave, defecto) {
  var c = CacheService.getScriptCache();
  var k = 'aj_' + clave, v = c.get(k);
  if (v !== null) return v;
  var fila = leer_(HOJA.AJUSTES).filter(function (r) { return r['Ajuste'] === clave; })[0];
  v = fila ? String(fila['Valor']) : String(defecto == null ? '' : defecto);
  c.put(k, v, 300);
  return v;
}

function tiendas_() {
  return leer_(HOJA.TIENDAS).map(function (r) {
    return { nombre: r['Tienda'], direccion: r['Dirección'],
      horas: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(function (d) { return String(r[d] || ''); }) };
  }).filter(function (t) { return t.nombre; });
}

/* ---------- Fechas (siempre texto yyyy-MM-dd, hora de Lima) ---------- */

var DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

function hoy_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function ahora_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function horaAhora_() { return Utilities.formatDate(new Date(), TZ, 'HH:mm'); }
function fecha_(s) { var p = String(s).split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
function texto_fecha_(d) { return d.toISOString().slice(0, 10); }
function sumarDias_(s, n) { var d = fecha_(s); d.setUTCDate(d.getUTCDate() + n); return texto_fecha_(d); }
function diaSemana_(s) { return (fecha_(s).getUTCDay() + 6) % 7; } /* 0 = lunes … 6 = domingo */
function lunesDe_(s) { return sumarDias_(s, -diaSemana_(s)); }
function esFecha_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function esHora_(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || '')) || s === '24:00'; }
function minutos_(h) { var p = String(h).split(':'); return (+p[0]) * 60 + (+p[1]); }
function horasEntre_(a, b) { var m = minutos_(b) - minutos_(a); if (m < 0) m += 1440; return Math.round(m / 6) / 10; }

/* Fecha de cierre: lo enviado antes de las 5 a. m. cuenta para el día anterior. */
function fechaDeCierre_() {
  var d = new Date();
  var h = Number(Utilities.formatDate(d, TZ, 'H'));
  return Utilities.formatDate(new Date(d.getTime() - (h < 5 ? 864e5 : 0)), TZ, 'yyyy-MM-dd');
}

/* ---------- Utilidades ---------- */

function numero_(v) {
  var n = Number(v);
  if (!isFinite(n) || n < 0) return 0;
  return Math.round(n * 100) / 100;
}

/* Recorta el texto y evita que se lea como fórmula en Sheets. */
function texto_(v, max) {
  var s = String(v == null ? '' : v).trim().slice(0, max || 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function id_() { return Utilities.getUuid().slice(0, 8) + Date.now().toString(36).slice(-4); }

function carpeta_(clave, nombre) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CARPETA_' + clave);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var c = DriveApp.createFolder(nombre);
  props.setProperty('CARPETA_' + clave, c.getId());
  return c;
}

var CARPETAS = {
  FACTURAS: 'Facturas Anacapri (dev)',
  JUSTIFICACIONES: 'Justificaciones Anacapri (dev)',
  APERTURAS: 'Aperturas Anacapri (dev)'
};

/* Guarda una foto (data URL) en Drive y devuelve su link. */
function guardarFoto_(dataUrl, nombre, clave) {
  try {
    var m = String(dataUrl).match(/^data:(image\/[a-z]+);base64,(.+)$/);
    if (!m) return '';
    var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], nombre.replace(/[\/\\:*?"<>|]/g, '-') + '.jpg');
    return carpeta_(clave, CARPETAS[clave]).createFile(blob).getUrl();
  } catch (err) {
    console.error(err);
    return 'Error al guardar la foto';
  }
}

function conLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
