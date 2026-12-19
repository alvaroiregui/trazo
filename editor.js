"use strict";
const $=id=>document.getElementById(id);
const icons={
 sheet:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6',
 refresh:'M20 5v5h-5M4 19v-5h5M5 9a7.6 7.6 0 0 1 14.7 1M19 15A7.6 7.6 0 0 1 4.3 14',
 print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
 image:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 4 4 5-6 4 5M8 8h.5',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 tag:'M3 3h9l10 10-9 9L3 12ZM8 8h.1',
 chain:'M2 16l7-9 7 9 6-8',undo:'M8 5 3 10l5 5M3 10h11a5 5 0 0 1 0 10h-3',
 redo:'m16 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10h3',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',chev:'M6 9l6 6 6-6',
 pointer:'M4.6 3.2 20.7 12l-7.5 1.4-3.4 7.4Z',
 erase:'M3 14 14 3a1.8 1.8 0 0 1 2.5 0L22 8.5a1.8 1.8 0 0 1 0 2.5L12 21H8l-5-5a1.4 1.4 0 0 1 0-2Zm4-4 9 7m-6 4h11',
 one:'M4 20 20 4',two:'M3 18 18 3M6 21 21 6',three:'M2 16 16 2M5 19 19 5M8 22 22 8',
 dots:'M5 12h.01M12 12h.01M19 12h.01',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',copy:'M9 9h12v12H9zM15 6V3H3v12h3',
 save:'M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-8h10v8',folder:'M2 19V5h8l2 3h9v11z',x:'M5 5l14 14M5 19 19 5',ring:'M12 2 21 7v10l-9 5-9-5V7Z'
};
document.querySelectorAll('[data-icon]').forEach(x=>{
 const k=x.dataset.icon,s=({chev:16,chain:22,one:22,two:22,three:22,pointer:23,erase:21,ring:22,dots:22})[k]||19;
 x.innerHTML='<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="'+(k==='pointer'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='dots'?3:k==='pointer'?1.5:1.85)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
});
['Ciclopropano','Ciclobutano','Ciclopentano','Ciclohexano','Benceno'].forEach((name,j)=>{
 let n=Math.min(6,j+3),d='';
 for(let i=0;i<n;i++){let p=step({x:14,y:14},(n===4?-135:-90)+i*360/n,n===4?12.4:10.7);d+=(i?'L':'M')+p.x+' '+(p.y+(n===3?2:0))}
 $('rings').innerHTML+='<button title="'+name+'" data-tool="'+(j===4?'benz':'r'+n)+'"><svg width="28" height="28" viewBox="0 0 28 28" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linejoin="round"><path d="'+d+'Z"/>'+(j===4?'<circle cx="14" cy="14" r="5.6"/>':'')+'</svg></button>'
});
for(let [id,name,label] of groups)$('groups').innerHTML+='<button data-tool="'+id+'">'+name+'<span>'+label+'</span></button>';
for(let el of ['F','Cl','Br','I','S'])$('elements').innerHTML+='<button data-tool="'+el+'">'+el+'</button>';
const board=$('board'),tools=[...document.querySelectorAll('[data-tool]')],storageKey='trazo:v1';
let tool='select',scene,historyBack=[],historyNext=[],selection=null,drag=null,zoom=1,center={x:0,y:0},scale=1,origin={x:0,y:0},timer;
const touchpoints=new Map();let pinch=null;
const small=()=>matchMedia('(max-width:790px),(max-height:590px)').matches;
const tiny=()=>matchMedia('(max-height:500px)').matches;
const isBond=()=>['1','2','3'].includes(tool);
function notify(msg){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=msg;timer=setTimeout(()=>$('toast').hidden=true,2400)}
function closePop(){for(let id of ['menu','elements'])$(id).hidden=true;$('export').setAttribute('aria-expanded','false');$('palette').classList.remove('show')}
function setTool(t){
 tool=t;selection=null;closePop();highlight(null);
 tools.forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===t));
 const extra=['F','Cl','Br','I','S'].includes(t);
 $('more').setAttribute('aria-pressed',extra);$('more').innerHTML=extra?t:moreIcon;
 $('hint').hidden=t==='select';
 $('hint').textContent=t==='erase'?'Pulsa un átomo o un enlace para borrarlo':isBond()?'Arrastra para dibujar o pulsa un enlace para cambiarlo':valence[t]?'Pulsa un átomo para sustituirlo o un hueco para añadirlo':'Pulsa un átomo para unirlo o un hueco para colocarlo';
 board.style.cursor=t==='select'?'default':'crosshair'
}
const moreIcon=$('more').innerHTML;
tools.forEach(b=>{if(b.title)b.setAttribute('aria-label',b.title);b.onclick=()=>setTool(b.dataset.tool)});
document.querySelectorAll('.section').forEach(b=>b.onclick=()=>b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true'));
$('more').onclick=()=>{let open=$('elements').hidden;closePop();$('elements').hidden=!open};
$('export').onclick=()=>{let open=$('menu').hidden;closePop();$('menu').hidden=!open;$('export').setAttribute('aria-expanded',open)};
$('mobile').onclick=()=>{let open=!$('palette').classList.contains('show');closePop();$('palette').classList.toggle('show',open)};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.popup,#export,#mobile,#palette,#more'))closePop()});
$('help').onclick=()=>$('guide').showModal();$('guide').querySelector('.close').onclick=()=>$('guide').close();
function saveLocal(){if(suspendedCanvas)return;try{localStorage.setItem(storageKey,JSON.stringify({g,semi,abbreviated}))}catch{}}
function geometry(){
 let w=board.clientWidth,h=board.clientHeight,side=small()?0:$('palette').offsetWidth-$('tools').offsetWidth;
 origin={x:(w-side)/2,y:(h-(small()?(tiny()?10:96):20))/2};
 const room={w:w-(small()?36:side+245),h:h-(small()?(tiny()?110:216):140)};
 scale=Math.min(1.05,Math.max(.35,room.w/580),Math.max(.35,room.h/455))*zoom;
 return room
}
function view(){
 geometry();
 let tr='translate('+(origin.x-center.x*scale)+' '+(origin.y-center.y*scale)+') scale('+scale+')';
 for(let id of ['drawing','overlay'])$(id).setAttribute('transform',tr);
 $('percent').textContent=Math.round(zoom*100)+' %';$('out').disabled=zoom<=.08;$('in').disabled=zoom>=5;
 highlight(selection)
}
function render(){
 scene=diagram();$('drawing').innerHTML=scene.markup;view();
 const stats=properties();$('stats').hidden=!g.atoms.length;
 if(g.atoms.length&&component(0).size!==g.atoms.length){
  const found=new Set();let total=0;
  g.atoms.forEach((v,i)=>{if(!found.has(i)){total++;for(const j of component(i).keys())found.add(j)}});
  stats.formula=total+' estructuras';$('mass').hidden=true;$('stats').querySelector('.divider').hidden=true;
 }else{$('mass').hidden=false;$('stats').querySelector('.divider').hidden=false}
 $('formula').textContent=stats.formula;$('mass').textContent=stats.mass+' g/mol';
 $('undo').disabled=!historyBack.length;$('redo').disabled=!historyNext.length;
 $('skeleton').setAttribute('aria-pressed',!semi);$('semi').setAttribute('aria-pressed',semi&&!abbreviated);$('abbr').setAttribute('aria-pressed',abbreviated);
 ['svg','png','copy'].forEach(k=>$(k).disabled=!g.atoms.length);
 for(const id of ['linear','angles'])$(id).setAttribute('aria-pressed',g.layout===id);
}
function fit(){
 zoom=1;let room=geometry();
 center={x:scene.x,y:scene.y};
 zoom=Math.max(.08,Math.min(1,room.w/(scene.w*scale),room.h/(scene.h*scale)));view()
}
function ensureVisible(){
 const room=geometry();
 if(Math.abs(scene.x-center.x)+scene.w/2>room.w/scale/2||Math.abs(scene.y-center.y)+scene.h/2>room.h/scale/2)fit()
}
function commit(before,recenter=false){
 selection=null;
 if(!valid(g)){g=before;notify('El átomo no admite tantos enlaces.');render();return false}
 if(JSON.stringify(before)!==JSON.stringify(g)){
  historyBack.push(before);if(historyBack.length>120)historyBack.shift();historyNext=[];saveLocal()
 }
 render();if(recenter)fit();else ensureVisible();return true
}
function undo(redo=false){
 const from=redo?historyNext:historyBack,to=redo?historyBack:historyNext;
 if(!from.length)return;
 to.push(g);g=from.pop();selection=null;alternate=null;render();fit();saveLocal()
}
$('undo').onclick=()=>undo();$('redo').onclick=()=>undo(true);
$('new').onclick=()=>{const old=g;g=molecules.blank();commit(old,true);setTool('1')};
$('example').onclick=()=>{const old=g;aspirin();commit(old,true);setTool('select');$('guide').close()};
let alternate=null;
// A worksheet edit has its own canvas and undo stacks. Keep the original
// references untouched, including any selection, view and redo history.
let suspendedCanvas=null;
function beginExercise(graph,mode){
 if(suspendedCanvas)return;
 cancel();
 suspendedCanvas={g,semi,abbreviated,tool,selection,alternate,historyBack,historyNext,center,zoom};
 g=structuredClone(graph);semi=mode!=='skeleton';abbreviated=mode==='abbr';
 historyBack=[];historyNext=[];alternate=null;
 $('toast').hidden=true;
 setTool('select');render();fit()
}
function endExercise(){
 if(!suspendedCanvas)return;
 cancel();
 const saved=suspendedCanvas;
 suspendedCanvas=null;
 ({g,semi,abbreviated,alternate,historyBack,historyNext,center,zoom}=saved);
 $('toast').hidden=true;
 setTool(saved.tool);selection=saved.selection;render()
}

for(const mode of ['linear','angles'])$(mode).onclick=()=>{
 const before=structuredClone(g);
 alternate=null;arrange(mode);closePop();commit(before,true);
 if(!g.atoms.length)notify(mode==='linear'?'Cadena lineal activada':'Ángulos activados')
};
function changeMode(v,compact=false){
 if(semi===v&&abbreviated===compact)return;
 if(drag)cancel();
 selection=null;abbreviated=compact;
 if(semi===v){render();ensureVisible();saveLocal();return}
 const previous=structuredClone(g);semi=v;
 if(g.layout){render();ensureVisible();saveLocal();return}
 if(alternate&&alternate.current===JSON.stringify(g))g=alternate.previous;
 else layoutChain();
 alternate={previous,current:JSON.stringify(g)};
 render();ensureVisible();saveLocal()
}
$('abbr').onclick=()=>changeMode(true,true);$('semi').onclick=()=>changeMode(true);$('skeleton').onclick=()=>changeMode(false);
function magnify(z,p){
 const old=scale;zoom=Math.max(.08,Math.min(5,z));geometry();
 if(p){center.x+= (p.x-origin.x)*(1/old-1/scale);center.y+= (p.y-origin.y)*(1/old-1/scale)}
 view()
}
$('fit').onclick=fit;$('in').onclick=()=>magnify(zoom*1.2);$('out').onclick=()=>magnify(zoom/1.2);$('percent').onclick=()=>magnify(1);
window.addEventListener('resize',fit);
function local(e){let r=board.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function world(p){return {x:center.x+(p.x-origin.x)/scale,y:center.y+(p.y-origin.y)/scale}}
board.addEventListener('wheel',e=>{e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.002),local(e))},{passive:false});
function find(p,skip=-1){
 let radius=Math.min(37,Math.max(14,15/scale)),hit={};
 scene.points.forEach((v,i)=>{
  if(i===skip||scene.owner[i]!==i)return;let q=scene.labels[i],d=dist(p,v);
  if(q&&Math.abs(q.cx-p.x)<=q.rx&&Math.abs(q.cy-p.y)<=q.ry)d=0;
  if(d<radius){hit={i};radius=d}
 });
 if(hit.i!=null)return hit;
 radius=Math.min(22,Math.max(11,10/scale));
 scene.links.forEach((link,j)=>{
  if(!link)return;
  let A=scene.points[link.a],B=scene.points[link.b],x=B.x-A.x,y=B.y-A.y,u=((p.x-A.x)*x+(p.y-A.y)*y)/(x*x+y*y);
  if(u<0||u>1)return;
  let d=dist(p,{x:A.x+u*x,y:A.y+u*y});if(d<radius){hit={b:j};radius=d}
 });return hit
}
// The rectangle works in drawing coordinates. A condensed label always
// selects all its underlying atoms, even those outside the visible label.
function rectangle(a,b){
 return {l:Math.min(a.x,b.x),r:Math.max(a.x,b.x),t:Math.min(a.y,b.y),b:Math.max(a.y,b.y)}
}
function contains(box,p){return p.x>=box.l&&p.x<=box.r&&p.y>=box.t&&p.y<=box.b}
function enclosed(box){
 const ids=new Set();
 scene.points.forEach((p,i)=>{
  if(scene.owner[i]!==i)return;
  const q=scene.labels[i];
  if(contains(box,p)||q&&contains(box,{x:q.cx,y:q.cy})){
   for(const j of scene.groups.get(i)?.indices??[i])ids.add(j)
  }
 });
 return ids
}
function selectionBounds(ids){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(const i of ids){
  if(scene.owner[i]!==i)continue;
  const p=scene.points[i],{cx,cy,rx,ry}=scene.labels[i]||{cx:p.x,cy:p.y,rx:2,ry:2};
  l=Math.min(l,cx-rx);r=Math.max(r,cx+rx);t=Math.min(t,cy-ry);b=Math.max(b,cy+ry)
 }
 const pad=12/scale;
 return {l:l-pad,r:r+pad,t:t-pad,b:b+pad}
}
function selectAtoms(ids){
 selection=null;
 if(ids.size){
  const first=ids.values().next().value,whole=component(first);
  selection={ids,complete:whole.size===ids.size&&[...ids].every(i=>whole.has(i))};
  $('selectionName').hidden=!selection.complete
 }
 highlight(selection)
}
function selectionBox({l,r,t,b},drawing=false){
 const radius=drawing?3:9;
 return '<rect class="selection'+(drawing?' marquee':'')+'" x="'+l+'" y="'+t+'" width="'+(r-l)+'" height="'+(b-t)+'" rx="'+radius/scale+'"/>'
}
function positionMenu(box){
 const menu=$('selectionMenu'),compact=small();
 const x=origin.x+((box.l+box.r)/2-center.x)*scale;
 const top=origin.y+(box.t-center.y)*scale,bottom=origin.y+(box.b-center.y)*scale;
 const left=compact?8:$('tools').offsetLeft+$('tools').offsetWidth+10;
 const right=compact?board.clientWidth-8:$('palette').offsetLeft-10;
 const limit=board.clientHeight-(compact?122:80);
 menu.hidden=bottom<0||top>board.clientHeight||origin.x+(box.r-center.x)*scale<0||origin.x+(box.l-center.x)*scale>board.clientWidth;
 if(menu.hidden)return;
 const w=menu.offsetWidth,h=menu.offsetHeight;
 const y=top>=h+16?top-h-8:bottom+8+h<=limit?bottom+8:8;
 menu.style.left=Math.max(left,Math.min(x-w/2,right-w))+'px';
 menu.style.top=y+'px'
}
// Copy just the induced subgraph, leaving out bonds crossing the boundary.
function subset(ids){
 const atoms=[],bonds=[],index=new Map();
 g.atoms.forEach((a,i)=>{if(ids.has(i)){index.set(i,atoms.length);atoms.push({...a})}});
 for(const e of g.bonds){
  if(ids.has(e.a)&&ids.has(e.b))bonds.push({...e,a:index.get(e.a),b:index.get(e.b)})
 }
 return {...g,atoms,bonds}
}
// The diagram and formula renderers read g. Restore it before any UI update.
function describePart(part){
 const original=g;
 try{g=part;return {picture:diagram(),formula:properties().formula}}
 finally{g=original}
}
function duplicateSelection(){
 if(!selection?.ids)return;
 const part=subset(selection.ids),start=g.atoms.length;
 if(start+part.atoms.length>800||g.bonds.length+part.bonds.length>1200){
  notify('No hay espacio para otra copia en este dibujo.');return
 }
 // Leave room for hidden atoms as well, so switching views stays safe.
 const copy=describePart(part).picture,room=geometry();
 const dx=Math.max(scene.r,...g.atoms.map(a=>a.x))-Math.min(copy.l,...part.atoms.map(a=>a.x))+100;
 const dy=Math.max(scene.b,...g.atoms.map(a=>a.y))-Math.min(copy.t,...part.atoms.map(a=>a.y))+100;
 const beside=(copy.r+dx-scene.l)/room.w<=(copy.b+dy-scene.t)/room.h;
 const before=structuredClone(g),ids=new Set();
 for(const a of part.atoms){
  if(beside)a.x+=dx;else a.y+=dy;
  ids.add(g.atoms.length);g.atoms.push(a)
 }
 for(const e of part.bonds)g.bonds.push({...e,a:start+e.a,b:start+e.b});
 if(commit(before,true))selectAtoms(ids)
}
function deleteSelection(){
 if(!selection)return;
 const before=structuredClone(g);
 if(selection.ids)g=subset(new Set(g.atoms.map((_,i)=>i).filter(i=>!selection.ids.has(i))));
 else eraseSelection(selection);
 commit(before)
}
$('duplicate').onclick=duplicateSelection;
$('deleteSelection').onclick=deleteSelection;
$('selectionName').onclick=()=>$('generateName').click();
function highlight(hit,preview=''){
 if(selection?.ids){
  const box=selectionBounds(selection.ids);
  $('overlay').innerHTML=selectionBox(box);
  if(drag)$('selectionMenu').hidden=true;else positionMenu(box);
  return
 }
 $('selectionMenu').hidden=true;
 let m='',color=tool==='erase'?'#bc3d34':'#191919';
 if(hit?.i!=null&&g.atoms[hit.i]){
  const p=scene.points[hit.i];
  const q=scene.labels[hit.i];
  if(scene.groups.has(hit.i))m='<rect x="'+(q.cx-q.rx)+'" y="'+(q.cy-q.ry)+'" width="'+(q.rx*2)+'" height="'+(q.ry*2)+'" rx="5" fill="'+color+'" fill-opacity=".09" stroke="'+color+'" stroke-width="'+1/scale+'"/>';
  else m='<circle cx="'+p.x+'" cy="'+p.y+'" r="'+Math.max(8,10/scale)+'" fill="'+color+'" fill-opacity=".12" stroke="'+color+'" stroke-width="'+1.5/scale+'"/>'
 }
 if(hit?.b!=null&&scene.links[hit.b]){
  const e=scene.links[hit.b],a=scene.points[e.a],b=scene.points[e.b];
  m='<path d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'" stroke="'+color+'" stroke-opacity=".15" stroke-linecap="round" stroke-width="'+Math.max(16,14/scale)+'"/>'
 }
 $('overlay').innerHTML=m+preview
}
function target(p){
 let i=drag.hit.i,a=i!=null?g.atoms[i]:drag.p;
 const j=drag.moved?find(p,i).i:null;
 const alpha=drag.moved?Math.round(angle(a,p)/15)*15:i!=null?direction(i,+tool):linearMode()?0:-30;
 const b=j!=null?g.atoms[j]:step(a,alpha);
 const snap=j??find(b,i).i;
 return {a,b:snap!=null?g.atoms[snap]:b,j:snap}
}
function down(e){
 if(e.button>1)return;
 board.setPointerCapture(e.pointerId);
 const screen=local(e);touchpoints.set(e.pointerId,screen);
 if(touchpoints.size===2){
  if(drag){g=drag.before;drag=null;render()}
  const [a,b]=[...touchpoints.values()];pinch={d:dist(a,b),z:zoom};return
 }
 const p=world(screen),hit=find(p);
 const empty=hit.i==null&&hit.b==null,mouse=e.pointerType==='mouse';
 const pan=e.button===1||tool==='select'&&(e.shiftKey||!mouse&&empty);
 const ids=selection?.ids;
 const inside=ids&&(hit.i!=null?ids.has(hit.i):hit.b!=null?
  ids.has(g.bonds[hit.b].a)&&ids.has(g.bonds[hit.b].b):contains(selectionBounds(ids),p));
 const moving=!pan&&inside?ids:null;
 const box=tool==='select'&&empty&&!pan&&!moving;
 drag={p,screen,hit,center:{...center},moved:false,before:structuredClone(g),pan,box,moving};
 if(!moving&&!pan)selection=null;
 highlight(hit)
}
function move(e){
 let screen=local(e);
 if(touchpoints.has(e.pointerId))touchpoints.set(e.pointerId,screen);
 if(pinch&&touchpoints.size>=2){
  const [a,b]=[...touchpoints.values()];magnify(pinch.z*dist(a,b)/Math.max(1,pinch.d),{x:(a.x+b.x)/2,y:(a.y+b.y)/2});return
 }
 const p=world(screen);
 if(!drag){
  if(selection?.ids){board.style.cursor=contains(selectionBounds(selection.ids),p)?'move':'default';return}
  if(tool==='select')board.style.cursor='default';
  const hit=find(p);highlight(hit.i!=null||hit.b!=null?hit:selection);return
 }
 let {hit,before}=drag;
 if(dist(screen,drag.screen)>5)drag.moved=true;
 if(!drag.moved)return;
 if(drag.pan){
  center={x:drag.center.x-(screen.x-drag.screen.x)/scale,y:drag.center.y-(screen.y-drag.screen.y)/scale};view();return
 }
 if(drag.box){
  $('overlay').innerHTML=selectionBox(rectangle(drag.p,p),true);return
 }
 if(tool==='select'){
  const indices=drag.moving??(hit.i!=null?(scene.groups.get(hit.i)?.indices??[hit.i]):component(g.bonds[hit.b].a).keys());
  for(const i of indices){
   g.atoms[i].x=before.atoms[i].x+p.x-drag.p.x;
   g.atoms[i].y=before.atoms[i].y+p.y-drag.p.y
  }
  render();if(!drag.moving)highlight(hit)
 }else if(isBond()&&hit.b==null){
  let {a,b,j}=target(p);
  highlight({i:j},'<path d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'" stroke="#555" stroke-width="3" stroke-dasharray="6 5"/>')
 }
}
function eraseSelection(hit){
 const grouped=scene.groups.get(hit.i);
 if(grouped){
  for(const i of [...grouped.indices].sort((a,b)=>b-a))remove({i})
 }else remove(hit)
}
function up(e){
 touchpoints.delete(e.pointerId);if(touchpoints.size<2)pinch=null;
 if(!drag)return;
 const d=drag,{before,hit}=d,{i,b}=hit,p=world(local(e));
 if(d.pan){drag=null;highlight(selection);return}
 if(tool==='select'){
  if(d.box){
   drag=null;
   selectAtoms(dist(d.screen,local(e))>5?enclosed(rectangle(d.p,p)):new Set());
   return
  }
  if(d.moved||dist(d.screen,local(e))>5)move(e);
  drag=null;
  if(d.moving){
   if(!d.moved){selection=null;highlight(null);return}
   const moved=[...d.moving].filter(j=>scene.owner[j]===j);
   const overlaps=scene.points.some((a,k)=>scene.owner[k]===k&&!d.moving.has(k)&&
    moved.some(j=>dist(a,scene.points[j])<42));
   if(overlaps){g=before;notify('Deja espacio entre los átomos.')}
   if(commit(before))selectAtoms(d.moving);
   return
  }
  if(d.moved){
   if(i!=null&&scene.points.some((a,k)=>i!==k&&scene.owner[k]===k&&dist(a,scene.points[i])<42)){g=before;notify('Deja espacio entre los átomos.')}
   commit(before)
  }else{selection=hit;highlight(hit)}
  return
 }
 let once=false;
 if(tool==='erase')eraseSelection(hit);
 else if(scene.groups.has(i)&&valence[tool]){
  notify('Cambia a Semidesarrollada para sustituir un átomo de este grupo.')
 }
 else if(isBond()){
  if(b!=null)g.bonds[b].n=+tool;
  else{
   let end=target(p),src=i??atom(end.a),dst=end.j??atom(end.b);connect(src,dst,+tool)
  }
 }else if(valence[tool]){
  if(i!=null)g.atoms[i].el=tool;
  else if(b==null)atom(p,tool);
  else notify('Pulsa sobre un átomo o en un hueco.')
 }else if(b!=null){
  notify('Pulsa un vértice para unir el grupo.')
 }else{
  place(tool,d.p,i,d.moved?Math.round(angle(d.p,p)/15)*15:undefined);once=true
 }
 drag=null;
 if(commit(before)&&once)setTool('select')
}
board.ondblclick=e=>{
 if(tool!=='select'||e.shiftKey||e.pointerType==='touch')return;
 const hit=find(world(local(e))),i=hit.i??g.bonds[hit.b]?.a;
 if(i!=null)selectAtoms(new Set(component(i).keys()))
};
board.onpointerdown=down;board.onpointermove=move;board.onpointerup=up;
function cancel(){if(drag){g=drag.before;drag=null;render()}touchpoints.clear();pinch=null}
board.onpointercancel=cancel;board.onpointerleave=()=>{if(!drag)highlight(selection)};
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||$('guide').open||$('namePanel').open||$('sheetSettings').open||$('worksheet').hidden===false)return;
 const k=e.key.toLowerCase();
 if(k==='escape'){cancel();setTool('select');return}
 if(drag)return;
 if(e.ctrlKey||e.metaKey){
  if(k==='c'&&!e.shiftKey&&selection?.ids){e.preventDefault();if(!e.repeat)copySelection()}
  if(k==='d'&&selection?.ids){e.preventDefault();if(!e.repeat)duplicateSelection()}
  if(k==='a'&&g.atoms.length){e.preventDefault();setTool('select');selectAtoms(new Set(g.atoms.keys()))}
  if(['z','y'].includes(k)){e.preventDefault();undo(e.shiftKey||k==='y')}
  return
 }
 if(k==='delete'||k==='backspace'){
  if(selection){e.preventDefault();deleteSelection()}return
 }
 if(k==='f')fit();if(k==='n'&&!suspendedCanvas)$('new').click();if(k==='?')$('help').click();
 const map={v:'select',e:'erase',c:'C',o:'O',1:'1',2:'2',3:'3'};
 if(map[k])setTool(map[k])
});
function download(data,ext){
 const url=URL.createObjectURL(data),a=document.createElement('a');a.href=url;
 a.download=g.name.slice(0,100).replace(/[^\p{L}\p{N} (),_.-]/gu,'_')+'.'+ext;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function exportVector(picture=scene,transparent=$('transparent').checked){
 const {l,t,w,h,markup}=picture,box=[l-23,t-23,w+46,h+46].join(' ');
 const bg=transparent?'':'<rect x="'+(l-23)+'" y="'+(t-23)+'" width="'+(w+46)+'" height="'+(h+46)+'" fill="white"/>';
 return new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.ceil(w+46)+'" height="'+Math.ceil(h+46)+'" viewBox="'+box+'">'+bg+markup+'</svg>'],{type:'image/svg+xml;charset=utf-8'})
}
async function raster(vector=exportVector()){
 const img=new Image(),url=URL.createObjectURL(vector);img.src=url;
 try{
  await img.decode();let c=document.createElement('canvas'),s=Math.min(4,4096/Math.max(img.width,img.height));
  c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return await new Promise((ok,no)=>c.toBlob(blob=>blob?ok(blob):no(Error('PNG')),'image/png'))
 }finally{URL.revokeObjectURL(url)}
}
$('png').onclick=async()=>{closePop();try{download(await raster(),'png')}catch{notify('No se pudo crear el PNG. Prueba con SVG.')}};
$('svg').onclick=()=>{closePop();download(exportVector(),'svg')};
async function copyImage(vector){
 try{
  // Write during the original click, even when PNG encoding takes longer.
  await navigator.clipboard.write([new ClipboardItem({'image/png':raster(vector)})]);
  notify('Imagen copiada')
 }catch{notify('No se pudo copiar. Comprueba el permiso del portapapeles.')}
}
function copySelection(){
 if(selection?.ids)return copyImage(exportVector(diagram(selection.ids),true))
}
$('copySelection').onclick=copySelection;
$('copy').onclick=()=>{closePop();return copyImage(exportVector())};
$('save').onclick=()=>{closePop();download(new Blob([JSON.stringify({g,semi,abbreviated})],{type:'application/json'}),'trazo')};
$('load').onclick=()=>{closePop();$('file').click()};
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>300000)throw Error();
  const data=JSON.parse(await file.text());if(!valid(data.g))throw Error();
  const old=g;alternate=null;g=data.g;abbreviated=data.abbreviated===true;semi=abbreviated||!!data.semi;commit(old,true);saveLocal();setTool('select')
 }catch{notify('Elige un archivo .trazo válido.')}finally{e.target.value=''}
};
aspirin();
try{let data=JSON.parse(localStorage.getItem(storageKey));if(valid(data?.g)){g=data.g;abbreviated=data.abbreviated===true;semi=abbreviated||!!data.semi}}catch{}
render();fit();setTool(g.atoms.length?'select':'1');

