/* ---------- Módulo Cierre (portado de la página de producción) ---------- */
var Cierre = (function(){
var IMG = {mira:"%%IMG:mira%%", punta:"%%IMG:punta%%", sanisi:"%%IMG:sanisi%%", asia:"%%IMG:asia%%",
           pelo:"%%IMG:hair%%", copaM:"%%IMG:mira_scoop%%", copaS:"%%IMG:si_scoop%%"};

var TIENDAS_INFO = {
  "Miraflores":{dir:"Coronel Inclán 300", escena:"mira"},
  "Punta Hermosa":{dir:"Isla Ballesta 609", escena:"punta"},
  "San Isidro":{dir:"Bernardo Monteagudo 204", escena:"sanisi"},
  "Asia":{dir:"Temporada de verano", escena:"asia"}
};

var COLORES = {"choco bitter":"#4A2C21","chocolate":"#6B3E2A","gianduia":"#7A5134","choco arancia":"#9A5530","amarena":"#8E1F3A","canella":"#B9825A",
  "banana f.":"#F1D27A","capuccino":"#A87C5F","chocoteja":"#5C3A28","coco":"#F7F2EA","lúcuma":"#D99A4E","dulce de leche":"#C98B4B","merengado":"#F6EDE0",
  "milhojas":"#E8CFA0","pie de limón":"#F3E58A","oreo":"#4A4A4A","nocciola":"#A9784E","pistacchio":"#A7C07A","stracciatella":"#F5F0E6","stracciamenta":"#BFE3C8",
  "vaniglia":"#F6E7B5","zabaione":"#EFCB6B","choco stevia":"#6E4632","jengibre":"#E7C98B","yogurt frutti":"#F3B8C4","limonada a.":"#CDE7A6",
  "granadilla c.n.":"#E9C46A","fresa":"#F29BAE","maracumango":"#F7B84A","limón":"#F2EA8C","limón con hb":"#C7E3A3","stevia frutti":"#F0A7B8",
  "stevia piña":"#F6DE7A","panettone":"#E3B36B"};
var PALETA = ["#F29BAE","#F7B84A","#A7C07A","#8DB0D6","#C98B4B","#F3E58A","#6B3E2A","#BFE3C8"];
function colorSabor(n){ var k=n.toLowerCase().trim(); if(COLORES[k]) return COLORES[k];
  if(/choco|cacao|brownie/.test(k)) return "#6B3E2A"; if(/fresa|frutilla|frambuesa/.test(k)) return "#F29BAE"; if(/lim/.test(k)) return "#F2EA8C";
  var h=0; for(var i=0;i<k.length;i++) h=(h*31+k.charCodeAt(i))>>>0; return PALETA[h%PALETA.length]; }

function SAB(){ var t=cfg.porTienda[st.tienda]; return t?t.sabores:[]; }
function INS(){ var t=cfg.porTienda[st.tienda]; return t?t.insumos:[]; }
function nuevoId(){ return Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8); }

var PASOS = ["Tienda","Helados","Insumos","Caja","Enviar"];
var cfg = null, paso = 0, tiendaFija = "", marcarFaltas = false;
var st = nuevoEstado();

function nuevoEstado(){
  return {id:"", tienda:"", nombre:"", helados:{}, extras:[], materiales:{},
    caja:{efectivo:"", cuadro:"", tipoDif:"", montoDif:"", motivoDif:"", compro:"", compras:[], retiro:"", retiros:[], ingreso:"", ingresos:[], sencillo:"", sencilloQue:"", urgente:""}};
}
function hoyClave(){ var d=new Date(); return "cierre-"+(Sesion.perfil?Sesion.perfil.usuario:"")+"-"+d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(); }
function guardarBorrador(){
    try{ localStorage.setItem(hoyClave(), JSON.stringify({st:st,paso:paso})); }
  catch(e){ try{ var c2=JSON.parse(JSON.stringify(st)); (c2.caja.compras||[]).forEach(function(x){ x.foto=""; }); c2.caja.fotoIzipay=""; localStorage.setItem(hoyClave(), JSON.stringify({st:c2,paso:paso})); }catch(e2){} }
}
function cargarBorrador(){
  try{
    var b = JSON.parse(localStorage.getItem(hoyClave())||"null");
    if(b && b.st){ st = b.st; paso = Math.min(b.paso||0, 3); return; }
  }catch(e){}
}
function borrarBorrador(){ try{ localStorage.removeItem(hoyClave()); }catch(e){} }

function el(tag, attrs, kids){
  var n = document.createElement(tag);
  if(attrs) for(var k in attrs){
    if(k==="class") n.className = attrs[k];
    else if(k==="text") n.textContent = attrs[k];
    else if(k==="style") n.setAttribute("style", attrs[k]);
    else if(k.indexOf("on")===0) n.addEventListener(k.slice(2), attrs[k]);
    else n.setAttribute(k, attrs[k]);
  }
  (kids||[]).forEach(function(c){ if(c!=null) n.appendChild(typeof c==="string"?document.createTextNode(c):c); });
  return n;
}
function num(v){
  if(v===""||v==null) return NaN;
  v=String(v).trim().replace(/\s/g,"");
  if(v==="-"||v==="–") return 0;
  if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(v)) v=v.replace(/,/g,"");   /* 1,430 o 1,430.50 = miles */
  else v=v.replace(",",".");                                          /* 2,5 = decimal */
  return Number(v);
}
/* Montos de dinero: el teclado de la tablet escribe coma. Entiende 4234.90, 4,234.90, 4.234,90 y 4,234,90.
   Con 1 o 2 cifras al final son céntimos; con grupos de 3 son miles (4,234 = 4234). Si no se entiende, NaN. */
