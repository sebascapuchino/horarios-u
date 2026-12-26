/* Almacenamiento: navegador (localStorage) por defecto; Firebase (Firestore + Auth) si hay configuración. */
const Store={mode:'local',user:null,canWrite:true,warn:'',
 async init(onRemote){const cfg=window.HORARIOSU_CONFIG&&window.HORARIOSU_CONFIG.firebase;
  if(!cfg)return this._local();
  try{const b='https://www.gstatic.com/firebasejs/10.12.2/';
   const [A,Au,Fs]=await Promise.all([import(b+'firebase-app.js'),import(b+'firebase-auth.js'),import(b+'firebase-firestore.js')]);
   const app=A.initializeApp(cfg),auth=Au.getAuth(app),ref=Fs.doc(Fs.getFirestore(app),'horariosU','main');
   this.mode='cloud';this.canWrite=false;
   this.login=(e,p)=>Au.signInWithEmailAndPassword(auth,e,p);this.logout=()=>Au.signOut(auth);
   this._set=data=>Fs.setDoc(ref,{json:JSON.stringify(data),updatedAt:Date.now()});
   Au.onAuthStateChanged(auth,u=>{this.user=u;this.canWrite=!!u;if(onRemote)onRemote(null)});
   const snap=await Fs.getDoc(ref);
   Fs.onSnapshot(ref,s=>{if(s.exists()&&!s.metadata.hasPendingWrites&&onRemote)onRemote(JSON.parse(s.data().json))});
   return snap.exists()?JSON.parse(snap.data().json):emptyDB();
  }catch(e){console.warn(e);return this._local('No se pudo conectar con Firebase ('+e.message+'). Se usa el almacenamiento del navegador.')}},
 _local(w){this.mode='local';this.canWrite=true;this.warn=w||'';try{return JSON.parse(localStorage.getItem(KEY)||'null')||emptyDB()}catch(e){return emptyDB()}},
 save(db){if(this.mode==='local'){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('No se pudo guardar: almacenamiento lleno.')}return}
  if(!this.canWrite){toast('Solo lectura: inicia sesión para guardar cambios');return}
  clearTimeout(this._t);this._t=setTimeout(()=>this._set(db).catch(e=>alert('No se pudo guardar en la nube: '+e.message)),400)}};
const save=()=>Store.save(DB);
