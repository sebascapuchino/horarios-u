/* HorariosU · proceso: orden alfabético, menú colapsable, calendario del período, versiones y barra compacta de disponibilidad.
   Se carga después de espacios.js. */
const esAZ=(a,b)=>String(a).localeCompare(String(b),'es',{numeric:true,sensitivity:'base'});
function ordenar(){shape();DB.rooms.sort((a,b)=>esAZ(a.code,b.code));DB.docentes.sort((a,b)=>esAZ(a.nombre,b.nombre))}

/* Menú lateral colapsable (Resumen, Datos, Horario, Proceso, Sistema) */
const NAVKEY='hu_nav';
const navCerrado=()=>{try{return JSON.parse(localStorage.getItem(NAVKEY)||'{}')}catch(e){return {}}};
function toggleNav(g){const c=navCerrado();c[g]=!c[g];try{localStorage.setItem(NAVKEY,JSON.stringify(c))}catch(e){}render()}
function navColapsable(){const nav=document.querySelector('#nav');if(!nav||!nav.children)return;const c=navCerrado(),grupos=[];let g=null;
 [...nav.children].forEach(el=>{if(el.tagName==='H6'){g={h:el,items:[]};grupos.push(g)}else if(el.classList&&el.classList.contains('ni')&&g)g.items.push(el);else g=null});
 grupos.forEach(({h,items})=>{const nombre=h.textContent,activo=items.some(i=>i.classList.contains('on')),cerrado=!!c[nombre]&&!activo;
  h.classList.add('colap');if(cerrado)h.classList.add('cerrado');h.setAttribute('onclick',"toggleNav('"+nombre+"')");items.forEach(i=>{if(cerrado)i.classList.add('oculto')})})}
const _render2=render;
render=function(){if(DB&&DB.rooms)ordenar();_render2();navColapsable()};
function demoBar(){if(Store.mode!=='local')return;const f=document.querySelector('#nav .foot');if(!f||!f.insertAdjacentHTML)return;
 const L=[...DB.docentes].sort((a,b)=>esAZ(a.nombre,b.nombre));
 f.insertAdjacentHTML('afterbegin',LS.role==='docente'?`<button class="ni" onclick="verComo('')">${svg('panel')}Volver a administración</button>`:(L.length?`<select onchange="verComo(this.value)" title="Prueba el portal del docente"><option value="">Ver como docente…</option>${L.map(d=>`<option value="${esc(d.id)}">${esc(d.nombre)}</option>`).join('')}</select>`:''))}

/* Disponibilidad: resumen compacto, departamento y vista en una sola barra */
V.disponibilidad=()=>{shape();const r=resumenDisp(),done=r.confirmado+r.modificado,vista=dispVista(),L=DB.docentes.filter(d=>!F.dept||d.dept===F.dept).sort((a,b)=>esAZ(a.nombre,b.nombre));
 const lista=`<div class="card"><table><tr><th>Docente</th><th>Departamento</th><th>Estado</th><th>Bloques</th><th>Correo</th></tr>${L.map(d=>{const x=dispOf(d.id);return `<tr class="click" onclick="openDocente('${qs(d.id)}')"><td>${esc(d.nombre)}</td><td>${esc(d.dept||'')}</td><td>${stChip(ESTADO_X,x?x.estado:'prellenado')}</td><td>${nBloques(d.id)}</td><td>${d.correo?esc(d.correo):'<span class="sub">—</span>'}</td></tr>`}).join('')}</table></div>`;
 const cuadricula=`<div class="cards dcards">${L.map(d=>{const e=(dispOf(d.id)||{estado:'prellenado'}).estado;return `<div class="card click dcard" onclick="openDocente('${qs(d.id)}')" title="${esc(d.correo||'Sin correo registrado')}"><div class="dtop" title="${esc(ESTADO_X[e][0])}"><span class="dot ${PUNTO[e]}"></span>${nBloques(d.id)} bloques</div><div class="dn">${esc(d.nombre)}</div><div class="dd">${esc(d.dept||'Sin departamento')}</div><div class="dm"><span class="at ${d.correo?'ok':'no'}">@${d.correo?'✓':'✕'}</span><span>${esc(ESTADO_X[e][0])}</span></div></div>`}).join('')}</div>`;
 return head('Disponibilidad de docentes',`Período ${esc((periodoActivo()||{}).nombre||'')} · ${dispAbierta()?'abierta':'cerrada'}`,`<button class="btn" onclick="recordatorio()">Mensaje de recordatorio</button>`)+
 `<div class="tb"><div class="pill ok"><b>${done}</b>Confirmaron</div><div class="pill warn"><b>${r.prellenado}</b>Sin confirmar</div><div class="pill"><b>${r.total?Math.round(done/r.total*100):0}%</b>Avance</div>
 <div class="tb-r"><div><label>Departamento</label><select onchange="setF('dept',this.value)">${opt(deptList(),F.dept,'Todos')}</select></div><div class="seg" role="group" aria-label="Vista"><button class="${vista==='lista'?'on':''}" onclick="setDispVista('lista')">Lista</button><button class="${vista==='grid'?'on':''}" onclick="setDispVista('grid')">Cuadrícula</button></div></div></div>
 ${vista==='grid'?cuadricula:lista}`};

