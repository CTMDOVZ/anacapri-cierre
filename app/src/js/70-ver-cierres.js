/* ---------- Ver cierres: helados, insumos y caja por tienda y fecha ---------- */

var Cierres = {tienda:"", fecha:"", tab:"helados", pedido:0};

/* 1595.5 -> "S/ 1,595.50" */
function plata(n){ var p = Number(n||0).toFixed(2).split("."); return "S/ "+p[0].replace(/\B(?=(\d{3})+(?!\d))/g,",")+"."+p[1]; }
function horaDe(s){ return String(s).slice(11,16); }

VISTAS.cierres = {pintar: function(vista){
  if(!(Sesion.perfil||{}).verCierres) return ir("inicio", true);
  vista.appendChild(el("div",{class:"cabeza-vista"},[el("h2",{text:"Ver cierres"})]));
  var cuerpo = el("div",{class:"tab-cuerpo"});
  vista.appendChild(cuerpo);
  cargarCierres(cuerpo);
}};

function cargarCierres(cuerpo){
  var n = ++Cierres.pedido;
  cargando(cuerpo);
  api("cierres.ver",{tienda:Cierres.tienda, fecha:Cierres.fecha}).then(function(d){ if(n===Cierres.pedido) dibujarCierres(cuerpo, d); },
    function(e){ if(n===Cierres.pedido) errorEn(cuerpo, e, function(){ cargarCierres(cuerpo); }); });
}

function dibujarCierres(cuerpo, d){
  cuerpo.innerHTML = "";
  Cierres.tienda = d.tienda;
  function verFecha(f){ Cierres.fecha = f; cargarCierres(cuerpo); }

  if(d.tiendas.length>1) cuerpo.appendChild(el("div",{class:"fila-chips"}, d.tiendas.map(function(t){
    return el("button",{class:"chip-btn"+(t===d.tienda?" sel":""),text:t,onclick:function(){ Cierres.tienda=t; cargarCierres(cuerpo); }}); })));

  var antes = d.fechas.filter(function(f){ return f<d.fecha; }).pop(), despues = d.fechas.filter(function(f){ return f>d.fecha; })[0];
  var campo = el("input",{class:"campo",type:"date",value:d.fecha,max:d.hoy,"aria-label":"Fecha del cierre",onchange:function(){ if(campo.value) verFecha(campo.value); }});
  cuerpo.appendChild(el("div",{class:"vc-fecha"},[
    el("button",{type:"button",class:"vc-flecha",text:"‹","aria-label":"Cierre anterior",disabled:!antes,onclick:function(){ verFecha(antes); }}), campo,
    el("button",{type:"button",class:"vc-flecha",text:"›","aria-label":"Cierre siguiente",disabled:!despues,onclick:function(){ verFecha(despues); }})]));

  var zona = el("div");
  function tabs(){
    zona.innerHTML = "";
    zona.appendChild(segmentos(Cierres.tab,[["helados","Helados"],["insumos","Insumos"],["caja","Caja"]],function(t){ Cierres.tab=t; tabs(); }));
    if(Cierres.tab==="caja"){
      if(!d.cajas.length) zona.appendChild(vacioCierres(d, "caja", antes, verFecha));
      d.cajas.forEach(function(c){ zona.appendChild(tarjetaCaja(c, d)); });
    } else zona.appendChild(d.inventario ? tarjetaInventario(d.inventario, Cierres.tab, d) : vacioCierres(d, "inventario", antes, verFecha));
  }
  tabs();
  cuerpo.appendChild(zona);
}

function vacioCierres(d, que, antes, verFecha){
  return el("div",{class:"tarjeta vacio"},[el("div",{class:"vacio-icono",text:"🌙"}),
    el("b",{text:d.fechas.length ? "No hay cierre de "+que+" del "+fLarga(d.fecha)+"." : d.tienda+" todavía no tiene cierres en la app."}),
    antes ? el("p",{},[el("button",{class:"btn-link",text:"Ver el anterior: "+fLarga(antes),onclick:function(){ verFecha(antes); }})]) : null]);
}

function cabezaCierre(c, d, pildora){
  return el("div",{class:"tarjeta-cab"},[el("div",{},[el("b",{text:d.tienda+" · "+fCorta(d.fecha)}), el("div",{class:"ayuda",text:"Lo hizo "+c.quien+", "+
    (c.enviado.slice(0,10)===d.fecha?"":fCorta(c.enviado.slice(0,10))+" ")+horaDe(c.enviado)})]), pildora]);
}

