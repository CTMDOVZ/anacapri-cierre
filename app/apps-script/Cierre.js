/* ---------- Cierre de tienda (misma lógica que la página de producción) ---------- */

function configTiendas_() {
  var h = libro_().getSheetByName(HOJA.CONFIG);
  var datos = h.getDataRange().getValues();
  var cab = datos[0].map(function (x) { return String(x).trim(); });
  var tiendas = cab.slice(3).filter(function (t) { return t; });
  var porTienda = {};
  tiendas.forEach(function (t) { porTienda[t] = { sabores: [], insumos: [] }; });
  for (var i = 1; i < datos.length; i++) {
    var tipo = String(datos[i][0]).trim().toLowerCase(), nombre = String(datos[i][1]).trim(), unidad = String(datos[i][2]).trim();
    if (!nombre) continue;
    tiendas.forEach(function (t, k) {
      if (datos[i][3 + k] !== true) return;
      if (tipo === 'sabor') porTienda[t].sabores.push(nombre);
      if (tipo === 'insumo') porTienda[t].insumos.push([nombre, unidad]);
    });
  }
  return { tiendas: tiendas, porTienda: porTienda };
}

function tiendaPermitida_(u, pedida) {
  if (pedida && esGerente_(u)) return String(pedida);
  if (!u.tienda) throw err_('No tienes una tienda asignada. Avisa al gerente.');
  return u.tienda;
}

function cierreConfig_(u) {
  var cfg = configTiendas_();
  var info = {};
  tiendas_().forEach(function (t) { info[t.nombre] = t.direccion; });
  return { tiendas: esGerente_(u) ? cfg.tiendas : cfg.tiendas.filter(function (t) { return t === u.tienda; }),
    porTienda: cfg.porTienda, direcciones: info, tiendaUsuario: u.tienda, gerente: esGerente_(u) };
}

