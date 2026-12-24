/* ---------- Horarios: mi horario, disponibilidad y solicitudes ---------- */

var Horarios = {semana:"", tienda:"", preTurno:""};

VISTAS.horarios = {pintar: function(vista, sub){
  var tab = ["disponibilidad","solicitudes"].indexOf(sub)>=0 ? sub : "mi";
  vista.appendChild(el("div",{class:"cabeza-vista"},[el("h2",{text:"Horarios"})]));
  vista.appendChild(segmentos(tab, [["mi","Mi horario"],["disponibilidad","Disponibilidad"],["solicitudes","Solicitudes"]], function(t){
    location.replace("#/horarios"+(t==="mi"?"":"/"+t));
  }));
  var cuerpo = el("div",{class:"tab-cuerpo"});
  vista.appendChild(cuerpo);
  if(tab==="mi") pintarMiHorario(cuerpo);
  if(tab==="disponibilidad") pintarDisponibilidad(cuerpo);
  if(tab==="solicitudes"){ avisoEmergencia(); pintarSolicitudes(cuerpo); }
}};

/* Al entrar a Solicitudes, a los colaboradores se les recuerda que son solo para emergencias. */
function avisoEmergencia(){
  if((Sesion.perfil||{}).encargado || document.querySelector(".modal")) return;
  var cerrar = modal("Solo en casos de emergencia",[
    el("p",{text:"Envía una solicitud únicamente si tienes una emergencia, porque los horarios ya publicados no se pueden cambiar."})
  ],[{texto:"Entendido",clase:"sig"}]);
  window.addEventListener("hashchange", cerrar, {once:true});
}

/* ===== Mi horario ===== */

