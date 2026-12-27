/* HorariosU · oferta académica en PDF (generador propio, sin librerías) y descargas con cuenta regresiva. Se carga después de proceso.js. */
const PW=842,PH=595,PM=36,NL=String.fromCharCode(10),BS=String.fromCharCode(92);
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const CP1252={'–':150,'—':151,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'›':155,'‹':139,'€':128};
const pdfEnc=s=>{let o='';for(const ch of String(s==null?'':s)){const c=ch.charCodeAt(0);o+=c>=32&&c<256?ch:(CP1252[ch]?String.fromCharCode(CP1252[ch]):(c===9?' ':(c<32?'':'?')))}return o};
const pdfEsc=s=>s.split(BS).join(BS+BS).split('(').join(BS+'(').split(')').join(BS+')');
const ancho=(s,sz,neg)=>{let w=0;for(const ch of s){const b=ch.normalize('NFD')[0],c=b.charCodeAt(0);w+=(c>=32&&c<=126?HW[c-32]:600)}return w*sz/1000*(neg?1.07:1)};
function envolver(s,w,sz){const out=[];let linea='';const pal=pdfEnc(s).split(' ');
 for(let p of pal){while(ancho(p,sz)>w){let k=p.length;while(k>1&&ancho(p.slice(0,k),sz)>w)k--;if(linea){out.push(linea);linea=''}out.push(p.slice(0,k));p=p.slice(k)}
  const t=linea?linea+' '+p:p;if(ancho(t,sz)<=w)linea=t;else{if(linea)out.push(linea);linea=p}}
 if(linea||!out.length)out.push(linea);return out}
