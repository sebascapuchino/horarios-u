/* HorariosU · portal del docente y herramientas de administración del proceso (perfiles, disponibilidad, fases).
   Se carga al final: amplía la interfaz de ui.js. */
IC.periodos=IC.horario;IC.disponibilidad=IC.sim;IC.mi_perfil=IC.user;IC.mi_horario=IC.horario;IC.mi_disp=IC.sim;IC.mi_estud=IC.docentes;
const NAV_ADMIN=[['G','Resumen'],['panel','Panel'],['G','Datos'],['materias','Materias'],['docentes','Docentes'],['espacios','Espacios'],['G','Horario'],['horario','Calendario'],['conflictos','Conflictos'],['sim','Simulador'],['G','Proceso'],['periodos','Períodos y fases'],['disponibilidad','Disponibilidad'],['G','Sistema'],['datos','Datos y copias']];
const NAV_DOC=[['G','Mi espacio'],['mi_perfil','Mi perfil'],['mi_horario','Mi horario'],['mi_disp','Mi disponibilidad'],['mi_estud','Mis estudiantes']];
const LS={role:'admin',docenteId:null};
const sess=()=>Store.mode==='cloud'?{role:Store.role,docenteId:Store.docenteId}:LS;
const ESTADO_D={sin_activar:['sin activar',''],pendiente:['pendiente de aprobar','warn'],verificado:['verificado','ok']};
const ESTADO_X={prellenado:['sin confirmar','warn'],confirmado:['confirmada','ok'],modificado:['modificada','info']};
const stChip=(m,k)=>`<span class="chip ${m[k]?m[k][1]:''}">${m[k]?m[k][0]:esc(k)}</span>`;
const fdate=d=>d?d.toLocaleDateString('es-VE',{weekday:'short',day:'2-digit',month:'short',year:'numeric'}):'';
const statBox=(n,l,c)=>`<div class="card stat" style="cursor:default"><b ${c?`style="color:var(--${c})"`:''}>${n}</b><span>${l}</span></div>`;

const _render0=render;
render=function(){
 if(Store.loading){$('#app').innerHTML='<div class="empty"><p>Cargando…</p></div>';return}
 if(Store.mode==='cloud'){if(!Store.user)return loginScreen();if(Store.role==='sin_vinculo')return claimScreen()}
 shape();
 if(Store.mode==='local'||Store.role==='admin'){if(DB.offers.length&&!DB.periodos.length)ensureModel()}
 else{const id=Store.docenteId,P=DB.periodoActivo;if(id&&P){DB.disp[P]=DB.disp[P]||{};if(!DB.disp[P][id])DB.disp[P][id]={estado:'prellenado',bloques:prefill(id),confirmadoEn:null}}}
 const s=sess();NAV.splice(0,NAV.length,...(s.role==='docente'?NAV_DOC:NAV_ADMIN));
 if(s.role==='docente'&&!view.startsWith('mi_'))view='mi_perfil';
 if(s.role!=='docente'&&view.startsWith('mi_'))view='panel';
 _render0();demoBar()};
function demoBar(){if(Store.mode!=='local')return;const f=document.querySelector('#nav .foot');if(!f||!f.insertAdjacentHTML)return;
 f.insertAdjacentHTML('afterbegin',LS.role==='docente'?`<button class="ni" onclick="verComo('')">${svg('panel')}Volver a administración</button>`:(DB.docentes.length?`<select onchange="verComo(this.value)" title="Prueba el portal del docente"><option value="">Ver como docente…</option>${DB.docentes.map(d=>`<option value="${esc(d.id)}">${esc(d.nombre)}</option>`).join('')}</select>`:''))}
function verComo(id){LS.role=id?'docente':'admin';LS.docenteId=id||null;view=id?'mi_perfil':'panel';render()}
const banner=()=>Store.mode==='local'&&LS.role==='docente'?`<div class="msg info">Vista de prueba: así ve el portal ${esc((docOf(LS.docenteId)||{}).nombre||'')}.</div>`:'';

function loginScreen(){$('#nav').innerHTML=`<div class="brand">${MARK}<div><b>HorariosU</b><small>Horarios y espacios</small></div></div>`;
 $('#app').innerHTML=(Store.warn?`<div class="msg warn">${esc(Store.warn)}</div>`:'')+`<div class="empty">${MARK}<h1>Ingresar</h1><p>Escribe tu correo y te enviaremos un enlace de acceso. No necesitas contraseña.</p><div class="bar" style="justify-content:center"><input id="lk_e" type="email" placeholder="correo@ejemplo.com" style="min-width:260px"><button class="btn" onclick="sendLink()">Enviar enlace</button></div><div id="lk_m"></div></div>`}
