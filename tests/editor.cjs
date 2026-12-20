const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const env = vm.createContext({ structuredClone, console });
for (const file of ['chem', 'abreviada', 'layout']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file + '.js'), 'utf8'), env);
}

vm.runInContext('aspirin()', env);
assert(vm.runInContext('valid(g) && component(0).size === 13', env));

const examples = [
  ['alcohol', 'CH₃ OH'], ['aldehyde', 'CH₃ CHO'],
  ['ketone', 'CH₃ CO CH₃'], ['acid', 'CH₃ COOH'],
  ['ester', 'CH₃ COO CH₃'], ['ether', 'CH₃ O CH₃'],
  ['amine', 'CH₃ NH₂'], ['amide', 'CH₃ CONH₂'],
  ['benz'], ['r3'], ['r4'], ['r5'], ['r6']
];

for (const [key, labels] of examples) {
  env.key = key;
  for (const layout of ['linear', 'angles']) {
    env.layout = layout;
    const run = script => vm.runInContext(script, env);
    run("g=molecules.blank(); semi=true; abbreviated=false; place(key,{x:0,y:0}); arrange(layout)");
    const structure = run('JSON.stringify(g)');
    const full = run('diagram().markup');
    const condensed = run("abbreviated=true; diagram().labels.filter(Boolean).map(q=>q.title).join(' ')");
    if (layout === 'linear' && labels) assert.equal(condensed, labels, key);
    assert(run('valid(g) && component(0).size === g.atoms.length'));
    if (!labels) {
      const size = key === 'benz' ? 6 : Number(key.slice(1));
      assert.equal(run('g.atoms.length'), size);
      assert.equal(run('g.bonds.length'), size);
      assert.equal(run('g.bonds.filter(e=>e.n===2).length'), key === 'benz' ? 3 : 0);
    }
    run('semi=abbreviated=false; diagram()');
    assert.equal(run('semi=true; diagram().markup'), full);
    assert.equal(run('JSON.stringify(g)'), structure);
  }
}
console.log('OK · ' + examples.length + ' estructuras en dos disposiciones y tres vistas');

const run = script => vm.runInContext(script, env);
run(`semi=true; abbreviated=false; g=molecules.blank();
     atom({x:0,y:0});add(0,-30);add(1,30);add(2,-30);add(3,30);add(2,90);add(5,15)`);
const branch = run('diagram()');
assert.match(branch.labels[0].markup, />CH₃<\/text>$/);
assert.match(branch.labels[5].markup, />CH₂<\/text>$/);
assert.match(branch.labels[2].markup, />CH<\/text>$/);
assert.equal(branch.labels[2].cy, branch.points[2].y);
const strokes = [...branch.markup.matchAll(/<path d="M([^ ]+) ([^L]+)L([^ ]+) ([^"]+)"/g)];
for (const i of [1,3]) {
  const box = branch.labels[i], p = branch.points[i];
  assert.match(box.markup, />CH₂<\/text>/);
  // Both diagonals must clear the full width of CH₂, including its subscript.
  assert(+strokes[i-1][3] <= p.x - 25);
  assert(+strokes[i][1] >= p.x + 25);
}

for (const [order,expected] of [[1,'CH₃'],[2,'CH₂'],[3,'CH']]) {
  for (let angle = 0; angle < 360; angle += 15) {
    const pair = run(`g=molecules.blank();atom({x:0,y:0});add(0,${angle},'C',${order});diagram()`);
    for (const q of pair.labels) assert(q.markup.includes('>'+expected+'</text>'));
    assert.equal((pair.markup.match(/<path /g)||[]).length,order);
  }
}

