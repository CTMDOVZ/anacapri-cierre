/* ---------- Arranque ---------- */

Sesion.cargar();
window.addEventListener("hashchange", mostrar);
mostrar();
if(Sesion.token){
  api("sesion").then(function(r){
    var antes = JSON.stringify(Sesion.perfil);
    Sesion.perfil = r.perfil; Sesion.guardar();
    if(antes !== JSON.stringify(r.perfil)) mostrar();
  }, function(){});
}
