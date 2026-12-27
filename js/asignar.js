/* HorariosU · asignación de espacio en conjunto y corrección del foco en los buscadores. Se carga al final. */

/* Los buscadores recreaban la pantalla en cada letra y perdían el foco: se restaura el campo y el cursor tras cada dibujo. */
const _render3=render;
render=function(){const app=document.querySelector('#app'),a=document.activeElement;let idx=-1,ss=0,se=0;
 if(a&&a.tagName==='INPUT'&&app&&app.contains&&app.contains(a)){idx=[...app.querySelectorAll('input')].indexOf(a);try{ss=a.selectionStart;se=a.selectionEnd}catch(e){}}
 _render3();
 if(idx>=0){const n=[...app.querySelectorAll('input')][idx];if(n){n.focus();try{n.setSelectionRange(ss,se)}catch(e){}}}};

/* Resuelve lo que se escribe (número, letras o combinación) a un espacio: usa el existente o crea el salón */
const raizLugar=c=>{const r=roomObj(c);return r&&r.parent?r.parent:c};
function resolverEspacio(texto,lugar){const v=String(texto||'').trim();if(!v)return null;const raiz=raizLugar(lugar),n=norm(v);
 const ex=DB.rooms.find(r=>norm(r.code)===n)||DB.rooms.find(r=>r.parent===raiz&&norm(r.code)===norm(raiz+' › '+v))||DB.rooms.find(r=>r.parent===raiz&&norm(r.code.split(' › ').pop())===n);
 if(ex)return ex.code;const p=roomObj(raiz);
 if(p&&p.kind!=='aula')return addSalon(raiz,v);
 DB.rooms.push({code:v,name:v,kind:'aula',multi:false,capacidad:CAP_DEF});return v}
function asignarEn(lugar,ids,texto,quitar){const set=new Set(ids);let code=null;
 if(!quitar){code=resolverEspacio(texto,lugar);if(!code)return null}
 DB.offers.forEach(o=>{if(set.has(o.id))o.room=quitar?null:code});
 const a=analyze();return {code,n:set.size,choques:ids.filter(id=>(a.by[id]||[]).some(i=>i.sev==='err')).length}}

/* Ventana de dos paneles: a la izquierda las secciones, a la derecha las elegidas y el espacio a asignar */
let ASG={lugar:null,sel:new Set(),todo:false};
function candidatasAsg(){const raiz=raizLugar(ASG.lugar),ids=new Set([raiz,...hijosDe(raiz).map(x=>x.code)]);
 return DB.offers.filter(o=>ids.has(o.room)||(ASG.todo&&o.mod!=='En línea')).sort(cmpNom0)}
const cmpNom0=(a,b)=>esAZ(a.name,b.name)||esAZ(a.sec,b.sec);
const filaAsg=o=>`<label class="arow" data-q="${esc(norm(o.name+' '+o.code+' '+o.sec+' '+o.prof))}"><input type="checkbox" ${ASG.sel.has(o.id)?'checked':''} onchange="selAsg('${o.id}',this.checked)"><span><b>${esc(o.name)}</b> (${esc(o.sec)}) · ${esc(o.prof)}<br><small>${esc(slotTxt(o))} · ${o.room?esc(roomShort(o.room)):'Sin espacio'}</small></span></label>`;
function abrirAsignar(lugar){ASG={lugar:raizLugar(lugar),sel:new Set(),todo:false};pintarAsignar()}
function pintarAsignar(){const L=candidatasAsg(),raiz=ASG.lugar,r=roomObj(raiz)||{name:raiz};
 const opciones=[...hijosDe(raiz).map(h=>h.code.split(' › ').pop()),...(r.kind==='aula'?[]:[])].sort(esAZ);
 modal(`<div class="mh"><div><h2>Asignar espacio en conjunto</h2><div class="sub">${esc(raiz)} · ${esc(r.name)}</div></div><button class="x" onclick="closeModal()">×</button></div>
 <div class="asg"><div><div class="bar" style="margin:0 0 8px"><div style="flex:1"><label>Buscar</label><input oninput="filtrarAsg(this.value)" placeholder="Materia, código, sección o docente" style="width:100%"></div></div>
 <p style="margin:0 0 8px"><label style="display:inline-flex;gap:6px;align-items:center;font-size:12.5px;color:var(--tx)"><input type="checkbox" ${ASG.todo?'checked':''} onchange="toggleTodoAsg(this.checked)">Incluir secciones de otros espacios y sin espacio</label> <button class="btn s g" onclick="selVisiblesAsg()">Elegir las visibles</button></p>
 <div class="asg-list" id="asg_l">${L.map(filaAsg).join('')||'<p class="sub" style="padding:10px">No hay secciones en este espacio todavía. Activa la casilla de arriba para elegir otras.</p>'}</div></div>
 <div><h3 style="margin-top:0">Elegidas (<span id="asg_c">0</span>)</h3><div class="asg-list" id="asg_s" style="max-height:24vh"></div>
 <div class="fl" style="margin-top:12px"><div><label>Espacio o salón (número, letras o combinación)</label><input id="asg_n" list="asg_dl" placeholder="Ej: 201, Sala B, 3-A"><datalist id="asg_dl">${[...opciones,...DB.rooms.filter(x=>!x.parent).map(x=>x.code)].map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div></div>
 <p class="sub" style="margin:6px 0">Si ya existe, se usa; si no, se crea como salón de «${esc(raiz)}». Se asigna a todas las elegidas; luego puedes cambiar una sola desde su ficha.</p>
 <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="asg_b" onclick="aplicarAsg(false)">Asignar</button><button class="btn g" onclick="aplicarAsg(true)">Quitar espacio</button></p></div></div>`);pintarSelAsg()}