const namePanel=$('namePanel');
$('generateName').onclick=()=>{
 closePop();
 const part=selection?.complete?subset(selection.ids):g;
 const result=organicName(part);
 const {picture,formula}=part===g?{picture:scene,formula:properties().formula}:describePart(part);
 const drawing=$('nameDiagram');
 drawing.style.display=result.error?'none':'block';
 if(!result.error){
  const {l,t,w,h,markup}=picture;
  drawing.setAttribute('viewBox',[l-8,t-8,w+16,h+16].join(' '));
  drawing.style.width=Math.min(w+16,420)+'px';
  drawing.style.height=Math.min(h+16,170)+'px';
  drawing.innerHTML=markup;
 }else drawing.replaceChildren();
 $('generatedName').textContent=result.name||'Nombre no disponible';
 $('nameKind').textContent=result.error?'Nomenclatura':result.family+' · '+formula;
 const message=part===g&&g.atoms.length&&!small()&&component(0).size<g.atoms.length?'Haz doble clic en un átomo o enlace para seleccionar una sola molécula y pulsa «Nombre».':result.error;
 const extra=result.school?'En ejercicios que priorizan las insaturaciones se obtiene '+result.school+'.':
  result.also?'También se conoce como '+result.also+'.':'';
 $('nameNote').textContent=message||[extra,result.checked?'Se han comprobado la estructura y la cadena principal.':'','El nombre no incluye estereoquímica.'].filter(Boolean).join(' ');
 $('nameActions').hidden=!!result.error;
 $('copyName').textContent='Copiar nombre';
 namePanel.showModal()
};
$('closeName').onclick=()=>namePanel.close();
namePanel.addEventListener('click',e=>{
 const rect=namePanel.getBoundingClientRect();
 if(e.target===namePanel&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))namePanel.close()
});
$('copyName').onclick=async()=>{
 try{await navigator.clipboard.writeText($('generatedName').textContent);$('copyName').textContent='Copiado'}
 catch{
  const range=document.createRange();range.selectNodeContents($('generatedName'));
  const selectedText=window.getSelection();selectedText.removeAllRanges();selectedText.addRange(range);
  $('nameNote').textContent='Copia el texto seleccionado con Ctrl+C o ⌘C.'
 }
};