function dinero(v){
  if(typeof v==="number") return v;
  v = String(v==null?"":v).replace(/s\/\.?|\s/gi,"").replace(/[.,]$/,"");
  if(v==="-"||v==="–") return 0;
  var m = /^(0)[.,](\d+)$/.exec(v) || /^(\d+|\d{1,3}(?:[.,]\d{3})+)?(?:[.,](\d{1,2}))?$/.exec(v);
  return m && v ? Number((m[1]||"0").replace(/[.,]/g,"")+"."+(m[2]||"0")) : NaN;
}
function soles(v){ var n=dinero(v); return isNaN(n)?"—":"S/ "+n.toFixed(2); }
function msg(t){ document.getElementById("msg").textContent = t||""; }
function tema(){ document.body.setAttribute("data-tema", st.tienda||""); }

function escena(tipo){
  if(tipo==="punta") return el("div",{class:"escena",style:"aspect-ratio:5/4"},[el("img",{src:IMG.punta,alt:""}),el("img",{class:"capa pelo",src:IMG.pelo,alt:""})]);
  if(tipo==="mira") return el("div",{class:"escena",style:"aspect-ratio:5/4"},[el("img",{src:IMG.mira,alt:""}),el("div",{class:"capa sol"}),el("div",{class:"capa mar"}),el("img",{class:"capa copa-m",src:IMG.copaM,alt:""})]);
  if(tipo==="sanisi") return el("div",{class:"escena",style:"aspect-ratio:5/4"},[el("img",{src:IMG.sanisi,alt:""}),el("div",{class:"capa nube",style:"top:4%;left:0"}),el("div",{class:"capa nube",style:"top:12%;left:0;animation-delay:-9s;width:16%"}),el("img",{class:"capa copa-s",src:IMG.copaS,alt:""})]);
  return el("div",{class:"escena zoom",style:"aspect-ratio:5/4"},[el("img",{src:IMG.asia,alt:""})]);
}

function pintarPasos(){
  var nav = document.getElementById("pasos"); nav.innerHTML="";
  PASOS.forEach(function(p,i){
    nav.appendChild(el("div",{class:"paso"+(i===paso?" activo":i<paso?" hecho":"")},[el("b",{text:i<paso?"✓":String(i+1)}),p]));
  });
}
function sino(valor, opciones, onpick){
  var box = el("div",{class:"sino"});
  opciones.forEach(function(o){
    box.appendChild(el("button",{type:"button",class:(valor===o[0]?"sel":"")+(o[2]?" malo":""),text:o[1],onclick:function(){ onpick(o[0]); }}));
  });
  return box;
}
function campoDinero(valor, onin, ph){
  var i = el("input",{class:"campo",inputmode:"decimal",placeholder:ph||"0.00"}); i.value = valor||"";
  i.addEventListener("input",function(){ onin(i.value); msg(""); });
  return el("div",{class:"dinero"},[el("span",{text:"S/"}),i]);
}
function campoTexto(valor, onin, ph, area){
  var i = el(area?"textarea":"input",{class:"campo",placeholder:ph||""}); i.value = valor||"";
  i.addEventListener("input",function(){ onin(i.value); });
  return i;
}
function cabeza(titulo, ayuda, foto){
  return el("div",{class:"cabeza"},[foto?el("img",{class:"foto",src:foto,alt:""}):null, el("div",{},[el("h2",{text:titulo}), ayuda?el("p",{class:"ayuda",text:ayuda}):null])]);
}