async function sendLink(){const e=$('#lk_e').value.trim();if(!/@/.test(e))return;
 try{await Store.sendLink(e);$('#lk_m').innerHTML='<div class="msg ok">Listo. Revisa tu correo y abre el enlace desde este mismo navegador.</div>'}catch(x){$('#lk_m').innerHTML='<div class="msg err">No se pudo enviar el enlace: '+esc(x.message)+'</div>'}}
function claimScreen(){$('#nav').innerHTML=`<div class="brand">${MARK}<div><b>HorariosU</b><small>Horarios y espacios</small></div></div>`;const r=Store.reclamo;
 $('#app').innerHTML=r&&r.estado==='pendiente'?`<div class="empty">${MARK}<h1>Solicitud enviada</h1><p>Un administrador la revisará. Vuelve a ingresar cuando esté aprobada.</p><button class="btn g" onclick="Store.logout()">Salir</button></div>`
 :`<div class="empty">${MARK}<h1>Vincula tu perfil</h1><p>Tu correo (${esc(Store.user.email)}) no está registrado. Elige tu nombre y un administrador aprobará la solicitud.</p><div class="bar" style="justify-content:center"><select id="cl_d">${opt(Store.lista.map(d=>[d.id,d.nombre]))}</select><button class="btn" onclick="doClaim()">Solicitar</button> <button class="btn g" onclick="Store.logout()">Salir</button></div></div>`}
async function doClaim(){await Store.claim($('#cl_d').value);claimScreen()}

function dispGrid(id,edit){const x=dispOf(id)||{bloques:{}};
 const cell=(d,b)=>{const k=blockId(d,b),v=x.bloques[k]||'N';return `<div class="dc ${v}" ${edit?`onclick="clickBloque('${qs(id)}','${k}')"`:''}>${v==='P'?'Preferido':v==='D'?'Disponible':'—'}</div>`};
 return `<div class="dgrid ${edit?'edit':''}"><div></div>${DS.map(d=>`<div class="hd">${d}</div>`).join('')}${[0,1,2,3,4].map(b=>`<div class="hd">Bloque ${b+1}<small>${BLOQUE_TXT(b)}</small></div>${[0,1,2,3,4].map(d=>cell(d,b)).join('')}`).join('')}</div>
 <div class="dleg"><span><i style="background:var(--ok)"></i>Preferido</span><span><i style="background:color-mix(in srgb,var(--ok) 30%,var(--sf))"></i>Disponible</span><span><i style="background:var(--sf2)"></i>No disponible</span></div>`}
function clickBloque(id,k){const s=sess();if(s.role==='docente'&&!dispAbierta())return toast('La disponibilidad está cerrada. Pide a un administrador que la reabra.');
 cycleBloque(id,k);save();if($('#mb'))openDocente(id);else render()}
function confirmarMi(id){const n=nBloques(id);if(n<DISP_MIN&&!confirm(`Marcaste ${n} bloques. Se recomiendan al menos ${DISP_MIN} para dar flexibilidad al horario. ¿Confirmar de todos modos?`))return;
 confirmarDisp(id);save();toast('Disponibilidad confirmada. ¡Gracias!');if($('#mb'))openDocente(id);else render()}

/* ---------- Portal del docente ---------- */
V.mi_perfil=()=>{const id=sess().docenteId,d=docOf(id);if(!d)return head('Mi perfil','No se encontró tu perfil. Contacta a un administrador.');
 const x=dispOf(id)||{estado:'prellenado'},p=periodoActivo()||{},cierre=fasesCalc(p).find(f=>f.id==='generacion'),offs=DB.offers.filter(o=>o.docenteId===id);
 return banner()+head('Mi perfil',`${esc(d.nombre)}${d.dept?' · '+esc(d.dept):''}`)+
 `<div class="stats">${statBox(offs.length,'Secciones este período')}${statBox(d.materias.length,'Materias que dictas')}${statBox(nBloques(id),'Bloques disponibles','ok')}</div>
 <div class="two"><div class="card"><h3>Mi disponibilidad</h3><p>Estado: ${stChip(ESTADO_X,x.estado)}</p><p class="sub">${dispAbierta()?(cierre&&cierre.fecha?'Confírmala antes del '+fdate(cierre.fecha)+'.':'Está abierta: revísala y confírmala.'):'El período de disponibilidad está cerrado.'}</p><button class="btn" onclick="go('mi_disp')">${x.estado==='confirmado'?'Ver o ajustar':'Revisar y confirmar'}</button></div>
 <div class="card"><h3>Mis datos</h3><p class="sub" style="margin-top:0">Correo: ${esc(d.correo||'—')}<br>Cuenta: ${stChip(ESTADO_D,d.estado)}<br>Período: ${esc(p.nombre||'')}</p></div></div>
 <div class="card" style="margin-top:16px"><h3>Materias que dicto</h3>${d.materias.map(m=>`<span class="chip">${esc(m)}</span>`).join('')||'<span class="sub">Aún no tienes materias asignadas.</span>'}</div>`};
