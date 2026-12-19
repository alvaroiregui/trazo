'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const env=vm.createContext({console});
for(const f of ['chem.js','verificar.js','nombres.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),env);
}

// Enumerate non-isomorphic unlabelled carbon trees with edge orders 1..3.
// Every tree is obtainable by adding one leaf to a smaller tree. Use the
// centre(s) of the tree to remove duplicates, ignoring stereochemistry.
function code(m){
 const adj=m.atoms.map(()=>[]);
 for(const {a,b,n} of m.bonds){adj[a].push([b,n]);adj[b].push([a,n])}
 const degree=adj.map(l=>l.length);
 let core=adj.map((_,i)=>i);
 while(core.length>2){
  const leaves=core.filter(i=>degree[i]===1);
  core=core.filter(i=>degree[i]>1);
  for(const i of leaves)for(const [j] of adj[i])degree[j]--;
 }
 function branch(i,parent){
  return '['+adj[i].filter(([j])=>j!==parent).map(([j,n])=>n+branch(j,i)).sort().join('')+']'
 }
 return core.map(i=>branch(i,-1)).sort()[0]
}
function carbon(){return {el:'C',x:0,y:0}}
const first={name:'Molécula',atoms:[carbon()],bonds:[]};
let graphs=[first],total=0;
const names=new Set();
const counts=[0,1,3,4,12,27,84,247,826,2777,9868];
for(let size=1;size<counts.length;size++){
 assert.equal(graphs.length,counts[size],'Cobertura de C'+size);
 const next=new Map();
 for(const m of graphs){
  const r=env.organicName(m);
  assert(r.name&&r.checked,JSON.stringify(m.bonds)+' '+r.error);
  assert(!names.has(r.name),'Dos estructuras diferentes comparten el nombre '+r.name);
  names.add(r.name);
  // Change the atom ids, coordinates, edge direction and bond order in the file.
  const scrambled={
   ...m,atoms:m.atoms.map((a,i)=>({...a,x:73*i,y:-29*i})),
   bonds:m.bonds.map(({a,b,n})=>({a:(b+1)%size,b:(a+1)%size,n})).reverse()
  };
  assert.equal(env.organicName(scrambled).name,r.name);
  total++;
  if(size===counts.length-1)continue;
  const free=m.atoms.map(()=>4);
  for(const {a,b,n} of m.bonds){free[a]-=n;free[b]-=n}
  for(let a=0;a<size;a++)for(let n=1;n<=Math.min(free[a],3);n++){
   const child={...m,atoms:m.atoms.concat(carbon()),bonds:m.bonds.concat({a,b:size,n})};
   next.set(code(child),child)
  }
 }
 console.log('C'+size+' · '+graphs.length);
 graphs=[...next.values()]
}
console.log('OK · '+total+' hidrocarburos de cadena abierta, sin colisiones');
