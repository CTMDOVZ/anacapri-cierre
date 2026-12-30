/* ---------- Jefe de tienda: horario del equipo (arrastrando) y quién abrió / cerró ---------- */

/* El borrador vive aquí: si el jefe sale de la pantalla sin guardar, lo encuentra al volver. */
var Equipo = {tienda:"", semana:"", d:null, turnos:[], original:{}, pasos:[], n:0};

VISTAS.equipo = {pintar: function(vista){
  var p = Sesion.perfil||{};
  if(!p.jefe && !p.dueno) return ir("inicio", true);
  vista.appendChild(el("div",{class:"cabeza-vista"},[el("h2",{text:p.dueno?"Horarios":"Horario del equipo"})]));
  var cuerpo = el("div",{class:"tab-cuerpo"});
  vista.appendChild(cuerpo);
  if(Equipo.d && cambiosEquipo().length) dibujarEquipo(cuerpo); else cargarEquipo(cuerpo);
}};

window.addEventListener("beforeunload",function(e){ if(Equipo.d && cambiosEquipo().length){ e.preventDefault(); e.returnValue = ""; } });

function cargarEquipo(cuerpo){
  cargando(cuerpo);
  api("equipo.horario",{tienda:Equipo.tienda, semana:Equipo.semana}).then(function(d){ recibirEquipo(d); dibujarEquipo(cuerpo); },
    function(e){ errorEn(cuerpo, e, function(){ cargarEquipo(cuerpo); }); });
}

function recibirEquipo(d){
  Equipo.d = d; Equipo.tienda = d.tienda; Equipo.semana = d.semana; Equipo.pasos = []; Equipo.original = {};
  Equipo.turnos = d.turnos.map(function(t){ var c = copiaTurno(t); c.k = t.id; Equipo.original[t.id] = firmaTurno(t); return c; });
}
function copiaTurno(t){ return {k:t.k, id:t.id, usuario:t.usuario, fecha:t.fecha, entrada:t.entrada, salida:t.salida, solicitud:t.solicitud}; }
function firmaTurno(t){ return [t.usuario, t.fecha, t.entrada, t.salida].join("|"); }

/* Turnos que quedarían distintos a lo guardado. */
function cambiosEquipo(){
  var hay = {}, c = [];
  Equipo.turnos.forEach(function(t){ hay[t.k]=true; if(!t.id || Equipo.original[t.id]!==firmaTurno(t)) c.push(t.k); });
  Object.keys(Equipo.original).forEach(function(id){ if(!hay[id]) c.push(id); });
  return c;
}

function seCruzan(a, b){ return a.usuario===b.usuario && a.fecha===b.fecha && minutos(a.entrada)<minutos(b.salida) && minutos(b.entrada)<minutos(a.salida); }
function choqueEquipo(t, lista){
  return lista.filter(function(x){ return x.k!==t.k && seCruzan(x, t); })[0] || Equipo.d.otros.filter(function(x){ return seCruzan(x, t); })[0] || null;
}
function personaEquipo(usuario){ return Equipo.d.equipo.filter(function(p){ return p.usuario===usuario; })[0] || {nombre:usuario, horas:0}; }
function noPuedeEquipo(t){
  return Equipo.d.noPuede.filter(function(b){ return b.usuario===t.usuario && b.fecha===t.fecha &&
    (b.todoElDia || (minutos(b.desde)<minutos(t.salida) && minutos(t.entrada)<minutos(b.hasta))); })[0] || null;
}
function textoNoPuede(b){ return b.todoElDia ? "no puede ese día" : "no puede de "+b.desde+" a "+b.hasta; }

