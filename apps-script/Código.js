/**
 * Cierre de tienda · Anacapri Gelateria
 * Formulario web para tablets. Guarda cada cierre en este Google Sheets.
 */

var HOJA = {
  CIERRES: 'Cierres',
  HELADOS: 'Helados',
  INSUMOS: 'Insumos',
  COMPRAS: 'Compras',
  MOVIMIENTOS: 'Movimientos de caja',
  CONFIG: 'Configuración'
};

var ENCABEZADOS = {
  Cierres: ['ID', 'Fecha de cierre', 'Enviado', 'Tienda', 'Encargado', 'Efectivo en caja (S/)', '¿Cuadró con POS?',
            'Faltó / Sobró', 'Diferencia (S/)', 'Motivo diferencia', 'N° compras', 'Total compras (S/)',
            '¿Falta sencillo?', 'Sencillo pedido', '¿Urgente?', 'Sabores sin stock', 'Insumos sin stock', 'Alertas',
            'N° retiros', 'Total retiros (S/)', 'N° ingresos', 'Total ingresos (S/)', 'Foto cierre Izipay', 'Tipo de cierre'],
  Helados: ['ID', 'Fecha de cierre', 'Tienda', 'Sabor', 'Cantidad', '¿Sin stock?', '¿Sabor nuevo?'],
  Insumos: ['ID', 'Fecha de cierre', 'Tienda', 'Insumo', 'Unidad', 'Cantidad', '¿Sin stock?'],
  Compras: ['ID', 'Fecha de cierre', 'Tienda', 'Encargado', 'Qué se compró', 'Sacado de caja (S/)', 'Costo (S/)',
            'Vuelto devuelto (S/)', 'Diferencia (S/)', '¿Cuadra?', '¿Registrada en POS?', 'Foto factura'],
  'Movimientos de caja': ['ID', 'Fecha de cierre', 'Tienda', 'Encargado del cierre', 'Tipo', 'Monto (S/)', 'Quién', 'Hora', 'Nota']
};

var TIENDAS = ['Miraflores', 'Punta Hermosa', 'Asia', 'San Isidro'];

var SABORES = ['Choco bitter', 'Chocolate', 'Gianduia', 'Choco arancia', 'Amarena', 'Canella', 'Banana F.', 'Capuccino',
  'Chocoteja', 'Coco', 'Lúcuma', 'Dulce de leche', 'Merengado', 'Milhojas', 'Pie de limón', 'Oreo', 'Nocciola',
  'Pistacchio', 'Stracciatella', 'Stracciamenta', 'Vaniglia', 'Zabaione', 'Choco stevia', 'Jengibre', 'Yogurt frutti',
  'Limonada A.', 'Granadilla C.N.', 'Fresa', 'Maracumango', 'Limón', 'Limón con HB', 'Stevia frutti', 'Stevia piña', 'Panettone'];

var INSUMOS = [['Conos', 'cajas'], ['Obleas', 'cajas'], ['Cucharitas', 'cajas'], ['Ropa de conos', ''], ['Vasitos', 'tubos'],
  ['Vasos rosados', ''], ['Tapas negras', ''], ['Papel POS', ''], ['Servilletas', ''], ['Envases 1 L', ''], ['Tapas 1 L', ''],
  ['Envases 1/2 L', ''], ['Tapas 1/2 L', ''], ['Bolsas delivery', ''], ['Café', ''], ['Guantes M', ''], ['Guantes L', ''],
  ['Gaseosas', ''], ['Aguas sin gas', ''], ['Aguas con gas', ''], ['Leche entera', ''], ['Leche Zero L.', ''], ['Folletos', ''],
  ['Papel toalla', ''], ['Papel higiénico', ''], ['Mandiles', ''], ['Gorros', ''], ['Vinchas', ''], ['Papel toalla B.', ''],
  ['Lavavajilla', ''], ['Bolsas basura N.', ''], ['Bolsas basura B.', ''], ['Trapos', ''], ['Poet', ''], ['Limpia piso', ''],
  ['Limpia vidrios', ''], ['Limpiador polvo', ''], ['Jabón líquido', ''], ['Alcohol en gel', ''], ['Limpia inodoro', ''],
  ['Esponjas', ''], ['Aromatizador', ''], ['Lejía', '']];