function pintarMiHorario(cuerpo){
  cargando(cuerpo);
  api("horario.obtener",{semana:Horarios.semana, tienda:Horarios.tienda}).then(function(d){
    cuerpo.innerHTML = "";
    var barra = el("div",{class:"fila-chips"});
    d.semanas.forEach(function(s){
      barra.appendChild(el("button",{class:"chip-btn"+(s.lunes===d.semana?" sel":""),onclick:function(){ Horarios.semana=s.lunes; pintarMiHorario(cuerpo); }},[
        s.etiqueta, el("small",{text:" "+fCorta(s.lunes).replace(/^\S+ /,"")+(s.publicado?"":" · sin publicar")})]));
    });
    if(d.tiendas.length>1){
      var sel = el("select",{class:"campo chico"});
      d.tiendas.forEach(function(t){ var o=el("option",{value:t,text:t}); if(t===d.tienda) o.selected=true; sel.appendChild(o); });
      sel.addEventListener("change",function(){ Horarios.tienda=sel.value; pintarMiHorario(cuerpo); });
      barra.appendChild(sel);
    }
    cuerpo.appendChild(barra);

    if(!d.publicado){
      cuerpo.appendChild(el("div",{class:"tarjeta vacio"},[el("div",{class:"vacio-icono",text:"🗓️"}),
        el("b",{text:"El horario de la semana del "+fCorta(d.semana)+" aún no se publica."}),
        el("p",{class:"ayuda",text:"Los horarios se publican cada domingo. Mientras tanto, revisa tu disponibilidad."})]));
      return;
    }
    var mios = d.turnos.filter(function(t){ return t.usuario===d.miUsuario; });
    var total = mios.reduce(function(a,t){ return a+t.horas; },0);
    var tarjeta = el("div",{class:"tarjeta"});
    tarjeta.appendChild(el("div",{class:"tarjeta-cab"},[el("b",{text:"Mis turnos"}),
      el("span",{class:"pildora "+(total>=d.horasContrato?"ok":""),text:horasTxt(total)+" de "+d.horasContrato+" h"})]));
    d.dias.forEach(function(dia){
      var delDia = mios.filter(function(t){ return t.fecha===dia.fecha; });
      var esHoy = dia.fecha===d.hoy;
      var fila = el("div",{class:"dia-fila"+(esHoy?" hoy":"")+(dia.fecha<d.hoy?" pasado":"")},[
        el("div",{class:"dia-nom"},[el("b",{text:DIAS_CORTOS[diaIdx(dia.fecha)]}), el("small",{text:String(fechaObj(dia.fecha).getDate())})])]);
      var info = el("div",{class:"dia-info"});
      if(!delDia.length) info.appendChild(el("span",{class:"descanso",text:"Descanso"}));
      delDia.forEach(function(t){
        info.appendChild(el("div",{class:"turno"},[
          el("b",{text:t.entrada+" – "+t.salida}), el("span",{class:"ayuda",text:" · "+horasTxt(t.horas)+(t.tienda!==d.tienda?" · "+t.tienda:"")}),
          t.solicitud ? el("span",{class:"estado "+claseEstado(t.solicitud.estado),text:t.solicitud.tipo+": "+t.solicitud.estado.toLowerCase()}) : null,
          (!t.solicitud && t.fecha>=d.hoy) ? el("button",{class:"btn-link",text:"¿No puedes?",onclick:function(){ Horarios.preTurno=t.id; location.replace("#/horarios/solicitudes"); }}) : null
        ]));
      });
      fila.appendChild(info);
      tarjeta.appendChild(fila);
    });
    cuerpo.appendChild(tarjeta);

    /* Toda la tienda */
    var equipo = el("div",{class:"tarjeta"});
    equipo.appendChild(el("div",{class:"tarjeta-cab"},[el("b",{text:"Toda la tienda · "+d.tienda})]));
    d.dias.forEach(function(dia){
      var delDia = d.turnos.filter(function(t){ return t.fecha===dia.fecha && t.tienda===d.tienda; })
        .sort(function(a,b){ return a.entrada.localeCompare(b.entrada); });
      var bloque = el("div",{class:"equipo-dia"+(dia.fecha===d.hoy?" hoy":"")},[el("div",{class:"equipo-titulo",text:fCorta(dia.fecha)+" · "+delDia.length+(delDia.length===1?" persona":" personas")})]);
      if(!delDia.length) bloque.appendChild(el("div",{class:"ayuda",text:"Sin turnos"}));
      delDia.forEach(function(t){
        bloque.appendChild(el("div",{class:"equipo-fila"+(t.usuario===d.miUsuario?" yo":"")},[
          el("span",{class:"avatar chico",text:iniciales(t.nombre)}), el("span",{class:"equipo-nom",text:t.nombre}),
          el("span",{class:"equipo-hora",text:t.entrada+" – "+t.salida})]));
      });
      equipo.appendChild(bloque);
    });
    cuerpo.appendChild(equipo);
  }, function(e){ errorEn(cuerpo, e, function(){ pintarMiHorario(cuerpo); }); });
}

function claseEstado(e){
  return ({"Pendiente":"amarillo","Aceptada":"verde","Registrada":"azul","Rechazada":"rojo","Cancelada":"gris"})[e] || "";
}

/* ===== Disponibilidad ===== */

function pintarDisponibilidad(cuerpo){
  cargando(cuerpo);
  api("disponibilidad.obtener").then(function(d){ dibujarDisponibilidad(cuerpo, d); },
    function(e){ errorEn(cuerpo, e, function(){ pintarDisponibilidad(cuerpo); }); });
}

function bloquesADias(d){
  var dias = {};
  d.dias.forEach(function(x){ dias[x.fecha] = {modo:"puedo", rangos:[]}; });
  d.bloques.forEach(function(b){
    var x = dias[b.fecha]; if(!x) return;
    if(b.todoElDia) x.modo = "nada";
    else { if(x.modo!=="nada") x.modo = "horas"; x.rangos.push({desde:b.desde, hasta:b.hasta}); }
  });
  return dias;
}