/* Aplica un cambio si nadie queda con dos turnos a la misma hora. tocados = turnos que se movieron. */
function aplicarEquipo(nuevos, tocados, cuerpo){
  for(var i=0;i<tocados.length;i++){
    var c = choqueEquipo(tocados[i], nuevos);
    if(c){ aviso(personaEquipo(tocados[i].usuario).nombre+" ya trabaja de "+c.entrada+" a "+c.salida+(c.tienda?" en "+c.tienda:"")+" ese día.","mal"); return false; }
  }
  Equipo.pasos.push(Equipo.turnos); Equipo.turnos = nuevos;
  dibujarEquipo(cuerpo);
  var mal = tocados.map(function(t){ var b=noPuedeEquipo(t); return b ? personaEquipo(t.usuario).nombre+" avisó que "+textoNoPuede(b) : ""; }).filter(Boolean)[0];
  if(mal) aviso("Ojo: "+mal+".");
  return true;
}

/* Soltar un turno: en un espacio vacío se mueve; encima de otro turno se intercambian. */
function moverTurno(k, usuario, fecha, sobre, cuerpo){
  var nuevos = Equipo.turnos.map(copiaTurno);
  var t = nuevos.filter(function(x){ return x.k===k; })[0];
  if(!t || (t.usuario===usuario && t.fecha===fecha)) return;
  var enCelda = nuevos.filter(function(x){ return x.k!==k && x.usuario===usuario && x.fecha===fecha; });
  var otro = enCelda.filter(function(x){ return x.k===sobre; })[0] || enCelda[0];
  var tocados = [t];
  if(otro){ otro.usuario = t.usuario; otro.fecha = t.fecha; tocados.push(otro); }
  t.usuario = usuario; t.fecha = fecha;
  aplicarEquipo(nuevos, tocados, cuerpo);
}

/* Si hay cambios sin guardar, pregunta antes de perderlos. */
function sinPerder(accion, alSeguir){
  if(!cambiosEquipo().length) return accion();
  modal("Tienes cambios sin guardar",[el("p",{text:"Si continúas, se pierden los cambios que hiciste en este horario."})],[
    {texto:"Seguir editando",clase:"atras",accion:function(){ if(alSeguir) alSeguir(); }}, {texto:"Descartar",clase:"sig",accion:function(){ accion(); }}]);
}

