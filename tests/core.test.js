const assert=require('assert'),fs=require('fs'),path=require('path');
globalThis.save=()=>{};
const C=require('../js/core.js');
const md=fs.readFileSync(path.join(__dirname,'../data/ejemplo.md'),'utf8');
let n=0;const t=(name,fn)=>{fn();n++;console.log('  ok  '+name)};

t('parseHour interpreta horas de la tarde y fines estimados',()=>{
  assert.deepStrictEqual(C.parseHour('12:00-1:35'),{s:720,e:815,est:false});
  assert.deepStrictEqual(C.parseHour('5:00-7:00'),{s:1020,e:1140,est:false});
  const h=C.parseHour('2:30');assert.strictEqual(h.s,870);assert.strictEqual(h.e,965);assert.strictEqual(h.est,true);
  assert.strictEqual(C.parseHour('A convenir'),null);
});
t('parseDays reconoce días simples y combinados',()=>{
  assert.deepStrictEqual(C.parseDays('Martes-Jueves'),[1,3]);
  assert.deepStrictEqual(C.parseDays('Lunes/Miérc.'),[0,2]);
  assert.deepStrictEqual(C.parseDays('A convenir'),[]);
});
const r=C.parseMD(md);
t('parseMD lee pensum, oferta y espacios',()=>{
  assert.strictEqual(r.subjects.length,8);assert.strictEqual(r.offers.length,11);
  assert.deepStrictEqual(r.rooms.map(x=>x.code),['201','202','203','LAB']);
});
C.setDB(C.emptyDB());C.ingest(r,'replace','test');
const errs=()=>C.analyze().issues.filter(i=>i.sev==='err');
t('analyze detecta aula doble, docente doble y clases combinadas',()=>{
  const a=C.analyze().issues,c=k=>a.filter(i=>i.kind===k).length;
  assert.strictEqual(c('espacio'),1);assert.strictEqual(c('docente'),1);assert.strictEqual(c('combinada'),1);
  assert.strictEqual(c('sinhorario'),1);assert.strictEqual(c('sinprof'),1);assert.strictEqual(c('sinaula'),2);
});
t('suggest resuelve cada choque sin crear otros',()=>{
  for(let i=0;i<5&&errs().length;i++){
    const e=errs()[0],c=e.ids.map(id=>C.getDB().offers.find(o=>o.id===id)).map(o=>({o,s:C.suggest(o)})).sort((a,b)=>b.s.length-a.s.length)[0];
    assert.ok(c.s.length>0,'sin alternativas');Object.assign(c.o,{room:c.s[0].room,days:c.s[0].days,s:c.s[0].s,e:c.s[0].e});
  }
  assert.strictEqual(errs().length,0);
});
t('planRooms asigna aula libre a clases presenciales con horario',()=>{
  const p=C.planRooms();assert.strictEqual(p.length,1);assert.ok(p[0].room);
});
t('disponibilidad declarada genera error fuera de turno',()=>{
  const DB=C.getDB();DB.profs['Sofía Arias']={avail:{1:[0]}};
  assert.ok(C.analyze().issues.some(i=>i.kind==='disp'));
});
console.log(n+' pruebas OK');