/* Orden único de la pizarra, igual en todas las tiendas. ['nombre en Configuración', 'como se ve en la tablet' (solo si es distinto)].
   Un sabor que no esté aquí (por ejemplo, uno agregado desde la tablet) sale al final. */
var ORDEN_PIZARRA = [['Choco bitter', 'Chocolate Bitter'], ['Chocolate'], ['Gianduia'], ['Choco arancia', 'Choco Arancia'], ['Principessa'],
  ['Choco stevia', 'Chocolate Stevia'], ['Amarena'], ['Banana F.', 'Banana Foster'], ['Canella', 'Canela'], ['Capuccino', 'Cappuccino'],
  ['Chocoteja'], ['Coco'], ['Dulce de leche', 'Dulce de Leche'], ['Lúcuma'], ['Merengado'], ['Milhojas', 'Mil hojas'], ['Nocciola'], ['Oreo'],
  ['Pasas al ron', 'Pasas al Ron'], ['Pera e Ricotta'], ['Pie de limón', 'Pie de Limón'], ['Pistacchio'], ['Stracciatella'], ['Stracciamenta'],
  ['Vaniglia'], ['Yogurt frutti', 'Yogurt Fruti'], ['Zabaione'], ['Panettone'], ['Jengibre'], ['Fudge con Brownie', 'Brownie'],
  ['Limonada A.', 'Anacapri'], ['Fresa'], ['Granadilla C.N.', 'Granadilla'], ['Limón'], ['Limón con HB', 'Limón HB'], ['Maracumango'],
  ['Stevia frutti', 'Stevia Fruti'], ['Stevia piña', 'Piña']];

