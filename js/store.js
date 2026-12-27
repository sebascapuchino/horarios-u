/* Almacenamiento.
   Local: localStorage (un solo navegador). Nube: Firestore + Auth con enlace por correo (ver firestore.rules y README).
   Colecciones en la nube: oferta/actual, docentes/{id}, disp/{periodo__docente}, reclamos/{uid}, verificados/{uid}. */
const Store={mode:'local',user:null,role:'admin',docenteId:null,canWrite:true,warn:'',lista:[],reclamo:null,loading:false,_last:{},
 async init(onChange){const cfg=window.HORARIOSU_CONFIG&&window.HORARIOSU_CONFIG.firebase;if(!cfg)return this._local();this.loading=true;
  try{const b='https://www.gstatic.com/firebasejs/10.12.2/';
   const [A,Au,Fs]=await Promise.all([import(b+'firebase-app.js'),import(b+'firebase-auth.js'),import(b+'firebase-firestore.js')]);
   const app=A.initializeApp(cfg),auth=Au.getAuth(app),fs=Fs.getFirestore(app);
   this.mode='cloud';this.role=null;this.canWrite=false;this._A={Au,Fs,auth,fs};
   this.admins=(window.HORARIOSU_CONFIG.admins||[]).map(x=>String(x).toLowerCase());
   this.sendLink=async email=>{await Au.sendSignInLinkToEmail(auth,email,{url:location.origin+location.pathname,handleCodeInApp:true});localStorage.setItem('hu_email',email)};
   this.logout=()=>Au.signOut(auth);
   if(Au.isSignInWithEmailLink(auth,location.href)){const e=localStorage.getItem('hu_email')||prompt('Confirma tu correo para completar el ingreso');
    try{await Au.signInWithEmailLink(auth,e,location.href);history.replaceState(null,'',location.pathname)}catch(x){this.warn='El enlace de acceso no es válido o ya venció. Solicita uno nuevo.'}}
   return await new Promise(res=>{let first=true;Au.onAuthStateChanged(auth,async u=>{this.user=u;const db=await this._load(u);if(first){first=false;this.loading=false;res(db)}else if(onChange)onChange(db)})});
  }catch(e){console.warn(e);return this._local('No se pudo conectar con Firebase ('+e.message+'). Se usa el almacenamiento del navegador.')}},
 _local(w){this.loading=false;this.mode='local';this.role='admin';this.canWrite=true;this.warn=w||'';try{return JSON.parse(localStorage.getItem(KEY)||'null')||emptyDB()}catch(e){return emptyDB()}},
 async _load(u){const {Fs,fs}=this._A,db={...emptyDB(),docentes:[],disp:{},reclamos:[]};this._last={};this.role=null;this.docenteId=null;this.canWrite=false;this.reclamo=null;
  try{const o=await Fs.getDoc(Fs.doc(fs,'oferta','actual'));if(o.exists()){const j=JSON.parse(o.data().json);Object.assign(db,j);this.lista=j.lista||[]}}catch(e){}
  if(!u)return db;
  const all=async c=>(await Fs.getDocs(Fs.collection(fs,c))).docs.map(d=>({_id:d.id,...d.data()}));
  const toDisp=x=>{(db.disp[x.periodo]=db.disp[x.periodo]||{})[x.docenteId]={estado:x.estado,bloques:x.bloques||{},confirmadoEn:x.confirmadoEn||null}};
  if(this.admins.includes((u.email||'').toLowerCase())){this.role='admin';this.canWrite=true;
   db.docentes=(await all('docentes')).map(({_id,...d})=>d);db.reclamos=(await all('reclamos')).map(({_id,...r})=>r);(await all('disp')).forEach(toDisp);
   (await all('verificados')).forEach(v=>{const d=db.docentes.find(x=>x.id===v.docenteId);if(d){d.estado='verificado';d.uid=v._id}});return db}
  let v=await Fs.getDoc(Fs.doc(fs,'verificados',u.uid));
  if(!v.exists()){try{const q=await Fs.getDocs(Fs.query(Fs.collection(fs,'docentes'),Fs.where('correo','==',(u.email||'').toLowerCase())));
    if(!q.empty){await Fs.setDoc(Fs.doc(fs,'verificados',u.uid),{docenteId:q.docs[0].id});v=await Fs.getDoc(Fs.doc(fs,'verificados',u.uid))}}catch(e){}}
  if(v.exists()){this.role='docente';this.canWrite=true;this.docenteId=v.data().docenteId;
   const d=await Fs.getDoc(Fs.doc(fs,'docentes',this.docenteId));if(d.exists())db.docentes=[d.data()];
   const x=await Fs.getDoc(Fs.doc(fs,'disp',db.periodoActivo+'__'+this.docenteId));if(x.exists())toDisp(x.data())}
  else{this.role='sin_vinculo';const r=await Fs.getDoc(Fs.doc(fs,'reclamos',u.uid));this.reclamo=r.exists()?r.data():null}
  return db},
 async claim(docenteId){const {Fs,fs}=this._A,u=this.user,r={id:u.uid,docenteId,correo:(u.email||'').toLowerCase(),estado:'pendiente',fecha:new Date().toISOString()};
  await Fs.setDoc(Fs.doc(fs,'reclamos',u.uid),r);this.reclamo=r},
 save(db){if(this.mode==='local'){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('No se pudo guardar: almacenamiento lleno.')}return}
  if(!this.canWrite){toast('Solo lectura: inicia sesión para guardar cambios');return}
  clearTimeout(this._t);this._t=setTimeout(()=>this._flush(db),400)},
 async _flush(db){const {Fs,fs}=this._A,w=[],P=db.periodoActivo;
  const add=(c,id,data)=>{const s=JSON.stringify(data),k=c+'/'+id;if(this._last[k]!==s){this._last[k]=s;w.push([c,id,JSON.parse(s)])}};
  if(this.role==='admin'){add('oferta','actual',{publicada:esPublica(),dispAbierta:dispAbierta(),json:JSON.stringify(ofertaPublica(db))});
   (db.docentes||[]).forEach(d=>add('docentes',d.id,d));
   Object.entries(db.disp||{}).forEach(([p,m])=>Object.entries(m).forEach(([id,x])=>add('disp',p+'__'+id,{periodo:p,docenteId:id,...x})));
   (db.reclamos||[]).forEach(r=>{add('reclamos',r.id,r);if(r.estado==='aprobado')add('verificados',r.id,{docenteId:r.docenteId})})}
  else if(this.role==='docente'){const x=db.disp[P]&&db.disp[P][this.docenteId];if(x)add('disp',P+'__'+this.docenteId,{periodo:P,docenteId:this.docenteId,...x})}
  try{await Promise.all(w.map(([c,id,data])=>Fs.setDoc(Fs.doc(fs,c,id),data)))}
  catch(e){w.forEach(([c,id])=>delete this._last[c+'/'+id]);alert('No se pudo guardar en la nube: '+e.message)}}};
const save=()=>Store.save(DB);
