const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const env = vm.createContext({ structuredClone, console });
for (const file of ['chem', 'abreviada', 'layout', 'verificar', 'nombres']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file + '.js'), 'utf8'), env);
}

// The first drawing is anonymous until the user asks for its name.
vm.runInContext('aspirin()', env);
assert.equal(vm.runInContext('properties().formula', env), 'C₉H₈O₄');
assert.equal(vm.runInContext('g.name', env), 'Molécula');
assert.match(vm.runInContext('organicName(g).also', env), /aspirina/);

const examples = [
  ['alcohol', 'metanol', 'CH₃ OH'],
  ['aldehyde', 'etanal', 'CH₃ CHO'],
  ['ketone', 'propanona', 'CH₃ CO CH₃'],
  ['acid', 'ácido etanoico', 'CH₃ COOH'],
  ['ester', 'etanoato de metilo', 'CH₃ COO CH₃'],
  ['ether', 'metoximetano', 'CH₃ O CH₃'],
  ['amine', 'metanamina', 'CH₃ NH₂'],
  ['amide', 'etanamida', 'CH₃ CONH₂'],
  ['benz', 'benceno'], ['r3', 'ciclopropano'], ['r4', 'ciclobutano'],
  ['r5', 'ciclopentano'], ['r6', 'ciclohexano']
];

for (const [key, name, labels] of examples) {
  env.key = key;
  for (const layout of ['linear', 'angles']) {
    env.layout = layout;
    const run = script => vm.runInContext(script, env);
    run("g=molecules.blank(); semi=true; abbreviated=false; place(key,{x:0,y:0}); arrange(layout)");
    const structure = run('JSON.stringify(g)');
    const full = run('diagram().markup');
    const condensed = run("abbreviated=true; diagram().labels.filter(Boolean).map(q=>q.title).join(' ')");
    if (layout === 'linear' && labels) assert.equal(condensed, labels, key);
    assert.equal(run('organicName(g).name'), name);
    run('semi=abbreviated=false; diagram()');
    assert.equal(run('semi=true; diagram().markup'), full);
    assert.equal(run('JSON.stringify(g)'), structure);
  }
}
console.log('OK · ' + examples.length + ' estructuras en dos disposiciones y tres vistas');