V.mi_horario=()=>{const id=sess().docenteId,offs=DB.offers.filter(o=>o.docenteId===id),sch=offs.filter(o=>o.s!=null);
 const cols=DAYS.map((d,i)=>({label:DS[i],items:sch.filter(o=>o.days.includes(i)).map(o=>({o}))}));
 return banner()+head('Mi horario',esc((docOf(id)||{}).nombre||''))+(esPublica()?'':'<div class="msg warn">El horario está en borrador: puede cambiar hasta que se apruebe y se publique.</div>')+
 `<div class="card" style="margin-bottom:16px"><table><tr><th>Materia</th><th>Sec.</th><th>Horario</th><th>Aula</th><th>Cupo</th></tr>${offs.map(o=>`<tr><td>${esc(o.name)}</td><td>${esc(o.sec)}</td><td>${esc(slotTxt(o))}</td><td>${o.room?esc(roomShort(o.room)+(o.mod==='En línea'?'':' · '+roomName(o.room))):(o.mod==='En línea'?'En línea':'<span class="chip warn">por asignar</span>')}</td><td>${o.cupo||CAP_DEF}</td></tr>`).join('')||'<tr><td colspan="5" class="sub">Sin secciones asignadas.</td></tr>'}</table></div>${sch.length?grid(cols):''}`};
V.mi_disp=()=>{const id=sess().docenteId,x=dispOf(id)||{estado:'prellenado',bloques:{}},ab=dispAbierta(),n=nBloques(id);
 return banner()+head('Mi disponibilidad',`Período ${esc((periodoActivo()||{}).nombre||'')} · ${ab?'abierta':'cerrada'}`)+
 `<div class="msg info">Marcamos como "Preferido" las horas en las que ya dictas. Agrega más bloques como "Disponible": mientras más tiempo declares, más fácil es armar un horario cómodo para todos. Haz clic en un bloque para cambiarlo.</div>
 <div class="card">${dispGrid(id,ab)}<p>${stChip(ESTADO_X,x.estado)} <span class="sub">${n} bloques marcados${n<DISP_MIN?` · se recomiendan al menos ${DISP_MIN}`:''}</span></p>${ab?`<button class="btn" onclick="confirmarMi('${qs(id)}')">${x.estado==='confirmado'?'Reconfirmar':'Confirmar mi disponibilidad'}</button>`:'<p class="sub">Cerrada: solo un administrador puede modificarla.</p>'}</div>`};
V.mi_estud=()=>{const id=sess().docenteId,offs=DB.offers.filter(o=>o.docenteId===id);
 return banner()+head('Mis estudiantes','Lista de estudiantes por sección')+`<div class="card"><p>La lista de estudiantes estará disponible después de la inscripción. Por ahora puedes ver el cupo de cada sección.</p><table><tr><th>Materia</th><th>Sec.</th><th>Cupo</th></tr>${offs.map(o=>`<tr><td>${esc(o.name)}</td><td>${esc(o.sec)}</td><td>${o.cupo||CAP_DEF}</td></tr>`).join('')}</table></div>`};

