/** @OnlyCurrentDoc */
const NAME_ = 'Organic Molecule Draw';
const KEY_ = 'omd:1:';
const LABEL_ = NAME_ + ' · ';

function spanish_() {
  return /^es/i.test(Session.getActiveUserLocale());
}

function onInstall(e) { onOpen(e); }
function onOpen(e) {
  const es = spanish_();
  DocumentApp.getUi().createAddonMenu()
    .addItem(es ? 'Dibujar molécula' : 'Draw molecule', 'drawMolecule')
    .addItem(es ? 'Editar molécula seleccionada' : 'Edit selected molecule', 'editMolecule')
    .addSeparator()
    .addItem(es ? 'Ayuda' : 'Help', 'helpMolecule')
    .addToUi();
}

function helpMolecule() {
  const ui = DocumentApp.getUi();
  ui.alert(NAME_, spanish_()
    ? 'Coloca el cursor y elige «Dibujar molécula». Para modificar una estructura, selecciona solo su imagen en línea y elige «Editar molécula seleccionada».\n\nLa edición requiere el documento original, el mismo complemento y el título alternativo de la imagen. Puedes cambiar la descripción. Pulsa ? en el editor para ver cómo dibujar.\n\nGratuito y sin publicidad. Basado en Organic Draw, de Álvaro Iregui.'
    : 'Place the cursor and choose “Draw molecule”. To make changes, select only the inline image and choose “Edit selected molecule”.\n\nEditing requires the original document, the same add-on and the image’s alt title. You can change the description. Press ? in the editor for drawing tips.\n\nFree and ad-free. Based on Organic Draw by Álvaro Iregui.', ui.ButtonSet.OK);
}

function drawMolecule() { openEditor_(false); }
function editMolecule() { openEditor_(true); }

function page_() {
  return HtmlService.createHtmlOutputFromFile('Editor').getContent();
}

function openEditor_(editing) {
  const doc = DocumentApp.getActiveDocument(), ui = DocumentApp.getUi();
  const es = spanish_(), tab = doc.getActiveTab().getId();
  let state = null, target = null;
  if (editing) {
    const current = selected_(doc);
    if (!current) {
      ui.alert(es ? 'Selecciona solo una imagen en línea creada con Organic Molecule Draw.' :
        'Select one inline image created with Organic Molecule Draw.'); return;
    }
    target = current.id;
    try {
      const encoded = PropertiesService.getDocumentProperties().getProperty(KEY_ + target);
      const blob = Utilities.newBlob(Utilities.base64Decode(encoded), 'application/x-gzip');
      state = clean_(JSON.parse(Utilities.ungzip(blob).getDataAsString('UTF-8')));
    } catch (e) {
      ui.alert(es ? 'No se encontró el dibujo editable. Prueba en el documento original con el mismo complemento.' :
        'Drawing data unavailable. Try the original document with the same add-on.'); return;
    }
  } else if (!doc.getCursor()) {
    ui.alert(es ? 'Coloca el cursor donde quieras insertar la imagen, sin seleccionar texto.' :
      'Place the cursor where you want the image, without selecting text.'); return;
  }
  const json = JSON.stringify({state, target, tab, lang: es ? 'es' : 'en'}).replace(/</g, '\\u003c');
  const html = page_().replace('/*OMD_BOOT*/null', () => json);
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(1080).setHeight(660), NAME_);
}

// Only the selected inline image can be changed. Do not search the document by title.
function selected_(doc) {
  const selection = doc.getSelection();
  if (!selection) return null;
  const items = selection.getRangeElements();
  if (items.length !== 1 || items[0].isPartial()) return null;
  const el = items[0].getElement();
  if (el.getType() !== DocumentApp.ElementType.INLINE_IMAGE) return null;
  const image = el.asInlineImage(), title = image.getAltTitle() || '';
  if (!title.startsWith(LABEL_)) return null;
  const id = title.slice(LABEL_.length);
  return /^[a-f0-9-]{36}$/i.test(id) ? {image, id} : null;
}