/* ---------- Página web ---------- */

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.api === 'config') return json_(seguro_(obtenerConfig));
  if (p.api === 'permisos') return json_(seguro_(permisos_));
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Cierre de tienda · Anacapri')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* API para la página publicada fuera de Google (GitHub Pages). Recibe el cierre como texto JSON. */
function doPost(e) {
  var datos;
  try { datos = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Datos no válidos.' }); }
  return json_(seguro_(function () { return guardarCierre(datos); }));
}

function seguro_(fn) {
  try { return { ok: true, data: fn() }; }
  catch (err) {
    var m = String((err && err.message) || err);
    return { ok: false, error: m.indexOf('CIERRE:') >= 0 ? m.split('CIERRE:')[1] : 'Error del servidor. Intenta de nuevo.' };
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* Dice si el script tiene todos sus permisos (sin el de Drive no se guardan las fotos). */
function permisos_() {
  var falta = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL).getAuthorizationStatus() === ScriptApp.AuthorizationStatus.REQUIRED;
  return { completos: !falta };
}

function libro_() {
  var id = PropertiesService.getScriptProperties().getProperty('LIBRO_ID');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('CIERRE:El sistema no está configurado. Avisa al gerente.');
  return ss;
}

/* ---------- Configuración: tiendas, sabores e insumos ---------- */

function obtenerConfig() {
  var hoja = libro_().getSheetByName(HOJA.CONFIG);
  if (!hoja) throw new Error('CIERRE:Falta la hoja Configuración. Avisa al gerente.');
  var datos = hoja.getDataRange().getValues();
  var cab = datos[0].map(function (x) { return String(x).trim(); });
  var tiendas = cab.slice(3).filter(function (t) { return t; });
  var porTienda = {};
  tiendas.forEach(function (t) { porTienda[t] = { sabores: [], insumos: [] }; });
  for (var i = 1; i < datos.length; i++) {
    var tipo = String(datos[i][0]).trim().toLowerCase();
    var nombre = String(datos[i][1]).trim();
    var unidad = String(datos[i][2]).trim();
    if (!nombre) continue;
    tiendas.forEach(function (t, k) {
      if (datos[i][3 + k] !== true) return;
      if (tipo === 'sabor') porTienda[t].sabores.push(nombre);
      if (tipo === 'insumo') porTienda[t].insumos.push([nombre, unidad]);
    });
  }
  tiendas.forEach(function (t) { ordenarComoPizarra_(porTienda[t]); });
  return { tiendas: tiendas, porTienda: porTienda };
}

/* Ordena los sabores como la pizarra y agrega los nombres con que salen ahí. */
function ordenarComoPizarra_(datos) {
  datos.etiquetas = {};
  var orden = ORDEN_PIZARRA;
  var puesto = {};
  orden.forEach(function (x, i) {
    puesto[x[0].toLowerCase()] = i;
    if (x[1]) datos.etiquetas[x[0]] = x[1];
  });
  function lugar(s) { var p = puesto[s.toLowerCase()]; return p === undefined ? orden.length : p; }
  datos.sabores = datos.sabores
    .map(function (s, i) { return { s: s, i: i }; })
    .sort(function (a, b) { return lugar(a.s) - lugar(b.s) || a.i - b.i; })
    .map(function (x) { return x.s; });
}

/* ---------- Guardar un cierre ---------- */

/* El cierre de inventario y el de caja llegan por separado y cada uno es una fila de la hoja Cierres.
   Sin tipo es un cierre completo, de una tablet que todavía tiene abierta la página anterior. */
var TIPO_CIERRE = { inventario: 'Inventario', caja: 'Caja' };

function guardarCierre(p) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = libro_();
    var cfg = obtenerConfig();
    if (!p || cfg.tiendas.indexOf(p.tienda) < 0) throw new Error('CIERRE:Tienda no válida.');
    if (p.tipo && !TIPO_CIERRE[p.tipo]) throw new Error('CIERRE:Tipo de cierre no válido.');
    var conInventario = p.tipo !== 'caja', conCaja = p.tipo !== 'inventario';
    var id = texto_(p.id, 40) || Utilities.getUuid();
    if (yaExiste_(ss, id)) return { ok: true, repetido: true };

    var ahora = new Date();
    var fecha = fechaDeCierre_(ahora);
    var tienda = p.tienda;
    var encargado = texto_(p.encargado, 60);
    var c = (conCaja && p.caja) || {};

    var helados = ((conInventario && p.helados) || []).map(function (h) { return [id, fecha, tienda, texto_(h.nombre, 40), numero_(h.cantidad), h.nuevo ? 'Sí' : '']; })
      .filter(function (r) { return r[3]; });
    var nuevos = helados.filter(function (r) { return r[5] === 'Sí'; }).map(function (r) { return r[3]; });
    var insumos = ((conInventario && p.insumos) || []).map(function (h) { return [id, fecha, tienda, texto_(h.nombre, 60), texto_(h.unidad, 20), numero_(h.cantidad)]; });
    var sinH = helados.filter(function (r) { return r[4] === 0; }).map(function (r) { return r[3]; });
    var sinI = insumos.filter(function (r) { return r[5] === 0; }).map(function (r) { return r[3]; });

    var alertas = [];
    var compras = (c.compras || []).map(function (x) {
      var sacado = numero_(x.sacado), costo = numero_(x.costo), vuelto = numero_(x.vuelto);
      var dif = Math.round((sacado - costo - vuelto) * 100) / 100;
      if (dif !== 0) alertas.push('Compra "' + texto_(x.que, 40) + '" no cuadra por S/ ' + Math.abs(dif).toFixed(2));
      if (!x.pos) alertas.push('Compra "' + texto_(x.que, 40) + '" sin registrar en POS');
      var foto = '';
      if (x.foto) foto = guardarFoto_(x.foto, fecha + ' ' + tienda + ' - ' + texto_(x.que, 40).replace(/^'/, '') + ' (S ' + costo.toFixed(2) + ')');
      if (x.foto && !esLink_(foto)) alertas.push('La foto de la compra "' + texto_(x.que, 40) + '" no se guardó');
      if (!x.foto) alertas.push('Compra "' + texto_(x.que, 40) + '" sin foto de factura');
      return [id, fecha, tienda, encargado, texto_(x.que, 120), sacado, costo, vuelto, dif, dif === 0 ? 'Sí' : 'No', x.pos ? 'Sí' : 'No', foto];
    });
    function movs(lista, tipo) {
      return (lista || []).map(function (r) {
        return [id, fecha, tienda, encargado, tipo, numero_(r.monto), texto_(r.quien, 60), texto_(r.hora, 10), texto_(r.nota, 200)];
      }).filter(function (r) { return r[5] > 0; });
    }
    var retiros = movs(c.retiros, 'Retiro'), ingresos = movs(c.ingresos, 'Ingreso');
    var suma = function (l) { return l.reduce(function (a, r) { return a + r[5]; }, 0); };
    var totalCompras = compras.reduce(function (a, r) { return a + r[6]; }, 0);
    if (conCaja && !c.cuadro) alertas.unshift('Caja no cuadró: ' + (c.tipoDif === 'falto' ? 'faltó' : 'sobró') + ' S/ ' + numero_(c.montoDif).toFixed(2));
    if (c.faltaSencillo && c.urgente) alertas.push('Sencillo URGENTE');
    if (nuevos.length) alertas.push('Sabor nuevo: ' + nuevos.join(', '));
    var fotoIzipay = '';
    if (c.fotoIzipay) fotoIzipay = guardarFoto_(c.fotoIzipay, fecha + ' ' + tienda + ' - Cierre Izipay');
    if (c.fotoIzipay && !esLink_(fotoIzipay)) alertas.push('La foto del cierre de Izipay no se guardó');
    if (conCaja && !c.fotoIzipay) alertas.push('Sin foto del cierre de Izipay' + (c.sinIzipay ? ' (no se pudo imprimir)' : ''));

    ss.getSheetByName(HOJA.CIERRES).appendRow([
      id, fecha, ahora, tienda, encargado
    ].concat(conCaja ? [
      numero_(c.efectivo), c.cuadro ? 'Sí' : 'No',
      c.cuadro ? '' : (c.tipoDif === 'falto' ? 'Faltó' : 'Sobró'), c.cuadro ? 0 : numero_(c.montoDif),
      c.cuadro ? '' : texto_(c.motivoDif, 300), compras.length, totalCompras,
      c.faltaSencillo ? 'Sí' : 'No', c.faltaSencillo ? texto_(c.sencilloQue, 200) : '', c.faltaSencillo ? (c.urgente ? 'Sí' : 'No') : ''
    ] : ['', '', '', '', '', '', '', '', '', ''], [
      sinH.join(', '), sinI.join(', '), alertas.join(' · ')
    ], conCaja ? [retiros.length, suma(retiros), ingresos.length, suma(ingresos), fotoIzipay] : ['', '', '', '', ''],
    [TIPO_CIERRE[p.tipo] || 'Completo']));
    var hh = ss.getSheetByName(HOJA.HELADOS);
    if (!hh.getRange(1, 7).getValue()) hh.getRange(1, 7).setValue('¿Sabor nuevo?').setFontWeight('bold').setBackground('#2F4E7A').setFontColor('#FFFFFF');
    agregar_(hh, helados.map(function (r) { return r.slice(0, 5).concat(r[4] === 0 ? 'Sí' : 'No', r[5]); }));
    if (nuevos.length) agregarSabores_(ss, tienda, nuevos);
    agregar_(ss.getSheetByName(HOJA.INSUMOS), insumos.map(function (r) { return r.concat(r[5] === 0 ? 'Sí' : 'No'); }));
    var hc = ss.getSheetByName(HOJA.COMPRAS);
    encabezados_(hc, 'Compras');
    agregar_(hc, compras);
    agregar_(hoja_(ss, HOJA.MOVIMIENTOS), retiros.concat(ingresos));
    encabezados_(ss.getSheetByName(HOJA.CIERRES), 'Cierres');
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* Crea la hoja con sus títulos si todavía no existe. */
function hoja_(ss, nombre) {
  var h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); }
  encabezados_(h, nombre);
  return h;
}

/* Completa los títulos que falten (columnas agregadas en versiones nuevas). */
function encabezados_(h, nombre) {
  var cab = ENCABEZADOS[nombre];
  var actual = h.getRange(1, 1, 1, cab.length).getValues()[0];
  for (var k = 0; k < cab.length; k++) {
    if (!actual[k]) h.getRange(1, k + 1).setValue(cab[k]).setFontWeight('bold').setBackground('#2F4E7A').setFontColor('#FFFFFF');
  }
  if (h.getFrozenRows() < 1) h.setFrozenRows(1);
}

/* Guarda la foto de una factura en la carpeta "Facturas Anacapri" de Drive y devuelve su link. */
function guardarFoto_(dataUrl, nombre) {
  try {
    var m = String(dataUrl).match(/^data:(image\/[a-z]+);base64,(.+)$/);
    if (!m) return '';
    var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], nombre.replace(/[\/\\:*?"<>|]/g, '-') + '.jpg');
    return carpetaFacturas_().createFile(blob).getUrl();
  } catch (err) {
    return 'Error al guardar la foto';
  }
}

function esLink_(v) { return /^https:/.test(v); }

function carpetaFacturas_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CARPETA_FACTURAS');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var carpeta = DriveApp.createFolder('Facturas Anacapri');
  props.setProperty('CARPETA_FACTURAS', carpeta.getId());
  return carpeta;
}

/* Ejecutar una vez después de actualizar el código, para dar permiso de guardar fotos en Drive. */
function autorizar() {
  carpetaFacturas_();
  hoja_(libro_(), HOJA.MOVIMIENTOS);
  encabezados_(libro_().getSheetByName(HOJA.COMPRAS), 'Compras');
  encabezados_(libro_().getSheetByName(HOJA.CIERRES), 'Cierres');
}

/* Agrega a Configuración los sabores nuevos que se registraron en un cierre, marcados solo para esa tienda. */
function agregarSabores_(ss, tienda, nombres) {
  var h = ss.getSheetByName(HOJA.CONFIG);
  var datos = h.getDataRange().getValues();
  var cab = datos[0].map(function (x) { return String(x).trim(); });
  var col = cab.indexOf(tienda);
  if (col < 3) return;
  var ancho = cab.length;
  while (ancho > 3 && !cab[ancho - 1]) ancho--;
  var existentes = {}, ultimo = 1;
  for (var i = 1; i < datos.length; i++) {
    if (String(datos[i][0]).trim().toLowerCase() !== 'sabor') continue;
    existentes[String(datos[i][1]).trim().toLowerCase()] = i + 1;
    ultimo = i + 1;
  }
  nombres.forEach(function (n) {
    var fila = existentes[n.toLowerCase()];
    if (fila) { h.getRange(fila, col + 1).setValue(true); return; }
    h.insertRowAfter(ultimo);
    ultimo++;
    var fila_ = ['Sabor', n, ''];
    for (var k = 3; k < ancho; k++) fila_.push(k === col);
    h.getRange(ultimo, 1, 1, ancho).setValues([fila_]).setBackground('#FFF4D6');
    h.getRange(ultimo, 4, 1, ancho - 3).insertCheckboxes();
    existentes[n.toLowerCase()] = ultimo;
  });
}

/* Un cierre enviado después de la medianoche (antes de las 5 a. m.) cuenta para el día anterior. */
function fechaDeCierre_(d) {
  var tz = libro_().getSpreadsheetTimeZone() || 'America/Lima';
  var hora = Number(Utilities.formatDate(d, tz, 'H'));
  var base = new Date(d.getTime() - (hora < 5 ? 24 * 3600 * 1000 : 0));
  return Utilities.formatDate(base, tz, 'yyyy-MM-dd');
}

function yaExiste_(ss, id) {
  var h = ss.getSheetByName(HOJA.CIERRES);
  var n = h.getLastRow();
  if (n < 2) return false;
  var desde = Math.max(2, n - 499);
  return h.getRange(desde, 1, n - desde + 1, 1).getValues().some(function (r) { return r[0] === id; });
}

function agregar_(hoja, filas) {
  if (!filas.length) return;
  hoja.getRange(hoja.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas);
}

function numero_(v) {
  var n = Number(v);
  if (!isFinite(n) || n < 0) return 0;
  return Math.round(n * 100) / 100;
}

/* Evita que un texto se lea como fórmula en el Sheets. */
function texto_(v, max) {
  var s = String(v == null ? '' : v).trim().slice(0, max || 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/* ---------- Preparar el Sheets (se ejecuta una sola vez) ---------- */

function configurar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('LIBRO_ID', ss.getId());
  ss.setSpreadsheetTimeZone('America/Lima');

  Object.keys(ENCABEZADOS).forEach(function (nombre) {
    var h = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
    if (h.getLastRow() === 0) {
      var cab = ENCABEZADOS[nombre];
      h.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#2F4E7A').setFontColor('#FFFFFF').setWrap(true);
      h.setFrozenRows(1);
      h.setColumnWidths(1, cab.length, 130);
    }
  });

  var cie = ss.getSheetByName(HOJA.CIERRES);
  cie.getRange('C:C').setNumberFormat('dd/mm/yyyy hh:mm');
  cie.getRange('F:F').setNumberFormat('"S/" #,##0.00');
  cie.getRange('I:I').setNumberFormat('"S/" #,##0.00');
  cie.getRange('L:L').setNumberFormat('"S/" #,##0.00');
  cie.setColumnWidth(18, 360);
  ss.getSheetByName(HOJA.COMPRAS).getRange('F:I').setNumberFormat('"S/" #,##0.00');
  var regla = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$R2<>""')
    .setBackground('#FCE4E1').setFontColor('#9E3029').setRanges([cie.getRange('A2:R')]).build();
  cie.setConditionalFormatRules([regla]);

  var cfg = ss.getSheetByName(HOJA.CONFIG) || ss.insertSheet(HOJA.CONFIG, 0);
  if (cfg.getLastRow() === 0) {
    var cab = ['Tipo', 'Nombre', 'Unidad'].concat(TIENDAS);
    var filas = SABORES.map(function (s) { return ['Sabor', s, ''].concat(TIENDAS.map(function () { return true; })); })
      .concat(INSUMOS.map(function (x) { return ['Insumo', x[0], x[1]].concat(TIENDAS.map(function () { return true; })); }));
    cfg.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#C2453B').setFontColor('#FFFFFF');
    cfg.getRange(2, 1, filas.length, cab.length).setValues(filas);
    cfg.getRange(2, 4, filas.length, TIENDAS.length).insertCheckboxes();
    cfg.getRange(2, 1, filas.length, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Sabor', 'Insumo'], true).build());
    cfg.setFrozenRows(1);
    cfg.setColumnWidth(2, 180);
    cfg.getRange(cfg.getLastRow() + 2, 1).setValue('El orden de las filas es el orden en la tablet. Marca en qué tienda se usa cada sabor o insumo. Para agregar una tienda, agrega una columna al final.').setFontStyle('italic');
  }
  var hoja1 = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (hoja1 && ss.getSheets().length > 1 && hoja1.getLastRow() === 0) ss.deleteSheet(hoja1);
  ss.setActiveSheet(cfg);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Anacapri').addItem('Preparar hojas', 'configurar').addToUi();
}