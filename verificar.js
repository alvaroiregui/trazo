"use strict";
// Independent guard for acyclic hydrocarbons. Read only the final Spanish
// name and the input graph. No parent choices or helpers from nombres.js.
function verifyHydrocarbon(m,name){
 const reject=reason=>({ok:false,reason});
 if(!m.atoms.length||m.atoms.some(a=>a.el!=='C')||m.bonds.length!==m.atoms.length-1)
  return reject('fuera de alcance');
 const roots='- met et prop but pent hex hept oct non dec undec dodec tridec tetradec pentadec hexadec heptadec octadec nonadec icos'.split(' ');
 const multipliers={'':1,di:2,bis:2,tri:3,tris:3,tetra:4,tetrakis:4,penta:5,pentakis:5,hexa:6,hexakis:6,hepta:7,octa:8,nona:9,deca:10};
 const stem=new RegExp('^('+roots.slice(1).reverse().join('|')+')');
 const graph=n=>Array.from({length:n},()=>[]);
 function requireValue(value){if(!value)throw new Error('sintaxis')}
 function join(g,a,b,n){
  requireValue(g[a]&&g[b]&&a!==b&&n>=1&&n<=3);
  g[a].push([b,n]);g[b].push([a,n])
 }
 // Encode the whole tree from every possible root. Sorting each node's
 // children means that atom numbering, drawing order and orientation vanish.
 function signature(g){
  function visit(i,parent,seen){
   requireValue(!seen.has(i));seen.add(i);
   const branches=g[i].filter(([j])=>j!==parent).map(([j,n])=>n+visit(j,i,seen));
   return '('+branches.sort().join('')+')'
  }
  return g.map((_,i)=>visit(i,-1,new Set())).sort()[0]
 }
 function readChain(s,side){
  const root=stem.exec(s);
  requireValue(root);
  const size=roots.indexOf(root[1]),orders=Array(size-1).fill(1);
  let tail=s.slice(root[1].length),link=0,point=1;
  if(side){
   const suffix=/(?:-(\d+)-)?(ilideno|ilidino|il)$/.exec(tail);
   requireValue(suffix);
   point=Number(suffix[1]||1);
   requireValue(point>=1&&point<=size);
   link={il:1,ilideno:2,ilidino:3}[suffix[2]];
   tail=tail.slice(0,suffix.index)
  }else{
   requireValue(tail.endsWith('o'));tail=tail.slice(0,-1)
  }
  if(tail==='an'||(side&&!tail))return {size,orders,link,point};
  if(tail.startsWith('a'))tail=tail.slice(1);
  requireValue(tail);
  while(tail){
   const match=/^(?:-(\d+(?:,\d+)*)-)?(di|tri|tetra|penta|hexa|hepta|octa|nona|deca)?(en|in)/.exec(tail);
   requireValue(match&&(match[1]||size<=3));
   const at=(match[1]||'1').split(',').map(Number);
   requireValue(multipliers[match[2]||'']===at.length);
   for(const i of at){
    requireValue(orders[i-1]===1);
    orders[i-1]=match[3]==='en'?2:3
   }
   tail=tail.slice(match[0].length)
  }
  return {size,orders,link,point}
 }
 function parse(s,side=false){
  const pending=[];
  let previous='';
  while(/^\d/.test(s)){
   const loc=/^(\d+(?:,\d+)*)-/.exec(s);
   requireValue(loc);
   const at=loc[1].split(',').map(Number);
   s=s.slice(loc[0].length);
   if(at.length>1){
    const mult=Object.keys(multipliers).find(k=>multipliers[k]===at.length&&s.startsWith(k));
    requireValue(mult);s=s.slice(mult.length)
   }
   let label;
   if(s.startsWith('(')){
    let depth=1,i=1;
    for(;i<s.length&&depth;i++)depth+=s[i]==='('?1:s[i]===')'?-1:0;
    requireValue(!depth);label=s.slice(1,i-1);s=s.slice(i)
   }else{
    const token=/^[a-z]+?il(?:ideno|idino)?/.exec(s);
    requireValue(token);label=token[0];s=s.slice(label.length)
   }
   const key=label.replace(/[^a-z]/g,'');
   requireValue(previous<=key&&at.every((n,i)=>!i||n>=at[i-1]));
   previous=key;
   pending.push({at,child:parse(label,true)});
   if(s.startsWith('-'))s=s.slice(1)
  }
  const chain=readChain(s,side),g=graph(chain.size),locations=[];
  chain.orders.forEach((v,i)=>join(g,i,i+1,v));
  for(const {at,child} of pending)for(const loc of at){
   requireValue(loc>=1&&loc<=chain.size&&g.length+child.g.length<=m.atoms.length);
   const offset=g.length;
   for(const edges of child.g)g.push(edges.map(([j,n])=>[j+offset,n]));
   join(g,loc-1,offset+child.point-1,child.link);
   locations.push(loc)
  }
  return {...chain,g,pending,locations:locations.sort((x,y)=>x-y)}
 }
 // Search from every vertex, including internal ones. Keep all routes
 // through each successive criterion instead of reusing the generator's rank.
 function optimal(g,parsed){
  const routes=[];
  function walk(i,parent,orders,locs){
   const size=orders.length+1;
   const available=g[i].filter(([j])=>j!==parent);
   const end=locs.concat(Array(available.length).fill(size));
   const multiple=[],double=[];
   orders.forEach((n,j)=>{if(n>1)multiple.push(j+1);if(n===2)double.push(j+1)});
   routes.push({size,orders,multiple,double,locs:end});
   for(const [j,n] of available)walk(j,i,orders.concat(n),end.slice(0,-1))
  }
  g.forEach((_,i)=>walk(i,-1,[],[]));
  let pool=routes;
  function maximize(value){
   const best=Math.max(...pool.map(value));pool=pool.filter(x=>value(x)===best)
  }
  function lowest(key){
   for(let i=0;i<pool[0][key].length;i++)maximize(x=>-x[key][i])
  }
  maximize(x=>x.size);
  maximize(x=>x.multiple.length);maximize(x=>x.double.length);
  lowest('multiple');lowest('double');
  maximize(x=>x.locs.length);lowest('locs');
  // P-14.4. When reversal gives identical unsaturations and the same
  // combined locants, compare locants in citation order at first difference.
  const reverse=arr=>arr.slice().reverse().map(i=>parsed.size+1-i);
  if(parsed.orders.join()===parsed.orders.slice().reverse().join()&&
     parsed.locations.join()===reverse(parsed.locations).join()){
   const forward=parsed.pending.flatMap(p=>p.at);
   const backward=parsed.pending.flatMap(p=>reverse(p.at));
   const first=forward.findIndex((v,i)=>v!==backward[i]);
   if(first>=0&&forward[first]>backward[first])return false
  }
  return pool.some(r=>r.size===parsed.size&&r.orders.join()===parsed.orders.join()&&r.locs.join()===parsed.locations.join())
 }
 try{
  const original=graph(m.atoms.length);
  for(const {a,b,n} of m.bonds)join(original,a,b,n);
  const parsed=parse(name);
  if(parsed.g.length!==original.length||signature(original)!==signature(parsed.g))return reject('conectividad');
  if(!optimal(original,parsed))return reject('cadena o numeración');
  return {ok:true}
 }catch{return reject('lectura del nombre')}
}
