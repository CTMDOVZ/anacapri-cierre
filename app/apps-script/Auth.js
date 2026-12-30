/* ---------- Usuarios, contraseñas y sesiones ----------
 * La contraseña nunca se guarda: solo SHA-256(sal + contraseña).
 * El token de sesión tampoco: en la hoja Sesiones va su SHA-256.
 */

function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function normUsuario_(s) { return String(s || '').trim().toLowerCase(); }

function usuarios_() {
  return leer_(HOJA.USUARIOS).filter(function (r) { return r['Usuario']; }).map(function (r) {
    return {
      _fila: r._fila,
      usuario: normUsuario_(r['Usuario']),
      nombre: String(r['Nombre'] || r['Usuario']),
      rol: String(r['Rol'] || 'Colaborador'),
      contrato: String(r['Contrato'] || ''),
      horas: Number(r['Horas semana']) || (String(r['Contrato']).toLowerCase() === 'full' ? 48 : 24),
      tienda: String(r['Tienda'] || ''),
      activo: r['Activo'] === true || String(r['Activo']).toUpperCase() === 'TRUE',
      debeCambiar: r['Debe cambiar clave'] === true || String(r['Debe cambiar clave']).toUpperCase() === 'TRUE',
      sal: String(r['Sal'] || ''),
      clave: String(r['Clave (hash)'] || '')
    };
  });
}

function buscarUsuario_(usuario) {
  usuario = normUsuario_(usuario);
  return usuarios_().filter(function (u) { return u.usuario === usuario; })[0] || null;
}

function esGerente_(u) { return /gerente/i.test(u.rol); }
function esJefe_(u) { return /gerente|jefe/i.test(u.rol); }
function esDueno_(u) { return /due[ñn][oa]/i.test(u.rol); }
function esPersonal_(u) { return !esGerente_(u) && !esDueno_(u); }   /* los que tienen turnos */
function esEncargado_(u) { return /gerente|encargad|jefe/i.test(u.rol); }

function perfil_(u) {
  return { usuario: u.usuario, nombre: u.nombre, rol: u.rol, contrato: u.contrato, horas: u.horas, tienda: u.tienda,
    gerente: esGerente_(u), jefe: esJefe_(u), encargado: esEncargado_(u), dueno: esDueno_(u), verCierres: esJefe_(u) || esDueno_(u), debeCambiarClave: u.debeCambiar };
}

function login_(d) {
  var usuario = normUsuario_(d.usuario), clave = String(d.clave || '');
  if (!usuario || !clave) throw err_('Escribe tu usuario y tu contraseña.');
  var cache = CacheService.getScriptCache();
  var kInt = 'int_' + usuario;
  var intentos = Number(cache.get(kInt) || 0);
  if (intentos >= 5) throw err_('Demasiados intentos. Espera 15 minutos o pide ayuda a tu jefe.');
  var u = buscarUsuario_(usuario);
  if (!u || !u.activo || !u.clave || hash_(u.sal + clave) !== u.clave) {
    cache.put(kInt, String(intentos + 1), 900);
    throw err_('Usuario o contraseña incorrectos.');
  }
  cache.remove(kInt);
  var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  var dias = Number(ajuste_('Días de sesión', 30)) || 30;
  try {
    conLock_(function () {
      agregar_(HOJA.SESIONES, [[hash_(token), u.usuario, ahora_(), sumarDias_(hoy_(), dias)]]);
      actualizar_(HOJA.USUARIOS, u._fila, { 'Último acceso': ahora_() });
    });
  } catch (err) {
    console.error('Login sin guardar la sesión: ' + ((err && err.message) || err));
    token = tokenFirmado_(u);
  }
  return { token: token, perfil: perfil_(u) };
}

/* Sesión de respaldo: si Google no deja guardar (por ejemplo, la cuenta sin espacio), igual se puede entrar.
 * No se guarda en ninguna hoja: va firmada, dura 6 horas y deja de servir si cambia la contraseña. */
var HORAS_RESPALDO = 6;

function firma_(texto) {
  var props = PropertiesService.getScriptProperties(), k = props.getProperty('FIRMA');
  if (!k) {
    var lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      k = props.getProperty('FIRMA');
      if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('FIRMA', k); }
    } finally { lock.releaseLock(); }
  }
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(texto, k, Utilities.Charset.UTF_8));
}

function tokenFirmado_(u) {
  var base = ['f', u.usuario, Date.now() + HORAS_RESPALDO * 3600e3, Utilities.getUuid()].join('~');
  return base + '~' + firma_(base + '~' + u.clave);
}

function usuarioDeTokenFirmado_(token) {
  var p = token.split('~');
  if (p.length !== 5 || !(Number(p[2]) > Date.now())) return null;
  var u = buscarUsuario_(p[1]);
  return u && u.activo && u.clave && firma_(p.slice(0, 4).join('~') + '~' + u.clave) === p[4] ? u : null;
}

function usuarioDeToken_(token) {
  token = String(token || '');
  if (token.length < 30) return null;
  var h = hash_(token);
  var cache = CacheService.getScriptCache();
  if (cache.get('fin_' + h)) return null;
  if (token.indexOf('f~') === 0) return usuarioDeTokenFirmado_(token);
  var usuario = cache.get('ses_' + h);
  if (!usuario) {
    var hoy = hoy_();
    var s = leer_(HOJA.SESIONES).filter(function (r) { return r['Token (hash)'] === h && String(r['Expira']) >= hoy; })[0];
    if (!s) return null;
    usuario = s['Usuario'];
    cache.put('ses_' + h, usuario, 600);
  }
  var u = buscarUsuario_(usuario);
  if (!u || !u.activo) return null;
  return u;
}

function salir_(u, d, token) {
  var h = hash_(String(token || ''));
  var cache = CacheService.getScriptCache();
  cache.remove('ses_' + h);
  cache.put('fin_' + h, '1', HORAS_RESPALDO * 3600);
  if (String(token).indexOf('f~') === 0) return { ok: true };
  conLock_(function () {
    var filas = leer_(HOJA.SESIONES).filter(function (r) { return r['Token (hash)'] === h; }).map(function (r) { return r._fila; });
    borrarFilas_(HOJA.SESIONES, filas);
  });
  return { ok: true };
}

function cambiarClave_(u, d) {
  var actual = String(d.actual || ''), nueva = String(d.nueva || '');
  if (hash_(u.sal + actual) !== u.clave) throw err_('Tu contraseña actual no es correcta.');
  if (nueva.length < 6) throw err_('La nueva contraseña debe tener al menos 6 caracteres.');
  if (nueva === actual) throw err_('La nueva contraseña debe ser distinta a la actual.');
  var sal = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  conLock_(function () {
    actualizar_(HOJA.USUARIOS, u._fila, { 'Sal': sal, 'Clave (hash)': hash_(sal + nueva), 'Debe cambiar clave': false });
  });
  u.debeCambiar = false;
  return { perfil: perfil_(u) };
}

/* Compañeros activos de una tienda (para cambios de turno). */
function equipo_(tienda) {
  return usuarios_().filter(function (x) { return x.activo && x.tienda === tienda && esPersonal_(x); })
    .map(function (x) { return { usuario: x.usuario, nombre: x.nombre, contrato: x.contrato }; });
}

/* Los cambios de turno solo entre el mismo tipo de contrato (Part con Part, Full con Full). */
function mismoContrato_(a, b) {
  return String(a.contrato || '').trim().toLowerCase() === String(b.contrato || '').trim().toLowerCase();
}
