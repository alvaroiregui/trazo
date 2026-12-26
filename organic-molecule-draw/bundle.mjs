// Bundle local Organic Draw sources. The resulting editor makes no external requests.
export const sources=['../index.html','../style.css','../chem.js','../abreviada.js','../layout.js','../editor.js','client.js','addon.css','Code.gs'];
export function build([base,css,chem,compact,layout,editor,client,styles,server]) {
  const change=(s,match,replacement)=>{
    const next=s.replace(match,()=>replacement);
    if(next===s)throw Error('Missing Organic Draw hook '+match);
    return next;
  };
  let body=base.slice(base.indexOf('<header>'),base.indexOf('<div class="popup float" id="menu"'));
  body=change(body,/ <div class="brand">.*\n/,' <button id="language" type="button">EN</button>\n');
  body=change(body,/ <button id="export".*\n/,' <button id="export" disabled></button>\n');
  body=change(body,/ <button id="copySelection".*\n/,'');
  body+='<dialog id="guide"><button class="close" data-icon="x" aria-label="Cerrar"></button><h2>Cómo dibujar</h2><div id="tips"></div><button id="example">Cargar ejemplo</button></dialog>';
  let js=editor.slice(0,editor.indexOf('function download('))+
    editor.slice(editor.indexOf('function exportVector('),editor.indexOf("$('png').onclick"));
  for (const [hook,code] of [
    [",storageKey='organic-draw:v1'",''],
    [/function saveLocal\(\).*\n/,''],
    [/saveLocal\(\)/g,''],
    [/function closePop\(\).*/, "function closePop(){$('elements').hidden=true;$('palette').classList.remove('show')}"],
    [/^\$\('export'\).*/m,''],
    [/^.*copySelection\(\).*$/m,''],
    ["['svg','png','copy'].forEach(k=>$(k).disabled=!g.atoms.length);","$('export').disabled=!g.atoms.length;"],
    ["transparent=$('transparent').checked","transparent=true"],
    ["$('toast').textContent=msg","$('toast').textContent=tr(msg)"],
    ['2400)','5500)'],
    ["$('hint').textContent=t===", "$('hint').textContent=tr(t==="],
    ["un hueco para colocarlo';", "un hueco para colocarlo');"],
    ["if(e.target.tagName==='INPUT'", "if(document.querySelector('main').inert||e.target.tagName==='INPUT'"]
  ]) js=change(js,hook,code);
  const html='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Organic Molecule Draw</title><style>'+
    css+'\n'+styles+'</style></head><body>'+body+'<script>\n'+[chem,compact,layout,client,js,'startEditor();'].join('\n;\n')+'\n</script></body></html>\n';
  if(!html.includes('/*OMD_BOOT*/null') || html.includes('localStorage') || !html.includes('async function raster'))throw Error('Unexpected bundle');
  const single=change(server,"HtmlService.createHtmlOutputFromFile('Editor').getContent()",JSON.stringify(html));
  return {html,single, bound:change(single,'DocumentApp.getUi().createAddonMenu()', 'DocumentApp.getUi().createMenu(NAME_)')};
}
