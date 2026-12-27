/* HorariosU · modelo v4: períodos, docentes, bloques y disponibilidad.
   Se carga después de core.js y reemplaza/amplía algunas de sus funciones. Sin dependencias del DOM. */
const DIAS_L='LMXJV',BLOQUES=[420,570,720,870,1020],BLOQUE_DUR=145,CAP_DEF=25,DISP_MIN=8;
const FASES=[['disponibilidad','Disponibilidad de docentes'],['generacion','Generación del horario'],['revision','Revisión y aprobación'],['publicada','Oferta publicada · estudiantes arman horarios'],['solicitudes','Solicitudes de cupo y nuevas secciones'],['inscripcion','Inscripción'],['cerrada','Cerrado']];
const FASE_SEM={disponibilidad:8,generacion:6,revision:5,publicada:4,solicitudes:2,inscripcion:0};
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const blockId=(d,b)=>DIAS_L[d]+(b+1);
const blockLabel=k=>`${DS[DIAS_L.indexOf(k[0])]} B${k[1]}`;
const BLOQUE_TXT=b=>`${fmt(BLOQUES[b])}–${fmt(BLOQUES[b]+BLOQUE_DUR)}`;
function bloquesDe(o){const r=[];if(o.s==null)return r;o.days.forEach(d=>BLOQUES.forEach((ini,b)=>{if(o.s<ini+BLOQUE_DUR&&ini<o.e)r.push(blockId(d,b))}));return r}
const esEspecial=o=>o.s!=null&&!(BLOQUES.includes(o.s)&&o.e-o.s<=BLOQUE_DUR);
const periodoActivo=()=>(DB.periodos||[]).find(p=>p.id===DB.periodoActivo);
const dispAbierta=()=>{const p=periodoActivo();return !!p&&p.fase==='disponibilidad'};
const esPublica=()=>{const p=periodoActivo();return !!p&&['publicada','solicitudes','inscripcion'].includes(p.fase)};
const dispOf=(id,P)=>((DB.disp||{})[P||DB.periodoActivo]||{})[id];
const docOf=id=>(DB.docentes||[]).find(d=>d.id===id);
function shape(){DB.periodos=DB.periodos||[];DB.docentes=DB.docentes||[];DB.reclamos=DB.reclamos||[];DB.disp=DB.disp||{}}
function prefill(id){return DB.offers.filter(o=>o.docenteId===id).reduce((b,o)=>(bloquesDe(o).forEach(k=>b[k]='P'),b),{})}
function ensureModel(){shape();
 if(!DB.periodos.length){const m=/\d{4}-\d/.exec((DB.meta&&DB.meta.source)||'');const id=m?m[0]:'periodo-1';DB.periodos.push({id,nombre:id,fase:'disponibilidad',inscripcion:'',offsets:{}});DB.periodoActivo=id}
 if(!DB.periodoActivo||!periodoActivo())DB.periodoActivo=DB.periodos[0].id;
 DB.rooms.forEach(r=>{if(!r.capacidad)r.capacidad=CAP_DEF});DB.offers.forEach(o=>{if(!o.cupo)o.cupo=CAP_DEF});
 const sd={};DB.subjects.forEach(s=>sd[s.code]=s.dept);const by={};
 DB.offers.forEach(o=>{if(!noProf(o.prof))(by[o.prof]=by[o.prof]||[]).push(o)});
 Object.keys(DB.profs||{}).forEach(n=>{by[n]=by[n]||[]});
 Object.entries(by).forEach(([n,offs])=>{let d=docOf(slug(n));
  if(!d){d={id:slug(n),nombre:n,dept:'',correo:'',uid:null,estado:'sin_activar',materias:[]};DB.docentes.push(d)}
  const c={};offs.forEach(o=>{const k=sd[o.code]||o.dept;if(k&&k!=='—'&&k!=='Interdepartamental')c[k]=(c[k]||0)+1});
  const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];if(!d.dept||d.dept==='—')d.dept=top?top[0]:((DB.profs&&DB.profs[n]&&DB.profs[n].dept)||'');
  d.materias=[...new Set([...(d.materias||[]),...offs.map(o=>o.name)])];offs.forEach(o=>{o.docenteId=d.id})});
 const P=DB.periodoActivo;DB.disp[P]=DB.disp[P]||{};
 DB.docentes.forEach(d=>{if(!DB.disp[P][d.id])DB.disp[P][d.id]={estado:'prellenado',bloques:prefill(d.id),confirmadoEn:null}})}
const _ingest0=ingest;
ingest=function(parsed,mode,src){const keep=mode==='replace'?{docentes:DB.docentes,disp:DB.disp,periodos:DB.periodos,periodoActivo:DB.periodoActivo,reclamos:DB.reclamos}:null,salones=mode==='replace'?DB.rooms.filter(r=>r.parent):[];
 const r=_ingest0(parsed,mode,src);if(keep)Object.assign(DB,keep);
 salones.forEach(s=>{if(roomObj(s.parent)&&!roomObj(s.code))DB.rooms.push(s)});ensureModel();save();return r};
