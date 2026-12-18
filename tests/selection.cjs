const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const listeners = {};
function element() {
  return {
    style: {}, classList: {remove() {}}, innerHTML: '',
    offsetWidth: 56, offsetHeight: 44, offsetLeft: 26, clientWidth: 1400, clientHeight: 800,
    setAttribute(k,v) {this[k]=v}, querySelector: element, addEventListener() {},
    click() {this.onclick()}, showModal() {this.open=true}, close() {this.open=false},
    getBoundingClientRect() {return {left:0,top:76}}, setPointerCapture() {}
  };
}
const ui = Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,element()]));
Object.assign(ui.palette,{offsetWidth:248,offsetLeft:1126});
ui.selectionMenu.offsetWidth=305;
const document = {
  getElementById: id=>ui[id], querySelectorAll: ()=>[],
  addEventListener(type,fn) {listeners[type]=fn}
};
const env = vm.createContext({document,window:document,structuredClone,matchMedia:()=>({matches:false})});
const run = code=>vm.runInContext(code,env);
for (const [,file] of html.matchAll(/script src="([a-z]+\.js)/g)) run(read(file));

const key = (key,modifiers={})=>listeners.keydown({key,target:ui.board,preventDefault(){},...modifiers});
function pointer({x,y},options) {
  return {
    pointerId:1,button:0,pointerType:'mouse',...options,
    clientX:run('origin.x')+(x-run('center.x'))*run('scale'),
    clientY:76+run('origin.y')+(y-run('center.y'))*run('scale')
  };
}
function drag(from,to,options) {
  ui.board.onpointerdown(pointer(from,options));
  ui.board.onpointermove(pointer(to,options));
  ui.board.onpointerup(pointer(to,options));
}
const graph = ()=>run('JSON.stringify(g)');
const aspirin = graph();
for (const mode of ['skeleton','semi','abbr']) {
  ui[mode].click();
  ui.out.click();
  const box=run('scene');
  drag({x:box.r+30,y:box.b+30},{x:box.l-30,y:box.t-30});
  assert.equal(run('selection.ids.size'),13);
  assert.equal(ui.selectionMenu.hidden,false);
  assert.equal(ui.selectionName.hidden,false);
  assert.equal(graph(),aspirin);
  ui.duplicate.click();
  const pair=graph();
  assert.equal(ui.formula.textContent,'2 estructuras');
  assert(run('valid(g)&&component(0).size===13&&component(13).size===13'));
  assert(run('selection.ids.has(13)&&!selection.ids.has(0)'));
  assert(run('g.bonds.slice(13).every(({a,b,n},i)=>a===13+g.bonds[i].a&&b===13+g.bonds[i].b&&n===g.bonds[i].n)'));
  ui.selectionName.click();
  assert.match(ui.nameNote.textContent,/aspirina/);
  assert.match(ui.nameKind.textContent,/C₉H₈O₄/);
  ui.closeName.click();
  assert.equal(graph(),pair);
  const {x,y}=run('scene.points[13]');
  drag({x,y},{x:x+20,y:y+30});
  assert(run('g.atoms.slice(13).every((a,i)=>Math.abs(a.x-historyBack.at(-1).atoms[i+13].x-20)<1e-6&&Math.abs(a.y-historyBack.at(-1).atoms[i+13].y-30)<1e-6)'));
  ui.deleteSelection.click();
  assert.equal(graph(),aspirin);
  assert(ui.selectionMenu.hidden);
  ui.undo.click();ui.undo.click();
  assert.equal(graph(),pair);
  ui.undo.click();
  assert.equal(graph(),aspirin);
  ui.redo.click();
  assert.equal(graph(),pair);
  ui.board.ondblclick(pointer(run('scene.points[0]')));
  key('Delete');
  assert.equal(run('g.atoms.length'),13);
  assert(run('valid(g)&&component(0).size===13'));
  ui.undo.click();ui.undo.click();
  assert.equal(graph(),aspirin);
}
const {x,y}=run('scene.points[10]');
drag({x:x-40,y:y-30},{x:x+40,y:y+30});
assert.equal(run('selection.ids.size'),3);
assert(ui.selectionName.hidden);
key('d',{metaKey:true});
assert(run('valid(g)&&g.atoms.length===16&&component(13).size===3'));
key('Backspace');
assert.equal(graph(),aspirin);
key('a',{ctrlKey:true});
key('d',{ctrlKey:true});
assert.equal(run('g.atoms.length'),26);
key('Escape');
assert(ui.selectionMenu.hidden);
ui.undo.click();
for (const options of [{pointerType:'touch'},{shiftKey:true},{button:1}]) {
  const x=run('center.x');
  drag({x:-420,y:-200},{x:-385,y:-180},options);
  assert(Math.abs(run('center.x')-x+35)<1e-6);
  assert(ui.selectionMenu.hidden);
  assert.equal(graph(),aspirin);
}
console.log('OK · Selección, copia, nombre, movimiento, borrado, historial y desplazamiento');