/* ---------- Administración: docentes, disponibilidad, períodos ---------- */
V.docentes=()=>{shape();const q=norm(F.q),L=DB.docentes.filter(d=>(!F.dept||d.dept===F.dept)&&(!q||norm(d.nombre).includes(q))),g={};
 L.sort((a,b)=>a.nombre.localeCompare(b.nombre)).forEach(d=>(g[d.dept||'Sin departamento']=g[d.dept||'Sin departamento']||[]).push(d));
 const pend=DB.reclamos.filter(r=>r.estado==='pendiente');
 return head('Docentes','Cada docente tiene un perfil. Pasa de "sin activar" a "verificado" cuando su correo verificado coincide con el registrado o un administrador aprueba su solicitud.',`<button class="btn g" onclick="dl('correos_docentes.csv',plantillaCorreos(),'text/csv')">Plantilla de correos</button> <button class="btn" onclick="addProf()">+ Agregar docente</button>`)+
 (pend.length?`<div class="card" style="margin-bottom:16px"><h3>Solicitudes de vinculación (${pend.length})</h3>${pend.map(r=>`<div class="sg"><span><b>${esc((docOf(r.docenteId)||{}).nombre||r.docenteId)}</b><br><span class="sub">${esc(r.correo)}</span></span><span><button class="btn s" onclick="decidir('${qs(r.id)}',true)">Aprobar</button> <button class="btn s g" onclick="decidir('${qs(r.id)}',false)">Rechazar</button></span></div>`).join('')}</div>`:'')+
 `<div class="bar"><div><label>Buscar</label><input value="${esc(F.q)}" oninput="F.q=this.value;render();this.focus()" placeholder="Nombre"></div><div><label>Departamento</label><select onchange="setF('dept',this.value)">${opt(deptList(),F.dept,'Todos')}</select></div><div><label>Importar correos (CSV: nombre,correo)</label><input type="file" accept=".csv,.txt" onchange="impCorreos(this)"></div><span class="chip">${L.length} docentes</span><span class="chip ok">${DB.docentes.filter(d=>d.correo).length} con correo</span></div>
 ${Object.keys(g).sort().map(k=>`<div class="grp"><h2>${esc(k)}</h2><i></i><span>${g[k].length}</span></div><div class="cards">${g[k].map(d=>{const x=dispOf(d.id),sv=DB.offers.some(o=>o.docenteId===d.id&&sevOf(AN.by,o.id)==='err');return `<div class="card click" onclick="openDocente('${qs(d.id)}')"><div class="t">${esc(d.nombre)}</div><div class="m">${DB.offers.filter(o=>o.docenteId===d.id).length} secciones · ${d.materias.length} materias</div><div style="margin-top:8px">${stChip(ESTADO_D,d.estado)}${stChip(ESTADO_X,x?x.estado:'prellenado')}${d.correo?'':'<span class="chip">sin correo</span>'}${sv?'<span class="chip bad">choque</span>':''}</div></div>`}).join('')}</div>`).join('')}`};
function decidir(id,ok){aprobarReclamo(id,ok);save();render()}
function impCorreos(inp){const f=inp.files[0];if(!f)return;f.text().then(t=>{const r=importCorreos(t);save();toast(`Correos cargados: ${r.n}${r.miss.length?' · sin coincidencia: '+r.miss.length:''}`);render()})}
function addProf(){modal(`<div class="mh"><h2>Agregar docente</h2><button class="x" onclick="closeModal()">×</button></div><div class="fl"><div><label>Nombre completo</label><input id="pn"></div><div><label>Departamento</label><input id="pd" list="dl"><datalist id="dl">${deptList().map(d=>`<option value="${esc(d)}">`).join('')}</datalist></div><div><label>Correo (opcional)</label><input id="pc" type="email"></div></div><button class="btn" onclick="saveProf()">Guardar</button>`,1)}
function saveProf(){const n=$('#pn').value.trim();if(!n)return;shape();const id=slug(n);if(docOf(id))return toast('Ya existe un docente con ese nombre');
 DB.docentes.push({id,nombre:n,dept:$('#pd').value.trim(),correo:($('#pc').value||'').trim().toLowerCase(),uid:null,estado:'sin_activar',materias:[]});
 DB.disp[DB.periodoActivo]=DB.disp[DB.periodoActivo]||{};DB.disp[DB.periodoActivo][id]={estado:'prellenado',bloques:{},confirmadoEn:null};save();closeModal();render();openDocente(id)}
