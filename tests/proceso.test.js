const assert=require('assert');
const {load,read}=require('./helpers');
const FILES=['js/core.js','js/model.js','js/store.js','js/ui.js','js/portal.js','js/espacios.js','js/proceso.js','js/pdf.js','js/asignar.js'];
const {run,raw}=load(FILES,{setInterval:()=>1,clearInterval(){}});
(async()=>{
  await new Promise(r=>setTimeout(r,20));await raw("loadSample()");
  let n=0;const t=(name,fn)=>{fn();n++;console.log('  ok  '+name)};

  t('ordenar deja docentes y espacios en orden alfabético',()=>{
    run("DB.docentes.reverse();DB.rooms.reverse();ordenar()");
    const d=run("DB.docentes.map(x=>x.nombre)"),s=[...d].sort((a,b)=>a.localeCompare(b,'es'));assert.deepStrictEqual(d,s);
    const r=run("DB.rooms.map(x=>x.code)"),rs=[...r].sort((a,b)=>a.localeCompare(b,'es',{numeric:true,sensitivity:'base'}));assert.deepStrictEqual(r,rs);
  });
  t('eventos del período: duración en días y semanas, ordenados por fecha',()=>{
    run("addEvento('Vacaciones');addEvento('Clases')");
    run("periodoActivo().eventos[0].inicio='2027-03-01';periodoActivo().eventos[0].fin='2027-03-14';periodoActivo().eventos[1].inicio='2027-01-10'");
    assert.strictEqual(run("durEv(periodoActivo().eventos[0])"),'14 días · 2 sem.');
    assert.strictEqual(run("evsOrd(periodoActivo())[0].tipo"),'Clases');
    assert.strictEqual(run("durEv({inicio:'2027-03-01',fin:'2027-03-01'})"),'1 día');
  });
  t('versiones: se guardan al cambiar de fase y se pueden restaurar',()=>{
    const antes=run("DB.offers.length");
    run("setPeriodo('fase','generacion')");assert.strictEqual(run("DB.versiones.length"),1);
    run("snapshot('Propuesta A');DB.offers=DB.offers.slice(0,1)");
    const id=run("DB.versiones[0].id");run("restaurarVersion('"+id+"')");
    assert.strictEqual(run("DB.offers.length"),antes);
    run("setAutoVersion(false)");const k=run("DB.versiones.length");run("setPeriodo('fase','revision')");assert.strictEqual(run("DB.versiones.length"),k);
  });
  t('el PDF de la oferta es válido, conserva los acentos y trae índice con enlaces y marcadores',()=>{
    for(const clave of ['todo-dept','todo-alfa','d:Diseño']){
      const s=Buffer.from(raw("pdfOferta('"+clave+"')")).toString('latin1');
      assert.ok(s.startsWith('%PDF-1.4')&&s.trim().endsWith('%%EOF'));
      assert.ok(s.split('endobj').length-1>=6);
      const x=parseInt(s.slice(s.lastIndexOf('startxref')+10),10);assert.strictEqual(s.slice(x,x+4),'xref');
    }
    const c=Buffer.from(raw("pdfOferta('todo-dept')")).toString('latin1'),k=run("deptList().filter(d=>DB.offers.some(o=>o.dept===d)).length");
    assert.ok(k>=2);
    assert.strictEqual(c.split('/Subtype /Link').length-1,k+(c.split('/Type /Page ').length-1-1));
    assert.ok(c.includes('/Type /Outlines')&&c.includes('/PageMode /UseOutlines'));
    assert.strictEqual(Buffer.from(raw("pdfOferta('todo-alfa')")).toString('latin1').includes('/Subtype /Link'),false);
  });
  t('la tabla de anchos de Helvetica tiene los 95 caracteres imprimibles',()=>{assert.strictEqual(run("HW.length"),95)});
  t('descarga con cuenta regresiva: la segunda vez se bloquea durante un minuto',()=>{
    raw("globalThis.__n=0;dl=function(){globalThis.__n++}");
    assert.strictEqual(raw("descargarOferta('todo-alfa')"),true);assert.strictEqual(raw("descargarOferta('todo-alfa')"),false);
    assert.strictEqual(raw("__n"),1);
    assert.ok(run("cdRest('todo-alfa')")>50);assert.strictEqual(run("cdRest('todo-dept')"),0);
    run("CD['todo-alfa']=Date.now()-1");assert.strictEqual(raw("descargarOferta('todo-alfa')"),true);
  });
  t('asignar espacio en conjunto: crea el salón escrito, lo reutiliza y permite quitarlo',()=>{
    run("DB.rooms.push({code:'Esc Y',name:'Esc Y',kind:'ext',multi:false})");
    const ids=run("DB.offers.slice(0,3).map(o=>o.id)");
    const r1=run("asignarEn('Esc Y',"+JSON.stringify(ids)+",'3-A',false)");
    assert.strictEqual(r1.code,'Esc Y › 3-A');assert.strictEqual(r1.n,3);
    assert.strictEqual(run("DB.offers.slice(0,3).every(o=>o.room==='Esc Y › 3-A')"),true);
    assert.strictEqual(run("asignarEn('Esc Y › 3-A',"+JSON.stringify(ids.slice(0,1))+",'3-a',false).code"),'Esc Y › 3-A');
    assert.strictEqual(run("DB.rooms.filter(r=>r.parent==='Esc Y').length"),1);
    const ex=run("DB.rooms.find(r=>r.kind==='aula').code");
    assert.strictEqual(run("asignarEn('Esc Y',"+JSON.stringify(ids.slice(0,1))+","+JSON.stringify(ex)+",false).code"),ex);
    run("asignarEn('Esc Y',"+JSON.stringify(ids)+",'',true)");
    assert.strictEqual(run("DB.offers.slice(0,3).every(o=>!o.room)"),true);
    assert.strictEqual(run("asignarEn('Esc Y',[],'   ',false)"),null);
  });
  t('la ventana de asignación se dibuja con y sin secciones de otros espacios',()=>{
    run("abrirAsignar('Esc Y');toggleTodoAsg(true);selAsg(DB.offers[0].id,true);selVisiblesAsg();aplicarAsg(true)");
  });
  t('las vistas nuevas se renderizan',()=>{
    run("view='oferta';render()");run("view='periodos';render()");run("view='disponibilidad';render()");
    assert.ok(run("V.oferta()").includes('data-cd'));
  });
  console.log(n+' pruebas OK');
})().catch(e=>{console.error(e);process.exit(1)});
