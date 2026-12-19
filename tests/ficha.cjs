'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const env=vm.createContext({console,structuredClone});
for(const f of ['chem','abreviada','layout','verificar','nombres','banco']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8'),env)
}
const w=vm.runInContext('aspirin();semi=true;abbreviated=true;worksheets',env);
const state=()=>vm.runInContext('JSON.stringify([g,semi,abbreviated])',env);
const initial=state(),names=new Set(),molecules=new Set();
// Independently identify each connected tree or single-ring graph. Ignore
// which of the two equivalent Kekulé arrangements was used for benzene.
function fingerprint(graph,aromatic){
 const adj=graph.atoms.map(()=>[]);
 for(const {a,b,n} of graph.bonds){
  const order=aromatic&&a<6&&b<6?'a':n;
  adj[a].push([b,order]);adj[b].push([a,order])
 }
 function visit(i,from,path){
  if(path.includes(i))return '@'+path.indexOf(i);
  const next=path.concat(i);
  return graph.atoms[i].el+'('+adj[i].filter(([j])=>j!==from)
   .map(([j,n])=>n+visit(j,i,next)).sort().join('')+')'
 }
 return adj.map((_,i)=>visit(i,-1,[])).sort()[0]
}
for(const entry of w.catalog){
 const item=w.resolve(entry);
 assert(item,entry.kind);
 const {kind,shape,length,count,graph,name}=item;
 assert(env.valid(graph),name);
 assert(!names.has(name),name);names.add(name);
 const key=fingerprint(graph,shape==='aromatic');
 assert(!molecules.has(key),name);molecules.add(key);
 const carbon=i=>graph.atoms[i].el==='C';
 assert.equal(graph.atoms.filter(x=>x.el==='C').length,count,name);
 assert.equal(graph.bonds.length,graph.atoms.length-(shape==='open'?1:0),name);
 assert.equal(length,count<=(shape==='aromatic'?8:6)?'short':count<=(shape==='aromatic'?10:9)?'medium':'long');
 if(shape==='aromatic')assert.equal(graph.bonds.slice(0,6).filter(e=>e.n===2).length,3);
 if(shape==='open')for(let i=0;i<graph.atoms.length;i++){
  assert(graph.bonds.filter(({a,b})=>a===i&&carbon(b)||b===i&&carbon(a)).length<=2,name)
 }
 const bonds=graph.bonds.filter(e=>carbon(e.a)&&carbon(e.b)&&!(shape==='aromatic'&&e.a<6&&e.b<6));
 assert.equal(bonds.some(e=>e.n===2),kind==='double',name);
 assert.equal(bonds.some(e=>e.n===3),kind==='triple',name);
 const has=el=>graph.atoms.some(a=>a.el===el);
 assert.equal(has('N'),['amine','amide','nitrile'].includes(kind),name);
 assert.equal(has('O'),['alcohol','phenol','acid','amide','ether','ester','aldehyde','ketone'].includes(kind),name);
 assert.equal(graph.atoms.some(a=>['F','Cl','Br','I'].includes(a.el)),kind==='halogen',name);
 if(kind==='phenol')assert.equal(shape,'aromatic');
 for(const mode of ['semi','abbr','skeleton']){
  const {graph:m,picture:p}=w.draw(item,mode);
  assert(env.valid(m)&&p.w>0&&p.h>0&&!p.markup.includes('NaN'),name);
  assert.equal((p.markup.match(/<path/g)||[]).length,p.links.reduce((s,e)=>s+(e?.n||0),0),mode+' '+name);
  const labels=p.labels.filter(Boolean);
  for(const [i,a] of labels.entries())for(const b of labels.slice(i+1)){
   assert(Math.abs(a.cx-b.cx)>=a.rx+b.rx-5||Math.abs(a.cy-b.cy)>=a.ry+b.ry-4,mode+' '+name)
  }
 }
}
assert.equal(state(),initial);
assert.equal(names.size,3114);
for(const expected of ['fenol','fenilmetanol','etanol','ácido benzoico','ciclopenteno','metoxietano','but-2-ino','metanamida','benzoato de metilo','propanona'])assert(names.has(expected),expected);
for(const count of [5,10,20]){
 const opts={count,shape:['open','cycle'],length:['short','medium'],kind:['alcohol','ester','acid']};
 const first=w.generate(opts),second=w.generate(opts,first.map(x=>x.name));
 assert.equal(first.length,count);assert.equal(second.length,count);
 assert.equal(new Set(first.concat(second).map(x=>x.name)).size,2*count);
 for(const x of first.concat(second))assert(opts.shape.includes(x.shape)&&opts.kind.includes(x.kind)&&opts.length.includes(x.length));
 assert.equal(new Set(first.map(x=>x.kind)).size,3);
 const mixed=w.generate({count});
 assert.equal(new Set(mixed.map(x=>x.shape)).size,3);
 assert.equal(new Set(mixed.map(x=>x.length)).size,3)
}
assert.equal(w.generate({count:20,shape:['open'],length:['short'],kind:['simple']}).length,6);
assert.equal(w.generate({count:5,shape:['cycle'],kind:['phenol']}).length,0);
console.log('OK · '+names.size+' estructuras diferentes en tres vistas, filtros, variedad y conservación del lienzo');
