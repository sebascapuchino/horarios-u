/* HorariosU · núcleo: datos, importación Markdown, detección de conflictos y sugerencias.
   Sin dependencias del DOM: se puede probar con Node (ver tests/). */
const DAYS=['Lunes','Martes','Miércoles','Jueves','Viernes'],DS=['Lun','Mar','Mié','Jue','Vie'],TURNOS=['Mañana','Tarde','Noche'];
const KEY='horariosU_v3',STARTS=[420,570,720,870],DAY_START=420,DAY_END=1140;
const KINDS={aula:'Aula',sede:'Departamento / sede',ext:'Externo'};
const emptyDB=()=>({subjects:[],offers:[],rooms:[],profs:{},meta:null});
let DB=emptyDB();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const fmt=m=>m==null?'—':String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
let _id=0;const nid=()=>'o'+Date.now().toString(36)+(_id++);
const DEPT={'e. estéticos':'Estudios Estéticos','escénicas':'Artes Escénicas','plásticas':'Artes Plásticas','gestión sc':'Gestión Sociocultural','cine':'Artes Cinematográficas','todos':'Interdepartamental'};
const normDept=d=>DEPT[String(d||'').toLowerCase().trim()]||d||'—';
const PAL=['#5b6cf0','#e0558f','#17a673','#d9930d','#8b5cf6','#ef6c3e','#0ea5c6','#84a028','#c2410c','#0f766e'];
const deptList=()=>[...new Set([...DB.offers.map(o=>o.dept),...DB.subjects.map(s=>s.dept)].filter(d=>d&&d!=='—'))].sort();
const colorOf=d=>{const i=deptList().indexOf(d);return PAL[(i<0?PAL.length-1:i)%PAL.length]};
function tm(h,mi){h=+h;mi=+(mi||0);if(h<7)h+=12;return h*60+mi}
function parseHour(txt){const m=String(txt||'').match(/(\d{1,2}):(\d{2})(?:\s*-\s*(\d{1,2}):(\d{2}))?/);if(!m)return null;
 const s=tm(m[1],m[2]);let e,est=false;if(m[3]){e=tm(m[3],m[4]);if(e<=s)e+=720}else{e=s+95;est=true}return{s,e,est}}