/* Igual que en el servidor: horas libres dentro del horario de la tienda. */
function calcularLibres(d, dias){
  var total = 0;
  d.dias.forEach(function(x){
    var span = String(x.tienda||"").split("-"); if(span.length!==2) return;
    var a = minutos(span[0]), b = minutos(span[1]), st = dias[x.fecha];
    if(st.modo==="nada") return;
    var tapado = st.modo==="horas" ? st.rangos.filter(function(r){ return r.desde && r.hasta && minutos(r.hasta)>minutos(r.desde); })
      .map(function(r){ return [Math.max(a,minutos(r.desde)), Math.min(b,minutos(r.hasta))]; }).filter(function(p){ return p[1]>p[0]; }) : [];
    tapado.sort(function(p,q){ return p[0]-q[0]; });
    var cub = 0, fin = -1;
    tapado.forEach(function(p){ var ini = Math.max(p[0],fin); if(p[1]>ini){ cub += p[1]-ini; fin = p[1]; } });
    total += Math.max(0, (b-a)-cub);
  });
  return Math.round(total/6)/10;
}

function dibujarDisponibilidad(cuerpo, d){
  cuerpo.innerHTML = "";
  var dias = bloquesADias(d);
  var maxDias = d.maxDias || 2;
  function diasMarcados(){ return d.dias.filter(function(x){ return dias[x.fecha].modo!=="puedo"; }).length; }
  var fin = sumarDias(d.semana, 6);
  var titulo = "Semana del "+fCorta(d.semana)+" al "+fCorta(fin);

  if(!d.abierta){
    var abreTxt = d.abre ? "Se vuelve a abrir el "+fLarga(d.abre)+"." : "";
    cuerpo.appendChild(el("div",{class:"tarjeta vacio"},[el("div",{class:"vacio-icono",text:"🔒"}),
      el("b",{text:"La disponibilidad se envía los "+d.diasVentana.join(" y ")+"."}),
      el("p",{class:"ayuda",text:abreTxt+" Ese día podrás marcar qué horas no puedes trabajar la semana siguiente."})]));
    if(d.enviado){
      cuerpo.appendChild(el("div",{class:"tarjeta"},[el("div",{class:"tarjeta-cab"},[el("b",{text:"Lo que enviaste · "+titulo})]),
        resumenDisponibilidad(d, dias)]));
    }
    return;
  }

  var intro = el("div",{class:"tarjeta intro"},[
    el("b",{text:titulo}),
    el("p",{class:"ayuda",text:"Marca solo lo que NO puedes, en máximo "+(d.maxDias||2)+" días (un día completo también cuenta). Lo que dejes libre lo usamos para armar tu horario. Tienes hasta el "+fLarga(d.hasta)+" para enviarla o corregirla."}),
    d.enviado ? el("div",{class:"check ok",text:"✓ Ya la enviaste ("+fCorta(d.enviado.cuando.slice(0,10))+", "+d.enviado.cuando.slice(11,16)+"). Si cambias algo, vuelve a enviarla."}) : null
  ]);
  cuerpo.appendChild(intro);

  var lista = el("div",{});
  cuerpo.appendChild(lista);
  var resumen = el("div",{class:"disp-resumen"});

  function actualizarResumen(){
    var libres = calcularLibres(d, dias), falta = libres < d.horasContrato;
    var findeBloq = d.dias.slice(4).some(function(x){ return dias[x.fecha].modo==="nada"; });
    resumen.innerHTML = "";
    resumen.className = "disp-resumen "+(falta?"mal":"ok");
    resumen.appendChild(el("b",{text:"Dejas libres ~"+horasTxt(libres)}));
    resumen.appendChild(el("span",{text:" · tu contrato: "+d.horasContrato+" h"}));
    var n = diasMarcados();
    resumen.appendChild(el("div",{class:"ayuda",text:"Días con restricción: "+n+" de "+maxDias+(n>=maxDias?" (máximo)":"")}));
    if(falta) resumen.appendChild(el("div",{class:"ayuda",text:"Con esto no llegas a tus horas. Revisa si puedes liberar más."}));
    if(findeBloq) resumen.appendChild(el("div",{class:"ayuda",text:"Ojo: viernes, sábado y domingo se necesita a todo el equipo."}));
  }

  function pintarDia(x){
    var st = dias[x.fecha];
    var finde = diaIdx(x.fecha) >= 4;
    var card = el("div",{class:"tarjeta dia-disp "+st.modo});
    card.appendChild(el("div",{class:"tarjeta-cab"},[
      el("b",{text:fLarga(x.fecha).replace(/^./,function(c){ return c.toUpperCase(); })}),
      el("span",{class:"ayuda",text:x.tienda ? "Tienda: "+x.tienda.replace("-"," – ") : "Tienda cerrada"})]));
    card.appendChild(segmentos(st.modo,[["puedo","Puedo todo el día"],["horas","No puedo algunas horas"],["nada","No puedo nada","malo"]],function(m){
      if(m!=="puedo" && st.modo==="puedo" && diasMarcados() >= maxDias){
        modal("Ya alcanzaste el máximo",[el("p",{text:"Solo puedes marcar "+maxDias+" días con restricción por semana. Si necesitas este día, primero cambia otro a \u201cPuedo todo el día\u201d."})]);
        return;
      }
      st.modo = m; if(m==="horas" && !st.rangos.length) st.rangos.push({desde:"",hasta:""});
      var nuevo = pintarDia(x); card.replaceWith(nuevo); actualizarResumen();
    }));
    if(st.modo==="horas"){
      st.rangos.forEach(function(r,i){
        card.appendChild(el("div",{class:"rango"},[
          el("span",{text:"No puedo de"}), selectorHora(r.desde,function(v){ r.desde=v; actualizarResumen(); }),
          el("span",{text:"a"}), selectorHora(r.hasta,function(v){ r.hasta=v; actualizarResumen(); }),
          st.rangos.length>1 ? el("button",{type:"button",class:"quitar-x",text:"Quitar",onclick:function(){ st.rangos.splice(i,1); var n=pintarDia(x); card.replaceWith(n); actualizarResumen(); }}) : null]));
      });
      card.appendChild(el("button",{type:"button",class:"btn-link",text:"+ Agregar otro horario",onclick:function(){ st.rangos.push({desde:"",hasta:""}); var n=pintarDia(x); card.replaceWith(n); }}));
    }
    if(finde && st.modo==="nada") card.appendChild(el("p",{class:"ayuda alerta",text:"Los fines de semana se necesita más gente. Si puedes, deja algunas horas libres."}));
    return card;
  }
  d.dias.forEach(function(x){ lista.appendChild(pintarDia(x)); });

  var extra = el("div",{class:"tarjeta"});
  extra.appendChild(el("div",{class:"pregunta",html:'Comentario <span class="opcional">(opcional)</span>'}));
  var comentario = el("textarea",{class:"campo",placeholder:"Ej.: los jueves tengo clases hasta las 2 p. m."});
  comentario.value = d.enviado ? d.enviado.comentario : "";
  extra.appendChild(comentario);
  cuerpo.appendChild(extra);

  cuerpo.appendChild(resumen);
  actualizarResumen();
  var error = el("div",{class:"msg-error"});
  var boton = el("button",{class:"btn enviar ancho",text:d.enviado?"Volver a enviar":"Enviar disponibilidad"});
  boton.addEventListener("click",function(){
    error.textContent = "";
    var bloques = [];
    for(var i=0;i<d.dias.length;i++){
      var f = d.dias[i].fecha, st = dias[f];
      if(st.modo==="nada") bloques.push({fecha:f, todoElDia:true});
      if(st.modo==="horas"){
        var validos = st.rangos.filter(function(r){ return r.desde || r.hasta; });
        if(!validos.length){ error.textContent = "El "+fLarga(f)+" marcaste 'algunas horas' pero no pusiste cuáles."; return; }
        for(var k=0;k<validos.length;k++){
          var r = validos[k];
          if(!r.desde || !r.hasta || minutos(r.hasta)<=minutos(r.desde)){ error.textContent = "Revisa las horas del "+fLarga(f)+": la hora final debe ser después de la inicial."; return; }
          bloques.push({fecha:f, todoElDia:false, desde:r.desde, hasta:r.hasta});
        }
      }
    }
    boton.disabled = true; boton.textContent = "Enviando…";
    api("disponibilidad.guardar",{bloques:bloques, comentario:comentario.value}).then(function(nd){
      aviso("Disponibilidad enviada ✓","ok"); dibujarDisponibilidad(cuerpo, nd); window.scrollTo(0,0);
    }, function(e){ boton.disabled=false; boton.textContent=d.enviado?"Volver a enviar":"Enviar disponibilidad"; error.textContent=e.message; });
  });
  cuerpo.appendChild(error);
  cuerpo.appendChild(boton);
}