function dibujarEquipo(cuerpo){
  var d = Equipo.d, cambios = cambiosEquipo();
  cuerpo.innerHTML = "";

  var barra = el("div",{class:"fila-chips"});
  d.semanas.forEach(function(s){
    barra.appendChild(el("button",{class:"chip-btn"+(s.lunes===d.semana?" sel":""),onclick:function(){
      if(s.lunes!==d.semana) sinPerder(function(){ Equipo.semana=s.lunes; cargarEquipo(cuerpo); }); }},[s.etiqueta, el("small",{text:" "+fCorta(s.lunes).replace(/^\S+ /,"")})]));
  });
  if(d.tiendas.length>1){
    var sel = el("select",{class:"campo chico"});
    d.tiendas.forEach(function(t){ var o=el("option",{value:t,text:t}); if(t===d.tienda) o.selected=true; sel.appendChild(o); });
    sel.addEventListener("change",function(){ sinPerder(function(){ Equipo.tienda=sel.value; cargarEquipo(cuerpo); }, function(){ sel.value=d.tienda; }); });
    barra.appendChild(sel);
  }
  cuerpo.appendChild(barra);
  if(d.pasada) cuerpo.appendChild(el("div",{class:"eq-nota",text:"Esta semana ya pasó: solo se puede ver."}));
  else if(d.publicado) cuerpo.appendChild(el("div",{class:"eq-nota publicado",text:d.editable?"✓ Publicado. El equipo ve cada cambio apenas lo guardas.":"✓ Publicado. El equipo ya lo ve."}));
  else {
    var texto = d.abre ? "Lunes y martes el equipo envía su disponibilidad. Podrás armar esta semana desde el "+fLarga(d.abre)+"."
      : d.hoy>=d.entrega ? "Esta semana no tiene turnos."+(d.editable?" El equipo los verá apenas los guardes.":"")
      : "El equipo todavía no ve esta semana. Se publica sola el "+fLarga(d.entrega)+"."+(d.editable && !d.puedePublicar?" Tienes hasta el sábado para armarla.":"");
    cuerpo.appendChild(el("div",{class:"eq-nota"},[el("span",{text:texto}),
      d.puedePublicar && d.hoy<d.entrega && Equipo.turnos.length && !cambios.length ? el("button",{type:"button",class:"btn sig",text:"Publicar ahora",onclick:function(){ publicarEquipo(cuerpo); }}) : null]));
  }
  if(!d.pasada && !d.abre && !(Sesion.perfil||{}).dueno) cuerpo.appendChild(el("p",{class:"ayuda eq-ayuda",text:d.editable
    ? "Mantén presionado un turno y arrástralo a otro día o a otra persona. Si lo sueltas encima de otro turno, se intercambian. Toca un turno para cambiar las horas, o un espacio vacío para agregar uno."
    : "Solo puedes ver el horario de esta tienda."}));

  var grid = el("div",{class:"eq-grid"+(d.editable?" editable":"")});
  var cab = el("div",{class:"eq-fila eq-cab"},[el("div",{class:"eq-persona"})]);
  d.dias.forEach(function(f){
    var gente = {}; Equipo.turnos.forEach(function(t){ if(t.fecha===f) gente[t.usuario]=true; });
    var n = Object.keys(gente).length;
    cab.appendChild(el("div",{class:"eq-dia"+(f===d.hoy?" hoy":""),title:n+(n===1?" persona":" personas")},[el("b",{text:DIAS_CORTOS[diaIdx(f)]}), el("span",{text:String(fechaObj(f).getDate())}), el("small",{text:n+" pers."})]));
  });
  grid.appendChild(cab);
  if(!d.equipo.length) grid.appendChild(el("p",{class:"ayuda",text:"Esta tienda todavía no tiene personas registradas."}));

  d.equipo.forEach(function(p){
    var suyos = Equipo.turnos.filter(function(t){ return t.usuario===p.usuario; });
    var total = suyos.concat(d.otros.filter(function(t){ return t.usuario===p.usuario; }))
      .reduce(function(a,t){ return a+(minutos(t.salida)-minutos(t.entrada))/60; },0);
    var fila = el("div",{class:"eq-fila"},[el("div",{class:"eq-persona"},[el("b",{text:p.nombre}),
      el("small",{class:p.horas?(total>p.horas?"pasa":total===p.horas?"justo":""):"",text:(p.contrato?p.contrato+" · ":"")+horasTxt(total)+(p.horas?" de "+p.horas+" h":"")})])]);
    d.dias.forEach(function(f){
      var pasado = f<d.hoy, edita = d.editable && !pasado;
      var nunca = d.noPuede.some(function(b){ return b.usuario===p.usuario && b.fecha===f && b.todoElDia; });
      var celda = el("div",{class:"eq-celda"+(pasado && !d.pasada?" pasado":"")+(f===d.hoy?" hoy":"")+(nunca?" nopuede":""),"data-u":p.usuario,"data-f":f,"data-edita":edita?"1":null});
      suyos.filter(function(t){ return t.fecha===f; }).sort(function(a,b){ return a.entrada.localeCompare(b.entrada); }).forEach(function(t){
        var np = noPuedeEquipo(t);
        celda.appendChild(el(edita?"button":"div",{class:"eq-turno"+(cambios.indexOf(t.k)>=0?" nuevo":"")+(np?" ojo":""),"data-k":t.k,type:edita?"button":null,
          "aria-label":p.nombre+", "+fCorta(f)+", "+t.entrada+" a "+t.salida},[
          el("span",{text:t.entrada}), el("span",{text:t.salida}), (np||t.solicitud)?el("i",{text:"!"}):null]));
      });
      d.otros.filter(function(t){ return t.usuario===p.usuario && t.fecha===f; }).forEach(function(t){
        celda.appendChild(el("div",{class:"eq-turno fijo",title:"Turno en "+t.tienda},[el("span",{text:t.entrada}), el("span",{text:t.salida}), el("small",{text:t.tienda})]));
      });
      if(edita && !celda.children.length) celda.appendChild(el("button",{type:"button",class:"eq-mas","aria-label":"Agregar turno a "+p.nombre+" el "+fCorta(f),text:nunca?"✕":"+"}));
      fila.appendChild(celda);
    });
    grid.appendChild(fila);
  });
  cuerpo.appendChild(grid);
  if(grid.querySelector(".nopuede,.eq-turno i")) cuerpo.appendChild(el("p",{class:"ayuda eq-ayuda",text:"Rayado o con “!”: la persona avisó que no puede, o tiene una solicitud."+(d.editable?" Toca el turno para ver el detalle.":"")}));

  if(d.editable){
    activarArrastre(grid, function(k, celda, sobre){ moverTurno(k, celda.getAttribute("data-u"), celda.getAttribute("data-f"), sobre, cuerpo); });
    grid.addEventListener("click",function(e){
      var c = e.target.closest(".eq-celda[data-edita]"); if(!c) return;
      var chip = e.target.closest("button.eq-turno");
      if(chip) editarTurno(Equipo.turnos.filter(function(t){ return t.k===chip.getAttribute("data-k"); })[0], cuerpo);
      else if(!c.querySelector(".eq-turno")) editarTurno({usuario:c.getAttribute("data-u"), fecha:c.getAttribute("data-f"), entrada:"", salida:""}, cuerpo);
    });
  }

  if(cambios.length){
    var guardar = el("button",{class:"btn sig",text:"Guardar",onclick:function(){ guardarEquipo(cuerpo, guardar, deshacer); }});
    var deshacer = el("button",{class:"btn atras",text:"Deshacer",onclick:function(){ Equipo.turnos = Equipo.pasos.pop() || Equipo.turnos; dibujarEquipo(cuerpo); }});
    cuerpo.appendChild(el("div",{class:"eq-guardar"},[el("b",{text:cambios.length===1?"1 cambio sin guardar":cambios.length+" cambios sin guardar"}), deshacer, guardar]));
  }
}

