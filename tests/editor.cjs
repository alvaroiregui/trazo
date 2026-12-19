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
