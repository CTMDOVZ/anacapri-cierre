/* ---------- Apertura de tienda ---------- */

function aperturaConfig_(u, d) {
  var tienda = tiendaPermitida_(u, d.tienda);
  var tareas = leer_(HOJA.CHECKLIST).filter(function (r) {
    return r['Tarea'] && (!r['Tienda (vacío = todas)'] || String(r['Tienda (vacío = todas)']).split(',').map(function (x) { return x.trim(); }).indexOf(tienda) >= 0);
  }).sort(function (a, b) { return (Number(a['Orden']) || 0) - (Number(b['Orden']) || 0); }).map(function (r) { return String(r['Tarea']); });
  var hoy = hoy_();
  var hecha = leer_(HOJA.APERTURAS).filter(function (r) { return r['Fecha'] === hoy && r['Tienda'] === tienda; })[0];
  return { tienda: tienda, tareas: tareas, hoy: hoy, hora: horaAhora_(),
    tiendas: esGerente_(u) ? tiendas_().map(function (t) { return t.nombre; }) : [tienda],
    yaHecha: hecha ? { nombre: String(hecha['Nombre']), hora: String(hecha['Hora de llegada']) } : null };
}

function aperturaGuardar_(u, d) {
  return conLock_(function () {
    var tienda = tiendaPermitida_(u, d.tienda);
    var id = texto_(d.id, 40) || id_();
    if (leer_(HOJA.APERTURAS).some(function (r) { return String(r['ID']) === id; })) return { ok: true, repetido: true };
    var cfg = aperturaConfig_(u, { tienda: tienda });
    var hechas = (d.hechas || []).map(String).filter(function (t) { return cfg.tareas.indexOf(t) >= 0; });
    var pendientes = cfg.tareas.filter(function (t) { return hechas.indexOf(t) < 0; });
    var fondo = (d.fondo === '' || d.fondo == null) ? NaN : Number(d.fondo);
    if (!isFinite(fondo) || fondo < 0) throw err_('Escribe el fondo de caja.');
    if (pendientes.length && texto_(d.observaciones, 500).length < 3) throw err_('Cuéntanos por qué quedaron tareas pendientes.');
    var foto = d.foto ? guardarFoto_(d.foto, hoy_() + ' ' + tienda + ' - Apertura', 'APERTURAS') : '';
    agregar_(HOJA.APERTURAS, [[id, hoy_(), ahora_(), tienda, u.usuario, u.nombre, horaAhora_(), numero_(fondo),
      hechas.join(' · '), pendientes.join(' · '), texto_(d.observaciones, 500), foto]]);
    return { ok: true, pendientes: pendientes.length };
  });
}
