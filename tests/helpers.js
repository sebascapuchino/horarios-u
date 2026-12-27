const vm=require('vm'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
/* Carga los scripts del navegador en un contexto aislado (comparten el mismo ámbito global, como en la página). */
function load(files,extra={}){
  const els={};const mk=s=>els[s]=els[s]||{innerHTML:'',value:'',checked:false,style:{},scrollTop:0,textContent:'',remove(){},focus(){},select(){}};
  const doc={documentElement:{dataset:{}},querySelector:s=>s==='#mb'?null:mk(s),querySelectorAll:()=>[],createElement:()=>({style:{},set innerHTML(v){}}),body:{appendChild(){}},addEventListener(){}};
  const ctx=vm.createContext({document:doc,window:{},localStorage:{getItem:()=>null,setItem(){}},fetch:async()=>({text:async()=>read('data/ejemplo.md')}),console,setTimeout,clearTimeout,confirm:()=>true,alert:console.log,print(){},Blob:class{},URL:{createObjectURL:()=>''},save(){},...extra});
  vm.runInContext(files.map(read).join('\n;'),ctx);
  const clone=v=>v&&typeof v==='object'?JSON.parse(JSON.stringify(v)):v;
  return {run:c=>clone(vm.runInContext(c,ctx)),raw:c=>vm.runInContext(c,ctx),ctx};
}
module.exports={load,read};
