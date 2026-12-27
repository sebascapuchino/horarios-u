/* Renderiza todas las vistas y modales (administración y portal del docente) con un DOM simulado. */
const {load,read}=require('./helpers');
const {run,raw}=load(['js/core.js','js/model.js','js/store.js','js/ui.js','js/portal.js','js/espacios.js','js/proceso.js','js/pdf.js','js/asignar.js'],{});
(async()=>{
  await new Promise(r=>setTimeout(r,20));
  await raw("loadSample()");
  let n=0;const v=c=>{run(c);n++};
  for(const k of ['panel','materias','docentes','espacios','horario','conflictos','sim','datos','periodos','disponibilidad','oferta'])v(`view='${k}';render()`);
  for(const vi of ['day','room','prof','week'])v(`F.vista='${vi}';view='horario';render()`);
  v("openSubject('0101');openOffer(DB.offers[0].id);openDocente(DB.docentes[0].id);openRoom('201');openAuto();addRoom();addProf();recordatorio()");
  v("DB.rooms.push({code:'Ext X',name:'Ext X',kind:'ext',multi:false});addSalon('Ext X','Salón 1');openRoom('Ext X');openRoom('Ext X › Salón 1');openSubject('0101');view='espacios';render()");
  v("localStorage.getItem=()=>'grid';view='disponibilidad';render()");
  const h=run("V.disponibilidad()");if(!h.includes('dcard')||!h.includes('@'))throw new Error('La cuadrícula de disponibilidad no se renderizó');
  const g=run("grid([{label:'Lun',items:[]},{label:'Mar',items:[]}])");if((g.match(/minmax/g)||[]).length<2)throw new Error('Las columnas del calendario no ocupan todo el ancho');
  v("localStorage.getItem=()=>null");
  v("verComo(DB.docentes[0].id)");
  for(const k of ['mi_perfil','mi_horario','mi_disp','mi_estud'])v(`view='${k}';render()`);
  v("clickBloque(LS.docenteId,'M1');confirmarMi(LS.docenteId)");
  v("verComo('')");
  console.log(n+' vistas y modales renderizados sin errores');
})().catch(e=>{console.error(e);process.exit(1)});