openProf=function(name){const d=DB.docentes.find(x=>x.nombre===name);if(d)openDocente(d.id)};
function openDocente(id){const d=docOf(id);if(!d)return;const x=dispOf(id)||{estado:'prellenado',bloques:{}},offs=DB.offers.filter(o=>o.docenteId===id),sch=offs.filter(o=>o.s!=null),n=qs(id);
 const cols=DAYS.map((dd,i)=>({label:DS[i],items:sch.filter(o=>o.days.includes(i)).map(o=>({o}))}));
 modal(`<div class="mh"><div><h2>${esc(d.nombre)}</h2><div>${deptChip(d.dept||'—')}${stChip(ESTADO_D,d.estado)}${stChip(ESTADO_X,x.estado)}<span class="chip">${nBloques(id)} bloques marcados</span></div></div><button class="x" onclick="closeModal()">×</button></div>
 <div class="fl"><div><label>Correo</label><input type="email" value="${esc(d.correo||'')}" onchange="setDoc('${n}','correo',this.value.trim().toLowerCase())"></div><div><label>Departamento</label><input value="${esc(d.dept||'')}" list="dl2" onchange="setDoc('${n}','dept',this.value.trim())"><datalist id="dl2">${deptList().map(z=>`<option value="${esc(z)}">`).join('')}</datalist></div></div>
 <h3>Materias que dicta</h3><p>${d.materias.map(m=>`<span class="chip">${esc(m)}</span>`).join('')||'<span class="sub">Ninguna</span>'}</p>
 <h3>Semana</h3>${grid(cols,{small:1})}<h3 style="margin-top:18px">Secciones</h3>${offs.length?`<table>${offs.map(o=>`<tr class="click" onclick="openOffer('${o.id}')"><td>${esc(o.name)} (${esc(o.sec)})</td><td>${esc(slotTxt(o))}</td><td>${esc(roomShort(o.room))}</td><td>${chipSev(AN.by,o.id)}</td></tr>`).join('')}</table>`:'<div class="sub">Sin secciones.</div>'}
 <h3 style="margin-top:18px">Disponibilidad</h3>${dispGrid(id,true)}
 <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn s" onclick="confirmarMi('${n}')">Marcar como confirmada</button>${d.estado!=='verificado'?`<button class="btn s g" onclick="setDoc('${n}','estado','verificado')">Marcar cuenta como verificada</button>`:''}${offs.length?'':`<button class="btn s r" onclick="delDocente('${n}')">Eliminar docente</button>`}</p>`)}
function setDoc(id,k,v){const d=docOf(id);if(!d)return;d[k]=v;save();render();openDocente(id)}
function delDocente(id){if(!confirm('¿Eliminar este docente?'))return;DB.docentes=DB.docentes.filter(d=>d.id!==id);Object.values(DB.disp).forEach(m=>delete m[id]);save();closeModal();render()}
const dispVista=()=>{try{return localStorage.getItem('hu_dispvista')==='grid'?'grid':'lista'}catch(e){return 'lista'}};
function setDispVista(v){try{localStorage.setItem('hu_dispvista',v)}catch(e){}render()}
const PUNTO={prellenado:'warn',confirmado:'ok',modificado:'info'};
V.disponibilidad=()=>{shape();const r=resumenDisp(),done=r.confirmado+r.modificado,vista=dispVista(),L=DB.docentes.filter(d=>!F.dept||d.dept===F.dept).sort((a,b)=>a.nombre.localeCompare(b.nombre));
 const lista=`<div class="card"><table><tr><th>Docente</th><th>Departamento</th><th>Estado</th><th>Bloques</th><th>Correo</th></tr>${L.map(d=>{const x=dispOf(d.id);return `<tr class="click" onclick="openDocente('${qs(d.id)}')"><td>${esc(d.nombre)}</td><td>${esc(d.dept||'')}</td><td>${stChip(ESTADO_X,x?x.estado:'prellenado')}</td><td>${nBloques(d.id)}</td><td>${d.correo?esc(d.correo):'<span class="sub">—</span>'}</td></tr>`}).join('')}</table></div>`;
 const cuadricula=`<div class="cards dcards">${L.map(d=>{const e=(dispOf(d.id)||{estado:'prellenado'}).estado;return `<div class="card click dcard" onclick="openDocente('${qs(d.id)}')" title="${esc(d.correo||'Sin correo registrado')}"><div class="dtop" title="${esc(ESTADO_X[e][0])}"><span class="dot ${PUNTO[e]}"></span>${nBloques(d.id)} bloques</div><div class="dn">${esc(d.nombre)}</div><div class="dd">${esc(d.dept||'Sin departamento')}</div><div class="dm"><span class="at ${d.correo?'ok':'no'}">@${d.correo?'✓':'✕'}</span><span>${esc(ESTADO_X[e][0])}</span></div></div>`}).join('')}</div>`;
 return head('Disponibilidad de docentes',`Período ${esc((periodoActivo()||{}).nombre||'')} · ${dispAbierta()?'abierta':'cerrada'}`,`<button class="btn" onclick="recordatorio()">Mensaje de recordatorio</button>`)+
 `<div class="stats">${statBox(done,'Confirmaron','ok')}${statBox(r.prellenado,'Sin confirmar','warn')}${statBox((r.total?Math.round(done/r.total*100):0)+'%','Avance')}</div>
 <div class="bar"><div><label>Departamento</label><select onchange="setF('dept',this.value)">${opt(deptList(),F.dept,'Todos')}</select></div><div class="seg" role="group" aria-label="Vista"><button class="${vista==='lista'?'on':''}" onclick="setDispVista('lista')">Lista</button><button class="${vista==='grid'?'on':''}" onclick="setDispVista('grid')">Cuadrícula</button></div></div>
 ${vista==='grid'?cuadricula:lista}`};
