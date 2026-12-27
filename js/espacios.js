/* HorariosU · espacios con salones, modalidad por materia y correcciones de diseño. Se carga después de portal.js. */
function relabel(root){if(!root||!document.createTreeWalker)return;const w=document.createTreeWalker(root,4);let n;
 while((n=w.nextNode())){if(n.parentNode&&/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName))continue;
  const t=n.nodeValue.replace(/Semipresencial/g,'Híbrida').replace(/semipresencial/g,'híbrida');if(t!==n.nodeValue)n.nodeValue=t}}
const _modal1=modal;modal=function(h,s){_modal1(h,s);relabel(document.querySelector('.modal'))};
const _render1=render;render=function(){_render1();relabel(document.querySelector('#app'))};

const usoDe=c=>DB.offers.filter(o=>o.room===c&&o.s!=null).reduce((a,o)=>a+(o.e-o.s)*o.days.length,0);
const modChip=m=>`<span class="chip ${m==='En línea'?'info':m==='Semipresencial'?'warn':''}">${esc(modLabel(m))}</span>`;
V.espacios=()=>{const top=DB.rooms.filter(r=>!r.parent),groups={};top.forEach(r=>(groups[KINDS[r.kind]]=groups[KINDS[r.kind]]||[]).push(r));
 const cap=5*(DAY_END-DAY_START),plan=planRooms().filter(x=>x.room).length,nr=DB.offers.filter(o=>o.mod!=='En línea'&&!o.room).length,mc=m=>DB.offers.filter(o=>o.mod===m).length;
 return head('Espacios','Aulas, sedes y lugares específicos. Abre uno para ver su ocupación, sus salones y sus secciones.',`<button class="btn g" onclick="openAuto()" ${plan?'':'disabled'}>Asignar aulas automáticamente (${plan}/${nr})</button><button class="btn" onclick="addRoom()">+ Agregar espacio</button>`)+
 `<p><span class="chip">Presenciales: ${mc('Presencial')}</span><span class="chip warn">Híbridas: ${mc('Semipresencial')}</span><span class="chip info">En línea: ${mc('En línea')} (sin espacio físico)</span></p>
 ${Object.keys(groups).map(k=>`<div class="grp"><h2>${esc(k)}</h2><i></i><span>${groups[k].length}</span></div><div class="cards">${groups[k].map(r=>{const ch=hijosDe(r.code),all=[r,...ch],u=all.reduce((a,x)=>a+usoDe(x.code),0),pc=Math.min(100,Math.round(u/(cap*all.length)*100)),n=DB.offers.filter(o=>all.some(x=>x.code===o.room)).length;
  return `<div class="card click" onclick="openRoom('${qs(r.code)}')"><div class="t">${esc(roomShort(r.code))}</div><div class="m">${esc(r.name)}</div><div class="row2" style="margin-top:10px"><span class="v"><i style="width:${pc}%"></i></span><span class="x">${pc}%</span></div><div>${n?`<span class="chip">${n} secciones</span>`:'<span class="chip">libre</span>'}${ch.length?`<span class="chip info">${ch.length} salones</span>`:(r.kind==='ext'?'<span class="chip warn">sin salones definidos</span>':'')}${r.multi?'<span class="chip info">varios espacios</span>':''}${all.some(x=>DB.offers.some(o=>o.room===x.code&&sevOf(AN.by,o.id)==='err'))?'<span class="chip bad">choque</span>':''}</div></div>`}).join('')}</div>`).join('')}`};

const _openRoom1=openRoom;
openRoom=function(code){_openRoom1(code);const r=roomObj(code),m=document.querySelector('.modal');if(!r||!m||!m.insertAdjacentHTML)return;
 const ch=hijosDe(code),all=[r,...ch],secs=DB.offers.filter(o=>all.some(x=>x.code===o.room)),cap=5*(DAY_END-DAY_START);
 const salones=r.parent||r.kind==='aula'?'':`<h3 style="margin-top:18px">Salones de este lugar</h3>${ch.length?`<table>${ch.map(h=>`<tr class="click" onclick="openRoom('${qs(h.code)}')"><td>${esc(h.code)}</td><td>${DB.offers.filter(o=>o.room===h.code).length} secciones</td><td>${Math.round(usoDe(h.code)/cap*100)}%</td></tr>`).join('')}</table>`:'<p class="sub">Aún no hay salones. Agrégalos para asignar cada sección a un salón específico y detectar choques reales.</p>'}
 <div class="fl"><div><label>Nuevo salón</label><input id="sl_n" placeholder="Ej: Salón 2"></div></div><button class="btn s" onclick="saveSalon('${qs(code)}')">Agregar salón</button>`;
 m.insertAdjacentHTML('beforeend',`${r.parent?`<p class="sub">Salón dentro de <span class="link" onclick="openRoom('${qs(r.parent)}')">${esc(r.parent)}</span></p>`:''}${salones}
 <h3 style="margin-top:18px">Secciones en este espacio (${secs.length})</h3>${secs.length?`<table>${secs.map(o=>`<tr class="click" onclick="openOffer('${o.id}')"><td>${esc(o.name)} (${esc(o.sec)})</td><td>${esc(o.prof)}</td><td>${esc(slotTxt(o))}</td><td>${modChip(o.mod)}</td><td>${o.room!==code?esc(o.room):''}</td></tr>`).join('')}</table>`:'<p class="sub">Ninguna sección usa este espacio todavía.</p>'}`);relabel(m)};
function saveSalon(parent){const c=addSalon(parent,$('#sl_n').value);if(!c)return toast('Escribe un nombre que no esté repetido');save();render();openRoom(parent)}
const _delRoom1=delRoom;delRoom=function(c){if(hijosDe(c).length)return toast('Elimina primero sus salones');_delRoom1(c)};

const _openSubject1=openSubject;
openSubject=function(code){_openSubject1(code);const m=document.querySelector('.modal');if(!m||!m.insertAdjacentHTML)return;
 const cur=[...new Set(DB.offers.filter(o=>o.code===code).map(o=>o.mod))];
 m.insertAdjacentHTML('beforeend',`<h3 style="margin-top:18px">Modalidad de la materia</h3><p class="sub" style="margin-top:0">Se aplica a todas sus secciones; cada sección se puede cambiar por separado.</p><div class="seg" style="margin-left:0">${MODS.map(([v,l])=>`<button class="${cur.length===1&&cur[0]===v?'on':''}" onclick="aplicarModalidad('${qs(code)}','${v}')">${l}</button>`).join('')}</div>${cur.length>1?'<p class="sub">Hoy tiene secciones con modalidades distintas.</p>':''}`);relabel(m)};
function aplicarModalidad(code,v){setModMateria(code,v);save();render();openSubject(code)}
render();