// Serialize only supported graph data. User-supplied markup is never embedded.
function clean_(s) {
  const m = s && s.g;
  if (!m || !Array.isArray(m.atoms) || !m.atoms.length || m.atoms.length > 800 ||
      !Array.isArray(m.bonds) || m.bonds.length > 1200 ||
      ![undefined, 'linear', 'angles'].includes(m.layout)) throw Error('GRAPH');
  const capacity = {C:4, O:2, N:3, F:1, Cl:1, Br:1, I:1, S:2};
  const remaining = [], seen = new Set();
  const atoms = m.atoms.map(({x,y,el}) => {
    if (typeof el !== 'string' || !Object.prototype.hasOwnProperty.call(capacity, el) ||
        ![x,y].every(v => Number.isFinite(v) && Math.abs(v) < 100000)) throw Error('ATOM');
    remaining.push(capacity[el]);
    return {x, y, el};
  });
  const bonds = m.bonds.map(({a,b,n}) => {
    if (![a,b].every(i => Number.isInteger(i) && i >= 0 && i < atoms.length) ||
        a === b || ![1,2,3].includes(n)) throw Error('BOND');
    const key = Math.min(a,b) + ':' + Math.max(a,b);
    if (seen.has(key) || (remaining[a] -= n) < 0 || (remaining[b] -= n) < 0) throw Error('VALENCE');
    seen.add(key);
    return {a,b,n};
  });
  const graph = {name:'Molecule', atoms, bonds};
  if (m.layout) graph.layout = m.layout;
  return {g:graph, semi:s.semi === true || s.abbreviated === true, abbreviated:s.abbreviated === true};
}

function png_(b64) {
  if (typeof b64 !== 'string' || b64.length > 8000000 || !b64.startsWith('iVBORw0KGgo')) throw Error('PNG');
  const bytes = Utilities.base64Decode(b64);
  const number = i => bytes.slice(i,i+4).reduce((n,x) => n*256 + (x & 255), 0);
  const width = number(16), height = number(20);
  if (bytes.length < 45 || number(12) !== 0x49484452 || !width || !height || Math.max(width,height) > 4096) throw Error('SIZE');
  return {blob:Utilities.newBlob(bytes,'image/png','molecule.png'), ratio:height/width};
}

function saveMolecule(request) {
  let state, png, encoded;
  try {
    state = clean_(request.state);
    png = png_(request.png);
    encoded = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(state),'application/json')).getBytes());
    if (encoded.length > 9000) return 'size';
  } catch (e) { return 'invalid'; }
  const lock = LockService.getDocumentLock();
  if (!lock || !lock.tryLock(5000)) return 'busy';
  try {
    const doc = DocumentApp.getActiveDocument();
    if (doc.getActiveTab().getId() !== request.tab) return 'changed';
    let old, cursor, parent, index;
    const store = PropertiesService.getDocumentProperties();
    if (request.target !== null) {
      const selected = selected_(doc);
      if (!selected || selected.id !== request.target || !store.getProperty(KEY_ + selected.id)) return 'changed';
      old = selected.image;
      parent = old.getParent();
      const type = parent.getType();
      if (type !== DocumentApp.ElementType.PARAGRAPH && type !== DocumentApp.ElementType.LIST_ITEM) return 'changed';
      index = parent.getChildIndex(old);
      if (index < 0) return 'changed';
    } else {
      cursor = doc.getCursor();
      if (!cursor) return 'cursor';
    }
    const preference = Number(request.width);
    const width = old ? old.getWidth() : Math.max(32, Math.min(540, Math.round(preference) || 250, Math.floor(480 / png.ratio)));
    const height = Math.max(1, Math.round(width * png.ratio));
    const alt = old && old.getAltDescription() || (request.lang === 'es' ? 'Estructura molecular' : 'Molecular structure');
    const link = old && old.getLinkUrl();
    // Immutable revisions allow Undo and duplicated images to keep their own drawings.
    const id = Utilities.getUuid();
    try { store.setProperty(KEY_ + id, encoded); } catch (e) { return 'storage'; }
    let fresh;
    try {
      fresh = old ? parent.insertInlineImage(index, png.blob) : cursor.insertInlineImage(png.blob);
      if (!fresh) throw Error('INSERT');
      fresh.setWidth(width).setHeight(height).setAltTitle(LABEL_ + id).setAltDescription(alt);
      if (link) fresh.setLinkUrl(link);
      if (fresh.getAltTitle() !== LABEL_ + id) throw Error('META');
      if (old) old.removeFromParent();
      return 'ok';
    } catch (e) {
      if (fresh) fresh.removeFromParent();
      store.deleteProperty(KEY_ + id);
      return 'write';
    }
  } finally { lock.releaseLock(); }
}