function parseDays(t){const o=new Set();String(t||'').split(/[-\/,]|\s+y\s+/).forEach(p=>{const i=['lun','mar','mie','jue','vie'].indexOf(norm(p).slice(0,3));if(i>=0)o.add(i)});return[...o].sort()}
const roomKind=c=>/^\d{3}$/.test(c)?'aula':['DAP','DAE','Dpto.','EE'].includes(c)?'sede':'ext';
function parseMD(text){
 const L=text.split(/\r?\n/);let h2='',h3='',tbl=null;const T=[];
 for(const ln of L){const t=ln.trim();
  if(/^###\s/.test(t)){h3=t.replace(/^#+\s*/,'');tbl=null;continue}
  if(/^##\s/.test(t)){h2=t.replace(/^#+\s*/,'');h3='';tbl=null;continue}
  if(t.startsWith('|')){const c=t.replace(/^\||\|\s*$/g,'').split('|').map(x=>x.trim().replace(/\\-/g,'-').replace(/\*\*/g,''));
   if(c.every(x=>/^:?-{2,}:?$/.test(x)))continue;
   if(!tbl){tbl={h2,h3,head:c.map(norm),rows:[]};T.push(tbl)}else tbl.rows.push(c)}
  else if(t!=='')tbl=null}
 const subj={},offers=[],rooms=[];
 const gi=(h,k)=>h.findIndex(x=>x===norm(k)||x.startsWith(norm(k)));
 T.forEach(tb=>{const h=tb.head;
  if(h.includes('profesor')){const ix={code:gi(h,'Código'),name:gi(h,'Asignatura'),dept:gi(h,'Dpto'),sem:gi(h,'Sem'),sec:gi(h,'Sección'),tipo:gi(h,'Tipo'),uc:gi(h,'UC'),prel:gi(h,'Prelación'),prof:gi(h,'Profesor'),day:gi(h,'Día'),hor:gi(h,'Horario'),mod:gi(h,'Modalidad'),room:gi(h,'Aula'),pci:gi(h,'PCI')};
   const grp=(tb.h3||tb.h2).replace(/^\d+(\.\d+)*\s*/,'').replace(/\s*\(.*\)\s*$/,'');
   tb.rows.forEach(r=>{const g=k=>ix[k]>=0?(r[ix[k]]||''):'';
    const hr=parseHour(g('hor')),days=parseDays(g('day'));let mod=norm(g('mod'));mod=mod.includes('linea')?'En línea':mod.startsWith('semi')?'Semipresencial':'Presencial';
    let room=g('room');if(['','-','por asignar'].includes(norm(room)))room=null;
    let code=g('code');if(norm(code)==='nueva')code='NUEVA-'+norm(g('name')).replace(/[^a-z0-9]+/g,'').slice(0,10);
    const sched=!!(hr&&days.length);
    offers.push({id:nid(),code,name:g('name'),dept:normDept(g('dept')),sem:g('sem'),sec:g('sec')||'A',tipo:g('tipo'),uc:g('uc'),prel:g('prel'),prof:g('prof')||'Por asignar',days,s:sched?hr.s:null,e:sched?hr.e:null,est:sched&&hr.est,rawDay:g('day'),rawHor:g('hor'),mod,room,pci:/x/i.test(g('pci')),grp})})}
  else if(h.includes('prelacion (codigo)')){const ix={code:gi(h,'Código'),name:gi(h,'Asignatura'),sem:gi(h,'Semestre'),uc:gi(h,'UC'),tipo:gi(h,'Tipo'),prel:gi(h,'Prelación (Nombre)'),pc:gi(h,'Prelación (Código)'),dept:gi(h,'Departamento')};
   const mm=(tb.h3||'').match(/Menci[oó]n:\s*(.+?)\s*\(/);const men=mm?mm[1]:'Ciclo Básico';
   tb.rows.forEach(r=>{const g=k=>ix[k]>=0?(r[ix[k]]||''):'';const c=g('code');
    if(!subj[c])subj[c]={code:c,name:g('name'),sem:+g('sem'),uc:g('uc'),tipo:g('tipo'),prel:g('prel'),pc:g('pc'),dept:normDept(g('dept')),men:[]};
    if(!subj[c].men.includes(men))subj[c].men.push(men)})}
  else if(h.some(x=>x.includes('nombre completo'))){tb.rows.forEach(r=>{const code=r[0],name=r[1];if(!code||code==='PCI')return;
   const m=code.match(/^(\d{3})\s*a\s*(\d{3})$/);if(m){for(let i=+m[1];i<=+m[2];i++)rooms.push({code:String(i),name:'Aula '+i})}else rooms.push({code,name})})}});
 Object.values(subj).forEach(s=>{if(!s.dept||s.dept==='—'){const o=offers.find(x=>x.code===s.code);if(o)s.dept=o.dept}});
 return{subjects:Object.values(subj),offers,rooms}}
function ingest(parsed,mode,src){
 if(mode==='replace'){const keep=DB.profs;DB={...emptyDB(),profs:keep||{}}}
 const key=o=>[o.code,o.sec,norm(o.name)].join('|');const have=new Map(DB.offers.map(o=>[key(o),o]));let add=0,upd=0;
 parsed.offers.forEach(o=>{const k=have.get(key(o));if(k){const id=k.id;Object.assign(k,o,{id});upd++}else{DB.offers.push(o);add++}});
 parsed.subjects.forEach(s=>{const i=DB.subjects.findIndex(x=>x.code===s.code);if(i<0)DB.subjects.push(s);else DB.subjects[i]=s});
 parsed.rooms.forEach(r=>{if(!DB.rooms.find(x=>x.code===r.code))DB.rooms.push({...r,kind:r.kind||roomKind(r.code)})});
 DB.offers.forEach(o=>{if(o.room&&!DB.rooms.find(r=>r.code===o.room))DB.rooms.push({code:o.room,name:o.room,kind:roomKind(o.room)})});
 DB.rooms.forEach(r=>{if(!KINDS[r.kind])r.kind=roomKind(r.code);if(r.multi===undefined)r.multi=r.kind==='sede'});
 DB.meta={source:src,at:new Date().toISOString()};save();return{add,upd}}
const noProf=p=>!p||norm(p)==='por asignar';
const roomObj=c=>DB.rooms.find(r=>r.code===c);
const isReal=o=>!!o.room&&o.mod!=='En línea'&&!roomObj(o.room)?.multi;
const slotTxt=o=>o.s==null?'A convenir'+(o.rawDay&&o.rawDay!=='A convenir'?' ('+o.rawDay+')':''):`${o.days.map(d=>DS[d]).join('/')} ${fmt(o.s)}–${fmt(o.e)}${o.est?'*':''}`;
const roomName=c=>c?(roomObj(c)?.name||c):'Sin aula';
const roomShort=c=>c?(/^\d{3}$/.test(c)?'Aula '+c:c):'—';
const ovl=(a,b)=>a.s!=null&&b.s!=null&&a.days.some(d=>b.days.includes(d))&&a.s<b.e&&b.s<a.e;
const sameSlot=(a,b)=>a.prof===b.prof&&a.room===b.room&&a.s===b.s&&a.e===b.e&&a.days.join()===b.days.join();
function pair(a,b){if(!ovl(a,b))return null;
 const sp=!noProf(a.prof)&&a.prof===b.prof,sr=isReal(a)&&isReal(b)&&a.room===b.room;
 if(!sp&&!sr)return null;if(sameSlot(a,b))return{sev:'info',kind:['combinada']};
 return{sev:'err',kind:[sp&&'docente',sr&&'espacio'].filter(Boolean)}}
const turnosOf=(s,e)=>{const t=[];if(s<720)t.push(0);if(e>720&&s<1020)t.push(1);if(e>1020)t.push(2);return t};
function availBad(o){const a=DB.profs[o.prof]?.avail;if(!a||o.s==null)return null;
 for(const d of o.days)for(const t of turnosOf(o.s,o.e))if(!(a[d]||[]).includes(t))return `${DS[d]} (${TURNOS[t].toLowerCase()})`;return null}
function analyze(){const issues=[],by={};const add=i=>{issues.push(i);i.ids.forEach(id=>(by[id]=by[id]||[]).push(i))};const O=DB.offers;
 for(let i=0;i<O.length;i++)for(let j=i+1;j<O.length;j++){const p=pair(O[i],O[j]);if(!p)continue;
  const cd=O[i].days.filter(d=>O[j].days.includes(d)).map(d=>DS[d]).join('/');
  if(p.sev==='info')add({sev:'info',kind:'combinada',ids:[O[i].id,O[j].id],title:'Clase combinada',text:`${O[i].prof} dicta «${O[i].name}» y «${O[j].name}» juntas (${roomShort(O[i].room)}, ${slotTxt(O[i])}). Se trata como una sola clase.`});
  else add({sev:'err',kind:p.kind.join('+'),ids:[O[i].id,O[j].id],title:p.kind.map(k=>k==='docente'?'Docente ocupado':'Aula ocupada').join(' + '),text:`${p.kind.includes('docente')?O[i].prof+' tiene dos clases a la vez. ':''}${p.kind.includes('espacio')?roomName(O[i].room)+' está doble reservada. ':''}Se solapan el ${cd}: ${fmt(Math.max(O[i].s,O[j].s))}–${fmt(Math.min(O[i].e,O[j].e))}.`})}
 O.forEach(o=>{const b=availBad(o);if(b)add({sev:'err',kind:'disp',ids:[o.id],title:'Fuera de disponibilidad',text:`${o.prof} marcó que no está disponible el ${b}.`});
  if(o.mod!=='En línea'&&!o.room)add({sev:'warn',kind:'sinaula',ids:[o.id],title:'Sin aula',text:`«${o.name} ${o.sec}» es ${o.mod.toLowerCase()} y no tiene espacio asignado.`});
  if(o.s==null)add({sev:'warn',kind:'sinhorario',ids:[o.id],title:'Sin horario definido',text:`«${o.name} ${o.sec}» está “${o.rawDay||'A convenir'}”. No entra en la detección de choques.`});
  if(noProf(o.prof))add({sev:'warn',kind:'sinprof',ids:[o.id],title:'Sin docente',text:`«${o.name} ${o.sec}» no tiene docente asignado.`})});
 return{issues,by}}
const sevOf=(by,id)=>{const l=by[id]||[];return l.some(i=>i.sev==='err')?'err':l.some(i=>i.sev==='warn')?'warn':l.some(i=>i.sev==='info')?'info':''};
function issuesFor(o){const out=[];DB.offers.forEach(x=>{if(x.id===o.id)return;const p=pair(o,x);if(!p)return;
  if(p.sev==='info')out.push({sev:'info',text:`Clase combinada con «${x.name} ${x.sec}»`});
  else out.push({sev:'err',text:`${p.kind.map(k=>k==='docente'?'Docente ocupado':'Aula ocupada').join(' y ')}: «${x.name} ${x.sec}» (${x.prof}, ${roomShort(x.room)}, ${slotTxt(x)})`})});
 const b=availBad(o);if(b)out.push({sev:'err',text:`Fuera de la disponibilidad declarada del docente: ${b}`});return out}
const profFree=(n,days,s,e,id)=>noProf(n)||!DB.offers.some(x=>x.id!==id&&x.prof===n&&x.s!=null&&x.days.some(d=>days.includes(d))&&x.s<e&&s<x.e);
const roomFree=(c,days,s,e,id)=>!!roomObj(c)?.multi||!DB.offers.some(x=>x.id!==id&&isReal(x)&&x.room===c&&x.s!=null&&x.days.some(d=>days.includes(d))&&x.s<e&&s<x.e);
const pool=()=>DB.rooms.filter(r=>r.kind==='aula');
function suggest(o){const res=[],need=o.mod!=='En línea',dur=o.s!=null?o.e-o.s:145;
 const test=opt=>!issuesFor({...o,...opt}).some(i=>i.sev==='err');
 if(o.s!=null&&need)pool().forEach(r=>{if(r.code!==o.room&&roomFree(r.code,o.days,o.s,o.e,o.id)){const opt={room:r.code,days:o.days,s:o.s,e:o.e,est:false};if(test(opt))res.push({...opt,type:'room',label:`Mismo horario en ${r.name}`})}});
 const dopts=o.days.length>1?[o.days]:[0,1,2,3,4].map(d=>[d]);
 dopts.forEach(days=>STARTS.forEach(s=>{const e=s+dur;if(o.s===s&&o.days.join()===days.join())return;
  let room=o.room;if(need&&!(room&&roomFree(room,days,s,e,o.id))){const c=pool().find(r=>roomFree(r.code,days,s,e,o.id));if(!c)return;room=c.code}
  const opt={room:need?room:null,days,s,e,est:false};if(!test(opt))return;
  res.push({...opt,type:'slot',label:`${days.map(d=>DS[d]).join('/')} ${fmt(s)}–${fmt(e)}${need?' · '+roomShort(room):''}`})}));
 return res.sort((a,b)=>(a.type==='room'?0:1)-(b.type==='room'?0:1)||(b.days.some(d=>o.days.includes(d))?1:0)-(a.days.some(d=>o.days.includes(d))?1:0))}
function planRooms(){const t=DB.offers.map(o=>({...o})),plan=[];
 t.filter(o=>o.mod!=='En línea'&&!o.room&&o.s!=null).forEach(o=>{
  const use=r=>t.filter(x=>x.room===r.code).length;
  const c=pool().filter(r=>!t.some(x=>x.id!==o.id&&isReal(x)&&x.room===r.code&&ovl(x,o))).sort((a,b)=>use(a)-use(b))[0];
  if(c)o.room=c.code;plan.push({id:o.id,room:c?c.code:null})});return plan}
const profMap=()=>{const m={};DB.offers.forEach(o=>{if(noProf(o.prof))return;(m[o.prof]=m[o.prof]||{name:o.prof,offers:[]}).offers.push(o)});
 Object.keys(DB.profs).forEach(n=>{m[n]=m[n]||{name:n,offers:[]}});
 Object.values(m).forEach(p=>{const c={};p.offers.forEach(o=>c[o.dept]=(c[o.dept]||0)+1);p.dept=Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]||DB.profs[p.name]?.dept||'—';
  p.mins=p.offers.reduce((a,o)=>a+(o.s!=null?(o.e-o.s)*o.days.length:0),0);p.subjects=[...new Set(p.offers.map(o=>o.name))]});return m}
const freeSlots=n=>{let k=0;for(let d=0;d<5;d++)STARTS.forEach(s=>{if(profFree(n,[d],s,s+145,null))k++});return k};
if(typeof module!=='undefined')module.exports={parseMD,parseHour,parseDays,ingest,analyze,suggest,planRooms,issuesFor,profMap,emptyDB,getDB:()=>DB,setDB:d=>{DB=d}};
