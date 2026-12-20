"use strict";
// An abbreviated label is a view of several real atoms. Keep the original
// atom and bond indices so editing, exports and undo use the same graph.
function projectedStructure(){
 const points=g.atoms.slice(),owner=g.atoms.map((_,i)=>i),groups=new Map();
 if(!abbreviated)return {points,owner,groups,links:g.bonds};
 const element=i=>g.atoms[i].el;
 const neighbors=g.atoms.map(()=>[]);
 g.bonds.forEach(({a,b,n})=>{
  neighbors[a].push({i:b,n});neighbors[b].push({i:a,n})
 });
 const isCarbonyl=i=>element(i)==='C'&&neighbors[i].some(k=>k.n===2&&element(k.i)==='O');
 function group(i,members,title,bridge){
  const indices=[i,...members];
  indices.forEach(j=>owner[j]=i);
  if(bridge!=null){
   const a=points[i],b=points[bridge];
   points[i]={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
  }
  groups.set(i,{indices,title})
 }
 for(let i=0;i<points.length;i++){
  if(element(i)!=='C')continue;
  const adj=neighbors[i];
  const single=adj.filter(k=>k.n===1).map(k=>k.i);
  const carbon=single.filter(j=>element(j)==='C');
  const end=carbon.length===1?points[carbon[0]]:null;
  const left=end&&end.x>points[i].x+1;
  const cyano=adj.find(k=>k.n===3&&element(k.i)==='N');
  if(cyano&&(end||adj.length===1)){
   group(i,[cyano.i],end?(left?'NC':'CN'):'HCN');continue
  }
  const ox=adj.find(k=>k.n===2&&element(k.i)==='O');
  if(!ox||adj.length!==single.length+1)continue;
  const o=ox.i;
  if(carbon.length===single.length){
   // Methanal, aldehydes and ketones.
   group(i,[o],['HCHO',left?'OHC':'CHO','CO'][carbon.length]);continue
  }
  if(single.length!==carbon.length+1)continue;
  const j=single.find(k=>element(k)!=='C');
  const t=element(j);
  if(t!=='O'&&t!=='N')continue;
  const others=neighbors[j].filter(k=>k.i!==i);
  if(!others.length){
   const title=t==='O'?(end?(left?'HOOC':'COOH'):'HCOOH'):(end?(left?'H₂NCO':'CONH₂'):'HCONH₂');
   group(i,[o,j],title);continue
  }
  // In an ester read from the alcohol side, –OCO– preserves the bond order.
  // Leave the bridge explicit if it is in a ring or has multiple substituents.
  const k=others[0].i;
  if(others.length===1&&element(k)==='C'&&!isCarbonyl(k)&&!component(i,edge(i,j)).has(j)){
   const reversed=points[k].x<(end?.x??points[i].x)-1;
   let title=t==='O'?(reversed?'OCO':'COO'):(reversed?'NHCO':'CONH');
   if(!end)title=reversed?title+'H':'H'+title;
   group(i,[o,j],title,j)
  }else if(carbon.length)group(i,[o],'CO')
 }
 const links=g.bonds.map(({a,b,n})=>owner[a]===owner[b]?null:{a:owner[a],b:owner[b],n});
 return {points,owner,groups,links}
}
function compactLabel(i,projection){
 const p=projection.points[i];
 let title=projection.groups.get(i)?.title;
 if(!title){
  const el=g.atoms[i].el,h=hCount(i),suffix=h?'H'+(h>1?sub(h):''):'';
  const ns=edges(i);
  const reverse=el!=='C'&&ns.length===1&&g.atoms[other(ns[0],i)].x>p.x+1;
  title=reverse?suffix+el:el+suffix
 }
 return compactText(p,title)
}
function compactText(p,title){
 const size=23;
 const width=Array.from(title).reduce((a,c)=>a+({C:.73,H:.73,O:.79,N:.73,I:.29,l:.23,r:.34,'₂':.42,'₃':.42,'₄':.42}[c]??.69),0)*size;
 const markup='<text x="'+p.x+'" y="'+(p.y+size*.35)+'" font-size="'+size+'">'+title+'</text>';
 // Reserve the same space below subscripts as in the semi-developed view.
 // Only the clipping box moves down. The label stays on the chain.
 const extra=/[₂₃₄]/.test(title)?size*.32:0;
 const rx=width/2+(extra ? size*.21 : 4),ry=size*(extra ? .58 : .53)+extra/2;
 return {cx:p.x,cy:p.y+extra/2,rx,ry,markup,title}
}