function filaNumero(nombre, unidad, obj, conBola, alCambiar){
  var inp = el("input",{inputmode:"decimal",placeholder:"",autocomplete:"off"}); inp.value = obj[nombre]!=null?obj[nombre]:"";
  function estilo(){
    var n = num(inp.value);
    inp.classList.toggle("cero", inp.value!=="" && n===0);
    inp.classList.toggle("lleno", inp.value!=="" && n!==0);
    inp.classList.toggle("falta", marcarFaltas && inp.value==="");
  }
  inp.addEventListener("input",function(){ obj[nombre]=inp.value.trim(); inp.classList.remove("falta"); estilo(); guardarBorrador(); msg(""); if(alCambiar) alCambiar(); });
  inp.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); var all=[].slice.call(document.querySelectorAll(".fila input")); var k=all.indexOf(inp); if(all[k+1]) all[k+1].focus(); else inp.blur(); }});
  estilo();
  return el("div",{class:"fila"},[conBola?el("span",{class:"bola",style:"background:"+colorSabor(nombre)}):null, el("label",{},[nombre, unidad?el("small",{text:unidad}):null]), conFlechas(inp)]);
}
function conFlechas(inp){
  function mover(d){
    var v = num(inp.value); if(isNaN(v)) v = 0;
    v = Math.max(0, Math.min(999, Math.round((v + d)*100)/100));
    inp.value = String(v);
    inp.dispatchEvent(new Event("input",{bubbles:true}));
  }
  return el("div",{class:"flechas"},[
    el("button",{type:"button",class:"flecha","aria-label":"Bajar",text:"▼",onclick:function(){ mover(-1); }}),
    inp,
    el("button",{type:"button",class:"flecha","aria-label":"Subir",text:"▲",onclick:function(){ mover(1); }})]);
}
function enColumnas(items, cols){
  var por = Math.ceil(items.length/cols), wrap = el("div",{class:"columnas"});
  for(var c=0;c<cols;c++){ var col=el("div",{class:"col"}); items.slice(c*por,(c+1)*por).forEach(function(x){col.appendChild(x);}); wrap.appendChild(col); }
  return wrap;
}
function progreso(lista, obj){
  var txt = el("div",{class:"cuenta"}), bar = el("i");
  function act(){ var n=lista.filter(function(k){ return obj[k]!=null && obj[k]!==""; }).length; txt.textContent = n+" de "+lista.length+" listos"; bar.style.width=(100*n/lista.length)+"%"; }
  act(); return {nodo:el("div",{},[txt, el("div",{class:"barrita"},[bar])]), act:act};
}

function pintar(){
  pintarPasos(); msg(""); tema();
  var app = document.getElementById("app"); app.innerHTML="";
  var sig = document.getElementById("btnSig");
  document.getElementById("btnAtras").classList.toggle("oculto", paso===0);
  sig.textContent = paso===4 ? "Enviar cierre" : "Siguiente";
  sig.className = "btn " + (paso===4 ? "enviar" : "sig"); sig.disabled=false;
  document.getElementById("barra").classList.remove("oculto");

  if(paso===0){
    var t = el("div",{class:"tarjeta"});
    t.appendChild(el("div",{class:"pregunta",text:"¿En qué tienda estás?"}));
    var g = el("div",{class:"tiendas"});
    cfg.tiendas.forEach(function(n){
      var info = TIENDAS_INFO[n] || {dir:(cfg.direcciones||{})[n]||"", escena:"asia"};
      g.appendChild(el("button",{type:"button",class:"postal"+(st.tienda===n?" sel":""),onclick:function(){ st.tienda=n; guardarBorrador(); pintar(); }},
        [el("div",{class:"in"},[el("span",{class:"ok",text:"✓"}), escena(info.escena), el("div",{class:"nom",text:n}), el("div",{class:"dir",text:info.dir})])]));
    });
    t.appendChild(g);
    t.appendChild(el("div",{class:"pregunta",text:"¿Quién hace el cierre?"}));
    t.appendChild(el("div",{class:"quien"},[el("span",{class:"avatar",text:iniciales(st.nombre)}), el("b",{text:st.nombre}), el("span",{class:"ayuda",text:" · con tu usuario"})]));
    app.appendChild(t);
  }

  if(paso===1){
    var t1 = el("div",{class:"tarjeta"});
    t1.appendChild(cabeza("Helados","Escribe lo mismo que anotas en la pizarra. Si un sabor se acabó, déjalo vacío.",IMG.asia));
    var p1 = progreso(SAB(), st.helados);
    t1.appendChild(enColumnas(SAB().map(function(s){ return filaNumero(s,"",st.helados,true,p1.act); }),3));
    t1.appendChild(p1.nodo);
    t1.appendChild(pintarExtras());
    app.appendChild(t1);
  }

  if(paso===2){
    var t2 = el("div",{class:"tarjeta"});
    t2.appendChild(cabeza("Insumos","Escribe lo mismo que anotas en la pizarra de insumos. Si algo se acabó, déjalo vacío."));
    var lm = INS().map(function(m){return m[0];}), p2 = progreso(lm, st.materiales);
    t2.appendChild(enColumnas(INS().map(function(m){ return filaNumero(m[0],m[1],st.materiales,false,p2.act); }),3));
    t2.appendChild(p2.nodo);
    app.appendChild(t2);
  }

  if(paso===3) app.appendChild(pintarCaja());

  if(paso===4){
    var r = el("div",{class:"tarjeta"});
    r.appendChild(cabeza("Revisa y envía","Si algo está mal, toca Atrás y corrígelo."));
    var res = el("div",{class:"resumen"}), c = st.caja;
    function linea(a,b,alerta){ res.appendChild(el("div",{},[el("span",{text:a}),el("span",{class:alerta?"alerta":"",text:b})])); }
    var sinH = SAB().filter(function(s){ return num(st.helados[s])===0; });
    var sinM = INS().filter(function(m){ return num(st.materiales[m[0]])===0; }).map(function(m){return m[0];});
    linea("Tienda", st.tienda); linea("Cierra", st.nombre.trim());
    var ex = (st.extras||[]);
    if(ex.length) linea("Sabores nuevos", ex.map(function(x){ return x.nombre+" ("+num(x.cantidad)+")"; }).join(", "));
    linea("Sabores sin helado", sinH.length? sinH.join(", ") : "Ninguno", sinH.length>0);
    linea("Insumos agotados", sinM.length? sinM.join(", ") : "Ninguno", sinM.length>0);
    linea("Efectivo en caja", soles(c.efectivo));
    linea("¿Cuadró con el POS?", c.cuadro==="si" ? "Sí" : (c.tipoDif==="falto"?"No, faltó ":"No, sobró ")+soles(c.montoDif), c.cuadro!=="si");
    linea("Compras con dinero de caja", c.compro==="si" ? c.compras.map(function(x){return x.que.trim()+" ("+soles(x.costo)+(x.foto?", con foto":", sin factura")+")";}).join(", ") : "No", c.compro==="si" && c.compras.some(function(x){return !x.foto;}));
    var rts = c.retiro==="si" ? (c.retiros||[]) : [];
    linea("Retiros de efectivo", rts.length ? rts.map(function(y){return soles(y.monto)+" ("+String(y.quien||"").trim()+")";}).join(", ") : "No");
    var ings = c.ingreso==="si" ? (c.ingresos||[]) : [];
    linea("Ingresos de efectivo", ings.length ? ings.map(function(y){return soles(y.monto)+" ("+String(y.quien||"").trim()+")";}).join(", ") : "No");
    linea("¿Falta sencillo?", c.sencillo==="si" ? (c.urgente==="si"?"Sí, URGENTE: ":"Sí: ")+c.sencilloQue.trim() : "No", c.sencillo==="si"&&c.urgente==="si");
    linea("Foto cierre Izipay", c.fotoIzipay ? "Sí" : "No se pudo imprimir", !c.fotoIzipay);
    r.appendChild(res);
    app.appendChild(r);
  }
  window.scrollTo(0,0);
}

