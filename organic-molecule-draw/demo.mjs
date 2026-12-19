import {sources,build} from './bundle.mjs';
const $=id=>document.getElementById(id);
const dialog=$('editor'), frame=document.querySelector('iframe');
let lang=navigator.language.startsWith('es')?'es':'en', prepared;
const drawings=[{id:'sample',url:'example.svg',width:240,state:null}];
function language() {
  document.documentElement.lang=lang;
  $('lang').textContent=lang==='es'?'English':'Español';
  for(const node of document.querySelectorAll('[data-en]')){
    node.dataset.es??=node.textContent;
    node.textContent=node.dataset[lang];
  }
  render();
}
function render(){
  $('paper').replaceChildren(...drawings.map(d=>{
    const button=document.createElement('button'),img=new Image();
    button.className='figure';img.alt=lang==='es'?'Estructura molecular':'Molecular structure';
    img.src=d.url;img.width=d.width;
    button.append(img,lang==='es'?'Editar molécula':'Edit molecule');
    button.onclick=()=>open(d);
    return button;
  }));
}
async function bundle(){
  if(!prepared){
    try{
      prepared=build(await Promise.all(sources.map(async path=>{
        const r=await fetch(path,{cache:'no-cache'});
        if(!r.ok)throw Error(path);
        return r.text();
      })));
    }catch(error){
      $('status').textContent=lang==='es'?'No se pudo cargar el editor. Recarga la página.':'Failed to load the editor. Reload the page.';
      throw error;
    }
  }
  return prepared;
}
async function open(drawing){
  const {html}=await bundle();
  const boot={lang,state:drawing?.state??null,target:drawing?.id??null,tab:'demo'};
  // The shim only exists in the demonstration, never in the Apps Script bundle.
  frame.srcdoc=html.replace('/*OMD_BOOT*/null',()=>JSON.stringify(boot).replace(/</g,'\\u003c'))
    .replace('startEditor();',`const google={script:{host:{close:()=>parent.finish()},run:{
       withSuccessHandler(fn){this.done=fn;return this},
       withFailureHandler(){return this},
       saveMolecule(data){parent.insertDrawing(data);this.done('ok')}
    }}};
    startEditor();
    if(boot.target==='sample'&&!boot.state){aspirin();render();fit();setTool('select')}`);
  dialog.showModal();
}
window.insertDrawing=data=>{
  const d=drawings.find(i=>i.id===data.target);
  const values={state:structuredClone(data.state),url:'data:image/png;base64,'+data.png};
  if(d)Object.assign(d,values);
  else drawings.push({...values,id:'item-'+drawings.length,width:Math.max(48,Math.min(data.width,480))});
  lang=data.lang;language();
};
window.finish=()=>dialog.close();
dialog.onclose=()=>frame.removeAttribute('srcdoc');
$('close').onclick=window.finish;
$('lang').onclick=()=>{lang=lang==='es'?'en':'es';language()};
$('add').onclick=()=>open(null);
$('copy').onclick=async()=>{
  const {bound}=await bundle();
  try{
    await navigator.clipboard.writeText(bound);
    $('copy').textContent=lang==='es'?'Código copiado':'Code copied';
    setTimeout(()=>$('copy').textContent=$('copy').dataset[lang],2600);
  }catch{
    $('manual').hidden=false;$('manual').value=bound;$('manual').select();
  }
};
language();
if(location.hash)document.querySelectorAll('details').forEach(d=>{if('#'+d.id===location.hash)d.open=true});
