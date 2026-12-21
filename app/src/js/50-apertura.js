/* ---------- Apertura de tienda ---------- */

VISTAS.apertura = {pintar: function(vista){
  var tiendaElegida = "";
  function cargar(){
    cargando(vista);
    api("apertura.config",{tienda:tiendaElegida}).then(dibujar, function(e){ errorEn(vista, e, cargar); });
  }
  function dibujar(c){
    vista.innerHTML = "";
    var f = {id: Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7), tienda:c.tienda, hechas:{}, fondo:"", observaciones:"", foto:""};
    var t = el("div",{class:"tarjeta"});
    t.appendChild(el("div",{class:"cabeza"},[el("div",{},[el("h2",{text:"Apertura"}),
      el("p",{class:"ayuda",text:c.tienda+" · "+fLarga(c.hoy)+" · llegada "+c.hora})])]));
    if(c.tiendas.length>1){
      var sel = el("select",{class:"campo chico"});
      c.tiendas.forEach(function(x){ var o=el("option",{value:x,text:x}); if(x===c.tienda) o.selected=true; sel.appendChild(o); });
      sel.addEventListener("change",function(){ tiendaElegida = sel.value; cargar(); });
      t.appendChild(sel);
    }
    if(c.yaHecha) t.appendChild(el("div",{class:"check ok",text:"Hoy ya se registró la apertura ("+c.yaHecha.nombre+", "+c.yaHecha.hora+"). Puedes enviar otra si hace falta."}));

    t.appendChild(el("div",{class:"pregunta",text:"Checklist"}));
    var cuenta = el("div",{class:"cuenta"}), barra = el("i");
    function act(){ var n = Object.keys(f.hechas).filter(function(k){ return f.hechas[k]; }).length;
      cuenta.textContent = n+" de "+c.tareas.length+" listas"; barra.style.width = (c.tareas.length?100*n/c.tareas.length:0)+"%"; }
    c.tareas.forEach(function(tarea){
      var ck = el("input",{type:"checkbox"});
      ck.addEventListener("change",function(){ f.hechas[tarea] = ck.checked; fila.classList.toggle("hecha", ck.checked); act(); });
      var fila = el("label",{class:"tarea"},[ck, el("span",{text:tarea})]);
      t.appendChild(fila);
    });
    t.appendChild(cuenta); t.appendChild(el("div",{class:"barrita"},[barra])); act();

    t.appendChild(el("div",{class:"pregunta",text:"Fondo de caja al abrir"}));
    var fondo = el("input",{class:"campo",inputmode:"decimal",placeholder:"0.00"});
    fondo.addEventListener("input",function(){ f.fondo = fondo.value; });
    t.appendChild(el("div",{class:"dinero"},[el("span",{text:"S/"}), fondo]));
    t.appendChild(el("p",{class:"ayuda",text:"Escribe el monto sin comas, por ejemplo 200 o 250.50."}));

    t.appendChild(el("div",{class:"pregunta",html:'Observaciones <span class="opcional">(obligatorio si algo quedó pendiente)</span>'}));
    var obs = el("textarea",{class:"campo",placeholder:"Ej.: la congeladora 2 estaba en -10 °C"});
    obs.addEventListener("input",function(){ f.observaciones = obs.value; });
    t.appendChild(obs);
    t.appendChild(el("div",{class:"pregunta",html:'Foto de la vitrina <span class="opcional">(opcional)</span>'}));
    t.appendChild(campoImagen(f, "foto", {boton:"📷 Tomar foto", camara:true}));
    vista.appendChild(t);

    var error = el("div",{class:"msg-error"});
    var boton = el("button",{class:"btn enviar ancho",text:"Enviar apertura"});
    boton.addEventListener("click",function(){
      error.textContent = "";
      var monto = Number(String(f.fondo).trim().replace(",","."));
      if(String(f.fondo).trim()==="" || !isFinite(monto) || monto<0){ error.textContent = "Escribe el fondo de caja."; return; }
      if(/\d,\d{3}/.test(f.fondo)){ error.textContent = "Escribe el monto sin coma de miles (ej.: 1430, no 1,430)."; return; }
      var hechas = c.tareas.filter(function(x){ return f.hechas[x]; });
      if(hechas.length < c.tareas.length && f.observaciones.trim().length < 3){ error.textContent = "Quedaron tareas sin marcar: cuéntanos por qué en Observaciones."; return; }
      boton.disabled = true; boton.textContent = "Enviando…";
      api("apertura.guardar",{id:f.id, tienda:f.tienda, hechas:hechas, fondo:monto, observaciones:f.observaciones, foto:f.foto}).then(function(){
        vista.innerHTML = "";
        vista.appendChild(el("div",{class:"tarjeta fin"},[el("div",{class:"vacio-icono",text:"☀️"}), el("h2",{text:"¡Tienda abierta!"}),
          el("p",{text:"Apertura registrada. ¡Que sea un gran día!"}), el("button",{class:"btn sig",text:"Volver al inicio",onclick:function(){ ir("inicio"); }})]));
      }, function(e){ boton.disabled=false; boton.textContent="Enviar apertura"; error.textContent=e.message; });
    });
    vista.appendChild(error);
    vista.appendChild(boton);
  }
  cargar();
}};

VISTAS.cierre = {pintar: function(vista){ Cierre.montar(vista); }};