function recordatorio(){const pend=DB.docentes.filter(d=>{const x=dispOf(d.id);return !x||x.estado==='prellenado'}),t=mensajeRecordatorio();
 modal(`<div class="mh"><h2>Mensaje de recordatorio</h2><button class="x" onclick="closeModal()">×</button></div><p class="sub">Cópialo y envíalo por WhatsApp o correo. Pendientes: ${pend.length} de ${DB.docentes.length}.</p><textarea id="rm_t">${esc(t)}</textarea><p><button class="btn" onclick="copiarTxt()">Copiar mensaje</button></p><h3>Docentes pendientes</h3><p>${pend.map(d=>`<span class="chip">${esc(d.nombre)}</span>`).join('')||'<span class="sub">Ninguno</span>'}</p>`)}
function copiarTxt(){const t=$('#rm_t');t.select&&t.select();try{navigator.clipboard.writeText(t.value);toast('Mensaje copiado')}catch(e){toast('Selecciona el texto y cópialo')}}
V.periodos=()=>{shape();const p=periodoActivo()||{nombre:'',inscripcion:'',fase:'disponibilidad'},fs=fasesCalc(p);
 return head('Períodos y fases','Las fechas se calculan hacia atrás desde la fecha de inscripción. Ajusta las semanas de cada fase como necesites.')+
 `<div class="card" style="margin-bottom:16px"><div class="bar" style="margin:0"><div><label>Período</label><input value="${esc(p.nombre)}" onchange="setPeriodo('nombre',this.value)"></div><div><label>Fecha de inscripción</label><input type="date" value="${esc(p.inscripcion||'')}" onchange="setPeriodo('inscripcion',this.value)"></div><div><label>Fase actual</label><select onchange="setPeriodo('fase',this.value)">${opt(FASES,p.fase)}</select></div></div></div>
 <div class="card"><h3>Calendario de fases</h3><table><tr><th>Fase</th><th>Semanas antes de la inscripción</th><th>Fecha de inicio</th><th></th></tr>${fs.map(f=>`<tr><td>${esc(f.nombre)}</td><td><input type="number" min="0" max="26" value="${f.sem}" style="width:80px" onchange="setOffset('${f.id}',this.value)"></td><td>${f.fecha?fdate(f.fecha):'<span class="sub">Define la fecha de inscripción</span>'}</td><td>${f.id===p.fase?'<span class="chip ok">fase actual</span>':''}</td></tr>`).join('')}</table></div>`};
function setPeriodo(k,v){const p=periodoActivo();if(!p)return;p[k]=v;save();render()}
function setOffset(id,v){const p=periodoActivo();p.offsets=p.offsets||{};p.offsets[id]=Math.max(0,+v||0);save();render()}

const _grid0=grid;
grid=function(cols,op){return _grid0(cols,op).replace(/grid-template-columns:48px ([^"]*)"/,(m,a)=>'grid-template-columns:48px '+a.replace(/([0-9]+)px/g,'minmax($1px,1fr)')+'"')};
const _openRoom0=openRoom;
openRoom=function(c){_openRoom0(c);const m=document.querySelector('.modal');if(m&&m.insertAdjacentHTML){const r=roomObj(c);m.insertAdjacentHTML('beforeend',`<div class="fl" style="margin-top:14px"><div><label>Capacidad (personas)</label><input type="number" min="1" value="${r.capacidad||CAP_DEF}" onchange="setCap('${qs(c)}',this.value)"></div></div>`)}};
function setCap(c,v){const r=roomObj(c);r.capacidad=Math.max(1,+v||CAP_DEF);save();toast('Capacidad guardada')}
const _saveOffer0=saveOffer;saveOffer=function(id){_saveOffer0(id);ensureModel();save();render()};
render();