function pintarExtras(){
  if(!st.extras) st.extras=[];
  var box = el("div",{class:"extra"});
  function re(){ guardarBorrador(); var y=window.scrollY; pintar(); window.scrollTo(0,y); }
  box.appendChild(el("div",{class:"mini",text:"¿Hay un sabor nuevo que no está en la lista?"}));
  st.extras.forEach(function(x,i){
    var inp = el("input",{inputmode:"decimal",autocomplete:"off"}); inp.value = x.cantidad||"";
    inp.addEventListener("input",function(){ x.cantidad=inp.value.trim(); guardarBorrador(); msg(""); });
    box.appendChild(el("div",{class:"fila"},[el("span",{class:"bola",style:"background:"+colorSabor(x.nombre)}),
      el("label",{},[x.nombre, el("small",{text:"Sabor nuevo"})]), conFlechas(inp),
      el("button",{type:"button",class:"quitar-x",text:"Quitar",onclick:function(){ st.extras.splice(i,1); re(); }})]));
  });
  var nom = el("input",{class:"campo",placeholder:"Nombre del sabor",autocomplete:"off"});
  var cant = el("input",{class:"campo",inputmode:"decimal",placeholder:"Cuánto hay",autocomplete:"off"});
  var aviso = el("div",{class:"aviso-extra"});
  function agregar(){
    var n = nom.value.trim().replace(/\s+/g," "), q = cant.value.trim();
    if(!n){ aviso.textContent="Escribe el nombre del sabor."; nom.focus(); return; }
    var k = n.toLowerCase();
    if(SAB().some(function(x){ return x.toLowerCase()===k; }) || st.extras.some(function(x){ return x.nombre.toLowerCase()===k; })){ aviso.textContent="Ese sabor ya está en la lista."; return; }
    if(isNaN(num(q))){ aviso.textContent="Escribe cuánto hay (ej.: 1.5)."; cant.focus(); return; }
    st.extras.push({nombre:n.charAt(0).toUpperCase()+n.slice(1), cantidad:q}); re();
  }
  cant.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); agregar(); }});
  box.appendChild(el("div",{class:"extra-form"},[nom, cant, el("button",{type:"button",class:"btn sig mini-btn",text:"+ Agregar",onclick:agregar})]));
  box.appendChild(aviso);
  return box;
}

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
function campoFoto(cp, re, o){
  o = o || {}; var K = o.campo || "foto", SIN = o.sin || "sinFactura";
  var box = el("div",{class:"foto-box"});
  var input = el("input",{type:"file",accept:"image/*",capture:"environment",class:"oculto"});
  input.addEventListener("change",function(){
    var f = input.files && input.files[0]; if(!f) return;
    estado.textContent = "Guardando foto…";
    comprimirFoto(f, function(url){
      if(!url){ estado.textContent = "No se pudo leer la foto. Intenta de nuevo."; return; }
      cp[K] = url; cp[SIN] = false; guardarBorrador(); re();
    });
  });
  var estado = el("div",{class:"aviso-extra"});
  if(cp[K]){
    box.appendChild(el("img",{class:"foto-prev",src:cp[K],alt:o.alt||"Factura"}));
    box.appendChild(el("div",{class:"foto-acciones"},[
      el("span",{class:"foto-ok",text:"✓ Foto lista"}),
      el("button",{type:"button",class:"mas foto-btn",text:"📷 Repetir foto",onclick:function(){ input.click(); }})]));
  } else {
    box.appendChild(el("button",{type:"button",class:"btn sig foto-cam",text:o.boton||"📷 Tomar foto de la factura",onclick:function(){ input.click(); }}));
    box.appendChild(el("label",{class:"sin-factura"},[
      (function(){ var ck=el("input",{type:"checkbox"}); ck.checked=!!cp[SIN]; ck.addEventListener("change",function(){ cp[SIN]=ck.checked; guardarBorrador(); re(); }); return ck; })(),
      o.no||" No me dieron factura"]));
  }
  box.appendChild(input); box.appendChild(estado);
  return box;
}