/* Calendario del período: eventos configurables (plazos, vacaciones, retiros...) */
const TIPOS_EV=['Clases','Inscripción','Retiro de materias','Vacaciones','Exámenes','Plazo administrativo','Otro'];
const diasEv=e=>e.inicio&&e.fin?Math.round((new Date(e.fin+'T12:00:00')-new Date(e.inicio+'T12:00:00'))/864e5)+1:null;
const durEv=e=>{const d=diasEv(e);if(d==null||d<1)return '';return d+(d===1?' día':' días')+(d>=7?' · '+(Math.round(d/7*10)/10)+' sem.':'')};
const evsOrd=p=>[...((p&&p.eventos)||[])].sort((a,b)=>(a.inicio||'9999').localeCompare(b.inicio||'9999'));
function addEvento(tipo){const p=periodoActivo();if(!p)return;p.eventos=p.eventos||[];p.eventos.push({id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),nombre:tipo,tipo,inicio:'',fin:''});save();render()}
function setEvento(id,k,v){const p=periodoActivo(),e=((p&&p.eventos)||[]).find(x=>x.id===id);if(!e)return;e[k]=v;save();render()}
function delEvento(id){const p=periodoActivo();p.eventos=(p.eventos||[]).filter(x=>x.id!==id);save();render()}
const cardEventos=()=>{const p=periodoActivo()||{},L=evsOrd(p);
 return `<div class="card" style="margin-top:16px"><h3>Calendario del período</h3><p class="sub" style="margin-top:0">Define lo que ocurre en el período: duración de clases, inscripción, retiro de materias, vacaciones y los plazos que necesites. Las fechas y la duración son editables.</p>
 ${L.length?`<table><tr><th>Evento</th><th>Tipo</th><th>Inicio</th><th>Fin</th><th>Duración</th><th></th></tr>${L.map(e=>`<tr><td><input value="${esc(e.nombre)}" onchange="setEvento('${qs(e.id)}','nombre',this.value)"></td><td><select onchange="setEvento('${qs(e.id)}','tipo',this.value)">${opt(TIPOS_EV,e.tipo)}</select></td><td><input type="date" value="${esc(e.inicio||'')}" onchange="setEvento('${qs(e.id)}','inicio',this.value)"></td><td><input type="date" value="${esc(e.fin||'')}" onchange="setEvento('${qs(e.id)}','fin',this.value)"></td><td>${esc(durEv(e))}</td><td><button class="btn s r" onclick="delEvento('${qs(e.id)}')">Quitar</button></td></tr>`).join('')}</table>`:'<p class="sub">Aún no hay eventos. Agrega los que apliquen:</p>'}
 <p>${TIPOS_EV.map(t=>`<button class="btn s g" onclick="addEvento('${qs(t)}')">+ ${esc(t)}</button>`).join(' ')}</p></div>`};

