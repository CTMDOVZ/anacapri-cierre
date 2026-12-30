/* ---------- Ver cierres sin abrir el Excel: helados, insumos y caja por tienda y fecha ----------
 * El jefe de tienda ve los de SU tienda. El dueño y el gerente ven los de todas.
 */

function tiendasDeCierres_(u) {
  if (esGerente_(u) || esDueno_(u)) return tiendas_().map(function (t) { return t.nombre; });
  if (esJefe_(u) && u.tienda) return [u.tienda];
  throw err_('Esta sección es solo para jefes de tienda y dueños.');
}

/* ---------- De dónde salen los cierres ----------
 * 1) Los que se hacen en esta app. 2) Los de la página de las tablets, que están en otro Excel.
 * Ese Excel es de PRODUCCIÓN: aquí solo se LEE (getValues). Nunca escribir en él.
 * Su ID se pone en la hoja Ajustes, en "Excel de las tablets (solo lectura)". Vacío = no conectado.
 */
function librosDeCierres_() {
  var libros = [libro_()], id = ajuste_('Excel de las tablets (solo lectura)', '').trim();
  if (id) {
    try { libros.push(SpreadsheetApp.openById(id)); }
    catch (e) { console.error(e); throw err_('No se pudo leer el Excel de las tablets. Intenta de nuevo en un momento.'); }
  }
  return libros;
}

/* Filas de una hoja desde la fila "desde". En el otro Excel las fechas y horas son fechas de verdad: se pasan a texto. */
function filasTexto_(libro, h, desde, n) {
  var ancho = h.getLastColumn(), cab = h.getRange(1, 1, 1, ancho).getValues()[0].map(function (x) { return String(x).trim(); });
  var rango = h.getRange(desde, 1, n, ancho), vistas = null;
  return rango.getValues().map(function (r, i) {
    var o = {};
    cab.forEach(function (c, k) {
      if (!c) return;
      var v = r[k];
      if (Object.prototype.toString.call(v) === '[object Date]') {
        if (c === 'Hora') { vistas = vistas || rango.getDisplayValues(); v = vistas[i][k]; }   /* una hora sola no trae fecha: se usa como se ve */
        else v = Utilities.formatDate(v, libro.getSpreadsheetTimeZone(), c === 'Enviado' ? 'yyyy-MM-dd HH:mm:ss' : 'yyyy-MM-dd');
      }
      o[c] = typeof v === 'string' ? v.trim() : v;
    });
    return o;
  });
}

/* Todos los cierres de una tienda, de los dos libros. Cada uno recuerda de qué libro es (_libro). */
function cierresDeTienda_(tienda) {
  var out = [];
  librosDeCierres_().forEach(function (libro) {
    var h = libro.getSheetByName(HOJA.CIERRES), n = h ? h.getLastRow() : 0;
    if (n < 2) return;
    filasTexto_(libro, h, 2, n - 1).forEach(function (r) {
      if (r['Tienda'] !== tienda || !esFecha_(r['Fecha de cierre']) || /^cierre-prueba/.test(r['ID'])) return;
      r._libro = libro;
      out.push(r);
    });
  });
  return out;
}

/* Filas de un cierre (su ID va en la primera columna), sin leer la hoja entera. */
function filasDe_(libro, nombre, id) {
  var h = libro.getSheetByName(nombre), n = h ? h.getLastRow() : 0, a = -1, b = -1;
  if (n < 2 || !id) return [];
  h.getRange(2, 1, n - 1, 1).getValues().forEach(function (r, i) { if (String(r[0]) === id) { if (a < 0) a = i; b = i; } });
  if (a < 0) return [];
  return filasTexto_(libro, h, a + 2, b - a + 1).filter(function (r) { return String(r['ID']) === id; });
}

/* "Inventario", "Caja" o "" (los dos en un solo cierre). */
function tipoCierre_(r) { var t = String(r['Tipo de cierre'] || ''); return t === 'Inventario' || t === 'Caja' ? t : ''; }

function siNo_(v) { return /^s[ií]$/i.test(String(v)); }

function idDeFoto_(link) { var m = String(link || '').match(/\/d\/([\w-]{20,})/); return m ? m[1] : ''; }

