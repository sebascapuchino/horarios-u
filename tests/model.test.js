const assert=require('assert');
const {load,read}=require('./helpers');
const {run}=load(['js/core.js','js/model.js']);
let n=0;const t=(name,fn)=>{fn();n++;console.log('  ok  '+name)};
run("ingest(parseMD("+JSON.stringify(read('data/ejemplo.md'))+"),'replace','Datos 2026-2')");

t('bloquesDe reparte una clase en los bloques que toca',()=>{
  assert.deepStrictEqual(run("bloquesDe({s:420,e:615,days:[0]})"),['L1','L2']);
  assert.deepStrictEqual(run("bloquesDe({s:720,e:815,days:[1]})"),['M3']);
  assert.deepStrictEqual(run("bloquesDe({s:620,e:765,days:[2]})"),['X2','X3']);
  assert.deepStrictEqual(run("bloquesDe({s:null,e:null,days:[]})"),[]);
});
t('el modelo crea período, docentes con departamento y capacidades',()=>{
  assert.strictEqual(run("DB.periodoActivo"),'2026-2');
  assert.strictEqual(run("DB.docentes.length"),4);
  assert.strictEqual(run("docOf('laura-mendez').dept"),'Diseño');
  assert.strictEqual(run("docOf('daniel-ortega').dept"),'Comunicación');
  assert.strictEqual(run("DB.rooms.every(r=>r.capacidad===25)"),true);
  assert.strictEqual(run("DB.offers.every(o=>o.cupo===25)"),true);
  assert.strictEqual(run("DB.offers.filter(o=>o.docenteId).length"),run("DB.offers.filter(o=>o.prof!=='Por asignar').length"));
});
t('la disponibilidad se pre-llena con el horario actual como "preferido"',()=>{
  assert.deepStrictEqual(run("dispOf('laura-mendez').bloques"),{L1:'P',X2:'P'});
  assert.strictEqual(run("dispOf('laura-mendez').estado"),'prellenado');
});
t('sin confirmar no restringe; confirmada marca error fuera de lo declarado',()=>{
  const errs=()=>run("analyze().issues.filter(i=>i.kind==='disp').length");
  assert.strictEqual(errs(),0);
  run("dispOf('sofia-arias').bloques={M2:'P'};confirmarDisp('sofia-arias')");
  assert.strictEqual(errs(),1);
  run("dispOf('sofia-arias').bloques={M2:'P',M3:'D'}");
  assert.strictEqual(errs(),0);
});
t('editar tras confirmar pasa a "modificada" y cycleBloque rota los estados',()=>{
  run("cycleBloque('sofia-arias','J1')");assert.strictEqual(run("dispOf('sofia-arias').bloques.J1"),'D');
  assert.strictEqual(run("dispOf('sofia-arias').estado"),'modificado');
  run("cycleBloque('sofia-arias','J1')");assert.strictEqual(run("dispOf('sofia-arias').bloques.J1"),'P');
  run("cycleBloque('sofia-arias','J1')");assert.strictEqual(run("dispOf('sofia-arias').bloques.J1"),undefined);
});
t('fasesCalc calcula las fechas hacia atrás desde la inscripción',()=>{
  run("periodoActivo().inscripcion='2027-03-15'");
  const f=JSON.parse(run("JSON.stringify(fasesCalc(periodoActivo()))"));
  assert.strictEqual(f[0].id,'disponibilidad');assert.strictEqual(f[0].fecha.slice(0,10),'2027-01-18');
  assert.strictEqual(f.find(x=>x.id==='publicada').fecha.slice(0,10),'2027-02-15');
  assert.strictEqual(f.find(x=>x.id==='inscripcion').fecha.slice(0,10),'2027-03-15');
});
t('importCorreos asigna correos por nombre o id y reporta los que no coinciden',()=>{
  const csv=['nombre,correo','Laura Méndez,LAURA@Ejemplo.com','pablo-rivas;pablo@ejemplo.com','Alguien Más,x@y.com'].join(String.fromCharCode(10));
  const r=run("importCorreos("+JSON.stringify(csv)+")");
  assert.strictEqual(r.n,2);assert.deepStrictEqual(r.miss,['Alguien Más']);
  assert.strictEqual(run("docOf('laura-mendez').correo"),'laura@ejemplo.com');
});
t('volver a importar la oferta conserva correos y disponibilidad confirmada',()=>{
  run("ingest(parseMD("+JSON.stringify(read('data/ejemplo.md'))+"),'replace','Datos 2026-2')");
  assert.strictEqual(run("docOf('laura-mendez').correo"),'laura@ejemplo.com');
  assert.strictEqual(run("dispOf('sofia-arias').estado"),'modificado');
  assert.strictEqual(run("DB.docentes.length"),4);
});
t('aprobar una solicitud verifica al docente',()=>{
  run("DB.reclamos=[{id:'uid1',docenteId:'pablo-rivas',correo:'P@x.com',estado:'pendiente'}];aprobarReclamo('uid1',true)");
  assert.strictEqual(run("docOf('pablo-rivas').estado"),'verificado');assert.strictEqual(run("docOf('pablo-rivas').uid"),'uid1');
});
t('resumenDisp cuenta los estados',()=>{
  const r=JSON.parse(run("JSON.stringify(resumenDisp())"));assert.strictEqual(r.total,4);assert.strictEqual(r.modificado,1);assert.strictEqual(r.prellenado,3);
});
t('la oferta pública no incluye correos ni uids',()=>{
  const s=run("JSON.stringify(ofertaPublica(DB))");assert.ok(!s.includes('@'));assert.ok(!s.includes('uid1'));
});
t('salones dentro de un lugar: se crean, avisan si falta elegir uno y se conservan al reimportar',()=>{
  run("DB.rooms.push({code:'Escuela X',name:'Escuela X',kind:'ext',multi:false});DB.offers[0].room='Escuela X'");
  const avisos=()=>run("analyze().issues.filter(i=>i.kind==='salon').length");
  assert.strictEqual(avisos(),0);
  assert.strictEqual(run("addSalon('Escuela X','Salón 2')"),'Escuela X › Salón 2');
  assert.strictEqual(run("addSalon('Escuela X','Salón 2')"),null);
  assert.strictEqual(avisos(),1);
  run("DB.offers[0].room='Escuela X › Salón 2'");assert.strictEqual(avisos(),0);
  const base=run("DB.rooms.find(r=>!r.parent&&r.code!=='Escuela X').code");
  run("addSalon("+JSON.stringify(base)+",'Salón A')");
  run("ingest(parseMD("+JSON.stringify(read('data/ejemplo.md'))+"),'replace','Datos 2026-2')");
  assert.strictEqual(run("!!roomObj("+JSON.stringify(base+' › Salón A')+")"),true);
  assert.strictEqual(run("!!roomObj('Escuela X › Salón 2')"),false);
});
t('modalidad: setModMateria cambia todas las secciones de la materia',()=>{
  const code=run("DB.offers[0].code");run("setModMateria('"+code+"','En línea')");
  assert.strictEqual(run("DB.offers.filter(o=>o.code==='"+code+"').every(o=>o.mod==='En línea')"),true);
  assert.strictEqual(run("modLabel('Semipresencial')"),'Híbrida');
});
console.log(n+' pruebas OK');
