/* ---------- Base: sesión, API, utilidades y navegación ---------- */

var EN_GOOGLE = typeof google !== "undefined" && google.script && google.script.run;
var API_URL = window.ANACAPRI_API || "%%API%%";
var CLAVE_SESION = "anacapri-sesion";
var LOGO = "%%IMG:logo%%";

var Sesion = {
  token: "", perfil: null,
  cargar: function(){ try{ var s = JSON.parse(localStorage.getItem(CLAVE_SESION)||"null"); if(s && s.token){ this.token=s.token; this.perfil=s.perfil; } }catch(e){} },
  guardar: function(){ try{ localStorage.setItem(CLAVE_SESION, JSON.stringify({token:this.token, perfil:this.perfil})); }catch(e){} },
  borrar: function(){ this.token=""; this.perfil=null; Equipo.d=null; Equipo.tienda=Equipo.semana=Registro.tienda=Cierres.tienda=Cierres.fecha=""; try{ localStorage.removeItem(CLAVE_SESION); }catch(e){} }
};

/* Llama al servidor. Devuelve una promesa con los datos o un Error (e.red = true si fue falta de internet). */
function api(accion, datos){
  return new Promise(function(resolver, rechazar){
    var req = {accion:accion, token:Sesion.token, datos:datos||{}};
    function fin(r){
      if(!r){ var e0=new Error("Sin respuesta del servidor."); e0.red=true; return rechazar(e0); }
      if(r.ok) return resolver(r.data);
      if(r.sesion===false){ Sesion.borrar(); setTimeout(function(){ ir("login"); }, 50); }
      rechazar(new Error(r.error||"Error"));
    }
    function sinRed(){ var e=new Error("No hay conexión. Revisa el internet e intenta de nuevo."); e.red=true; rechazar(e); }
    if(EN_GOOGLE){ google.script.run.withSuccessHandler(fin).withFailureHandler(sinRed).api(req); return; }
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var t = setTimeout(function(){ if(ctrl) ctrl.abort(); }, 90000);
    fetch(API_URL, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(req), redirect:"follow", credentials:"omit", signal:ctrl?ctrl.signal:undefined})
      .then(function(r){ clearTimeout(t); return r.json(); })
      .then(fin, function(){ clearTimeout(t); sinRed(); });
  });
}

function el(tag, attrs, kids){
  var n = document.createElement(tag);
  if(attrs) for(var k in attrs){
    var v = attrs[k];
    if(v==null || v===false) continue;
    if(k==="class") n.className = v;
    else if(k==="text") n.textContent = v;
    else if(k==="html") n.innerHTML = v;
    else if(k==="style") n.setAttribute("style", v);
    else if(k.indexOf("on")===0) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v===true?"":v);
  }
  (kids||[]).forEach(function(c){ if(c!=null && c!==false) n.appendChild(typeof c==="string"?document.createTextNode(c):c); });
  return n;
}

function iniciales(n){ return String(n||"?").trim().split(/\s+/).slice(0,2).map(function(p){ return p.charAt(0).toUpperCase(); }).join(""); }

var DIAS_CORTOS = ["lun","mar","mié","jue","vie","sáb","dom"];
var DIAS_LARGOS = ["lunes","martes","miércoles","jueves","viernes","sábado","domingo"];
var MESES = ["ene","feb","mar","abr","may","jun","jul","ago","set","oct","nov","dic"];
var MESES_L = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","setiembre","octubre","noviembre","diciembre"];
function fechaObj(s){ var p=String(s).split("-"); return new Date(+p[0], +p[1]-1, +p[2]); }
function diaIdx(s){ return (fechaObj(s).getDay()+6)%7; }
function fCorta(s){ var d=fechaObj(s); return DIAS_CORTOS[diaIdx(s)]+" "+d.getDate()+" "+MESES[d.getMonth()]; }
function fLarga(s){ var d=fechaObj(s); return DIAS_LARGOS[diaIdx(s)]+" "+d.getDate()+" de "+MESES_L[d.getMonth()]; }
function sumarDias(s, n){ var d=fechaObj(s); d.setDate(d.getDate()+n); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }
function hoyLocal(){ var d=new Date(); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }
function minutos(h){ var p=String(h).split(":"); return (+p[0])*60+(+p[1]); }
function horasTxt(h){ h=Math.round(h*10)/10; return (h%1===0?h:String(h).replace(".",","))+" h"; }

/* Horas para los selectores: de 06:00 a 24:00 cada 30 minutos. */
var HORAS = (function(){ var a=[]; for(var m=6*60;m<=24*60;m+=30){ a.push(("0"+Math.floor(m/60)).slice(-2)+":"+("0"+m%60).slice(-2)); } return a; })();
function selectorHora(valor, onch, ph){
  var s = el("select",{class:"campo hora"});
  s.appendChild(el("option",{value:"",text:ph||"--:--"}));
  HORAS.forEach(function(h){ var o=el("option",{value:h,text:h}); if(h===valor) o.selected=true; s.appendChild(o); });
  s.addEventListener("change",function(){ onch(s.value); });
  return s;
}

function aviso(texto, tipo){
  var t = el("div",{class:"toast "+(tipo||""),text:texto});
  document.body.appendChild(t);
  setTimeout(function(){ t.classList.add("sale"); }, 2600);
  setTimeout(function(){ t.remove(); }, 3100);
}

function modal(titulo, contenido, botones){
  var fondo = el("div",{class:"modal"});
  function cerrar(){ fondo.remove(); }
  var caja = el("div",{class:"modal-in"},[el("h3",{text:titulo})].concat(contenido||[]).concat([
    el("div",{class:"modal-btns"}, (botones||[{texto:"Cerrar"}]).map(function(b){
      return el("button",{type:"button",class:"btn "+(b.clase||"atras"),text:b.texto,onclick:function(){ if(!b.accion || b.accion(cerrar)!==false) cerrar(); }});
    }))]));
  fondo.appendChild(caja);
  fondo.addEventListener("click",function(e){ if(e.target===fondo) cerrar(); });
  document.body.appendChild(fondo);
  return cerrar;
}