function seccionMovimiento(t, c, clave, lista, pregunta, ayuda, etiqueta, quienTxt, ph, re){
  if(!c[lista]) c[lista]=[];
  t.appendChild(el("div",{class:"pregunta",text:pregunta}));
  t.appendChild(el("p",{class:"ayuda",style:"margin:-4px 0 10px",text:ayuda}));
  t.appendChild(sino(c[clave],[["no","No"],["si","Sí"]],function(v){ c[clave]=v; if(v==="si"&&!c[lista].length) c[lista].push({monto:"",quien:"",hora:"",nota:""}); re(); }));
  if(c[clave]!=="si") return;
  var sr = el("div",{class:"sub"});
  c[lista].forEach(function(r,i){
    var b = el("div",{class:"compra"});
    if(c[lista].length>1) b.appendChild(el("button",{type:"button",class:"quitar",text:"Quitar",onclick:function(){ c[lista].splice(i,1); re(); }}));
    var g = el("div",{class:"tres"});
    g.appendChild(el("div",{},[el("div",{class:"mini",text:(c[lista].length>1?etiqueta+" "+(i+1)+": ":"")+"¿Cuánto?"}), campoDinero(r.monto,function(v){ r.monto=v; guardarBorrador(); })]));
    g.appendChild(el("div",{},[el("div",{class:"mini",text:quienTxt}), campoTexto(r.quien,function(v){ r.quien=v; guardarBorrador(); },"Nombre")]));
    var hora = el("input",{class:"campo",type:"time"}); hora.value=r.hora||"";
    hora.addEventListener("input",function(){ r.hora=hora.value; guardarBorrador(); });
    g.appendChild(el("div",{},[el("div",{class:"mini"},["Hora ",el("span",{class:"opcional",text:"(aprox.)"})]), hora]));
    b.appendChild(g);
    b.appendChild(el("div",{class:"mini"},["Nota ",el("span",{class:"opcional",text:"(opcional)"})]));
    b.appendChild(campoTexto(r.nota,function(v){ r.nota=v; guardarBorrador(); },ph));
    sr.appendChild(b);
  });
  sr.appendChild(el("button",{type:"button",class:"mas",text:"+ Agregar otro "+etiqueta.toLowerCase(),onclick:function(){ c[lista].push({monto:"",quien:"",hora:"",nota:""}); re(); }}));
  t.appendChild(sr);
}