function resumenDisponibilidad(d, dias){
  var box = el("div",{class:"resumen"});
  d.dias.forEach(function(x){
    var st = dias[x.fecha];
    var txt = st.modo==="puedo" ? "Puedo todo el día" : st.modo==="nada" ? "No puedo" : "No puedo "+st.rangos.map(function(r){ return r.desde+"–"+r.hasta; }).join(", ");
    box.appendChild(el("div",{},[el("span",{text:fCorta(x.fecha)}), el("span",{class:st.modo==="nada"?"alerta":"",text:txt})]));
  });
  if(d.enviado){
    if(d.enviado.comentario) box.appendChild(el("div",{},[el("span",{text:"Comentario"}), el("span",{text:d.enviado.comentario})]));
  }
  return box;
}

/* ===== Solicitudes ===== */

function pintarSolicitudes(cuerpo){
  cargando(cuerpo);
  api("solicitudes.listar").then(function(d){
    if(Horarios.preTurno){ var id = Horarios.preTurno; Horarios.preTurno = ""; nuevaSolicitud(cuerpo, d, id); return; }
    listaSolicitudes(cuerpo, d);
  }, function(e){ errorEn(cuerpo, e, function(){ pintarSolicitudes(cuerpo); }); });
}

function listaSolicitudes(cuerpo, d){
  cuerpo.innerHTML = "";
  cuerpo.appendChild(el("div",{class:"tarjeta intro"},[
    el("b",{text:"¿Te surgió algo con un turno ya publicado?"}),
    el("p",{class:"ayuda",text:"Si consigues un compañero que te cambie, pide un cambio de turno: es oficial cuando tu compañero acepta. Si nadie puede, envía un permiso o una inasistencia con tu justificación."}),
    d.misTurnos.length ? el("button",{class:"btn sig ancho",text:"+ Nueva solicitud",onclick:function(){ nuevaSolicitud(cuerpo, d, ""); }})
      : el("p",{class:"ayuda",text:"No tienes turnos próximos publicados."})
  ]));

  var porResp = d.recibidas.filter(function(s){ return s.estado==="Pendiente"; });
  if(porResp.length){
    cuerpo.appendChild(el("div",{class:"seccion-titulo",text:"Te piden un cambio"}));
    porResp.forEach(function(s){ cuerpo.appendChild(tarjetaRecibida(s, cuerpo)); });
  }
  cuerpo.appendChild(el("div",{class:"seccion-titulo",text:"Mis solicitudes"}));
  if(!d.mias.length) cuerpo.appendChild(el("p",{class:"ayuda",text:"Todavía no has enviado solicitudes."}));
  d.mias.forEach(function(s){ cuerpo.appendChild(tarjetaMia(s, cuerpo)); });
  var hist = d.recibidas.filter(function(s){ return s.estado!=="Pendiente"; });
  if(hist.length){
    cuerpo.appendChild(el("div",{class:"seccion-titulo",text:"Cambios que te pidieron"}));
    hist.forEach(function(s){ cuerpo.appendChild(el("div",{class:"tarjeta solic"},[
      el("div",{class:"solic-cab"},[el("b",{text:s.nombre+" · "+s.turno}), el("span",{class:"estado "+claseEstado(s.estado),text:s.estado})])])); });
  }
}