function cargando(vista, texto){
  vista.innerHTML = "";
  vista.appendChild(el("div",{class:"tarjeta cargando"},[el("div",{class:"spinner"}), el("p",{class:"ayuda",text:texto||"Cargando…"})]));
}
function errorEn(vista, e, reintentar){
  vista.innerHTML = "";
  vista.appendChild(el("div",{class:"tarjeta"},[el("p",{class:"alerta",text:e.message||String(e)}),
    reintentar ? el("button",{class:"btn sig",text:"Intentar de nuevo",onclick:reintentar}) : null]));
}

/* Reduce una foto a máx. 1600 px en JPEG (para que suba rápido). */
function comprimirFoto(file, cb){
  var lector = new FileReader();
  lector.onload = function(){
    var img = new Image();
    img.onload = function(){
      var max = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max/Math.max(w,h));
      var cv = document.createElement("canvas"); cv.width = Math.round(w*k); cv.height = Math.round(h*k);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      cb(cv.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = function(){ cb(""); };
    img.src = lector.result;
  };
  lector.onerror = function(){ cb(""); };
  lector.readAsDataURL(file);
}

/* Campo de foto. obj[clave] guarda la imagen. opts: {boton, camara (true = abre la cámara directo), alCambiar} */
function campoImagen(obj, clave, opts){
  opts = opts || {};
  var box = el("div",{class:"foto-box"});
  var estado = el("div",{class:"aviso-extra"});
  var input = el("input",{type:"file",accept:"image/*",class:"oculto",capture:opts.camara?"environment":null});
  function pintarBox(){
    box.innerHTML = "";
    if(obj[clave]){
      box.appendChild(el("img",{class:"foto-prev",src:obj[clave],alt:"Foto"}));
      box.appendChild(el("div",{class:"foto-acciones"},[
        el("span",{class:"foto-ok",text:"✓ Foto lista"}),
        el("button",{type:"button",class:"mas foto-btn",text:"Cambiar",onclick:function(){ input.click(); }}),
        el("button",{type:"button",class:"quitar-x",text:"Quitar",onclick:function(){ obj[clave]=""; pintarBox(); if(opts.alCambiar) opts.alCambiar(); }})]));
    } else {
      box.appendChild(el("button",{type:"button",class:"mas",text:opts.boton||"📷 Agregar foto",onclick:function(){ input.click(); }}));
    }
    box.appendChild(input); box.appendChild(estado);
  }
  input.addEventListener("change",function(){
    var f = input.files && input.files[0]; if(!f) return;
    estado.textContent = "Preparando foto…";
    comprimirFoto(f, function(url){
      if(!url){ estado.textContent = "No se pudo leer la foto. Intenta de nuevo."; return; }
      obj[clave] = url; estado.textContent = ""; input.value = ""; pintarBox(); if(opts.alCambiar) opts.alCambiar();
    });
  });
  pintarBox();
  return box;
}

function segmentos(valor, opciones, onpick){
  var box = el("div",{class:"segmentos"});
  opciones.forEach(function(o){
    box.appendChild(el("button",{type:"button",class:(valor===o[0]?"sel":"")+(o[2]?" "+o[2]:""),text:o[1],onclick:function(){ onpick(o[0]); }}));
  });
  return box;
}

/* ---------- Navegación ---------- */

var VISTAS = {};
var rutaActual = "";

function ir(ruta, reemplazar){
  var h = "#/"+ruta;
  if(location.hash === h) mostrar();
  else if(reemplazar) location.replace(h);
  else location.hash = h;
}

function mostrar(){
  var partes = (location.hash.replace(/^#\/?/,"") || "inicio").split("?")[0].split("/");
  var ruta = partes[0] || "inicio", sub = partes.slice(1).join("/");
  if(!Sesion.token) ruta = "login";
  else if(Sesion.perfil && Sesion.perfil.debeCambiarClave && ruta!=="clave") ruta = "clave";
  else if(ruta==="login") ruta = "inicio";
  else if(Sesion.perfil && Sesion.perfil.dueno && ["inicio","cierres","equipo","cuenta","clave"].indexOf(ruta)<0) ruta = "inicio";   /* el dueño solo mira cierres y horarios */
  var v = VISTAS[ruta] || VISTAS.inicio;
  rutaActual = ruta;
  document.body.removeAttribute("data-tema");
  document.body.setAttribute("data-vista", ruta);
  pintarBarraSuperior(ruta);
  var vista = document.getElementById("vista");
  vista.innerHTML = "";
  window.scrollTo(0,0);
  v.pintar(vista, sub);
}

function pintarBarraSuperior(ruta){
  var b = document.getElementById("topbar");
  b.innerHTML = "";
  if(ruta==="login") { b.classList.add("oculto"); return; }
  b.classList.remove("oculto");
  var volver = (ruta!=="inicio" && ruta!=="clave") ? el("button",{class:"tb-volver",text:"‹ Inicio",onclick:function(){ ir("inicio"); }}) : el("span");
  var p = Sesion.perfil || {};
  b.appendChild(el("div",{class:"tb-in"},[
    volver,
    el("img",{class:"tb-logo",src:LOGO,alt:"Anacapri",onclick:function(){ ir("inicio"); }}),
    el("button",{class:"tb-user",title:"Mi cuenta",onclick:function(){ ir("cuenta"); }},[el("span",{class:"avatar",text:iniciales(p.nombre)})])
  ]));
}