function tarjetaInventario(inv, tipo, d){
  var lista = inv[tipo], fin = lista.filter(function(x){ return !x.cantidad; }).length;
  return el("div",{class:"tarjeta"},[
    cabezaCierre(inv, d, el("span",{class:"pildora"+(fin?" mal":" ok"),text:fin ? fin+(fin===1?" agotado":" agotados") : "Nada agotado"})),
    lista.length ? el("div",{class:"vc-lista"}, lista.map(function(x){
      return el("div",{class:"vc-item"+(x.cantidad?"":" agotado")},[el("span",{text:x.nombre}),
        el("b",{},[x.cantidad?String(x.cantidad):"Agotado", x.cantidad&&x.unidad?el("small",{text:" "+x.unidad}):null])]);
    })) : el("p",{class:"ayuda",text:"Ese cierre no tiene "+tipo+"."})]);
}

function tarjetaCaja(c, d){
  var fila = function(a, b, mal){ return el("div",{class:mal?"vc-mal":null},[el("span",{text:a}), typeof b==="string"?el("span",{text:b}):b]); };
  var foto = function(titulo, compra){ return el("button",{type:"button",class:"btn-link",text:"Ver foto",onclick:function(){ verFotoCierre(titulo, c.id, compra); }}); };
  var suma = function(tipo){ return c.movimientos.filter(function(m){ return m.tipo===tipo; }).reduce(function(a,m){ return a+m.monto; },0); };
  var kids = [
    cabezaCierre(c, d, el("span",{class:"pildora "+(c.cuadro?"ok":"mal"),text:c.cuadro?"Cuadró":(c.tipoDif||"No cuadró")+" "+plata(c.dif)})),
    el("div",{class:"vc-efectivo"},[el("small",{text:"Efectivo en caja"}), el("b",{text:plata(c.efectivo)})]),
    el("div",{class:"resumen"},[
      c.cuadro ? null : fila("Motivo", c.motivo||"Sin motivo", true),
      fila("Foto de Izipay", c.izipay ? foto("Cierre de Izipay") : "Sin foto", !c.izipay),
      fila("Compras", c.compras.length ? plata(c.compras.reduce(function(a,x){ return a+x.costo; },0)) : "Ninguna"),
      fila("Retiros", suma("Retiro") ? plata(suma("Retiro")) : "Ninguno"),
      fila("Ingresos", suma("Ingreso") ? plata(suma("Ingreso")) : "Ninguno"),
      fila("Sencillo", c.faltaSencillo ? (c.urgente?"URGENTE: ":"Falta: ")+(c.sencillo||"sin detalle") : "No falta", c.faltaSencillo && c.urgente)
    ])];
  if(c.compras.length) kids.push(el("div",{class:"pregunta",text:"Compras"}), el("div",{}, c.compras.map(function(x, i){
    var mal = [x.dif?"No cuadra por "+plata(Math.abs(x.dif)):"", x.pos?"":"No registrada en el POS", x.foto?"":"Sin foto de factura"].filter(Boolean).join(" · ");
    return el("div",{class:"vc-mov"},[el("div",{},[el("b",{text:x.que}), el("div",{class:"ayuda",text:"Sacó "+plata(x.sacado)+", devolvió "+plata(x.vuelto)}), mal?el("div",{class:"reg-nota",text:mal}):null]),
      el("div",{class:"vc-monto"},[el("b",{text:plata(x.costo)}), x.foto?foto(x.que, i):null])]);
  })));
  if(c.movimientos.length) kids.push(el("div",{class:"pregunta",text:"Retiros e ingresos"}), el("div",{}, c.movimientos.map(function(m){
    return el("div",{class:"vc-mov"},[el("div",{},[el("b",{text:m.tipo+(m.quien?" · "+m.quien:"")}), el("div",{class:"ayuda",text:[m.hora, m.nota].filter(Boolean).join(" · ")})]),
      el("div",{class:"vc-monto"},[el("b",{text:plata(m.monto)})])]);
  })));
  return el("div",{class:"tarjeta"}, kids);
}

function verFotoCierre(titulo, cierre, compra){
  var caja = el("div",{class:"vc-foto"},[el("div",{class:"spinner"})]);
  modal(titulo,[caja],[{texto:"Cerrar",clase:"sig"}]);
  api("cierres.foto",{cierre:cierre, compra:compra}).then(function(r){ caja.innerHTML=""; caja.appendChild(el("img",{src:r.foto,alt:titulo})); },
    function(e){ caja.innerHTML=""; caja.appendChild(el("p",{class:"alerta",text:e.message})); });
}