/* Versiones y propuestas de la oferta */
const autoVersion=()=>{const p=periodoActivo();return !p||p.autoversion!==false};
function snapshot(nota){DB.versiones=DB.versiones||[];const p=periodoActivo()||{};
 DB.versiones.unshift({id:'v'+Date.now().toString(36)+Math.random().toString(36).slice(2,4),at:new Date().toISOString(),nota:nota||'Versión',periodo:DB.periodoActivo,fase:p.fase||'',n:DB.offers.length,data:JSON.stringify({subjects:DB.subjects,offers:DB.offers,rooms:DB.rooms})});
 DB.versiones=DB.versiones.slice(0,12)}
function guardarVersion(){const n=prompt('Nombre de la versión o propuesta','Propuesta A');if(!n)return;snapshot(n);save();render();toast('Versión guardada')}
function restaurarVersion(id){const v=(DB.versiones||[]).find(x=>x.id===id);if(!v||!confirm('¿Restaurar esta versión? Antes se guarda una copia del estado actual.'))return;
 snapshot('Antes de restaurar «'+v.nota+'»');const d=JSON.parse(v.data);DB.subjects=d.subjects;DB.offers=d.offers;DB.rooms=d.rooms;ensureModel();save();render();toast('Versión restaurada')}
function borrarVersion(id){DB.versiones=(DB.versiones||[]).filter(x=>x.id!==id);save();render()}
function setAutoVersion(v){const p=periodoActivo();if(p){p.autoversion=!!v;save()}}
const _setPeriodo1=setPeriodo;
setPeriodo=function(k,v){const p=periodoActivo();if(k==='fase'&&p&&p.fase!==v&&autoVersion()&&DB.offers.length)snapshot('Antes de pasar a «'+((FASES.find(f=>f[0]===v)||[v,v])[1])+'»');_setPeriodo1(k,v)};
const _ingest2=ingest;
ingest=function(parsed,mode,src){if(mode==='replace'&&DB.offers.length&&autoVersion())snapshot('Antes de importar '+(src||'datos'));return _ingest2(parsed,mode,src)};
const cardVersiones=()=>{const L=DB.versiones||[];
 return `<div class="card" style="margin-top:16px"><h3>Versiones y propuestas de la oferta</h3><p class="sub" style="margin-top:0">Guarda propuestas distintas de la oferta (A, B...) y vuelve a cualquiera. Si el autoguardado está activo, se guarda una copia antes de cambiar de fase, de importar datos o de restaurar.</p>
 <p><label style="display:inline-flex;gap:6px;align-items:center;color:var(--tx);font-size:13px"><input type="checkbox" ${autoVersion()?'checked':''} onchange="setAutoVersion(this.checked)">Autoguardar versiones</label> <button class="btn s" onclick="guardarVersion()">Guardar versión ahora</button></p>
 ${L.length?`<table><tr><th>Nombre</th><th>Fecha</th><th>Secciones</th><th>Fase</th><th></th></tr>${L.map(v=>`<tr><td>${esc(v.nota)}</td><td>${esc(new Date(v.at).toLocaleString('es-VE'))}</td><td>${v.n}</td><td>${esc((FASES.find(f=>f[0]===v.fase)||['',''])[1])}</td><td><button class="btn s g" onclick="restaurarVersion('${qs(v.id)}')">Restaurar</button> <button class="btn s r" onclick="borrarVersion('${qs(v.id)}')">Quitar</button></td></tr>`).join('')}</table>`:'<p class="sub">Todavía no hay versiones guardadas.</p>'}</div>`};
const _periodos1=V.periodos;
V.periodos=()=>_periodos1()+cardEventos()+cardVersiones();
IC.oferta=IC.materias||IC.datos;
NAV_ADMIN.splice(NAV_ADMIN.findIndex(x=>x[0]==='disponibilidad')+1,0,['oferta','Oferta académica']);
render();
