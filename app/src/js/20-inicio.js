/* ---------- Inicio ---------- */

VISTAS.inicio = {pintar: function(vista){
  var p = Sesion.perfil || {};
  var hora = new Date().getHours();
  var saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  vista.appendChild(el("div",{class:"saludo"},[
    el("h1",{text:saludo+", "+String(p.nombre||"").split(" ")[0]}),
    el("p",{class:"ayuda",text:(p.tienda?p.tienda+" · ":"")+fLarga(hoyLocal())})
  ]));
  var avisos = el("div",{class:"avisos"}, [el("div",{class:"tarjeta cargando chica"},[el("div",{class:"spinner"})])]);
  if(!p.dueno) vista.appendChild(avisos);

  var mods = [
    {ruta:"apertura", icono:"☀️", titulo:"Apertura", texto:"Al llegar a la tienda"},
    {ruta:"cierre", icono:"🌙", titulo:"Cierre", texto:"Inventario y caja de la noche"},
    {ruta:"horarios", icono:"🗓️", titulo:"Horarios", texto:"Tu horario, disponibilidad y solicitudes"},
    {ruta:"cuenta", icono:"👤", titulo:"Mi cuenta", texto:"Datos y contraseña"}
  ];
  var ver = {ruta:"cierres", icono:"🍨", titulo:"Ver cierres", texto:"Helados, insumos y caja por día"};
  if(p.dueno) mods = [ver, {ruta:"equipo", icono:"🗓️", titulo:"Horarios", texto:"Los turnos de cada tienda"}, mods[3]];
  else if(p.verCierres) mods.splice(2, 0, ver,
    {ruta:"equipo", icono:"👥", titulo:"Horario del equipo", texto:"Ver y mover los turnos de todos"},
    {ruta:"registro", icono:"📋", titulo:"Aperturas y cierres", texto:"Quién abrió y quién cerró"});
  vista.appendChild(el("div",{class:"modulos"}, mods.map(function(m){
    return el("button",{class:"modulo",onclick:function(){ ir(m.ruta); }},[
      el("span",{class:"modulo-icono",text:m.icono}), el("b",{text:m.titulo}), el("small",{text:m.texto})]);
  })));

  api("inicio").then(function(d){
    Sesion.perfil = d.perfil; Sesion.guardar();
    if(p.rol !== d.perfil.rol){ if(rutaActual==="inicio") mostrar(); return; }   /* le cambiaron el rol: se muestran sus botones */
    if(d.perfil.dueno) return;
    avisos.innerHTML = "";
    if(d.espacio>=90) avisos.appendChild(tarjetaAviso("⚠️", d.espacio>=100 ? "La cuenta de Google está llena" : "La cuenta de Google está al "+d.espacio+" %",
      d.espacio>=100 ? "No se guardan cierres, horarios ni fotos. Toca aquí para liberar espacio." : "Si llega al 100 % no se podrá guardar nada. Toca aquí para liberar espacio.",
      "rojo", function(){ window.open("https://one.google.com/storage","_blank","noopener"); }));
    /* Turno de hoy */
    var hoyTxt;
    if(d.turnosHoy.length){
      hoyTxt = d.turnosHoy.map(function(t){ return t.entrada+" – "+t.salida+(t.tienda!==p.tienda?" en "+t.tienda:""); }).join(" y ");
      avisos.appendChild(tarjetaAviso("⏰","Hoy trabajas", hoyTxt, "azul", function(){ ir("horarios"); }));
    } else if(d.publicadoEstaSemana){
      avisos.appendChild(tarjetaAviso("🌴","Hoy descansas", d.proximo ? "Tu próximo turno: "+fCorta(d.proximo.fecha)+", "+d.proximo.entrada+" – "+d.proximo.salida : "", "verde", function(){ ir("horarios"); }));
    } else if(d.proximo){
      avisos.appendChild(tarjetaAviso("🗓️","Ya salió tu horario","Tu próximo turno: "+fCorta(d.proximo.fecha)+", "+d.proximo.entrada+" – "+d.proximo.salida, "azul", function(){ Horarios.semana = d.proximo.semana; ir("horarios"); }));
    } else {
      avisos.appendChild(tarjetaAviso("🗓️","El horario de esta semana aún no está publicado","Se publica los domingos.", "", function(){ ir("horarios"); }));
    }
    if(d.porResponder){
      avisos.appendChild(tarjetaAviso("🔁", d.porResponder===1?"Un compañero te pidió un cambio de turno":d.porResponder+" compañeros te pidieron cambio de turno","Tócalo para aceptar o rechazar.", "rojo", function(){ ir("horarios/solicitudes"); }));
    }
    var disp = d.disponibilidad;
    if(disp.abierta){
      avisos.appendChild(tarjetaAviso(disp.enviada?"✅":"✍️",
        disp.enviada ? "Ya enviaste tu disponibilidad" : "Envía tu disponibilidad",
        "Para la semana del "+fCorta(disp.semana)+". Puedes "+(disp.enviada?"corregirla":"enviarla")+" hasta el "+fLarga(disp.hasta)+".",
        disp.enviada?"verde":"amarillo", function(){ ir("horarios/disponibilidad"); }));
    }
  }, function(e){
    avisos.innerHTML = "";
    avisos.appendChild(el("div",{class:"tarjeta chica"},[el("p",{class:"alerta",text:e.message})]));
  });
}};

function tarjetaAviso(icono, titulo, texto, color, accion){
  return el("button",{class:"aviso-card "+(color||""),onclick:accion},[
    el("span",{class:"aviso-icono",text:icono}),
    el("span",{class:"aviso-txt"},[el("b",{text:titulo}), texto?el("small",{text:texto}):null]),
    el("span",{class:"aviso-flecha",text:"›"})
  ]);
}