function guardarEquipo(cuerpo, guardar, deshacer){
  guardar.disabled = deshacer.disabled = true; guardar.textContent = "Guardando…";
  cuerpo.classList.add("eq-ocupado");
  var d = Equipo.d;
  function listo(){ cuerpo.classList.remove("eq-ocupado"); }
  api("equipo.guardar",{tienda:d.tienda, semana:d.semana, version:d.version, turnos:Equipo.turnos.map(function(t){
    return {id:t.id||"", usuario:t.usuario, fecha:t.fecha, entrada:t.entrada, salida:t.salida}; })}).then(function(n){
    listo(); recibirEquipo(n);
    if(rutaActual==="equipo") dibujarEquipo(cuerpo);
    var c = n.resultado.canceladas;
    aviso("Horario guardado"+(c?". Se "+(c===1?"canceló 1 pedido":"cancelaron "+c+" pedidos")+" de cambio que ya no aplicaba"+(c===1?"":"n"):""),"ok");
  }, function(e){
    listo(); guardar.disabled = deshacer.disabled = false; guardar.textContent = "Guardar";
    var viejo = /horario actual|Carga el actual/.test(e.message);
    modal("No se guardó",[el("p",{text:e.message})], viejo
      ? [{texto:"Seguir aquí"},{texto:"Cargar el actual",clase:"sig",accion:function(){ cargarEquipo(cuerpo); }}] : [{texto:"Entendido",clase:"sig"}]);
  });
}