function tarjetaMia(s, cuerpo){
  var det = [];
  if(s.tipo==="Cambio de turno") det.push("Con "+s.nombreCompanero+(s.turnoCompanero && s.turnoCompanero!=="Solo me cubre" ? " · a cambio de su turno del "+s.turnoCompanero : " · te cubre"));
  if(s.tipo==="Permiso por horas") det.push("No estarás de "+s.desde+" a "+s.hasta);
  if(s.motivo) det.push("“"+s.motivo+"”");
  if(s.respuesta) det.push("Respuesta: “"+s.respuesta+"”");
  return el("div",{class:"tarjeta solic"},[
    el("div",{class:"solic-cab"},[el("b",{text:s.tipo}), el("span",{class:"estado "+claseEstado(s.estado),text:s.estado==="Pendiente"?"Esperando a tu compañero":s.estado})]),
    el("div",{class:"solic-turno",text:s.turno}),
    el("div",{class:"ayuda"}, det.map(function(t){ return el("div",{text:t}); })),
    s.foto ? el("a",{href:s.foto,target:"_blank",rel:"noopener",class:"btn-link",text:"Ver imagen adjunta"}) : null,
    s.estado==="Pendiente" ? el("button",{class:"btn-link rojo",text:"Cancelar solicitud",onclick:function(){
      modal("¿Cancelar la solicitud?",[el("p",{text:"Tu compañero ya no podrá aceptarla."})],[{texto:"No"},{texto:"Sí, cancelar",clase:"sig",accion:function(){
        api("solicitudes.cancelar",{id:s.id}).then(function(){ aviso("Solicitud cancelada","ok"); pintarSolicitudes(cuerpo); }, function(e){ aviso(e.message,"mal"); });
      }}]);
    }}) : null
  ]);
}

