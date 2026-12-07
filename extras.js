const cargar=s=>new Promise((r,j)=>{const e=document.createElement("script");e.src=s;e.onload=r;e.onerror=j;document.head.append(e)});
const cargarVarias=async us=>{let e;for(const u of us){try{return await cargar(u)}catch(x){e=x}}throw e};
const CUILRE=/\b(?:20|23|24|25|26|27|30|33|34)[.\s-]?\d{8}[.\s-]?\d\b/g;
const cuilOk=c=>{if(c.length!=11)return false;const w=[5,4,3,2,7,6,5,4,3,2];let s=0;for(let i=0;i<10;i++)s+=w[i]*+c[i];let d=11-s%11;if(d==11)d=0;return d==+c[10]};
async function leer(f){
 const n=(f.name||"").toLowerCase(),tipo=(f.type||"").toLowerCase();
 const esImg=tipo.startsWith("image/")||/\.(jpe?g|png|webp|bmp|gif|tiff?)$/.test(n);
 if(/\.(xlsx|xls|csv)$/.test(n)){await cargar("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js");const wb=XLSX.read(await f.arrayBuffer());return wb.SheetNames.flatMap(s=>XLSX.utils.sheet_to_json(wb.Sheets[s],{header:1,defval:""}).map(r=>r.join(" ")))}
 if(n.endsWith(".pdf")||tipo=="application/pdf"){
  if(typeof pdfjsLib=="undefined")await cargarVarias(["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js","https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js"]);
  const buf=await f.arrayBuffer();
  pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  let d;
  try{d=await pdfjsLib.getDocument({data:buf.slice(0)}).promise}
  catch(e){pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";d=await pdfjsLib.getDocument({data:buf.slice(0)}).promise}
  const L=[];
  for(let i=1;i<=d.numPages;i++){const t=await(await d.getPage(i)).getTextContent(),m={};t.items.forEach(x=>{(m[Math.round(x.transform[5]/3)]??=[]).push(x)});Object.keys(m).sort((a,b)=>b-a).forEach(y=>L.push(m[y].sort((a,b)=>a.transform[4]-b.transform[4]).map(x=>x.str).join(" ")))}
  if(L.join("").replace(/\s/g,"").length>=15)return L;
  aviso("El PDF es una imagen escaneada. Leyendo con OCR, puede tardar…");
  const out=[];
  for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i),vp=p.getViewport({scale:2}),c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;await p.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;out.push(...await ocr(c));aviso(`Leyendo PDF escaneado… página ${i} de ${d.numPages}`)}
  return out}
 if(esImg){aviso("Leyendo la imagen, puede tardar un momento…");return await ocr(f)}
 throw new Error("Formato no admitido")}
async function ocr(src){
 if(typeof Tesseract=="undefined")await cargarVarias(["https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js","https://unpkg.com/tesseract.js@5.1.0/dist/tesseract.min.js"]);
 let ultimo;
 for(const lang of ["spa","eng"]){try{const d=await Tesseract.recognize(src,lang);return d.data.text.split("\n")}catch(e){ultimo=e}}
 throw ultimo}