function cierresVer_(u, d) {
  var tiendas = tiendasDeCierres_(u);
  var tienda = String(d.tienda || '') || (tiendas.indexOf(u.tienda) >= 0 ? u.tienda : tiendas[0]);
  if (tiendas.indexOf(tienda) < 0) throw err_('Solo puedes ver los cierres de tu tienda.');
  var todos = cierresDeTienda_(tienda);
  var hay = {};
  todos.forEach(function (r) { hay[r['Fecha de cierre']] = true; });
  var fechas = Object.keys(hay).sort();
  var fecha = esFecha_(d.fecha) ? String(d.fecha) : (fechas[fechas.length - 1] || hoy_());
  var delDia = todos.filter(function (r) { return r['Fecha de cierre'] === fecha; })
    .sort(function (a, b) { return String(b['Enviado']).localeCompare(String(a['Enviado'])); });   /* el más reciente primero */
  var out = { hoy: hoy_(), tiendas: tiendas, tienda: tienda, fecha: fecha, fechas: fechas, inventario: null, cajas: [] };

  /* Inventario: el último que se contó ese día. */
  for (var i = 0; i < delDia.length && !out.inventario; i++) {
    if (tipoCierre_(delDia[i]) === 'Caja') continue;
    var id = String(delDia[i]['ID']), libro = delDia[i]._libro, helados = filasDe_(libro, HOJA.HELADOS, id), insumos = filasDe_(libro, HOJA.INSUMOS, id);
    if (!helados.length && !insumos.length) continue;
    out.inventario = { quien: String(delDia[i]['Encargado']), enviado: String(delDia[i]['Enviado']),
      helados: helados.map(function (r) { return { nombre: String(r['Sabor']), cantidad: Number(r['Cantidad']) || 0 }; }),
      insumos: insumos.map(function (r) { return { nombre: String(r['Insumo']), unidad: String(r['Unidad'] || ''), cantidad: Number(r['Cantidad']) || 0 }; }) };
  }

  out.cajas = delDia.filter(function (r) { return tipoCierre_(r) !== 'Inventario'; }).map(function (r) {
    return { id: String(r['ID']), quien: String(r['Encargado']), enviado: String(r['Enviado']), efectivo: Number(r['Efectivo en caja (S/)']) || 0,
      cuadro: siNo_(r['¿Cuadró con POS?']), tipoDif: String(r['Faltó / Sobró'] || ''), dif: Number(r['Diferencia (S/)']) || 0, motivo: String(r['Motivo diferencia'] || ''),
      faltaSencillo: siNo_(r['¿Falta sencillo?']), sencillo: String(r['Sencillo pedido'] || ''), urgente: siNo_(r['¿Urgente?']),
      izipay: !!idDeFoto_(r['Foto cierre Izipay']),
      compras: filasDe_(r._libro, HOJA.COMPRAS, String(r['ID'])).map(function (x) {
        return { que: String(x['Qué se compró']), sacado: Number(x['Sacado de caja (S/)']) || 0, costo: Number(x['Costo (S/)']) || 0, vuelto: Number(x['Vuelto devuelto (S/)']) || 0,
          dif: Number(x['Diferencia (S/)']) || 0, pos: siNo_(x['¿Registrada en POS?']), foto: !!idDeFoto_(x['Foto factura']) };
      }),
      movimientos: filasDe_(r._libro, HOJA.MOVIMIENTOS, String(r['ID'])).map(function (x) {
        return { tipo: String(x['Tipo']), monto: Number(x['Monto (S/)']) || 0, quien: String(x['Quién'] || ''), hora: String(x['Hora'] || ''), nota: String(x['Nota'] || '') };
      }) };
  });
  return out;
}

/* Foto de Izipay (sin "compra") o de la factura número "compra". La carpeta de Drive sigue siendo privada. */
function cierresFoto_(u, d) {
  var tiendas = tiendasDeCierres_(u), id = String(d.cierre || '');
  var libro, r;
  librosDeCierres_().forEach(function (l) { if (!r) { libro = l; r = filasDe_(l, HOJA.CIERRES, id)[0]; } });
  if (!r || tiendas.indexOf(r['Tienda']) < 0) throw err_('No se encontró ese cierre.');
  var compra = d.compra === undefined || d.compra === null ? null : (filasDe_(libro, HOJA.COMPRAS, id)[Number(d.compra)] || {});
  var foto = idDeFoto_(compra ? compra['Foto factura'] : r['Foto cierre Izipay']);
  if (!foto) throw err_('Ese cierre no tiene esa foto.');
  var blob;
  try { blob = DriveApp.getFileById(foto).getBlob(); } catch (e) { throw err_('No se pudo abrir la foto. Puede que la hayan borrado.'); }
  if (!/^image\//.test(blob.getContentType())) throw err_('No se pudo abrir la foto.');
  return { foto: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
}