function tarjetaRecibida(s, cuerpo){
  var cambioTxt = s.turnoCompanero && s.turnoCompanero!=="Solo me cubre" ? "A cambio, "+s.nombre.split(" ")[0]+" tomaría tu turno del "+s.turnoCompanero+"." : "Te pide que cubras su turno.";
  function responder(acepta){
    var resp = el("textarea",{class:"campo",placeholder:acepta?"Mensaje (opcional)":"¿Por qué no puedes? (opcional)"});
    modal(acepta?"¿Aceptar el cambio?":"¿Rechazar el cambio?",[
      el("p",{text:acepta?"Al aceptar, el turno del "+s.turno+" pasa a ser tuyo y el horario cambia para los dos.":"Le avisaremos a "+s.nombre+"."}), resp
    ],[{texto:"Volver"},{texto:acepta?"Sí, acepto":"Rechazar",clase:acepta?"sig":"enviar",accion:function(cerrar){
      api("solicitudes.responder",{id:s.id, acepta:acepta, respuesta:resp.value}).then(function(){
        cerrar(); aviso(acepta?"¡Listo! El turno ahora es tuyo ✓":"Solicitud rechazada", "ok"); pintarSolicitudes(cuerpo);
      }, function(e){ aviso(e.message,"mal"); });
      return false;
    }}]);
  }
  return el("div",{class:"tarjeta solic destacada"},[
    el("div",{class:"solic-cab"},[el("b",{text:s.nombre+" te pide un cambio"}), el("span",{class:"estado amarillo",text:"Por responder"})]),
    el("div",{class:"solic-turno",text:"Su turno: "+s.turno}),
    el("p",{class:"ayuda",text:cambioTxt}),
    s.motivo ? el("p",{class:"mensaje",text:"“"+s.motivo+"”"}) : null,
    el("div",{class:"sino"},[el("button",{class:"malo",text:"Rechazar",onclick:function(){ responder(false); }}), el("button",{class:"sel",text:"Aceptar",onclick:function(){ responder(true); }})])
  ]);
}

