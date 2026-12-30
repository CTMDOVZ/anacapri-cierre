/* ---------- Ver cierres sin abrir el Excel: helados, insumos y caja por tienda y fecha ----------
 * El jefe de tienda ve los de SU tienda. El dueño y el gerente ven los de todas.
 */

function tiendasDeCierres_(u) {
  if (esGerente_(u) || esDueno_(u)) return tiendas_().map(function (t) { return t.nombre; });
  if (esJefe_(u) && u.tienda) return [u.tienda];
  throw err_('Esta sección es solo para jefes de tienda y dueños.');
}

function siNo_(v) { return /^s[ií]$/i.test(String(v)); }

function idDeFoto_(link) { var m = String(link || '').match(/\/d\/([\w-]{20,})/); return m ? m[1] : ''; }

function cierresVer_(u, d) {
  var tiendas = tiendasDeCierres_(u);
  var tienda = String(d.tienda || '') || (tiendas.indexOf(u.tienda) >= 0 ? u.tienda : tiendas[0]);
  if (tiendas.indexOf(tienda) < 0) throw err_('Solo puedes ver los cierres de tu tienda.');
  var todos = leer_(HOJA.CIERRES).filter(function (r) { return r['Tienda'] === tienda && esFecha_(r['Fecha de cierre']); });
  var hay = {};
  todos.forEach(function (r) { hay[r['Fecha de cierre']] = true; });
  var fechas = Object.keys(hay).sort();
  var fecha = esFecha_(d.fecha) ? String(d.fecha) : (fechas[fechas.length - 1] || hoy_());
  var delDia = todos.filter(function (r) { return r['Fecha de cierre'] === fecha; })
    .sort(function (a, b) { return String(b['Enviado']).localeCompare(String(a['Enviado'])); });   /* el más reciente primero */
  var out = { hoy: hoy_(), tiendas: tiendas, tienda: tienda, fecha: fecha, fechas: fechas, inventario: null, cajas: [] };

  /* Inventario: el último que se contó ese día. */
  for (var i = 0; i < delDia.length && !out.inventario; i++) {
    var id = String(delDia[i]['ID']), helados = filasDe_(HOJA.HELADOS, id), insumos = filasDe_(HOJA.INSUMOS, id);
    if (!helados.length && !insumos.length) continue;
    out.inventario = { quien: String(delDia[i]['Encargado']), enviado: String(delDia[i]['Enviado']),
      helados: helados.map(function (r) { return { nombre: String(r['Sabor']), cantidad: Number(r['Cantidad']) || 0 }; }),
      insumos: insumos.map(function (r) { return { nombre: String(r['Insumo']), unidad: String(r['Unidad'] || ''), cantidad: Number(r['Cantidad']) || 0 }; }) };
  }

  out.cajas = delDia.map(function (r) {
    return { id: String(r['ID']), quien: String(r['Encargado']), enviado: String(r['Enviado']), efectivo: Number(r['Efectivo en caja (S/)']) || 0,
      cuadro: siNo_(r['¿Cuadró con POS?']), tipoDif: String(r['Faltó / Sobró'] || ''), dif: Number(r['Diferencia (S/)']) || 0, motivo: String(r['Motivo diferencia'] || ''),
      faltaSencillo: siNo_(r['¿Falta sencillo?']), sencillo: String(r['Sencillo pedido'] || ''), urgente: siNo_(r['¿Urgente?']),
      izipay: !!idDeFoto_(r['Foto cierre Izipay']),
      compras: filasDe_(HOJA.COMPRAS, String(r['ID'])).map(function (x) {
        return { que: String(x['Qué se compró']), sacado: Number(x['Sacado de caja (S/)']) || 0, costo: Number(x['Costo (S/)']) || 0, vuelto: Number(x['Vuelto devuelto (S/)']) || 0,
          dif: Number(x['Diferencia (S/)']) || 0, pos: siNo_(x['¿Registrada en POS?']), foto: !!idDeFoto_(x['Foto factura']) };
      }),
      movimientos: filasDe_(HOJA.MOVIMIENTOS, String(r['ID'])).map(function (x) {
        return { tipo: String(x['Tipo']), monto: Number(x['Monto (S/)']) || 0, quien: String(x['Quién'] || ''), hora: String(x['Hora'] || ''), nota: String(x['Nota'] || '') };
      }) };
  });
  return out;
}

/* Foto de Izipay (sin "compra") o de la factura número "compra". La carpeta de Drive sigue siendo privada. */
function cierresFoto_(u, d) {
  var tiendas = tiendasDeCierres_(u), id = String(d.cierre || '');
  var r = filasDe_(HOJA.CIERRES, id)[0];
  if (!r || tiendas.indexOf(r['Tienda']) < 0) throw err_('No se encontró ese cierre.');
  var compra = d.compra === undefined || d.compra === null ? null : (filasDe_(HOJA.COMPRAS, id)[Number(d.compra)] || {});
  var foto = idDeFoto_(compra ? compra['Foto factura'] : r['Foto cierre Izipay']);
  if (!foto) throw err_('Ese cierre no tiene esa foto.');
  var blob;
  try { blob = DriveApp.getFileById(foto).getBlob(); } catch (e) { throw err_('No se pudo abrir la foto. Puede que la hayan borrado.'); }
  if (!/^image\//.test(blob.getContentType())) throw err_('No se pudo abrir la foto.');
  return { foto: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
}