function publicarEquipo(cuerpo){
  var d = Equipo.d;
  var sin = d.equipo.filter(function(p){ return p.horas && !Equipo.turnos.some(function(t){ return t.usuario===p.usuario; }); }).map(function(p){ return p.nombre; });
  modal("¿Publicar el horario?",[
    el("p",{text:"El equipo de "+d.tienda+" podrá ver sus turnos de la semana del "+fCorta(d.semana)+". Después puedes seguir modificándolo."}),
    sin.length ? el("p",{class:"eq-nota",text:"Sin turnos esa semana: "+sin.join(", ")+"."}) : null
  ].filter(Boolean),[{texto:"Todavía no",clase:"atras"},{texto:"Publicar",clase:"sig",accion:function(){
    cuerpo.classList.add("eq-ocupado"); aviso("Publicando…");
    api("equipo.publicar",{tienda:d.tienda, semana:d.semana, version:d.version}).then(function(n){
      cuerpo.classList.remove("eq-ocupado"); recibirEquipo(n);
      if(rutaActual==="equipo") dibujarEquipo(cuerpo);
      aviso("Horario publicado. El equipo ya lo ve.","ok");
    }, function(e){
      cuerpo.classList.remove("eq-ocupado");
      modal("No se publicó",[el("p",{text:e.message})], /Carga el actual/.test(e.message)
        ? [{texto:"Cargar el actual",clase:"sig",accion:function(){ cargarEquipo(cuerpo); }}] : [{texto:"Entendido",clase:"sig"}]);
    });
  }}]);
}

/* Ventana para poner las horas de un turno (nuevo si no tiene k). */
function editarTurno(t, cuerpo){
  if(!t) return;
  var d = Equipo.d, p = personaEquipo(t.usuario), f = {entrada:t.entrada, salida:t.salida};
  var error = el("div",{class:"msg-error"}), horas = el("div",{class:"rango"});
  function pintarHoras(){
    horas.innerHTML = "";
    horas.appendChild(document.createTextNode("De"));
    horas.appendChild(selectorHora(f.entrada,function(v){ f.entrada=v; error.textContent=""; }));
    horas.appendChild(document.createTextNode("a"));
    horas.appendChild(selectorHora(f.salida,function(v){ f.salida=v; error.textContent=""; }));
  }
  pintarHoras();
  /* Atajos: los horarios que más se repiten en la semana de esta tienda. */
  var cuenta = {};
  Equipo.turnos.forEach(function(x){ var h=x.entrada+"|"+x.salida; cuenta[h]=(cuenta[h]||0)+1; });
  var usados = Object.keys(cuenta).sort(function(a,b){ return cuenta[b]-cuenta[a] || a.localeCompare(b); }).slice(0,4).sort();
  var atajos = el("div",{class:"fila-chips eq-atajos"}, usados.map(function(h){ var x=h.split("|");
    return el("button",{type:"button",class:"chip-btn",text:x[0]+" – "+x[1],onclick:function(){ f.entrada=x[0]; f.salida=x[1]; error.textContent=""; pintarHoras(); }}); }));
  var notas = d.noPuede.filter(function(b){ return b.usuario===t.usuario && b.fecha===t.fecha; }).map(function(b){ return "Avisó que "+textoNoPuede(b)+"."; });
  if(t.solicitud) notas.push("Tiene una solicitud: "+t.solicitud+".");
  var cont = [el("p",{class:"ayuda",text:fLarga(t.fecha)})].concat(notas.map(function(n){ return el("p",{class:"eq-nota",text:n}); }), [atajos, horas, error]);
  if(t.k) cont.push(el("button",{type:"button",class:"btn-link",text:"+ Agregar otro turno este día",onclick:function(){ cerrar(); editarTurno({usuario:t.usuario, fecha:t.fecha, entrada:"", salida:""}, cuerpo); }}));
  var cerrar = modal(p.nombre, cont, [
    t.k ? {texto:"Quitar turno",clase:"atras",accion:function(){ aplicarEquipo(Equipo.turnos.filter(function(x){ return x.k!==t.k; }).map(copiaTurno), [], cuerpo); }} : {texto:"Cancelar",clase:"atras"},
    {texto:"Listo",clase:"sig",accion:function(){
      if(!f.entrada || !f.salida){ error.textContent = "Elige la hora de entrada y de salida."; return false; }
      if(minutos(f.salida)<=minutos(f.entrada)){ error.textContent = "La salida debe ser después de la entrada."; return false; }
      if(t.k && f.entrada===t.entrada && f.salida===t.salida) return;
      var nuevos = Equipo.turnos.map(copiaTurno), x;
      if(t.k) x = nuevos.filter(function(y){ return y.k===t.k; })[0];
      else { x = {k:"n"+(++Equipo.n), id:"", usuario:t.usuario, fecha:t.fecha, solicitud:""}; nuevos.push(x); }
      x.entrada = f.entrada; x.salida = f.salida;
      return aplicarEquipo(nuevos, [x], cuerpo);
    }}]);
}