function pintarSelAsg(){const L=DB.offers.filter(o=>ASG.sel.has(o.id)).sort(cmpNom0),c=$('#asg_c'),s=$('#asg_s'),b=$('#asg_b');
 if(c)c.textContent=L.length;if(b)b.textContent=L.length?'Asignar a '+L.length+(L.length===1?' sección':' secciones'):'Asignar';
 if(s)s.innerHTML=L.map(o=>`<div class="asel"><span>${esc(o.name)} (${esc(o.sec)})</span><span class="link" onclick="selAsg('${o.id}',false);reMarcarAsg()">quitar</span></div>`).join('')||'<p class="sub" style="padding:10px">Marca secciones a la izquierda.</p>'}
function reMarcarAsg(){[...(document.querySelectorAll?document.querySelectorAll('#asg_l input'):[])].forEach(i=>{const m=/'([^']+)'/.exec(i.getAttribute('onchange')||'');if(m)i.checked=ASG.sel.has(m[1])})}
function selAsg(id,on){if(on)ASG.sel.add(id);else ASG.sel.delete(id);pintarSelAsg()}
function toggleTodoAsg(v){ASG.todo=!!v;pintarAsignar()}
function filtrarAsg(q){const n=norm(q);[...(document.querySelectorAll?document.querySelectorAll('#asg_l .arow'):[])].forEach(r=>{r.style.display=!n||(r.getAttribute('data-q')||'').includes(n)?'':'none'})}
function selVisiblesAsg(){[...(document.querySelectorAll?document.querySelectorAll('#asg_l .arow'):[])].forEach(r=>{if(r.style.display!=='none'){const i=r.querySelector('input'),m=/'([^']+)'/.exec(i.getAttribute('onchange')||'');if(m){i.checked=true;ASG.sel.add(m[1])}}});pintarSelAsg()}
function aplicarAsg(quitar){const ids=[...ASG.sel];if(!ids.length)return toast('Elige al menos una sección');
 const t=quitar?'':($('#asg_n').value||'').trim();if(!quitar&&!t)return toast('Escribe el espacio o salón');
 const r=asignarEn(ASG.lugar,ids,t,quitar);if(!r)return toast('No se pudo crear ese espacio');
 save();closeModal();render();toast(quitar?'Espacio quitado a '+r.n+' secciones':'Asignadas '+r.n+' secciones a «'+r.code+'»'+(r.choques?' · '+r.choques+' con choque':''));openRoom(ASG.lugar)}

/* Botón dentro de la ficha de cada espacio */
const _openRoom3=openRoom;
openRoom=function(c){_openRoom3(c);const m=document.querySelector('.modal');if(!m||!m.querySelectorAll||!roomObj(c))return;
 const h=[...m.querySelectorAll('h3')].find(x=>(x.textContent||'').startsWith('Secciones en este espacio'));
 if(h&&h.insertAdjacentHTML)h.insertAdjacentHTML('afterend',`<p><button class="btn s" onclick="abrirAsignar('${qs(c)}')">Asignar espacio en conjunto…</button></p>`)};
render();
