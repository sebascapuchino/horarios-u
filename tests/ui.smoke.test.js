/* Renderiza todas las vistas y modales con un DOM simulado para detectar errores de ejecución. */
const vm=require('vm'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const els={};const mk=s=>els[s]=els[s]||{innerHTML:'',value:'',checked:false,style:{},scrollTop:0,textContent:'',remove(){},focus(){}};
const doc={documentElement:{dataset:{}},querySelector:s=>s==='#mb'?null:mk(s),querySelectorAll:()=>[],createElement:()=>({style:{},set innerHTML(v){}}),body:{appendChild(){}},addEventListener(){}};
const ctx=vm.createContext({document:doc,window:{},localStorage:{getItem:()=>null,setItem(){}},fetch:async()=>({text:async()=>read('data/ejemplo.md')}),console,setTimeout,clearTimeout,confirm:()=>true,alert:console.log,print(){},Blob:class{},URL:{createObjectURL:()=>''}});
vm.runInContext(['js/core.js','js/store.js','js/ui.js'].map(read).join('\n;'),ctx);
const run=c=>vm.runInContext(c,ctx);
(async()=>{
  await new Promise(r=>setTimeout(r,20));
  run("view='panel';render()");
  await run("loadSample()");
  let n=0;
  for(const v of ['panel','materias','docentes','espacios','horario','conflictos','sim','datos']){run(`view='${v}';render()`);n++}
  for(const vi of ['day','room','prof','week']){run(`F.vista='${vi}';view='horario';render()`);n++}
  run("openSubject('0101');openOffer(DB.offers[0].id);openProf('Laura Méndez');openRoom('201');openAuto();addRoom();addProf();showSug&&0");n+=6;
  console.log(n+' vistas y modales renderizados sin errores');
})().catch(e=>{console.error(e);process.exit(1)});
