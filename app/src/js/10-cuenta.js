/* ---------- Entrar, cambiar contraseña y mi cuenta ---------- */

VISTAS.login = {pintar: function(vista){
  var usuario = el("input",{class:"campo",placeholder:"Usuario",autocomplete:"username",autocapitalize:"none",spellcheck:"false"});
  var clave = el("input",{class:"campo",type:"password",placeholder:"Contraseña",autocomplete:"current-password"});
  var ver = el("button",{type:"button",class:"ver-clave",text:"Ver",onclick:function(){ clave.type = clave.type==="password"?"text":"password"; ver.textContent = clave.type==="password"?"Ver":"Ocultar"; }});
  var error = el("div",{class:"msg-error"});
  var boton = el("button",{type:"submit",class:"btn sig ancho",text:"Entrar"});
  var form = el("form",{class:"login-form",onsubmit:function(e){
    e.preventDefault(); error.textContent = "";
    if(!usuario.value.trim() || !clave.value){ error.textContent = "Escribe tu usuario y tu contraseña."; return; }
    boton.disabled = true; boton.textContent = "Entrando…";
    api("login",{usuario:usuario.value, clave:clave.value}).then(function(r){
      Sesion.token = r.token; Sesion.perfil = r.perfil; Sesion.guardar();
      ir(r.perfil.debeCambiarClave ? "clave" : "inicio", true);
    }, function(e){ boton.disabled = false; boton.textContent = "Entrar"; error.textContent = e.message; });
  }},[
    el("label",{class:"mini",text:"Usuario"}), usuario,
    el("label",{class:"mini",text:"Contraseña"}), el("div",{class:"clave-wrap"},[clave, ver]),
    error, boton,
    el("p",{class:"ayuda centro",text:"¿Olvidaste tu contraseña? Pídele a tu jefe de tienda que la reinicie."})
  ]);
  vista.appendChild(el("div",{class:"login"},[
    el("img",{class:"login-logo",src:LOGO,alt:"Anacapri Gelateria Artigianale"}),
    el("div",{class:"titulo",text:"Equipo Anacapri"}),
    el("div",{class:"tarjeta login-card"},[form])
  ]));
  setTimeout(function(){ usuario.focus(); }, 100);
}};

function formClave(obligatorio, alTerminar){
  var actual = el("input",{class:"campo",type:"password",autocomplete:"current-password",placeholder:obligatorio?"La que te dieron":"Tu contraseña actual"});
  var nueva = el("input",{class:"campo",type:"password",autocomplete:"new-password",placeholder:"Mínimo 6 caracteres"});
  var repite = el("input",{class:"campo",type:"password",autocomplete:"new-password",placeholder:"Escríbela otra vez"});
  var error = el("div",{class:"msg-error"});
  var boton = el("button",{type:"submit",class:"btn sig ancho",text:"Guardar contraseña"});
  return el("form",{class:"login-form",onsubmit:function(e){
    e.preventDefault(); error.textContent = "";
    if(nueva.value.length < 6){ error.textContent = "La nueva contraseña debe tener al menos 6 caracteres."; return; }
    if(nueva.value !== repite.value){ error.textContent = "Las dos contraseñas nuevas no son iguales."; return; }
    boton.disabled = true; boton.textContent = "Guardando…";
    api("cuenta.clave",{actual:actual.value, nueva:nueva.value}).then(function(r){
      Sesion.perfil = r.perfil; Sesion.guardar(); aviso("Contraseña guardada ✓","ok"); alTerminar();
    }, function(e){ boton.disabled = false; boton.textContent = "Guardar contraseña"; error.textContent = e.message; });
  }},[
    el("label",{class:"mini",text:obligatorio?"Contraseña temporal":"Contraseña actual"}), actual,
    el("label",{class:"mini",text:"Nueva contraseña"}), nueva,
    el("label",{class:"mini",text:"Repite la nueva contraseña"}), repite,
    error, boton
  ]);
}

VISTAS.clave = {pintar: function(vista){
  vista.appendChild(el("div",{class:"tarjeta angosta"},[
    el("h2",{text:"Crea tu contraseña"}),
    el("p",{class:"ayuda",text:"Es tu primera vez. Cambia la contraseña temporal por una que solo tú sepas."}),
    formClave(true, function(){ ir("inicio", true); }),
    el("button",{class:"btn-link",text:"Salir",onclick:cerrarSesion})
  ]));
}};

function cerrarSesion(){
  if(Sesion.token) api("salir").catch(function(){});  /* el token ya va en la petición */
  Sesion.borrar();
  ir("login", true);
}

VISTAS.cuenta = {pintar: function(vista){
  var p = Sesion.perfil || {};
  var fila = function(a,b){ return el("div",{},[el("span",{text:a}), el("span",{text:b||"—"})]); };
  vista.appendChild(el("div",{class:"tarjeta angosta"},[
    el("div",{class:"cuenta-cab"},[el("span",{class:"avatar grande",text:iniciales(p.nombre)}), el("div",{},[el("h2",{text:p.nombre}), el("p",{class:"ayuda",text:"@"+p.usuario})])]),
    el("div",{class:"resumen"},[fila("Tienda",p.dueno?"Todas":p.tienda), fila("Rol",p.rol), p.dueno ? null : fila("Contrato",p.contrato?p.contrato+" · "+p.horas+" h por semana":"")]),
    el("div",{class:"pregunta",text:"Cambiar contraseña"}),
    formClave(false, function(){ ir("inicio"); }),
    el("button",{class:"btn atras ancho",style:"margin-top:18px",text:"Cerrar sesión",onclick:cerrarSesion})
  ]));
}};