function pintarCaja(){
  var c = st.caja, t = el("div",{class:"tarjeta"});
  function re(){ guardarBorrador(); var y=window.scrollY; pintar(); window.scrollTo(0,y); }
  t.appendChild(cabeza("Caja","Solo efectivo."));

  t.appendChild(el("div",{class:"pregunta",text:"¿Cuánto efectivo queda en caja?"}));
  t.appendChild(campoDinero(c.efectivo,function(v){ c.efectivo=v; guardarBorrador(); }));

  t.appendChild(el("div",{class:"pregunta",text:"¿La caja cuadró con el POS?"}));
  t.appendChild(sino(c.cuadro,[["si","Sí, cuadró"],["no","No cuadró",true]],function(v){ c.cuadro=v; re(); }));
  if(c.cuadro==="no"){
    var s = el("div",{class:"sub rojo"});
    s.appendChild(el("div",{class:"mini",text:"¿Faltó o sobró dinero?"}));
    s.appendChild(sino(c.tipoDif,[["falto","Faltó"],["sobro","Sobró"]],function(v){ c.tipoDif=v; re(); }));
    s.appendChild(el("div",{class:"mini",text:"¿Cuánto?"}));
    s.appendChild(campoDinero(c.montoDif,function(v){ c.montoDif=v; guardarBorrador(); }));
    s.appendChild(el("div",{class:"mini"},["¿Por qué? ",el("span",{class:"opcional",text:"(si sabes)"})]));
    s.appendChild(campoTexto(c.motivoDif,function(v){ c.motivoDif=v; guardarBorrador(); },"Ej.: se dio mal un vuelto",true));
    t.appendChild(s);
  }

  t.appendChild(el("div",{class:"pregunta",text:"¿Se compró algo con dinero de caja hoy?"}));
  t.appendChild(sino(c.compro,[["no","No"],["si","Sí"]],function(v){ c.compro=v; if(v==="si"&&!c.compras.length) c.compras.push({que:"",sacado:"",costo:"",vuelto:"",pos:""}); re(); }));
  if(c.compro==="si"){
    var sc = el("div",{class:"sub"});
    c.compras.forEach(function(cp,i){
      var b = el("div",{class:"compra"});
      if(c.compras.length>1) b.appendChild(el("button",{type:"button",class:"quitar",text:"Quitar",onclick:function(){ c.compras.splice(i,1); re(); }}));
      b.appendChild(el("div",{class:"mini",text:(c.compras.length>1?"Compra "+(i+1)+": ":"")+"¿Qué se compró?"}));
      b.appendChild(campoTexto(cp.que,function(v){ cp.que=v; guardarBorrador(); },"Ej.: papel higiénico"));
      var chk = el("div",{class:"check oculto"});
      function revisar(){
        var a=dinero(cp.sacado), k=dinero(cp.costo), v=dinero(cp.vuelto);
        if(isNaN(a)||isNaN(k)||isNaN(v)){ chk.className="check oculto"; return; }
        var d = Math.round((a-k-v)*100)/100;
        if(d===0){ chk.className="check ok"; chk.textContent="✓ Cuadra: sacaste "+soles(a)+" = costó "+soles(k)+" + vuelto "+soles(v); }
        else { chk.className="check mal"; chk.textContent="No cuadra por S/ "+Math.abs(d).toFixed(2)+". Revisa los montos."; }
      }
      var g3 = el("div",{class:"tres"});
      [["sacado","Sacaste de caja"],["costo","Costó (comprobante)"],["vuelto","Vuelto devuelto"]].forEach(function(f){
        g3.appendChild(el("div",{},[el("div",{class:"mini",text:f[1]}), campoDinero(cp[f[0]],function(v){ cp[f[0]]=v; guardarBorrador(); revisar(); })]));
      });
      b.appendChild(g3); b.appendChild(chk); revisar();
      b.appendChild(el("div",{class:"mini",text:"¿La registraste en el POS con su comprobante?"}));
      b.appendChild(sino(cp.pos,[["si","Sí"],["no","No",true]],function(v){ cp.pos=v; re(); }));
      b.appendChild(el("div",{class:"mini",text:"Foto de la factura"}));
      b.appendChild(campoFoto(cp, re));
      sc.appendChild(b);
    });
    sc.appendChild(el("button",{type:"button",class:"mas",text:"+ Agregar otra compra",onclick:function(){ c.compras.push({que:"",sacado:"",costo:"",vuelto:"",pos:""}); re(); }}));
    t.appendChild(sc);
  }

  seccionMovimiento(t, c, "retiro", "retiros", "¿Se retiró efectivo de caja hoy?", "Cuando un jefe saca dinero de la caja durante el día para guardarlo.", "Retiro", "¿Quién lo retiró?", "Ej.: se llevó al banco", re);
  seccionMovimiento(t, c, "ingreso", "ingresos", "¿Se ingresó efectivo a caja hoy?", "Cuando alguien pone dinero en la caja durante el día (por ejemplo, sencillo).", "Ingreso", "¿Quién lo ingresó?", "Ej.: trajeron sencillo de San Isidro", re);

  t.appendChild(el("div",{class:"pregunta",text:"¿Falta sencillo?"}));
  t.appendChild(sino(c.sencillo,[["no","No"],["si","Sí"]],function(v){ c.sencillo=v; re(); }));
  if(c.sencillo==="si"){
    var ss = el("div",{class:"sub"});
    ss.appendChild(el("div",{class:"mini",text:"¿Qué necesitas?"}));
    ss.appendChild(campoTexto(c.sencilloQue,function(v){ c.sencilloQue=v; guardarBorrador(); },"Ej.: 20 monedas de S/ 1 y 10 billetes de S/ 10"));
    ss.appendChild(el("div",{class:"mini",text:"¿Es urgente?"}));
    ss.appendChild(sino(c.urgente,[["no","No"],["si","Sí, urgente",true]],function(v){ c.urgente=v; re(); }));
    t.appendChild(ss);
  }

  t.appendChild(el("div",{class:"pregunta",text:"Foto del cierre de Izipay"}));
  t.appendChild(el("p",{class:"ayuda",style:"margin:-4px 0 10px",text:"Último paso: haz el cierre en el POS de Izipay y tómale foto a la hojita que se imprime. Que se lean bien los montos."}));
  t.appendChild(campoFoto(c, re, {campo:"fotoIzipay", sin:"sinIzipay", alt:"Cierre de Izipay",
    boton:"📷 Tomar foto de la hojita de Izipay", no:" No se pudo imprimir la hojita"}));
  return t;
}