function parsear(L){const m={};L.forEach(l0=>{const l=l0.replace(/\s*([.\-])\s*/g,"$1");(l.match(CUILRE)||[]).forEach(x=>{const c=solo(x);m[c]??={cuil:c,nombre:l.replace(CUILRE,"").replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ ,.']/g," ").replace(/\s+/g," ").trim()}})});return Object.values(m)}
const clave=()=>{const a="abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";return[...crypto.getRandomValues(new Uint8Array(10))].map(n=>a[n%a.length]).join("")};
const FA="accept='.xlsx,.xls,.csv,.pdf,image/*'";
let UID=null;
const MODO_RECUPERACION=/type=recovery/.test(location.hash);

function login(){app.innerHTML=`<div class="card" style="max-width:360px;margin:40px auto;text-align:center"><div class="login-logo"><b>SOETRA</b><small>FATREFU</small></div><h2 style="margin:0">SOETRA FATREFU</h2><p class="mut">Cuotas sindicales</p><div style="text-align:left"><label>Correo</label><input id="em" type="email" autocomplete="username"><label style="margin-top:8px">Contraseña</label><input id="pw" type="password" autocomplete="current-password"></div><p><button id="go" style="width:100%">Ingresar</button></p><p style="margin:0 0 10px"><a href="#" id="olv" class="mut" style="font-size:13px">¿Olvidaste tu contraseña?</a></p><button class="sec" id="sol" style="width:100%">Solicitar acceso (RRHH / Contador)</button></div>`;
 const entrar=async()=>{const {error}=await sb.auth.signInWithPassword({email:$("#em").value.trim(),password:$("#pw").value});if(error)return aviso("No se pudo ingresar: "+error.message);boot()};
 $("#go").onclick=entrar;$("#pw").onkeydown=e=>{if(e.key=="Enter")entrar()};$("#sol").onclick=solicitud;
 $("#olv").onclick=async e=>{e.preventDefault();const email=$("#em").value.trim();
  if(!email)return aviso("Escribí tu correo arriba y volvé a tocar el enlace");
  if(email.toLowerCase()===ADMIN_EMAIL.toLowerCase())return aviso("Este usuario no puede recuperar la clave desde acá");
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
  if(error)return aviso("Error: "+error.message);
  aviso("Si el correo existe, te enviamos un enlace para cambiar la clave")}}

function nuevaClave(){app.innerHTML=`<div class="card" style="max-width:360px;margin:40px auto"><h2 style="margin:0 0 8px">Nueva contraseña</h2><label>Nueva contraseña (mínimo 8 caracteres)</label><input id="n1" type="password" autocomplete="new-password"><label style="margin-top:8px">Repetila</label><input id="n2" type="password" autocomplete="new-password"><p><button id="gn" style="width:100%">Guardar</button></p></div>`;
 $("#gn").onclick=async()=>{const a=$("#n1").value;
  if(a.length<8)return aviso("Mínimo 8 caracteres");
  if(a!==$("#n2").value)return aviso("Las contraseñas no coinciden");
  const {error}=await sb.auth.updateUser({password:a,data:{cambiar_clave:false}});
  if(error)return aviso("Error: "+error.message);
  aviso("Contraseña cambiada. Ingresá con la nueva.");
  await sb.auth.signOut();
  setTimeout(()=>{location.hash="";location.reload()},1500)}}

function solicitud(){app.innerHTML=`<div class="card" style="max-width:380px;margin:30px auto"><h2 style="margin-top:0">Solicitar acceso</h2><label>Nombre y apellido</label><input id="sn"><label style="margin-top:8px">Correo</label><input id="se" type="email"><label style="margin-top:8px">Función</label><select id="sf"><option>RRHH</option><option>CONTADOR</option></select><label style="margin-top:8px">WhatsApp (con código de área, sin 0 ni 15)</label><input id="st" inputmode="tel" placeholder="3512345678"><p><button id="ss" style="width:100%">Enviar solicitud</button></p><button class="sec" id="sv" style="width:100%">Volver</button></div>`;
 $("#sv").onclick=login;$("#ss").onclick=async()=>{const x={nombre:$("#sn").value.trim(),email:$("#se").value.trim().toLowerCase(),funcion:$("#sf").value,telefono:solo($("#st").value)};
  if(!x.nombre||!/^\S+@\S+\.\S+$/.test(x.email)||x.telefono.length<8)return aviso("Completá nombre, correo válido y WhatsApp");
  const {error}=await sb.from("solicitudes").insert(x);if(error)return aviso("Error: "+error.message);
  app.innerHTML='<div class="card" style="max-width:380px;margin:40px auto">Solicitud enviada. El administrador te enviará tu clave por correo o WhatsApp.<p><button id="sv">Volver</button></p></div>';$("#sv").onclick=login}}

async function boot(){
 if(MODO_RECUPERACION||(typeof RECOVERY!=="undefined"&&RECOVERY))return nuevaClave();
 const {data:{session}}=await sb.auth.getSession();if(!session)return login();
 UID=session.user.id;
 if(session.user.user_metadata?.cambiar_clave){$("#salir").hidden=false;return cambiarClave()}
 SUPER=(session.user.email||"").toLowerCase()===ADMIN_EMAIL.toLowerCase();
 $("#salir").hidden=false;$("#quien").textContent=session.user.email;
 if(SUPER){ENTS=await ok(sb.from("entidades").select("*").order("id"));E=ENTS.find(x=>x.id===(E&&E.id))||ENTS[0];
  $("#rolBadge").innerHTML='<span class="tag">★ ADMINISTRADOR</span>';
  return staff()}
 const {data:p,error}=await sb.from("perfiles").select("*").eq("id",UID).maybeSingle();
 if(error)return aviso("Error: "+error.message);
 if(!p){app.innerHTML='<div class="card">Tu usuario todavía no tiene acceso asignado. Pedíselo al administrador.</div>';return}
 P=p;const rol=(p.rol||"").trim().toLowerCase();
 $("#rolBadge").innerHTML=`<span class="tag">${esc(rol)}</span>`;
 if(rol=="rrhh"||rol=="contador"){ENTS=await ok(sb.from("entidades").select("*").order("id"));$("#tit").textContent="Declaración de cuotas";tab="emp";return empresaUI()}
 if(!p.entidad_id){app.innerHTML=`<div class="card">Tu usuario tiene el rol "${esc(p.rol||"vacío")}" pero no tiene entidad asignada. Avisale al administrador.</div>`;return}
 E=await ok(sb.from("entidades").select("*").eq("id",p.entidad_id).single());$("#tit").textContent=E.nombre;
 rol=="afiliado"?portal():staff()}

function navegar(t,fn){if(!t.some(x=>x[0]==tab))tab=t[0][0];app.innerHTML=`<nav>${t.map(([k,n])=>`<button class="${tab==k?"on":"sec"}" data-t="${k}">${n}</button>`).join("")}</nav><div id="vista"></div>`;app.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{tab=b.dataset.t;fn()})}
function staff(){$("#tit").textContent=SUPER?"Panel Administrador":E.nombre;
 const t=SUPER?[["afiliados","Afiliados"],["solic","Solicitudes"],["comps","Comprobantes"],["cobro","CBU y %"],["admin","★ Administración"]]:[["cuotas","Cuotas y morosos"],["afiliados","Afiliados"],["pagos","Pagos"]];
 navegar(t,staff);({cuotas:vCuotas,afiliados:vAfiliados,pagos:vPagos,solic:vSolic,comps:vComps,cobro:vCobro,admin:vAdmin})[tab]()}
function empresaUI(){navegar([["emp","Mi empresa"],["decl","Declaración mensual"],["comp","Subir comprobante"],["rec","Recibos"]],empresaUI);({emp:vEmp,decl:vDecl,comp:vComp,rec:vRec})[tab]()}

// ---- Admin: padrón por Excel / PDF / foto ----
const _vA=vAfiliados,TODAS=()=>ENTS.length?ENTS:[E];
vAfiliados=async()=>{await _vA();
 $("#add").textContent="Agregar afiliado";{const b=$("#lst b");if(b)b.textContent=b.textContent.replace(/ en .*/,"")}
 $("#add").onclick=async()=>{const cuil=solo($("#cu").value);if(cuil.length!=11||!$("#no").value.trim())return aviso("Completá un CUIL de 11 dígitos y el nombre");
  await ok(sb.from("afiliados").upsert(TODAS().map(e=>({entidad_id:e.id,cuil,nombre:$("#no").value.trim(),email:$("#co").value||null,cuota:$("#cq").value||null})),{onConflict:"entidad_id,cuil"}));aviso("Afiliado agregado en ambas entidades");vAfiliados()};
 $("#lst").querySelectorAll("button").forEach(b=>b.onclick=async()=>{const {cuil}=await ok(sb.from("afiliados").select("cuil").eq("id",b.dataset.id).single());
  await ok(sb.from("afiliados").update({estado:b.dataset.e=="activo"?"baja":"activo"}).eq("cuil",cuil));vAfiliados()});
 $("#vista").insertAdjacentHTML("afterbegin",`<div class="card"><b>Cargar padrón desde Excel, PDF o foto</b> <span class="mut">(una sola carga: se aplica a SOETRA y FATREFU)</span><div class="row"><input id="pf1" type="file" ${FA}><button id="pl">Leer archivo</button></div><div id="pv"></div></div>`);
 $("#pl").onclick=async()=>{const f=$("#pf1").files[0];if(!f)return aviso("Elegí un archivo");
  try{const r=parsear(await leer(f));
   $("#pv").innerHTML=r.length?`<div class="wrap"><table><tr><th></th><th>CUIL</th><th>Nombre (editable)</th></tr>${r.map((x,i)=>`<tr><td><input type="checkbox" data-i="${i}" ${cuilOk(x.cuil)?"checked":""}></td><td class="${cuilOk(x.cuil)?"":"bad"}">${x.cuil}</td><td><input data-n="${i}" value="${esc(x.nombre)}"></td></tr>`).join("")}</table></div><p class="mut">En rojo: CUIL inválido (sin marcar). Revisá antes de importar.</p><p><button id="pi">Importar seleccionados</button></p>`:"No se encontraron CUIL en el archivo.";
   if($("#pi"))$("#pi").onclick=async()=>{const rows=[...$("#pv").querySelectorAll("[data-i]:checked")].flatMap(c=>TODAS().map(e=>({entidad_id:e.id,cuil:r[c.dataset.i].cuil,nombre:$(`#pv [data-n="${c.dataset.i}"]`).value.trim()||"Sin nombre"})));
    await ok(sb.from("afiliados").upsert(rows,{onConflict:"entidad_id,cuil"}));aviso(rows.length/TODAS().length+" afiliados importados en ambas entidades");vAfiliados()}
  }catch(e){aviso("No se pudo leer el archivo: "+e.message)}}};

// ---- Admin: solicitudes ----
function credenciales(x,pw){const u=location.href.split("#")[0].replace(/[^/]*$/,""),m=`Hola ${x.nombre||""}, tu acceso a Cuotas Sindicales SOETRA / FATREFU está habilitado.\nIngresá en: ${u}\nUsuario: ${x.email}\nClave: ${pw}`;let t=solo(x.telefono).replace(/^0/,"");t=t.startsWith("54")?t:"549"+t;
 $("#cred").innerHTML=`<div class="card"><b>Acceso creado</b><p>Usuario: <b>${esc(x.email)}</b> · Clave: <b>${pw}</b></p><a href="https://wa.me/${t}?text=${encodeURIComponent(m)}" target="_blank"><button>Enviar por WhatsApp</button></a> <a href="mailto:${esc(x.email)}?subject=${encodeURIComponent("Acceso a Cuotas Sindicales")}&body=${encodeURIComponent(m)}"><button class="sec">Enviar por correo</button></a><p class="mut">Anotá la clave: no se vuelve a mostrar.</p></div>`}
async function vSolic(cr){const s=await ok(sb.from("solicitudes").select("*").order("creado",{ascending:false}));
 $("#vista").innerHTML=`<div id="cred"></div><div class="card wrap"><b>Solicitudes de acceso</b><table><tr><th>Fecha</th><th>Nombre</th><th>Correo</th><th>Función</th><th>WhatsApp</th><th>Estado</th><th></th></tr>${s.map(x=>`<tr><td>${x.creado.slice(0,10)}</td><td>${esc(x.nombre)}</td><td>${esc(x.email)}</td><td>${x.funcion}</td><td>${esc(x.telefono)}</td><td>${x.estado}</td><td>${x.estado=="pendiente"?`<button data-a="${x.id}">Aprobar y crear clave</button> <button class="sec" data-r="${x.id}">Rechazar</button>`:""}</td></tr>`).join("")||"<tr><td colspan=7>Sin solicitudes.</td></tr>"}</table></div>`;
 if(cr)credenciales(cr[0],cr[1]);
 $("#vista").querySelectorAll("[data-a]").forEach(b=>b.onclick=async()=>{const x=s.find(q=>q.id==b.dataset.a),pw=clave();
  const {data,error}=await sb.functions.invoke("crear-usuario",{body:{email:x.email,password:pw,rol:x.funcion.toLowerCase(),telefono:x.telefono,solicitud_id:x.id}});
  let m=data?.error;if(error&&!m){m=error.message;try{const j=await error.context.json();m=j.error||j.message||m}catch(_){}if(error.name=="FunctionsFetchError")m="No se pudo contactar la función crear-usuario: verificá que esté desplegada";}if(m)return aviso("Error: "+m);vSolic([x,pw])});
 $("#vista").querySelectorAll("[data-r]").forEach(b=>b.onclick=async()=>{await ok(sb.from("solicitudes").update({estado:"rechazada"}).eq("id",b.dataset.r));vSolic()})}

async function vCobro(){ENTS=await ok(sb.from("entidades").select("*").order("id"));
 $("#vista").innerHTML=`<div class="card"><b>CUIT, CBU de depósito y porcentaje de cada entidad</b>${ENTS.map(x=>`<div class="row" style="margin-top:8px"><div><label>${esc(x.nombre)} · CUIT</label><input data-u="${x.id}" inputmode="numeric" value="${esc(x.cuit||"")}"></div><div><label>CBU (22 dígitos)</label><input data-c="${x.id}" inputmode="numeric" value="${esc(x.cbu||"")}"></div><div><label>% sobre bruto</label><input data-p="${x.id}" type="number" step="0.01" value="${x.porcentaje??""}"></div><button data-g="${x.id}">Guardar</button></div>`).join("")}</div>`;
 $("#vista").querySelectorAll("[data-g]").forEach(b=>b.onclick=async()=>{const id=b.dataset.g,c=solo($(`[data-c="${id}"]`).value),u=solo($(`[data-u="${id}"]`).value);
  if(c&&c.length!=22)return aviso("El CBU debe tener 22 dígitos");if(u&&u.length!=11)return aviso("El CUIT debe tener 11 dígitos");
  await ok(sb.from("entidades").update({cuit:u||null,cbu:c||null,porcentaje:$(`[data-p="${id}"]`).value||null}).eq("id",id));aviso("Guardado")})}

// ---- RRHH / Contador ----
async function vEmp(){const em=await ok(sb.from("empresas").select("*").order("razon_social"));
 $("#vista").innerHTML=`<div class="card"><b>Datos de la empresa</b><div class="row"><div><label>Razón social</label><input id="er"></div><div><label>CUIT</label><input id="ec" inputmode="numeric"></div><div><label>Cuenta de origen (opcional)</label><input id="eb"></div><button id="eg">Guardar</button></div></div><div class="card wrap"><table><tr><th>Empresa</th><th>CUIT</th><th>Cuenta de origen</th><th></th></tr>${em.map(x=>`<tr><td>${esc(x.razon_social)}</td><td>${x.cuit}</td><td>${esc(x.cbu_origen||"")}</td><td><button class="sec" data-e="${x.id}">Editar</button></td></tr>`).join("")||"<tr><td colspan=4>Cargá tu primera empresa.</td></tr>"}</table></div>`;
 let id=null;
 $("#vista").querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>{const x=em.find(q=>q.id==b.dataset.e);id=x.id;$("#er").value=x.razon_social;$("#ec").value=x.cuit;$("#eb").value=x.cbu_origen||"";scrollTo(0,0)});
 $("#eg").onclick=async()=>{const d={razon_social:$("#er").value.trim(),cuit:solo($("#ec").value),cbu_origen:$("#eb").value.trim()};
  if(!d.razon_social||d.cuit.length!=11)return aviso("Revisá: razón social y CUIT (11 dígitos)");
  await ok(id?sb.from("empresas").update(d).eq("id",id):sb.from("empresas").insert(d));aviso("Empresa guardada");vEmp()}}

const r2=n=>Math.round(n*100)/100;
function boletas(ens,emp,per,it){const w=window.open("","_blank");if(!w)return aviso("Permití las ventanas emergentes para ver las boletas");
 const pag=en=>{const p=+en.porcentaje||0,r=it.filter(x=>+x.rem>0).map(x=>({...x,c:Math.round(x.rem*p)/100})),t=r2(r.reduce((s,x)=>s+x.c,0));
  return`<section><h1>BOLETA DE DEPÓSITO · ${esc(en.nombre)}</h1><p>Cuota sindical ${p}% sobre remuneración bruta · Período ${esc(per)}</p><p><b>Depositar a:</b> ${esc(en.nombre)} · CUIT ${esc(en.cuit||"(no informado)")}<br><b>CBU destino:</b> ${esc(en.cbu||"(no informado: consultar al sindicato)")}</p><p><b>Empresa:</b> ${esc(emp.razon_social)} · CUIT ${emp.cuit}<br><b>Cuenta de origen:</b> ${esc(emp.cbu_origen||"")}<br><b>Referencia:</b> ${emp.cuit}-${per.replace("-","")}-${esc(en.nombre)}</p><table><tr><th>CUIL</th><th>Afiliado</th><th>Remuneración bruta</th><th>Cuota</th></tr>${r.map(x=>`<tr><td>${x.cuil}</td><td>${esc(x.nombre)}</td><td>${$$(x.rem)}</td><td>${$$(x.c)}</td></tr>`).join("")}</table><p class="t">TOTAL A DEPOSITAR: ${$$(t)}</p></section>`};
 w.document.write(`<html><head><title>Boletas de depósito</title><style>body{font:14px system-ui,sans-serif;margin:30px;color:#14213d}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:5px;text-align:left}.t{font-size:22px;font-weight:700}section{page-break-after:always}section:last-child{page-break-after:auto}</style></head><body>${ens.map(pag).join("")}</body></html>`);w.document.close();setTimeout(()=>w.print(),400)}

async function vDecl(){const em=await ok(sb.from("empresas").select("*").order("razon_social"));
 if(!em.length){$("#vista").innerHTML='<div class="card">Primero cargá tu empresa en la pestaña "Mi empresa".</div>';return}
 $("#vista").innerHTML=`<div class="card"><div class="row"><div><label>Empresa</label><select id="de">${em.map(x=>`<option value="${x.id}">${esc(x.razon_social)}</option>`).join("")}</select></div><div><label>Período</label><input id="dp" type="month" value="${new Date().toISOString().slice(0,7)}"></div><div><label>Nómina (PDF, Excel o foto)</label><input id="df" type="file" ${FA}></div><button id="di">Identificar afiliados</button></div></div><div id="dl"></div>`;
 let it=[];
 const tot=()=>{$("#tt").innerHTML=ENTS.map(en=>{const p=+en.porcentaje||0;return`<p>${esc(en.nombre)} ${p}%: <b>${$$(r2(it.reduce((s,x)=>s+(+x.rem>0?Math.round(x.rem*p)/100:0),0)))}</b></p>`}).join("")};
 const pintar=()=>{$("#dl").innerHTML=`<div class="card wrap"><b>${it.length} afiliados identificados</b><table><tr><th>CUIL</th><th>Afiliado</th><th>Remuneración bruta</th></tr>${it.map((x,i)=>`<tr><td>${x.cuil}</td><td>${esc(x.nombre)}</td><td><input type="number" step="0.01" data-r="${i}" value="${x.rem}" placeholder="0,00"></td></tr>`).join("")}</table>
  <div class="row" style="margin-top:10px"><div><label>Agregar afiliado por CUIL</label><input id="ac" inputmode="numeric"></div><button class="sec" id="aa">Agregar</button></div><div id="tt" style="margin-top:10px"></div><p id="ck">${ENTS.map(en=>`<label style="display:inline-block;margin-right:16px;color:inherit"><input type="checkbox" data-k="${en.id}" checked style="width:auto"> Boleta ${esc(en.nombre)} ${+en.porcentaje||0}%</label>`).join("")}</p><p><button id="dg">Guardar y generar boletas</button></p><div id="bo"></div></div>`;
  $("#dl").querySelectorAll("[data-r]").forEach(i=>i.oninput=()=>{it[i.dataset.r].rem=i.value;tot()});tot();
  $("#aa").onclick=async()=>{const c=solo($("#ac").value),a=await ok(sb.rpc("identificar_afiliados",{p_cuils:[c]}));if(!a.length)return aviso("Ese CUIL no figura como afiliado");if(!it.some(x=>x.cuil==c))it.push({cuil:c,nombre:a[0].nombre,rem:""});pintar()};
  $("#dg").onclick=async()=>{const emp=em.find(x=>x.id==$("#de").value),per=$("#dp").value,v=it.filter(x=>+x.rem>0);if(!v.length)return aviso("Cargá al menos una remuneración bruta");
   const sel=ENTS.filter(en=>$(`#ck [data-k="${en.id}"]`).checked);if(!sel.length)return aviso("Tildá al menos una boleta");const montos={};sel.forEach(en=>montos[en.nombre]=r2(v.reduce((s,x)=>s+Math.round(x.rem*(+en.porcentaje||0))/100,0)));
   await ok(sb.from("declaraciones").insert({empresa_id:emp.id,periodo:per+"-01",items:v,total_bruto:r2(v.reduce((s,x)=>s+ +x.rem,0)),montos}));
   $("#bo").innerHTML="<p class='ok'>Declaración guardada.</p>";boletas(sel,emp,per,v)}};
 $("#di").onclick=async()=>{const f=$("#df").files[0];if(!f)return aviso("Elegí el archivo de la nómina");
  try{const L=await leer(f),c=parsear(L).filter(x=>cuilOk(x.cuil)).map(x=>x.cuil),a=c.length?await ok(sb.rpc("identificar_afiliados",{p_cuils:c})):[];
   it=a.map(x=>({cuil:x.cuil,nombre:x.nombre,rem:""}));
   if(it.length)return pintar();
   const muestra=L.join(" ").replace(/\s+/g," ").trim().slice(0,400);
   $("#dl").innerHTML='<div class="card">No se encontraron afiliados en el archivo.'+(muestra?'<p class="mut" style="white-space:normal">Texto leído: '+esc(muestra)+'</p>':'<p class="mut">El archivo no tiene texto legible. Probá con una foto más nítida o un PDF digital.</p>')+'</div>'}catch(e){aviso("No se pudo leer el archivo: "+e.message)}}}

// ---- Comprobantes y recibos ----
function extraerComp(t,emp,en){
 const cb=[...new Set((t.match(/\b(?:\d[ -]?){21}\d\b/g)||[]).map(solo))].filter(c=>c.length==22),
  cu=[...new Set((t.match(CUILRE)||[]).map(solo))].filter(cuilOk),
  nm=s=>s.includes(",")?+s.replace(/\./g,"").replace(",","."):+s,
  am=[...t.matchAll(/(\d{1,3}(?:\.\d{3})*,\d{2}|\d+\.\d{2}\b)/g)].map(m=>({v:nm(m[1]),i:m.index})),
  kw=t.search(/importe|monto|total/i),a=(kw>=0&&am.find(q=>q.i>kw))||[...am].sort((p,q)=>q.v-p.v)[0],f=t.match(/\b(\d{2})[\/-](\d{2})[\/-](\d{4})\b/);
 return{cbu:cb.find(c=>c==emp.cbu_origen)||cb.find(c=>c!=en.cbu)||cb[0]||"",cuit:cu.find(c=>c==emp.cuit)||cu.find(c=>c!=en.cuit)||cu[0]||"",imp:a?a.v:"",fecha:f?`${f[3]}-${f[2]}-${f[1]}`:new Date().toISOString().slice(0,10),txt:t}}

async function vComp(){
 const dc=await ok(sb.from("declaraciones").select("id,periodo,montos,empresas(razon_social,cuit,cbu_origen)").order("creado",{ascending:false}));
 if(!dc.length){$("#vista").innerHTML='<div class="card">Primero generá una declaración mensual y sus boletas.</div>';return}
 $("#vista").innerHTML=`<div class="card"><b>Subir comprobante de transferencia</b><div class="row"><div><label>Declaración</label><select id="cd">${dc.map(d=>`<option value="${d.id}">${esc(d.empresas.razon_social)} · ${d.periodo.slice(0,7)}</option>`).join("")}</select></div><div><label>Boleta que pagaste</label><select id="ce"></select></div><div><label>Comprobante (PDF, foto o Excel)</label><input id="cf" type="file" ${FA}></div><button id="cl">Leer datos</button></div><div id="cv"></div></div><div class="card wrap" id="ch">Cargando…</div>`;
 const D=()=>dc.find(d=>d.id==$("#cd").value),llenar=()=>{$("#ce").innerHTML=Object.keys(D().montos).map(n=>`<option>${esc(n)}</option>`).join("")};
 $("#cd").onchange=llenar;llenar();
 $("#cl").onclick=async()=>{const f=$("#cf").files[0];if(!f)return aviso("Elegí el comprobante");
  const d=D(),en=ENTS.find(x=>x.nombre==$("#ce").value);let x={cbu:"",cuit:"",imp:"",fecha:new Date().toISOString().slice(0,10),txt:""};
  try{x=extraerComp((await leer(f)).join("\n"),d.empresas,en)}catch(e){aviso("No se pudo leer el archivo: completá los datos a mano")}
  $("#cv").innerHTML=`<p class="mut">Revisá los datos leídos. Importe de la boleta ${esc(en.nombre)}: <b>${$$(d.montos[en.nombre])}</b></p><div class="row"><div><label>Cuenta de origen</label><input id="vb" value="${x.cbu}"></div><div><label>CUIT del empleador</label><input id="vc" value="${x.cuit}"></div><div><label>Importe</label><input id="vi" type="number" step="0.01" value="${x.imp}"></div><div><label>Fecha</label><input id="vf" type="date" value="${x.fecha}"></div><button id="ve">Enviar comprobante</button></div>`;
  $("#ve").onclick=async()=>{const imp=+$("#vi").value;if(!(imp>0))return aviso("Ingresá el importe");
   const path=`${UID}/${Date.now()}-${f.name.replace(/[^\w.\-]/g,"_")}`;await ok(sb.storage.from("comprobantes").upload(path,f));
   const r=await ok(sb.rpc("registrar_comprobante",{p_decl:d.id,p_entidad:en.id,p_cbu:$("#vb").value,p_cuit:$("#vc").value,p_importe:imp,p_fecha:$("#vf").value,p_archivo:path,p_texto:x.txt.slice(0,4000)}));
   aviso(r.estado=="conciliado"?"Comprobante conciliado: tu recibo está en la pestaña Recibos":"Hay diferencias: "+r.detalle);vComp()}};
 const h=await ok(sb.from("comprobantes").select("*,entidades(nombre)").order("creado",{ascending:false}));
 $("#ch").innerHTML=`<b>Mis comprobantes</b><table><tr><th>Fecha</th><th>Entidad</th><th>Importe</th><th>Estado</th><th>Detalle</th></tr>${h.map(x=>`<tr><td>${x.creado.slice(0,10)}</td><td>${esc(x.entidades.nombre)}</td><td>${$$(x.importe)}</td><td class="${x.estado=="conciliado"?"ok":"bad"}">${x.estado}</td><td style="white-space:normal">${esc(x.detalle||"")}</td></tr>`).join("")||"<tr><td colspan=5>Todavía no subiste comprobantes.</td></tr>"}</table>`}

function reciboDoc(r){const en=r.entidades,n=String(r.id).padStart(8,"0"),w=window.open("","_blank");if(!w)return aviso("Permití las ventanas emergentes");
 w.document.write(`<html><head><title>Recibo ${n}</title><style>body{font:15px system-ui,sans-serif;margin:40px;color:#14213d}.b{border:2px solid #14213d;padding:24px}h1{margin:0}.t{font-size:22px;font-weight:700}</style></head><body><div class="b"><h1>${esc(en.nombre)}</h1><p>CUIT ${esc(en.cuit||"")}</p><h2>RECIBO N° ${n}</h2><p>Fecha de pago: ${r.fecha_pago||""}</p><p>Recibimos de <b>${esc(r.empresa_razon)}</b> (CUIT ${r.empresa_cuit}) la suma de</p><p class="t">${$$(r.importe)}</p><p>en concepto de cuota sindical, período ${r.periodo.slice(0,7)}${r.cbu_origen?`, mediante transferencia desde la cuenta de origen ${r.cbu_origen}`:""}.</p><p style="margin-top:60px">Firma y sello: ____________________</p></div></body></html>`);w.document.close();setTimeout(()=>w.print(),400)}
async function vRec(){const r=await ok(sb.from("recibos").select("*,entidades(nombre,cuit)").eq("estado","emitido").order("creado",{ascending:false}));
 $("#vista").innerHTML=`<div class="card wrap"><b>Recibos</b><table><tr><th>N°</th><th>Entidad</th><th>Período</th><th>Importe</th><th>Fecha de pago</th><th></th></tr>${r.map(x=>`<tr><td>${String(x.id).padStart(8,"0")}</td><td>${esc(x.entidades.nombre)}</td><td>${x.periodo.slice(0,7)}</td><td>${$$(x.importe)}</td><td>${x.fecha_pago||""}</td><td><button data-d="${x.id}">Descargar recibo</button></td></tr>`).join("")||"<tr><td colspan=6>Todavía no tenés recibos. Se emiten al conciliar tu comprobante.</td></tr>"}</table></div>`;
 $("#vista").querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>reciboDoc(r.find(x=>x.id==b.dataset.d)))}

async function vComps(){const c=await ok(sb.from("comprobantes").select("*,entidades(nombre),declaraciones(periodo,empresas(razon_social))").order("creado",{ascending:false}));
 $("#vista").innerHTML=`<div class="card wrap"><b>Comprobantes recibidos</b><table><tr><th>Fecha</th><th>Empresa</th><th>Entidad</th><th>Importe</th><th>Estado</th><th>Detalle</th><th></th></tr>${c.map(x=>`<tr><td>${x.creado.slice(0,10)}</td><td>${esc(x.declaraciones.empresas.razon_social)}</td><td>${esc(x.entidades.nombre)}</td><td>${$$(x.importe)}</td><td class="${x.estado=="conciliado"?"ok":"bad"}">${x.estado}</td><td style="white-space:normal">${esc(x.detalle||"")}</td><td><button class="sec" data-v="${x.id}">Ver archivo</button>${x.estado=="diferencia"?` <button data-e="${x.id}">Emitir recibo</button> <button class="sec" data-x="${x.id}">Rechazar</button>`:""}</td></tr>`).join("")||"<tr><td colspan=7>Sin comprobantes.</td></tr>"}</table></div>`;
 const V=$("#vista");
 V.querySelectorAll("[data-v]").forEach(b=>b.onclick=async()=>{const w=window.open("","_blank"),{data,error}=await sb.storage.from("comprobantes").createSignedUrl(c.find(x=>x.id==b.dataset.v).archivo,300);if(error||!data){w&&w.close();return aviso("No se pudo abrir el archivo")}w.location=data.signedUrl});
 V.querySelectorAll("[data-e]").forEach(b=>b.onclick=async()=>{await ok(sb.rpc("emitir_recibo",{p_comp:+b.dataset.e}));aviso("Recibo emitido");vComps()});
 V.querySelectorAll("[data-x]").forEach(b=>b.onclick=async()=>{await ok(sb.from("comprobantes").update({estado:"rechazado"}).eq("id",b.dataset.x));vComps()})}

function cambiarClave(){app.innerHTML=`<div class="card" style="max-width:360px;margin:40px auto"><h2 style="margin-top:0">Elegí tu nueva clave</h2><label>Nueva clave (mínimo 8 caracteres)</label><input id="n1" type="password" autocomplete="new-password"><label style="margin-top:8px">Repetila</label><input id="n2" type="password" autocomplete="new-password"><p><button id="nc">Guardar</button></p></div>`;
 $("#nc").onclick=async()=>{const a=$("#n1").value;if(a.length<8||a!=$("#n2").value)return aviso("Mínimo 8 caracteres y que coincidan");
  const {error}=await sb.auth.updateUser({password:a,data:{cambiar_clave:false}});if(error)return aviso("Error: "+error.message);await sb.auth.refreshSession();aviso("Clave actualizada");boot()}}

boot();