/* Arrastrar con mouse (mover) o con el dedo (mantener presionado). alSoltar(k, celda, kDebajo). */
function activarArrastre(grid, alSoltar){
  var a = null, frenarClick = false;
  function limpiar(){
    if(!a) return;
    clearTimeout(a.reloj); cancelAnimationFrame(a.cuadro);
    if(a.copia) a.copia.remove();
    a.chip.classList.remove("levantado");
    if(a.celda) a.celda.classList.remove("destino");
    document.body.classList.remove("arrastrando");
    document.removeEventListener("pointermove", mover); document.removeEventListener("pointerup", soltar);
    document.removeEventListener("pointercancel", limpiar); document.removeEventListener("keydown", tecla);
    a = null;
  }
  function tecla(e){ if(e.key==="Escape") limpiar(); }
  function levantar(){
    var r = a.chip.getBoundingClientRect();
    a.activo = true; a.dx = a.x-r.left; a.dy = a.y-r.top;
    a.copia = a.chip.cloneNode(true); a.copia.classList.add("volando"); a.copia.style.width = r.width+"px"; a.copia.style.height = r.height+"px";
    document.body.appendChild(a.copia);
    a.chip.classList.add("levantado"); document.body.classList.add("arrastrando");
    if(navigator.vibrate) try{ navigator.vibrate(20); }catch(e){}
    seguir();
  }
  /* Mueve la copia, marca el destino y desplaza la página cerca de los bordes. */
  function seguir(){
    if(!a || !a.activo) return;
    a.copia.style.transform = "translate("+(a.x-a.dx)+"px,"+(a.y-a.dy-(a.dedo?14:0))+"px)";
    var alto = window.innerHeight;
    if(a.y<110) window.scrollBy(0,-9); else if(a.y>alto-110) window.scrollBy(0,9);
    var bajo = document.elementFromPoint(a.x, a.y), c = bajo && bajo.closest(".eq-celda[data-edita]");
    if(c && !grid.contains(c)) c = null;
    var chip = c && bajo.closest(".eq-turno[data-k]");
    a.sobre = chip ? chip.getAttribute("data-k") : "";
    if(c!==a.celda){ if(a.celda) a.celda.classList.remove("destino"); if(c) c.classList.add("destino"); a.celda = c; }
    a.cuadro = requestAnimationFrame(seguir);
  }
  function mover(e){
    if(!a || e.pointerId!==a.id) return;
    a.x = e.clientX; a.y = e.clientY;
    if(a.activo) return;
    var lejos = Math.abs(a.x-a.x0)+Math.abs(a.y-a.y0);
    if(a.dedo){ if(lejos>12) limpiar(); } else if(lejos>5) levantar();
  }
  function soltar(e){
    if(!a || e.pointerId!==a.id) return;
    var fue = a.activo, celda = a.celda, sobre = a.sobre, k = a.chip.getAttribute("data-k");
    if(fue){ frenarClick = true; setTimeout(function(){ frenarClick = false; }, 60); }
    limpiar();
    if(fue && celda) alSoltar(k, celda, sobre);
  }
  grid.addEventListener("pointerdown",function(e){
    var chip = e.target.closest("button.eq-turno");
    if(!chip || a || (e.pointerType==="mouse" && e.button!==0)) return;
    a = {id:e.pointerId, chip:chip, x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, dedo:e.pointerType!=="mouse", celda:null, sobre:""};
    if(a.dedo) a.reloj = setTimeout(levantar, 230);
    document.addEventListener("pointermove", mover); document.addEventListener("pointerup", soltar);
    document.addEventListener("pointercancel", limpiar); document.addEventListener("keydown", tecla);
  });
  grid.addEventListener("touchmove",function(e){ if(a && a.activo && e.cancelable) e.preventDefault(); },{passive:false});
  grid.addEventListener("contextmenu",function(e){ if(e.target.closest(".eq-turno")) e.preventDefault(); });
  grid.addEventListener("click",function(e){ if(frenarClick){ e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

/* ===== Quién abrió y quién cerró ===== */

var Registro = {tienda:""};
VISTAS.registro = {pintar: function(vista){
  if(!(Sesion.perfil||{}).jefe) return ir("inicio", true);
  vista.appendChild(el("div",{class:"cabeza-vista"},[el("h2",{text:"Aperturas y cierres"})]));
  var cuerpo = el("div",{class:"tab-cuerpo"});
  vista.appendChild(cuerpo);
  function cargar(){
    cargando(cuerpo);
    api("equipo.registro",{tienda:Registro.tienda}).then(dibujar, function(e){ errorEn(cuerpo, e, cargar); });
  }
  function linea(icono, verbo, lista, vacio, esHoy){
    if(!lista.length) return [el("div",{class:"reg-linea"},[el("span",{text:icono}), el("span",{class:esHoy?"ayuda":"reg-falta",text:vacio})])];
    return lista.map(function(x){
      var nota = x.pendientes ? "Quedó pendiente: "+x.pendientes+(x.observaciones?". "+x.observaciones:"") : (x.alertas||"");
      return el("div",{class:"reg-linea"},[el("span",{text:icono}), el("div",{},[document.createTextNode((x.tipo?"Cierre de "+x.tipo.toLowerCase()+":":verbo)+" "), el("b",{text:x.nombre}),
        el("span",{class:"ayuda",text:" · "+x.hora}), nota?el("div",{class:"reg-nota",text:nota}):null])]);
    });
  }
  function dibujar(d){
    cuerpo.innerHTML = "";
    if(d.tiendas.length>1){
      var sel = el("select",{class:"campo chico"});
      d.tiendas.forEach(function(t){ var o=el("option",{value:t,text:t}); if(t===d.tienda) o.selected=true; sel.appendChild(o); });
      sel.addEventListener("change",function(){ Registro.tienda=sel.value; cargar(); });
      cuerpo.appendChild(el("div",{class:"fila-chips"},[sel]));
    }
    var t = el("div",{class:"tarjeta"},[el("div",{class:"tarjeta-cab"},[el("b",{text:d.tienda}), el("span",{class:"pildora",text:"Últimos 14 días"})])]);
    d.dias.forEach(function(x){
      var esHoy = x.fecha===d.hoy;
      t.appendChild(el("div",{class:"dia-fila"+(esHoy?" hoy":"")},[
        el("div",{class:"dia-nom"},[el("b",{text:DIAS_CORTOS[diaIdx(x.fecha)]}), el("small",{text:String(fechaObj(x.fecha).getDate())})]),
        el("div",{class:"dia-info"}, linea("☀️","Abrió",x.aperturas, esHoy?"Todavía no hay apertura":"Sin apertura registrada", esHoy)
          .concat(linea("🌙","Cerró",x.cierres, esHoy?"Todavía no hay cierre":"Sin cierre registrado", esHoy)))]));
    });
    cuerpo.appendChild(t);
  }
  cargar();
}};