function validar(){
  if(paso===0){
    if(!st.tienda) return "Elige tu tienda.";
    if(!SAB().length) return "Esta tienda no tiene sabores configurados. Avisa al gerente.";
  }
  if(paso===1){
    var exs = st.extras||[];
    for(var j=0;j<exs.length;j++){ var q=num(exs[j].cantidad); if(isNaN(q)||q<0||q>999) return "Escribe cuánto hay del sabor nuevo "+exs[j].nombre+"."; }
  }
  if(paso===1 || paso===2){
    var obj = paso===1?st.helados:st.materiales;
    var lista = paso===1?SAB():INS().map(function(m){return m[0];});
    var faltan = lista.filter(function(n){ return obj[n]==null || obj[n]===""; });
    var malos = lista.filter(function(n){ var v=num(obj[n]); return obj[n]!=null && obj[n]!=="" && (isNaN(v)||v<0||v>999); });
    if(malos.length) return "Revisa: "+malos.join(", ")+". Solo números.";
    if(faltan.length===lista.length) return "No llenaste ninguno. Escribe lo que dice la pizarra.";
    if(faltan.length) return {vacios:faltan, obj:obj, que:paso===1?"sabores":"insumos"};
  }
  if(paso===3){
    var c = st.caja;
    if(isNaN(dinero(c.efectivo))) return String(c.efectivo||"").trim() ? "No se entiende el efectivo en caja. Escríbelo así: 4234.90" : "Escribe el efectivo en caja.";
    if(!c.cuadro) return "Dinos si la caja cuadró.";
    if(c.cuadro==="no" && (!c.tipoDif || isNaN(dinero(c.montoDif)))) return "Dinos si faltó o sobró y cuánto.";
    if(!c.compro) return "Dinos si se compró algo con dinero de caja.";
    if(c.compro==="si"){
      for(var i=0;i<c.compras.length;i++){ var x=c.compras[i];
        if(!x.que.trim()||isNaN(dinero(x.sacado))||isNaN(dinero(x.costo))||isNaN(dinero(x.vuelto))||!x.pos) return "Completa los datos de la compra"+(c.compras.length>1?" "+(i+1):"")+".";
        if(!x.foto && !x.sinFactura) return "Toma la foto de la factura"+(c.compras.length>1?" de la compra "+(i+1):"")+".";
      }
    }
    var movs=[["retiro","retiros","se retiró","el retiro"],["ingreso","ingresos","se ingresó","el ingreso"]];
    for(var mv=0;mv<movs.length;mv++){ var M=movs[mv], L=c[M[1]]||[];
      if(!c[M[0]]) return "Dinos si "+M[2]+" efectivo hoy.";
      if(c[M[0]]==="si"){
        for(var r=0;r<L.length;r++){ var y=L[r];
          if(isNaN(dinero(y.monto))||dinero(y.monto)<=0||!String(y.quien||"").trim()) return "Completa el monto y quién hizo "+M[3]+(L.length>1?" "+(r+1):"")+".";
        }
      }
    }
    if(!c.sencillo) return "Dinos si falta sencillo.";
    if(c.sencillo==="si" && (!c.sencilloQue.trim()||!c.urgente)) return "Dinos qué sencillo necesitas y si es urgente.";
    if(!c.fotoIzipay && !c.sinIzipay) return "Toma la foto de la hojita del cierre de Izipay.";
  }
  return "";
}

function paquete(){
  var c = st.caja;
  if(!st.id){ st.id = nuevoId(); guardarBorrador(); }
  var h = SAB().map(function(s){ return {nombre:s, cantidad:num(st.helados[s])}; })
    .concat((st.extras||[]).map(function(x){ return {nombre:x.nombre, cantidad:num(x.cantidad), nuevo:true}; }));
  var m = INS().map(function(x){ return {nombre:x[0], unidad:x[1]||"", cantidad:num(st.materiales[x[0]])}; });
  return {id:st.id, tienda:st.tienda, encargado:st.nombre.trim(), helados:h, insumos:m,
    caja:{efectivo:dinero(c.efectivo), cuadro:c.cuadro==="si", tipoDif:c.cuadro==="no"?c.tipoDif:"", montoDif:c.cuadro==="no"?dinero(c.montoDif):0,
      motivoDif:c.cuadro==="no"?c.motivoDif.trim():"",
      compras:c.compro==="si"?c.compras.map(function(x){return {que:x.que.trim(),sacado:dinero(x.sacado),costo:dinero(x.costo),vuelto:dinero(x.vuelto),pos:x.pos==="si",foto:x.foto||"",sinFactura:!!x.sinFactura};}):[],
      retiros:c.retiro==="si"?c.retiros.map(function(y){return {monto:dinero(y.monto),quien:String(y.quien||"").trim(),hora:y.hora||"",nota:String(y.nota||"").trim()};}):[],
      ingresos:c.ingreso==="si"?(c.ingresos||[]).map(function(y){return {monto:dinero(y.monto),quien:String(y.quien||"").trim(),hora:y.hora||"",nota:String(y.nota||"").trim()};}):[],
      faltaSencillo:c.sencillo==="si", sencilloQue:c.sencillo==="si"?c.sencilloQue.trim():"", urgente:c.sencillo==="si"&&c.urgente==="si",
      fotoIzipay:c.fotoIzipay||"", sinIzipay:!c.fotoIzipay&&!!c.sinIzipay}};
}

function enviar(){
  var b = document.getElementById("btnSig"); b.disabled=true; b.textContent="Enviando…";
  function ok(){ borrarBorrador(); final(); }
  function mal(err){ b.disabled=false; b.textContent="Enviar cierre"; var t=(err&&err.message)||""; msg(t.indexOf("CIERRE:")>=0 ? t.split("CIERRE:")[1] : "No se pudo enviar. Revisa el internet y vuelve a tocar Enviar. Tus datos no se borran."); }
  api("cierre.guardar", paquete()).then(ok, function(e){ mal(e && e.red ? null : {message:"CIERRE:"+e.message}); });
}