for (const layout of ['linear','angles']) {
  env.layout = layout;
  run("g=molecules.blank();g.layout=layout;place('acid',{x:0,y:0})");
  const oh = run('g.atoms[3]');
  run("g=molecules.blank();g.layout=layout;place('aldehyde',{x:0,y:0})");
  const saved = run('JSON.stringify(g)');
  const view = run('diagram()');
  assert.match(view.markup, />C<\/text>/);
  assert.match(view.markup, />H<\/text>/);
  assert.equal((view.markup.match(/<path /g)||[]).length,4);
  const [h] = view.labels[1].attached;
  assert(Math.hypot(h.cx-oh.x,h.cy-oh.y)<1e-6);
  assert(view.r >= h.cx+h.rx && view.b >= h.cy+h.ry);
  assert.equal(run('JSON.stringify(g)'),saved);
  assert.doesNotMatch(run('semi=false;diagram().markup'),/>H<\/text>/);
  assert.match(run('semi=abbreviated=true;diagram().markup'),/>CHO<\/text>/);
  run('abbreviated=false');
}
run("g=molecules.blank();atom({x:0,y:0});add(0,-90,'O',2)");
assert.equal(run('diagram().labels[0].attached.length'),2);
run("add(0,0,'O')");
assert.doesNotMatch(run('diagram().markup'),/>H<\/text>/);
console.log('OK · Márgenes de CH₂, CH horizontal y enlaces C–H de aldehídos');

// The descending diagonal in abbreviated butanal used to touch the first ₂.
run(`g=molecules.blank();g.layout='angles';atom({x:0,y:0});
     add(0,-30);add(1,30);group(null,2,'aldehyde',-30)`);
const expanded = run('diagram()');
const compact = run('abbreviated=true;diagram()');
assert.equal(compact.labels.filter(Boolean).map(q=>q.title).join(' '),'CH₃ CH₂ CH₂ CHO');
const diagonal = [...compact.markup.matchAll(/<path d="M([^ ]+) [^"]+"\/>/g)][1];
assert(Number(diagonal[1]) >= compact.points[1].x + 25);
assert(expanded.markup.includes(diagonal[0]));
assert.equal(run('abbreviated=false;diagram().markup'),expanded.markup);
console.log('OK · Separación del subíndice en el butanal abreviado');

// Compare the visible lines after clipping, not distances between atom centers.
const lengths = view => Array.from(view.markup.matchAll(/<path d="M([^ ]+) ([^L]+)L([^ ]+) ([^"]+)"\/>/g),
  ([,x,y,u,v])=>Math.hypot(u-x,v-y));
function checkHalf(strokes) {
  const full = run('delete g.shortBonds;diagram()');
  const short = run('g.shortBonds=true;diagram()');
  const a = lengths(full), b = lengths(short);
  assert.equal(a.length,strokes);
  assert.equal(b.length,a.length);
  a.forEach((length,i)=>assert(Math.abs(length/2-b[i])<1e-6, `Trazo ${i}: ${length} → ${b[i]}`));
  assert.equal(run('delete g.shortBonds;diagram().markup'),full.markup);
}
for (const mode of ['semi=abbreviated=false','semi=true;abbreviated=false','semi=abbreviated=true']) {
  run(mode);
  run(`g=molecules.blank();g.layout='linear';atom({x:0,y:0});
       for(let i=0;i<5;i++)add(i,0);add(2,-90);add(4,-90)`);
  for (const shape of ['linear','angles']) {
    run(`arrange('${shape}')`);
    checkHalf(7);
  }
  run(`g=molecules.blank();atom({x:0,y:0});add(0,0);add(1,0,'C',2);add(2,0);add(3,0,'C',3)`);
  checkHalf(7);
  run("g=molecules.blank();g.layout='linear';place('aldehyde',{x:0,y:0})");
  checkHalf(run('abbreviated')?1:run('semi')?4:3);
  for (const [el,order] of [['O',1],['O',2],['N',1],['N',2],['N',3],['Cl',1],['S',2],['C',2],['C',3]]) {
    for (const angle of [0,30,45,90,150,210,315]) {
      run(`g=molecules.blank();atom({x:0,y:0});add(0,${angle},'${el}',${order})`);
      // A condensed CHO or CN has no visible internal bond.
      if(run('projectedStructure().links[0]')) checkHalf(el==='O'&&order===2&&run('semi')?4:order);
    }
  }
  run('aspirin()');
  const original=run('JSON.stringify(g)');
  assert(run('g.shortBonds=true;diagram().points.every(p=>Number.isFinite(p.x+p.y))'));
  assert.equal(run('delete g.shortBonds;JSON.stringify(g)'),original);
}
run("semi=abbreviated=false;g=molecules.blank();ring({x:0,y:0},6)");
checkHalf(6);
run("g=molecules.blank();ring({x:0,y:0},6,true);add(0,-90)");
checkHalf(10);
console.log('OK · Acortar enlaces · ramificaciones, anillos, enlaces múltiples y heteroátomos');