function cierreGuardar_(u, p) {
  return conLock_(function () {
    var cfg = configTiendas_();
    var tienda = tiendaPermitida_(u, p.tienda);
    if (cfg.tiendas.indexOf(tienda) < 0) throw err_('Tienda no válida.');
    var id = texto_(p.id, 40) || Utilities.getUuid();
    var ya = leer_(HOJA.CIERRES).some(function (r) { return String(r['ID']) === id; });
    if (ya) return { ok: true, repetido: true };

    var fecha = fechaDeCierre_(), enviado = ahora_();
    var encargado = u.nombre;
    var c = p.caja || {};
    var helados = (p.helados || []).map(function (h) { return [id, fecha, tienda, texto_(h.nombre, 40), numero_(h.cantidad), h.nuevo ? 'Sí' : '']; })
      .filter(function (r) { return r[3]; });
    var nuevos = helados.filter(function (r) { return r[5] === 'Sí'; }).map(function (r) { return r[3]; });
    var insumos = (p.insumos || []).map(function (h) { return [id, fecha, tienda, texto_(h.nombre, 60), texto_(h.unidad, 20), numero_(h.cantidad)]; });
    var sinH = helados.filter(function (r) { return r[4] === 0; }).map(function (r) { return r[3]; });
    var sinI = insumos.filter(function (r) { return r[5] === 0; }).map(function (r) { return r[3]; });

    var alertas = [];
    var compras = (c.compras || []).map(function (x) {
      var sacado = numero_(x.sacado), costo = numero_(x.costo), vuelto = numero_(x.vuelto);
      var dif = Math.round((sacado - costo - vuelto) * 100) / 100;
      var que = texto_(x.que, 120);
      if (dif !== 0) alertas.push('Compra "' + que.slice(0, 40) + '" no cuadra por S/ ' + Math.abs(dif).toFixed(2));
      if (!x.pos) alertas.push('Compra "' + que.slice(0, 40) + '" sin registrar en POS');
      var foto = '';
      if (x.foto) foto = guardarFoto_(x.foto, fecha + ' ' + tienda + ' - ' + que.slice(0, 40).replace(/^'/, '') + ' (S ' + costo.toFixed(2) + ')', 'FACTURAS');
      else alertas.push('Compra "' + que.slice(0, 40) + '" sin foto de factura');
      return [id, fecha, tienda, encargado, que, sacado, costo, vuelto, dif, dif === 0 ? 'Sí' : 'No', x.pos ? 'Sí' : 'No', foto];
    });
    function movs(lista, tipo) {
      return (lista || []).map(function (r) {
        return [id, fecha, tienda, encargado, tipo, numero_(r.monto), texto_(r.quien, 60), texto_(r.hora, 10), texto_(r.nota, 200)];
      }).filter(function (r) { return r[5] > 0; });
    }
    var retiros = movs(c.retiros, 'Retiro'), ingresos = movs(c.ingresos, 'Ingreso');
    var suma = function (l) { return l.reduce(function (a, r) { return a + r[5]; }, 0); };
    var totalCompras = compras.reduce(function (a, r) { return a + r[6]; }, 0);
    if (!c.cuadro) alertas.unshift('Caja no cuadró: ' + (c.tipoDif === 'falto' ? 'faltó' : 'sobró') + ' S/ ' + numero_(c.montoDif).toFixed(2));
    if (c.faltaSencillo && c.urgente) alertas.push('Sencillo URGENTE');
    if (nuevos.length) alertas.push('Sabor nuevo: ' + nuevos.join(', '));
    var fotoIzipay = '';
    if (c.fotoIzipay) fotoIzipay = guardarFoto_(c.fotoIzipay, fecha + ' ' + tienda + ' - Cierre Izipay', 'FACTURAS');
    else alertas.push('Sin foto del cierre de Izipay' + (c.sinIzipay ? ' (no se pudo imprimir)' : ''));

    agregar_(HOJA.CIERRES, [[
      id, fecha, enviado, tienda, encargado, numero_(c.efectivo), c.cuadro ? 'Sí' : 'No',
      c.cuadro ? '' : (c.tipoDif === 'falto' ? 'Faltó' : 'Sobró'), c.cuadro ? 0 : numero_(c.montoDif),
      c.cuadro ? '' : texto_(c.motivoDif, 300), compras.length, totalCompras,
      c.faltaSencillo ? 'Sí' : 'No', c.faltaSencillo ? texto_(c.sencilloQue, 200) : '', c.faltaSencillo ? (c.urgente ? 'Sí' : 'No') : '',
      sinH.join(', '), sinI.join(', '), alertas.join(' · '), retiros.length, suma(retiros), ingresos.length, suma(ingresos), fotoIzipay, u.usuario
    ]]);
    agregar_(HOJA.HELADOS, helados.map(function (r) { return r.slice(0, 5).concat(r[4] === 0 ? 'Sí' : 'No', r[5]); }));
    if (nuevos.length) agregarSabores_(tienda, nuevos);
    agregar_(HOJA.INSUMOS, insumos.map(function (r) { return r.concat(r[5] === 0 ? 'Sí' : 'No'); }));
    agregar_(HOJA.COMPRAS, compras);
    agregar_(HOJA.MOVIMIENTOS, retiros.concat(ingresos));
    return { ok: true };
  });
}

/* Agrega a Configuración los sabores nuevos de un cierre, marcados solo para esa tienda. */
function agregarSabores_(tienda, nombres) {
  var h = libro_().getSheetByName(HOJA.CONFIG);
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
    var f = ['Sabor', n, ''];
    for (var k = 3; k < ancho; k++) f.push(k === col);
    h.getRange(ultimo, 1, 1, ancho).setValues([f]).setBackground('#FFF4D6');
    h.getRange(ultimo, 4, 1, ancho - 3).insertCheckboxes();
    existentes[n.toLowerCase()] = ultimo;
  });
}