function confeti(){
  var cols=["#F29BAE","#F7B84A","#8DB0D6","#C2453B","#A7C07A","#FBE38E","#6B3E2A","#9ED9CF"];
  for(var i=0;i<40;i++){
    var s=el("span",{class:"confeti"});
    s.style.left=(Math.random()*100)+"vw"; s.style.background=cols[i%cols.length];
    s.style.animationDuration=(2.2+Math.random()*2.2)+"s"; s.style.animationDelay=(Math.random()*1.2)+"s";
    s.style.transform="scale("+(0.7+Math.random()*0.8)+")";
    document.body.appendChild(s); (function(n){ setTimeout(function(){ n.remove(); }, 6000); })(s);
  }
}

function final(){
  document.getElementById("pasos").innerHTML="";
  document.getElementById("barra").classList.add("oculto");
  var hora = new Date().toLocaleTimeString("es-PE",{hour:"2-digit",minute:"2-digit"});
  var app = document.getElementById("app"); app.innerHTML="";
  app.appendChild(el("div",{class:"tarjeta fin"},[
    el("div",{class:"marco"},[escena("punta")]),
    el("h2",{text:"¡Cierre enviado!"}),
    el("p",{text:"Gracias, "+st.nombre.trim()+". "+st.tienda+" quedó lista ("+hora+"). ¡A casa a descansar!"}),
    el("button",{type:"button",class:"btn sig",text:"Volver al inicio",onclick:function(){ ir("inicio"); }})
  ]));
  window.scrollTo(0,0); confeti();
}

function modalVacios(r){
  var lista = el("div",{class:"chips"}); r.vacios.forEach(function(n){ lista.appendChild(el("span",{class:"chip",text:n})); });
  var fondo = el("div",{class:"modal"});
  function cerrar(){ fondo.remove(); }
  var caja = el("div",{class:"modal-in"},[
    el("h3",{text:"Sin stock"}),
    el("p",{text:"Dejaste vací"+(r.vacios.length>1?"os ":"o ")+r.vacios.length+" "+(r.vacios.length>1?r.que:r.que.slice(0,-1))+". Se "+(r.vacios.length>1?"marcarán":"marcará")+" como que no hay stock:"}),
    lista,
    el("div",{class:"modal-btns"},[
      el("button",{type:"button",class:"btn atras",text:"Cancelar y editar",onclick:function(){ cerrar(); marcarFaltas=true; var y=window.scrollY; pintar(); window.scrollTo(0,y); marcarFaltas=false; var p=document.querySelector(".falta"); if(p) p.focus(); }}),
      el("button",{type:"button",class:"btn sig",text:"Aceptar",onclick:function(){ cerrar(); r.vacios.forEach(function(n){ r.obj[n]="0"; }); paso++; guardarBorrador(); pintar(); }})
    ])]);
  fondo.appendChild(caja); fondo.addEventListener("click",function(e){ if(e.target===fondo) cerrar(); });
  document.body.appendChild(fondo);
}


function iniciar(c){
  cfg = c;
  cargarBorrador();
  var nombre = Sesion.perfil.nombre;
  if(st.tienda && cfg.tiendas.indexOf(st.tienda)<0){ st = nuevoEstado(); paso = 0; }
  st.nombre = nombre;
  if(!st.tienda && cfg.tiendas.length===1) st.tienda = cfg.tiendas[0];
  pintar();
}

function montar(vista){
  vista.innerHTML = "";
  vista.appendChild(el("nav",{class:"pasos",id:"pasos"}));
  vista.appendChild(el("div",{id:"app"},[el("div",{class:"tarjeta",style:"text-align:center"},[el("p",{class:"ayuda",text:"Cargando…"})])]));
  var barra = el("div",{class:"barra",id:"barra"},[el("div",{class:"barra-in"},[
    el("button",{class:"btn atras",id:"btnAtras",text:"Atrás"}), el("div",{class:"msg",id:"msg"}), el("button",{class:"btn sig",id:"btnSig",text:"Siguiente"})])]);
  vista.appendChild(barra);
  document.getElementById("btnSig").addEventListener("click",function(){
    var e = validar(); if(e && typeof e==="object"){ modalVacios(e); return; } if(e){ msg(e); return; }
    if(paso===4){ enviar(); return; }
    paso++; guardarBorrador(); pintar();
  });
  document.getElementById("btnAtras").addEventListener("click",function(){ if(paso>0){ paso--; guardarBorrador(); pintar(); } });
  st = nuevoEstado(); paso = 0;
  api("cierre.config").then(function(c){
    try{ localStorage.setItem("anacapri-cierre-config", JSON.stringify(c)); }catch(e){}
    iniciar(c);
  }, function(e){
    var c=null; try{ c=JSON.parse(localStorage.getItem("anacapri-cierre-config")||"null"); }catch(x){}
    if(c && e.red) iniciar(c); else { document.getElementById("app").innerHTML=""; document.getElementById("app").appendChild(el("div",{class:"tarjeta"},[el("p",{text:e.message})])); }
  });
}
return {montar:montar};
})();