function availBad(o){const x=o.docenteId&&dispOf(o.docenteId);if(!x||x.estado==='prellenado'||o.s==null)return null;
 const bad=bloquesDe(o).filter(k=>!x.bloques[k]);return bad.length?bad.map(blockLabel).join(', '):null}
function cycleBloque(id,k){const x=dispOf(id);if(!x)return;const nx={N:'D',D:'P',P:'N'}[x.bloques[k]||'N'];if(nx==='N')delete x.bloques[k];else x.bloques[k]=nx;
 if(x.estado==='confirmado'){x.estado='modificado';x.confirmadoEn=null}}
function confirmarDisp(id){const x=dispOf(id);if(!x)return;x.estado='confirmado';x.confirmadoEn=new Date().toISOString()}
const nBloques=id=>Object.keys((dispOf(id)||{bloques:{}}).bloques).length;
function resumenDisp(){const r={prellenado:0,confirmado:0,modificado:0,total:DB.docentes.length};DB.docentes.forEach(d=>{const x=dispOf(d.id);r[x?x.estado:'prellenado']++});return r}
function fasesCalc(p){const base=p&&p.inscripcion?new Date(p.inscripcion+'T12:00:00'):null,off={...FASE_SEM,...((p&&p.offsets)||{})};
 return FASES.filter(f=>f[0] in off).map(([id,nombre])=>({id,nombre,sem:+off[id],fecha:base?new Date(base.getTime()-off[id]*7*864e5):null}))}
function importCorreos(text){const rows=text.split(/\r?\n/).map(l=>l.split(/[;,\t]/).map(x=>x.trim().replace(/^"|"$/g,''))).filter(r=>r.length>=2&&r[0]);let n=0;const miss=[];
 rows.forEach((r,i)=>{if(i===0&&/nombre|^id$/i.test(r[0])&&/correo|mail/i.test(r[1]))return;
  const d=DB.docentes.find(x=>x.id===r[0]||norm(x.nombre)===norm(r[0]));if(d&&/@/.test(r[1])){d.correo=r[1].toLowerCase();n++}else miss.push(r[0])});return{n,miss}}
function plantillaCorreos(){return '\ufeff'+['id,nombre,correo',...DB.docentes.map(d=>[d.id,'"'+d.nombre+'"',d.correo||''].join(','))].join('\n')}
function aprobarReclamo(id,ok){const r=DB.reclamos.find(x=>x.id===id);if(!r)return;r.estado=ok?'aprobado':'rechazado';const d=docOf(r.docenteId);
 if(ok&&d){d.estado='verificado';d.uid=r.id;if(!d.correo)d.correo=(r.correo||'').toLowerCase()}}
function mensajeRecordatorio(){const p=periodoActivo()||{},f=fasesCalc(p).find(x=>x.id==='generacion');
 return `Hola. Estamos preparando la oferta académica ${p.nombre||''}. Por favor ingresa a HorariosU, revisa tu disponibilidad y confírmala${f&&f.fecha?' antes del '+f.fecha.toLocaleDateString('es-VE'):''}. Así podremos publicar los horarios con tiempo para que los estudiantes armen los suyos sin prisa. ¡Gracias!`}
const ofertaPublica=db=>({subjects:db.subjects,offers:db.offers,rooms:db.rooms,periodos:db.periodos,periodoActivo:db.periodoActivo,meta:db.meta,lista:(db.docentes||[]).map(d=>({id:d.id,nombre:d.nombre,dept:d.dept}))});
/* Modalidad y salones dentro de un espacio (p. ej. los salones de una escuela externa). */
const MODS=[['Presencial','Presencial'],['Semipresencial','Híbrida'],['En línea','En línea']];
const modLabel=v=>(MODS.find(x=>x[0]===v)||[v,v])[1];
const hijosDe=c=>DB.rooms.filter(r=>r.parent===c);
function addSalon(parent,nombre){const p=roomObj(parent),n=(nombre||'').trim();if(!p||p.parent||!n)return null;const code=parent+' › '+n;if(roomObj(code))return null;
 DB.rooms.push({code,name:code,kind:p.kind,multi:false,parent,capacidad:CAP_DEF});return code}
function setModMateria(code,mod){DB.offers.forEach(o=>{if(o.code===code)o.mod=mod})}
const _analyze0=analyze;
analyze=function(){const a=_analyze0(),padres=new Set(DB.rooms.filter(r=>r.parent).map(r=>r.parent));
 DB.offers.forEach(o=>{if(o.room&&padres.has(o.room)&&o.mod!=='En línea'){const i={sev:'warn',kind:'salon',ids:[o.id],title:'Falta el salón',text:`«${o.name} ${o.sec}» está en ${roomName(o.room)}, que tiene salones definidos, pero no tiene un salón específico asignado.`};a.issues.push(i);(a.by[o.id]=a.by[o.id]||[]).push(i)}});return a};