function nuevaSolicitud(cuerpo, d, idTurno){
  var f = {idTurno:idTurno||"", tipo:"", companero:"", idTurnoCompanero:"", desde:"", hasta:"", motivo:"", foto:""};
  function re(){ var y = window.scrollY; dibujar(); window.scrollTo(0,y); }
  function dibujar(){
    cuerpo.innerHTML = "";
    cuerpo.appendChild(el("button",{class:"btn-link",text:"‹ Volver a mis solicitudes",onclick:function(){ listaSolicitudes(cuerpo, d); }}));
    var t = el("div",{class:"tarjeta"});
    t.appendChild(el("h2",{text:"Nueva solicitud"}));

    t.appendChild(el("div",{class:"pregunta",text:"1. ¿Qué turno?"}));
    var turnos = el("div",{class:"opciones"});
    d.misTurnos.forEach(function(x){
      turnos.appendChild(el("button",{type:"button",class:"opcion"+(f.idTurno===x.id?" sel":""),onclick:function(){ f.idTurno=x.id; re(); }},[
        el("b",{text:fCorta(x.fecha)}), el("span",{text:x.entrada+" – "+x.salida})]));
    });
    t.appendChild(turnos);
    var turno = d.misTurnos.filter(function(x){ return x.id===f.idTurno; })[0];

    if(turno){
      t.appendChild(el("div",{class:"pregunta",text:"2. ¿Qué necesitas?"}));
      var tipos = [
        ["cambio","🔁","Cambio de turno","Un compañero te cubre o intercambian turnos. Es oficial cuando él o ella acepta."],
        ["permiso","⏱️","Permiso por horas","Vas a llegar tarde o salir antes. Necesitas justificarlo."],
        ["inasistencia","🚫","Inasistencia","No podrás ir a todo el turno y nadie te puede cubrir. Necesitas justificarlo."]];
      t.appendChild(el("div",{class:"tipos"}, tipos.map(function(x){
        return el("button",{type:"button",class:"tipo"+(f.tipo===x[0]?" sel":""),onclick:function(){ f.tipo=x[0]; re(); }},[
          el("span",{class:"tipo-icono",text:x[1]}), el("span",{},[el("b",{text:x[2]}), el("small",{text:x[3]})])]);
      })));
    }

    if(turno && f.tipo==="cambio"){
      t.appendChild(el("div",{class:"pregunta",text:"3. ¿Con quién?"}));
      var contrato = (Sesion.perfil && Sesion.perfil.contrato) || "";
      t.appendChild(el("p",{class:"ayuda",text:"Solo puedes cambiar con compañeros que también son "+(contrato||"de tu mismo contrato")+"."}));
      if(!d.equipo.length) t.appendChild(el("p",{class:"ayuda alerta",text:"No hay otros compañeros "+contrato+" en tu tienda."}));
      function cruza(a,b){ return a.fecha===b.fecha && minutos(a.entrada)<minutos(b.salida) && minutos(b.entrada)<minutos(a.salida); }
      function suChoque(usuario){ return d.turnosEquipo.filter(function(x){ return x.usuario===usuario && cruza(x, turno); })[0]; }   /* turno suyo que choca con el que entrego */
      if(f.companero && suChoque(f.companero)){ f.companero=""; f.idTurnoCompanero=""; }
      if(d.equipo.length) t.appendChild(el("p",{class:"ayuda",text:"Su horario de ese día no puede chocar con tu turno ("+turno.entrada+" – "+turno.salida+")."}));
      if(d.equipo.length && d.equipo.every(function(c){ return suChoque(c.usuario); })) t.appendChild(el("p",{class:"ayuda alerta",text:"Ese día los horarios de todos tus compañeros chocan con tu turno."}));
      var sel = el("select",{class:"campo"});
      sel.appendChild(el("option",{value:"",text:"Elige a tu compañero"}));
      d.equipo.forEach(function(c){ var ch=suChoque(c.usuario), o=el("option",{value:c.usuario,text:c.nombre+(ch?" (choca: "+ch.entrada+" – "+ch.salida+")":"")});
        if(ch) o.disabled=true; if(c.usuario===f.companero) o.selected=true; sel.appendChild(o); });
      sel.addEventListener("change",function(){ f.companero=sel.value; f.idTurnoCompanero=""; re(); });
      t.appendChild(sel);
      if(f.companero){
        var deEl = d.turnosEquipo.filter(function(x){ return x.usuario===f.companero; });
        t.appendChild(el("div",{class:"mini",text:"¿A cambio tomas un turno suyo?"}));
        var sel2 = el("select",{class:"campo"});
        sel2.appendChild(el("option",{value:"",text:"No, solo me cubre"}));
        deEl.forEach(function(x){
          var meCruza = d.misTurnos.some(function(m){ return cruza(m, x); });
          var o=el("option",{value:x.id,text:fCorta(x.fecha)+" · "+x.entrada+" – "+x.salida+(meCruza?" (choca con un turno tuyo)":"")});
          if(meCruza) o.disabled=true; if(x.id===f.idTurnoCompanero) o.selected=true; sel2.appendChild(o); });
        /* Lo que se ve elegido es lo que se envía (evita enviar "solo me cubre" sin querer). */
        if(sel2.selectedOptions[0] && sel2.selectedOptions[0].disabled){ var libre = Array.prototype.filter.call(sel2.options, function(o){ return !o.disabled; })[0]; if(libre) libre.selected = true; }
        f.idTurnoCompanero = sel2.value;
        sel2.addEventListener("change",function(){ f.idTurnoCompanero=sel2.value; });
        t.appendChild(sel2);
        t.appendChild(el("div",{class:"mini",html:'Escríbele <span class="opcional">(opcional)</span>'}));
        var msj = el("textarea",{class:"campo",placeholder:"Ej.: ¿Me cubres el viernes? Yo te hago el martes."});
        msj.value = f.motivo; msj.addEventListener("input",function(){ f.motivo=msj.value; });
        t.appendChild(msj);
      }
    }

    if(turno && (f.tipo==="permiso" || f.tipo==="inasistencia")){
      var n = 3;
      if(f.tipo==="permiso"){
        t.appendChild(el("div",{class:"pregunta",text:(n++)+". ¿Qué horas no estarás?"}));
        t.appendChild(el("p",{class:"ayuda",text:"Tu turno es de "+turno.entrada+" a "+turno.salida+"."}));
        var dentro = HORAS.filter(function(h){ return minutos(h)>=minutos(turno.entrada) && minutos(h)<=minutos(turno.salida); });
        function selDentro(v, on){ var s=el("select",{class:"campo hora"}); s.appendChild(el("option",{value:"",text:"--:--"}));
          dentro.forEach(function(h){ var o=el("option",{value:h,text:h}); if(h===v) o.selected=true; s.appendChild(o); }); s.addEventListener("change",function(){ on(s.value); }); return s; }
        t.appendChild(el("div",{class:"rango"},[el("span",{text:"De"}), selDentro(f.desde,function(v){ f.desde=v; }), el("span",{text:"a"}), selDentro(f.hasta,function(v){ f.hasta=v; })]));
      }
      t.appendChild(el("div",{class:"pregunta",text:(n++)+". Justificación"}));
      var mot = el("textarea",{class:"campo",placeholder:f.tipo==="inasistencia"?"Cuéntanos qué pasó. Ej.: estoy con fiebre y el médico me dio descanso.":"Ej.: tengo cita médica a las 3 p. m."});
      mot.value = f.motivo; mot.addEventListener("input",function(){ f.motivo=mot.value; });
      t.appendChild(mot);
      t.appendChild(el("div",{class:"mini",html:'Imagen <span class="opcional">(opcional: certificado médico, constancia, etc.)</span>'}));
      t.appendChild(campoImagen(f, "foto", {boton:"📎 Adjuntar imagen"}));
    }
    cuerpo.appendChild(t);

    if(turno && f.tipo){
      var error = el("div",{class:"msg-error"});
      var boton = el("button",{class:"btn enviar ancho",text:f.tipo==="cambio"?"Enviar a mi compañero":"Enviar solicitud"});
      boton.addEventListener("click",function(){
        error.textContent = "";
        if(f.tipo==="cambio" && !f.companero){ error.textContent = "Elige a tu compañero."; return; }
        if(f.tipo==="permiso" && (!f.desde || !f.hasta || minutos(f.hasta)<=minutos(f.desde))){ error.textContent = "Elige desde qué hora y hasta qué hora no estarás."; return; }
        if(f.tipo!=="cambio" && f.motivo.trim().length<5){ error.textContent = "Escribe tu justificación."; return; }
        boton.disabled = true; boton.textContent = "Enviando…";
        api("solicitudes.crear", f).then(function(r){
          aviso(r.estado==="Pendiente" ? "Enviada. Tu compañero debe aceptarla." : "Solicitud registrada ✓", "ok");
          pintarSolicitudes(cuerpo);
        }, function(e){ boton.disabled=false; boton.textContent="Enviar"; error.textContent=e.message; });
      });
      cuerpo.appendChild(error);
      cuerpo.appendChild(boton);
    }
  }
  dibujar();
}
