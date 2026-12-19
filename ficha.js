"use strict";
(()=>{
 const settings=$('sheetSettings'),preview=$('worksheet'),pages=$('sheetPages');
 const filters={count:10,shape:[],length:[],kind:[]};
 const modes=$('sheetMode'),task=$('sheetTask'),solutions=$('sheetAnswers');
 const controls={count:$('sheetCount'),shape:$('sheetShape'),length:$('sheetLength'),kind:$('sheetKind')};
 const options={count:{5:'5',10:'10',20:'20'},shape:worksheets.shapes,length:worksheets.lengths,kind:worksheets.families};
 let current=[],applied,notice,initialized=false;
 function configure(){
  closePop();
  if(!initialized){
   initialized=true;
   modes.value=abbreviated?'abbr':'semi';
   for(const [field,box] of Object.entries(controls)){
    const entries=Object.entries(options[field]);
    if(field!=='count')entries.push(['','Todas']);
    for(const [key,text] of entries){
     const button=document.createElement('button');
     button.dataset.option=key;button.textContent=text;
     if(key==='simple')button.title='Hidrocarburos sin insaturaciones fuera del anillo aromático';
     if(key==='double'||key==='triple')button.title=key==='double'?'Enlaces C=C no aromáticos':'Enlaces C≡C';
     if(key==='cycle')button.title='Ciclos no aromáticos de 3 a 6 carbonos';
     button.onclick=()=>{
      if(field==='count')filters.count=Number(key);
      else{
       const list=filters[field];
       filters[field]=!key?[]:list.includes(key)?list.filter(v=>v!==key):[...list,key];
       if(filters[field].length===entries.length-1)filters[field]=[]
      }
      update()
     };
     box.append(button)
    }
   }
  }
  $('resumeSheet').hidden=!current.length||!preview.hidden;
  update();
  settings.showModal();
  settings.querySelector('.sheetScroll').scrollTop=0
 }
 function update(){
  for(const [field,box] of Object.entries(controls))for(const b of box.children){
   const key=b.dataset.option;
   const pressed=field==='count'?Number(key)===filters.count:key?filters[field].includes(key):!filters[field].length;
   b.setAttribute('aria-pressed',pressed)
  }
  const aromatic=filters.shape.includes('aromatic')||!filters.shape.length;
  const ordinary=filters.shape.some(s=>s!=='aromatic')||!filters.shape.length;
  $('sheetSizes').textContent=(ordinary?'De 1 a 6, de 7 a 9 y de 10 a 12 carbonos en total. ':'')+
   (aromatic?'En aromáticas, de 6 a 8, de 9 a 10 y de 11 a 12.':'');
  const available=worksheets.catalog.filter(e=>worksheets.matches(e,filters));
  const missing=filters.kind.filter(k=>!available.some(e=>e.kind===k));
  const n=available.length;
  let msg='';
  if(missing.includes('phenol'))msg='Para practicar fenoles, incluye cadenas aromáticas.';
  else if(!n||missing.length)msg='No hay ejemplos de todas las funciones elegidas. Amplía los filtros.';
  else if(n<filters.count)msg='Hay '+n+(n===1?' molécula distinta':' moléculas distintas')+' con estos filtros. Puedes ampliar la selección o usar las disponibles.';
  else if(filters.kind.length>filters.count)msg='Se elegirá una muestra de las funciones seleccionadas.';
  $('sheetAvailability').textContent=msg;
  $('sheetAvailability').classList.toggle('blocked',!n||!!missing.length);
  $('makeSheet').disabled=!n||!!missing.length;
  $('makeSheet').textContent=n&&n<filters.count&&!missing.length?'Generar con '+n:'Generar ficha'
 }
 function showPreview(){
  preview.hidden=false;
  document.querySelector('header').inert=true;document.querySelector('main').inert=true;
  document.body.classList.add('inSheet');
  $('sheetNotice').hidden=true
 }
 function open(){
  settings.close();showPreview();
  preview.scrollTop=0;
  renderPages();
  $('configureSheet').focus({preventScroll:true})
 }
 function exit(){
  preview.hidden=true;
  document.querySelector('header').inert=false;document.querySelector('main').inert=false;
  document.body.classList.remove('inSheet');
  $('openSheet').focus({preventScroll:true})
 }
 function message(text){
  clearTimeout(notice);
  const box=$('sheetNotice');box.textContent=text;box.hidden=false;
  notice=setTimeout(()=>box.hidden=true,3200)
 }
 function generate(options){
  const next=worksheets.generate(options,current.map(e=>e.name));
  if(!next.length)return;
  applied=structuredClone(options);
  current=next;
  solutions.checked=false;
  open()
 }
 function replace(index){
  const forbidden=current.map(e=>e.name);
  const old=current[index];
  // Try a different example of the same kind first.
  const next=worksheets.generate({...applied,count:1,kind:[old.kind],shape:[old.shape],length:[old.length]},[],forbidden)[0]
   ||worksheets.generate({...applied,count:1,kind:[old.kind]},[],forbidden)[0]
   ||worksheets.generate({...applied,count:1},[],forbidden)[0];
  if(!next)return message('Ya están todas las moléculas disponibles. Prueba a ampliar los filtros.');
  current[index]=next;
  const node=pages.querySelectorAll('.exercise')[index];
  const replacement=exercise(index);
  node.replaceWith(replacement);
  replacement.querySelector('.swapExercise').focus({preventScroll:true})
 }
 let editing=null;
 function edit(index){
  if(editing)return;
  const {graph}=worksheets.draw(current[index],modes.value);
  editing={index,scroll:preview.scrollTop,initial:JSON.stringify(graph)};
  exit();
  document.body.classList.add('editingExercise');
  $('editNumber').textContent=index+1;
  beginExercise(graph,modes.value);
  board.focus({preventScroll:true})
 }
 function finish(save){
  if(!editing||drag)return;
  const {index,scroll,initial}=editing;
  const changed=save&&JSON.stringify(g)!==initial;
  if(changed){
   const result=organicName(g);
   if(!result.name)return notify(result.error||'No se ha podido generar el nombre de la molécula.');
   const duplicate=current.findIndex((e,i)=>i!==index&&e.name===result.name);
   if(duplicate!==-1)return notify('Esta molécula ya está en el ejercicio '+(duplicate+1)+'.');
   // Never mutate the shared catalogue. Keep the original filter metadata
   // so that a later random replacement still follows the teacher's brief.
   current[index]={...current[index],graph:structuredClone(g),name:result.name,manual:true}
  }
  editing=null;
  document.body.classList.remove('editingExercise');
  endExercise();
  showPreview();
  const exerciseNode=pages.querySelectorAll('.exercise')[index];
  const target=changed?exercise(index):exerciseNode;
  if(changed)exerciseNode.replaceWith(target);
  preview.scrollTop=scroll;
  target.querySelector('.editExercise').focus({preventScroll:true})
 }
 $('saveExercise').onclick=()=>finish(true);
 $('cancelExercise').onclick=()=>finish(false);
 function exercise(i){
  const item=current[i],answer=solutions.checked;
  const draw=task.value==='draw'||task.value==='mix'&&i%2===1;
  const el=document.createElement('div');
  el.className='exercise'+(draw?' drawTask':'');
  const num=document.createElement('span');num.className='exNumber';num.textContent=i+1+'.';
  const pencil=document.createElement('button');
  pencil.className='editExercise';
  pencil.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16 16.4 3.6a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L8 20l-5 1zM14 6l4 4"/></svg>';
  pencil.title='Editar molécula';pencil.setAttribute('aria-label','Editar molécula '+(i+1));
  pencil.onclick=()=>edit(i);
  const swap=document.createElement('button');
  swap.className='swapExercise';
  swap.innerHTML=$('shuffleSheet').firstElementChild.innerHTML;
  swap.title='Cambiar molécula';swap.setAttribute('aria-label','Cambiar molécula '+(i+1));
  swap.onclick=()=>replace(i);
  const figure=document.createElement('div');figure.className='exDrawing';
  if(!draw||answer){
   const {picture:p}=worksheets.draw(item,modes.value);
   const ratio=modes.value==='skeleton'?.47:.58;
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox',[p.l-8,p.t-8,p.w+16,p.h+16].join(' '));
   svg.setAttribute('width',(p.w+16)*ratio);svg.setAttribute('height',(p.h+16)*ratio);
   svg.setAttribute('role','img');svg.setAttribute('aria-label','Estructura '+(i+1));
   svg.innerHTML=p.markup;figure.append(svg)
  }
  const name=document.createElement('div');name.className='exName';
  if(draw||answer)name.textContent=item.name;
  el.append(num,pencil,swap,...(draw?[name,figure]:[figure,name]));
  return el
 }
 function renderPages(){
  const n=current.length,numPages=Math.ceil(n/10);
  const instruction={name:'Nombra las siguientes moléculas.',draw:'Dibuja la estructura de cada compuesto.',mix:'Nombra las estructuras y dibuja los compuestos indicados.'};
  pages.replaceChildren();
  pages.classList.toggle('answers',solutions.checked);
  $('sheetSummary').textContent=n+(n===1?' molécula':' moléculas');
  $('shuffleSheet').disabled=worksheets.catalog.filter(e=>worksheets.matches(e,applied)).length<=n;
  for(let page=0;page<numPages;page++){
   const sheet=document.createElement('article');
   sheet.className='sheetPage'+(n<=5?' singleColumn':'');
   const head=document.createElement('div');head.className='sheetHead';
   head.innerHTML='<div class="sheetHeading"><h2>Química orgánica</h2><span></span></div><div class="studentLine">Nombre <i></i> Fecha <i></i></div><p></p>';
   head.querySelector('span').textContent=(solutions.checked?'Soluciones':'Trazo')+(numPages>1?' · '+(page+1)+' / '+numPages:'');
   head.querySelector('p').textContent=instruction[task.value];
   const list=document.createElement('div');list.className='exercises';
   for(let i=page*10;i<Math.min(n,(page+1)*10);i++)list.append(exercise(i));
   sheet.append(head,list);pages.append(sheet)
  }
 }
 // The transfer is one ordinary, undoable edit. Grid spacing uses the
 // actual diagram bounds, including the labels of each structure.
 function send(){
  const canvasMode=abbreviated?'abbr':semi?'semi':'skeleton';
  const drawn=current.map(item=>worksheets.draw(item,canvasMode));
  const cols=Math.ceil(Math.sqrt(drawn.length*.8)),grid=molecules.blank();
  const width=Math.max(...drawn.map(d=>d.picture.w))+180;
  const height=Math.max(...drawn.map(d=>d.picture.h))+160;
  for(const [i,{graph,picture:p}] of drawn.entries()){
   const offset=grid.atoms.length;
   for(const a of graph.atoms)grid.atoms.push({...a,x:a.x-p.x+i%cols*width,y:a.y-p.y+Math.floor(i/cols)*height});
   for(const e of graph.bonds)grid.bonds.push({...e,a:e.a+offset,b:e.b+offset})
  }
  if(!valid(grid))return message('No se pudo colocar la ficha en el lienzo.');
  exit();
  const old=g;alternate=null;g=grid;
  commit(old,true);setTool('select');
  notify('Ficha en el lienzo. Usa Deshacer para recuperar el dibujo anterior.')
 }
 $('openSheet').onclick=$('configureSheet').onclick=configure;
 $('cancelSheet').onclick=()=>settings.close();
 $('makeSheet').onclick=()=>generate(filters);
 $('shuffleSheet').onclick=()=>generate(applied);
 $('resumeSheet').onclick=open;
 $('exitSheet').onclick=exit;
 $('sendSheet').onclick=send;
 $('printSheet').onclick=()=>window.print();
 for(const input of [task,modes,solutions])input.onchange=renderPages;
 preview.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();exit()}})
})();