const COLS=[['Cód.',44],['Asignatura',200],['UC',24],['Sec.',28],['Docente',140],['Horario',150],['Espacio',110],['Modalidad',74]];
/* docs: [{titulo, sub, etiqueta, n, grupos:[{t, filas:[[col...]]}]}]; indice: {titulo, sub} agrega una primera hoja con enlaces y marcadores -> Uint8Array */
function crearPDF(docs,pie,indice){const paginas=[],S=8.5,LH=10.5,LIM=PH-PM-16;let pg,y,doc;
 const T=(x,yb,s,neg,sz,g)=>pg.ops.push(`BT ${g==null?'0':g} g /F${neg?2:1} ${sz} Tf ${x.toFixed(1)} ${(PH-yb).toFixed(1)} Td (${pdfEsc(pdfEnc(s))}) Tj ET`);
 const AZ=(x,yb,s,neg,sz)=>pg.ops.push(`BT 0.1 0.3 0.7 rg /F${neg?2:1} ${sz} Tf ${x.toFixed(1)} ${(PH-yb).toFixed(1)} Td (${pdfEsc(pdfEnc(s))}) Tj ET`);
 const L=(x1,y1,x2,g,w)=>pg.ops.push(`${g} G ${w} w ${x1} ${(PH-y1).toFixed(1)} m ${x2} ${(PH-y1).toFixed(1)} l S`);
 const R=(x,yt,w,h,g)=>pg.ops.push(`${g} g ${x} ${(PH-yt-h).toFixed(1)} ${w} ${h} re f`);
 const enlace=(x1,yt,x2,yb,dest)=>pg.links.push({r:[x1,PH-yb,x2,PH-yt],dest});
 const cab=()=>{R(PM,y,PW-2*PM,16,.9);let x=PM;COLS.forEach(([n,w])=>{T(x+3,y+11.5,n,1,8);x+=w});y+=16};
 let idx=null;if(indice){idx={ops:[],titulo:indice.titulo,links:[]};paginas.push(idx)}
 const nueva=()=>{pg={ops:[],titulo:doc.titulo,links:[]};paginas.push(pg);T(PM,PM+10,doc.titulo,1,13);T(PM,PM+24,doc.sub||'',0,8.5,.4);L(PM,PM+30,PW-PM,.75,.6);
  if(indice){const t='‹ Índice',w=ancho(pdfEnc(t),8.5);AZ(PW-PM-w,PM+10,t,0,8.5);enlace(PW-PM-w-4,PM,PW-PM+2,PM+14,0)}
  y=PM+38;cab()};
 for(const d of docs){doc=d;nueva();d.pagina=paginas.length-1;
  for(const g of d.grupos){if(g.t){if(y+LH+30>LIM)nueva();R(PM,y+4,PW-2*PM,15,.96);T(PM+3,y+15,g.t,1,9);y+=22}
   for(const fila of g.filas){const cel=fila.map((c,i)=>envolver(c,COLS[i][1]-6,S)),n=Math.max(...cel.map(c=>c.length)),h=n*LH+5;
    if(y+h>LIM){nueva();if(g.t){R(PM,y+4,PW-2*PM,15,.96);T(PM+3,y+15,g.t+' (cont.)',1,9);y+=22}}
    let x=PM;cel.forEach((ls,i)=>{ls.forEach((t,k)=>T(x+3,y+LH-1.5+k*LH,t,0,S));x+=COLS[i][1]});y+=h;L(PM,y,PW-PM,.85,.4)}
   y+=6}}
 if(idx){pg=idx;T(PM,PM+10,indice.titulo,1,15);T(PM,PM+26,indice.sub||'',0,9,.4);L(PM,PM+34,PW-PM,.75,.6);
  const fh=Math.min(28,(LIM-PM-80)/Math.max(1,docs.length));let yy=PM+62;
  T(PM+6,yy-16,'Departamento',1,8,.4);T(PW-PM-190,yy-16,'Secciones',1,8,.4);T(PW-PM-70,yy-16,'Página',1,8,.4);
  docs.forEach(d=>{AZ(PM+6,yy,d.etiqueta,1,11.5);T(PW-PM-190,yy,String(d.n),0,10,.3);AZ(PW-PM-70,yy,String(d.pagina+1),1,10.5);L(PM,yy+8,PW-PM,.88,.4);enlace(PM,yy-14,PW-PM,yy+8,d.pagina);yy+=fh})}
 const N=paginas.length,fecha=new Date().toLocaleDateString('es-VE');
 paginas.forEach((p,i)=>{pg=p;T(PM,PH-20,(pie||'')+(pie?' · ':'')+'Página '+(i+1)+' de '+N,0,8,.4);const t='Generado el '+fecha;T(PW-PM-ancho(pdfEnc(t),8),PH-20,t,0,8,.4)});
 const nL=paginas.reduce((a,p)=>a+p.links.length,0),A0=5+2*N,O=A0+nL,marc=indice?docs:[];
 let out='%PDF-1.4'+NL;const offs=[],add=s=>{offs.push(out.length);out+=s};
 add('1 0 obj'+NL+'<< /Type /Catalog /Pages 2 0 R'+(indice?' /Outlines '+O+' 0 R /PageMode /UseOutlines':'')+' >>'+NL+'endobj'+NL);
 add('2 0 obj'+NL+'<< /Type /Pages /Kids ['+paginas.map((_,i)=>(5+2*i)+' 0 R').join(' ')+'] /Count '+N+' >>'+NL+'endobj'+NL);
 add('3 0 obj'+NL+'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'+NL+'endobj'+NL);
 add('4 0 obj'+NL+'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'+NL+'endobj'+NL);
 let a=A0;
 paginas.forEach((p,i)=>{const c=p.ops.join(NL),ids=p.links.map(()=>a++);p.ids=ids;
  add((5+2*i)+' 0 obj'+NL+'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+2*i)+' 0 R'+(ids.length?' /Annots ['+ids.map(k=>k+' 0 R').join(' ')+']':'')+' >>'+NL+'endobj'+NL);
  add((6+2*i)+' 0 obj'+NL+'<< /Length '+c.length+' >>'+NL+'stream'+NL+c+NL+'endstream'+NL+'endobj'+NL)});
 paginas.forEach(p=>p.links.forEach((l,j)=>add(p.ids[j]+' 0 obj'+NL+'<< /Type /Annot /Subtype /Link /Rect ['+l.r.map(v=>v.toFixed(1)).join(' ')+'] /Border [0 0 0] /Dest ['+(5+2*l.dest)+' 0 R /Fit] >>'+NL+'endobj'+NL)));
 if(indice){add(O+' 0 obj'+NL+'<< /Type /Outlines /First '+(O+1)+' 0 R /Last '+(O+marc.length)+' 0 R /Count '+marc.length+' >>'+NL+'endobj'+NL);
  marc.forEach((d,k)=>add((O+1+k)+' 0 obj'+NL+'<< /Title ('+pdfEsc(pdfEnc(d.etiqueta))+') /Parent '+O+' 0 R'+(k>0?' /Prev '+(O+k)+' 0 R':'')+(k<marc.length-1?' /Next '+(O+k+2)+' 0 R':'')+' /Dest ['+(5+2*d.pagina)+' 0 R /Fit] >>'+NL+'endobj'+NL))}
 const x=out.length,n=offs.length+1;
 out+='xref'+NL+'0 '+n+NL+'0000000000 65535 f '+NL+offs.map(o=>String(o).padStart(10,'0')+' 00000 n '+NL).join('')+'trailer'+NL+'<< /Size '+n+' /Root 1 0 R >>'+NL+'startxref'+NL+x+NL+'%%EOF'+NL;
 const b=new Uint8Array(out.length);for(let i=0;i<out.length;i++)b[i]=out.charCodeAt(i)&255;return b}

/* Contenido de la oferta: cada departamento empieza en una hoja nueva y, si no cabe, sigue en las siguientes */
const filaOferta=o=>[o.code,o.name+(o.tipo&&/elect/i.test(o.tipo)?' (electiva)':''),o.uc||'',o.sec,noProf(o.prof)?'Por asignar':o.prof,slotTxt(o),o.mod==='En línea'?'En línea':(o.room?roomShort(o.room):'Por asignar'),modLabel(o.mod)];
const cmpNom=(a,b)=>esAZ(a.name,b.name)||esAZ(a.sec,b.sec);
const filasOrd=L=>[...L].sort(cmpNom).map(filaOferta);
function docOferta(clave){const base='Escuela de Artes UCV · Oferta académica '+((periodoActivo()||{}).nombre||'');
 if(clave==='todo-alfa')return {docs:[{titulo:base,sub:'Todas las materias · orden alfabético',etiqueta:'Todas',n:DB.offers.length,grupos:[{t:'',filas:filasOrd(DB.offers)}]}],indice:null};
 const una=d=>{const L=DB.offers.filter(o=>o.dept===d);return {titulo:base,sub:d+' · orden alfabético',etiqueta:d,n:L.length,grupos:[{t:'',filas:filasOrd(L)}]}};
 if(clave==='todo-dept')return {docs:deptList().map(una).filter(x=>x.n>0),indice:{titulo:base,sub:'Índice por departamento · haz clic en un departamento para ir a su página'}};
 return {docs:[una(clave.slice(2))],indice:null}}
const nombreArchivo=clave=>'oferta_'+((periodoActivo()||{}).nombre||'periodo')+'_'+(clave==='todo-alfa'?'todas_alfabetico':clave==='todo-dept'?'por_departamento':slug(clave.slice(2)))+'.pdf';
const pdfOferta=clave=>{const {docs,indice}=docOferta(clave);return crearPDF(docs,'Oferta '+((periodoActivo()||{}).nombre||''),indice)};

/* Descargas con cuenta regresiva de un minuto */
const CD={},CD_MS=60000;let _cdT=null;
const cdRest=k=>Math.max(0,Math.ceil(((CD[k]||0)-Date.now())/1000));
const cdTxt=k=>{const s=cdRest(k);return 'Descargado · '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function descargarOferta(k){if(cdRest(k)>0)return false;if(!DB.offers.length)return false;
 dl(nombreArchivo(k),pdfOferta(k),'application/pdf');CD[k]=Date.now()+CD_MS;
 if(!_cdT)_cdT=setInterval(tickCD,1000);tickCD();return true}
function tickCD(){const act=Object.keys(CD).filter(k=>cdRest(k)>0);
 [...(document.querySelectorAll?document.querySelectorAll('[data-cd]'):[])].forEach(b=>{const k=b.getAttribute('data-cd'),s=cdRest(k);if(s>0){b.disabled=true;b.textContent=cdTxt(k)}else{b.disabled=false;b.textContent=b.getAttribute('data-txt')}});
 if(!act.length&&_cdT){clearInterval(_cdT);_cdT=null}}
function descargarTodos(){const ks=deptList().map(d=>'d:'+d).filter(k=>cdRest(k)===0);if(!ks.length)return toast('Todos están en cuenta regresiva');
 ks.forEach((k,i)=>setTimeout(()=>descargarOferta(k),i*500));toast('Descargando '+ks.length+' PDF. Si el navegador pide permiso para varias descargas, acéptalo.')}
const btnPDF=(k,txt,cls)=>`<button class="btn ${cls||''}" data-cd="${esc(k)}" data-txt="${esc(txt)}" ${cdRest(k)>0?'disabled':''} onclick="descargarOferta('${qs(k)}')">${cdRest(k)>0?cdTxt(k):esc(txt)}</button>`;
V.oferta=()=>{const ds=deptList(),n=d=>DB.offers.filter(o=>o.dept===d).length;
 return head('Oferta académica','Genera la oferta en PDF desde los datos actuales. Cada descarga queda en cuenta regresiva de un minuto para evitar descargas repetidas.',`<button class="btn" onclick="descargarTodos()">Descargar todos los departamentos</button>`)+
 `<div class="two"><div class="card"><h3>Un solo documento por departamento</h3><p class="sub" style="margin-top:0">La primera hoja es un índice con enlaces: al hacer clic en un departamento lleva directo a su página. Cada departamento empieza en una hoja nueva, ordenado por asignatura.</p>${btnPDF('todo-dept','Descargar documento por departamento')}</div>
 <div class="card"><h3>Todo en orden alfabético</h3><p class="sub" style="margin-top:0">Todas las materias mezcladas, de la A a la Z.</p>${btnPDF('todo-alfa','Descargar documento alfabético','g')}</div></div>
 <div class="card" style="margin-top:16px"><h3>Un PDF por departamento</h3><table>${ds.map(d=>`<tr><td>${esc(d)}</td><td>${n(d)} secciones</td><td style="text-align:right">${btnPDF('d:'+d,'Descargar PDF','s g')}</td></tr>`).join('')}</table></div>`};
render();

