const boot = /*OMD_BOOT*/null;
let lang = boot.lang;
const en = {
 'Representación':'Display', 'Esquelética':'Skeletal', 'Semidesarrollada':'Semi-developed', 'Abreviada':'Condensed',
 'Agrupar los átomos de los grupos funcionales':'Condense functional groups',
 'Deshacer (Ctrl/⌘ Z)':'Undo (Ctrl/⌘ Z)', 'Rehacer (Ctrl/⌘ Mayús Z)':'Redo (Ctrl/⌘ Shift Z)',
 'Deshacer':'Undo', 'Rehacer':'Redo', 'Nueva molécula (N)':'New molecule (N)', 'Nueva':'New',
 'Lienzo de dibujo molecular':'Molecular drawing canvas','Acciones de la selección':'Selection actions',
 'Duplicar (Ctrl/⌘ D)':'Duplicate (Ctrl/⌘ D)', 'Duplicar':'Duplicate', 'Borrar selección (Supr)':'Delete selection (Del)', 'Borrar':'Delete',
 'Herramientas de dibujo':'Drawing tools','Seleccionar y mover (V) · Arrastra desde el fondo para seleccionar':'Select and move (V) · Drag from an empty area to select',
 'Borrador (E)':'Eraser (E)', 'Enlace simple (1)':'Single bond (1)', 'Enlace doble (2)':'Double bond (2)', 'Enlace triple (3)':'Triple bond (3)',
 'Carbono (C)':'Carbon (C)','Oxígeno (O)':'Oxygen (O)','Nitrógeno':'Nitrogen','Otros átomos':'Other atoms',
 'Disposición de la cadena':'Chain layout','Alinear la cadena principal':'Straighten the main chain','Lineal':'Linear',
 'Reajustar ángulos y longitudes de enlace':'Adjust bond angles and lengths','Ángulos':'Zigzag', 'Anillos':'Rings',
 'Grupos funcionales':'Functional groups','Ciclopropano':'Cyclopropane','Ciclobutano':'Cyclobutane','Ciclopentano':'Cyclopentane','Ciclohexano':'Cyclohexane','Benceno':'Benzene',
 'Aldehído':'Aldehyde','Cetona':'Ketone','Ácido carboxílico':'Carboxylic acid','Éster':'Ester','Éter':'Ether','Amina':'Amine','Amida':'Amide',
 'Alejar':'Zoom out','Acercar':'Zoom in','Restablecer zoom':'Reset zoom','Centrar y ajustar (F)':'Fit drawing (F)','Centrar y ajustar':'Fit drawing',
 'Cómo dibujar (?)':'Drawing tips (?)','Ayuda':'Help','Disposición, anillos y grupos funcionales':'Layout, rings and functional groups',
 'Cerrar':'Close','Cómo dibujar':'Drawing tips','Cargar ejemplo':'Load example',
 'Pulsa un átomo o un enlace para borrarlo':'Click an atom or bond to erase it',
 'Arrastra para dibujar o pulsa un enlace para cambiarlo':'Drag to draw or click a bond to change it',
 'Pulsa un átomo para sustituirlo o un hueco para añadirlo':'Click an atom to replace it or an empty spot to add one',
 'Pulsa un átomo para unirlo o un hueco para colocarlo':'Click an atom to attach or an empty spot to place',
 'El átomo no admite tantos enlaces.':'That atom cannot form this many bonds.',
 'Cadena lineal activada':'Linear chains enabled','Ángulos activados':'Zigzag chains enabled',
 'No hay espacio para otra copia en este dibujo.':'There is no room for another copy in this drawing.',
 'Deja espacio entre los átomos.':'Leave space between atoms.',
 'Cambia a Semidesarrollada para sustituir un átomo de este grupo.':'Switch to Semi-developed to replace an atom in this group.',
 'Pulsa sobre un átomo o en un hueco.':'Click an atom or an empty spot.',
 'Pulsa un vértice para unir el grupo.':'Click a vertex to attach the group.',
 'Insertar':'Insert', 'Actualizar':'Update', 'Guardando…':'Saving…'
};
const tr = s => lang === 'en' && Object.hasOwn(en,s) ? en[s] : s;
const tips = [
 ['Elige un enlace y arrastra para dibujar. Pulsa un extremo para alargar la cadena.','Choose a bond and drag to draw. Click an endpoint to extend the chain.'],
 ['Elige un átomo, anillo o grupo y pulsa en el lienzo. Para unir un grupo, pulsa un átomo. Los hidrógenos se ajustan solos.','Choose an atom, ring or group and click the canvas. To attach a group, click an atom. Hydrogens adjust automatically.'],
 ['Abreviada agrupa los átomos en etiquetas como CHO y COOH. Usa Semidesarrollada para modificar los átomos de un grupo.','Condensed combines atoms into labels such as CHO and COOH. Use Semi-developed to edit individual atoms.'],
 ['Con el puntero (V), arrastra un recuadro para mover, duplicar o borrar. Haz doble clic para seleccionar una molécula entera.','With the pointer (V), drag a rectangle to move, duplicate or delete. Double-click to select a whole molecule.'],
 ['Para volver a editar, selecciona la imagen en línea en el documento original y elige «Editar molécula seleccionada» en el menú del complemento. Conserva el título alternativo.','To edit again, select the inline image in the original document and choose “Edit selected molecule” from the add-on menu. Keep the alt title intact.']
];
const errors = {
 changed:['Ha cambiado la selección o la pestaña. Vuelve a seleccionar la imagen y abre el editor.', 'Selection or tab changed. Reselect the image and reopen the editor.'],
 cursor:['Coloca el cursor en un párrafo y vuelve a intentarlo.', 'Place the cursor in a paragraph and try again.'],
 storage:['No queda espacio para más dibujos en este documento.', 'There is no more space for drawings in this document.'],
 busy:['El documento está ocupado. Vuelve a intentarlo.', 'The document is busy. Please try again.'],
 size:['El dibujo es demasiado complejo. Prueba a dividirlo.', 'This drawing is too complex. Try splitting it.'],
 invalid:['Revisa la estructura o reduce el tamaño del dibujo.', 'Check the structure or reduce the size of the drawing.'],
 write:['No se pudo guardar la imagen. Comprueba los permisos y la posición del cursor.', 'Could not save the image. Check permissions and cursor position.'],
 network:['No se pudo confirmar el cambio. Comprueba el documento antes de reintentar.', 'Could not confirm the change. Check the document before retrying.']
};
function pair(values) {return values[lang === 'es' ? 0 : 1]}
function startEditor() {
  const translations = [];
  const nodes = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode, value = node.textContent.trim();
    if (Object.hasOwn(en,value)) translations.push(()=>node.textContent=tr(value));
  }
  for(const node of document.querySelectorAll('[title],[aria-label]')) {
    for(const a of ['title','aria-label']) {
      const value = node.getAttribute(a);
      if (value && Object.hasOwn(en,value)) translations.push(()=>node.setAttribute(a,tr(value)));
    }
  }
  function language() {
    document.documentElement.lang=lang;
    translations.forEach(f=>f());
    $('tips').replaceChildren(...tips.map(t=>{const p=document.createElement('p');p.textContent=pair(t);return p}));
    $('language').textContent=lang==='es'?'EN':'ES';
    $('language').title=lang==='es'?'English':'Español';
    $('export').textContent=tr(boot.target?'Actualizar':'Insertar');
    $('toast').hidden=true;
    const previous=selection;
    setTool(tool);selection=previous;highlight(selection);
  }
  $('language').onclick=()=>{lang=lang==='es'?'en':'es';language();fit()};
  const state=boot.state;
  if(state && !valid(state.g)) throw Error('Invalid drawing');
  g=state ? state.g : molecules.blank();
  semi=!!state?.semi;abbreviated=!!state?.abbreviated;
  render();setTool(state?'select':'1');language();fit();
  $('export').onclick=sendDrawing;
}
function readPng(blob) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=reject;reader.readAsDataURL(blob);
  });
}
async function sendDrawing() {
  if(!g.atoms.length||drag||$('export').disabled)return;
  const previous=$('export').textContent;
  $('export').disabled=true;$('export').textContent=tr('Guardando…');
  document.querySelector('main').inert=true; document.querySelector('header').inert=true;
  function failed(reason) {
    document.querySelector('main').inert=false;document.querySelector('header').inert=false;
    $('export').disabled=false;$('export').textContent=previous;
    notify(pair(errors[reason]||errors.network));
  }
  try {
    const state=structuredClone({g,semi,abbreviated});
    const width=Math.round((scene.w+46)*(semi?.66:.48));
    const png=await readPng(await raster(exportVector(scene,true)));
    const request={state,width,png,lang,target:boot.target,tab:boot.tab};
    google.script.run.withSuccessHandler(code=>{
      if(code==='ok')google.script.host.close();else failed(code);
    }).withFailureHandler(()=>failed('network')).saveMolecule(request);
  } catch(e) {failed('invalid')}
}
