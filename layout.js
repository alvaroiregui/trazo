"use strict";
// Redraw coordinates only. The atom list, bond orders and connectivity never change.
function arrange(layout){
 const flat=layout==='linear',atoms=g.atoms;
 g.layout=layout;
 const adj=atoms.map(()=>[]);
 for(const {a,b} of g.bonds){adj[a].push(b);adj[b].push(a)}
 const carbonyl=i=>atoms[i].el==='O'&&adj[i].length===1&&edge(i,adj[i][0]).n===2;
 const cumulated=(a,b,c)=>edge(a,b).n+edge(b,c).n>=4;
 const seen=new Set(),places=new Map(),placed=[];
 function set(i,p){places.set(i,{x:p.x,y:p.y});placed.push(i)}
 function mean(ids,get){
  let x=0,y=0;
  ids.forEach(i=>{let p=get(i);x+=p.x;y+=p.y});
  return {x:x/ids.length,y:y/ids.length}
 }
 // Preserve cyclic scaffolds. The remaining graph is a forest.
 const degree=adj.map(a=>a.length),tips=degree.flatMap((d,i)=>d<2?[i]:[]);
 for(const i of tips)for(const j of adj[i])if(--degree[j]===1)tips.push(j);
 function getPath(root,exclude){
  const q=[root],parent=new Map([[root,-1]]),score=new Map([[root,0]]);
  let end=root;
  for(const a of q)for(const b of adj[a]){
   if(parent.has(b)||exclude.has(b)||carbonyl(b))continue;
   parent.set(b,a);q.push(b);
   score.set(b,score.get(a)+(atoms[b].el==='C'?10:3));
   if(score.get(b)>score.get(end))end=b
  }
  const path=[];
  while(end!==-1){path.push(end);end=parent.get(end)}
  return path.reverse()
 }
 function regularize(core){
  const center=mean(core,i=>atoms[i]);
  if(!flat&&core.every(i=>adj[i].filter(j=>degree[j]>1).length===2)){
   const order=[core[0]];
   for(let i=0;i<order.length;i++){
    const next=adj[order[i]].find(j=>degree[j]>1&&!order.includes(j));
    if(next!==undefined)order.push(next)
   }
   if(order.length===core.length){
    const n=order.length,r=50/Math.sin(Math.PI/n);
    const start=Math.round(angle(center,atoms[order[0]])/15)*15;
    const turn=Math.sin((angle(center,atoms[order[1]])-start)*rad)<0?-1:1;
    order.forEach((v,j)=>set(v,step(center,start+turn*j*360/n,r)));return
   }
  }
  core.forEach(i=>set(i,atoms[i]))
 }
 function mainChain(ids){
  const start=ids.find(i=>!carbonyl(i))??ids[0];
  const path=getPath(getPath(start,places).at(-1),places);
  const a=path[0],b=path.at(-1);
  if(atoms[a].x>atoms[b].x||atoms[a].x===atoms[b].x&&a>b)path.reverse();
  let dir=-30;
  set(path[0],{x:0,y:0});
  for(let k=1;k<path.length;k++){
   if(k>1&&!cumulated(path[k-2],path[k-1],path[k]))dir=-dir;
   set(path[k],step(places.get(path[k-1]),flat?0:dir))
  }
 }
 // Grow the longest remaining side chain into a free sector, with all C≡C–C units straight.
 function branch(parent,first){
  const p=places.get(parent),path=getPath(first,places);
  const used=adj[parent].filter(i=>places.has(i)).map(i=>angle(p,places.get(i)));
  const onRing=degree[parent]>1;
  let sx=0,sy=0;
  used.forEach(a=>{sx-=Math.cos(a*rad);sy-=Math.sin(a*rad)});
  const outward=Math.hypot(sx,sy)<.01?-90:Math.atan2(sy,sx)*deg;
  let preferred=outward;
  if(used.length===1&&!flat)preferred=used[0]+120;
  if(used.length===1&&flat)preferred=used[0]+90;
  if(used.length===2&&adj[parent].length===4&&!flat)preferred=outward-40;
  const opts=[preferred,outward,preferred+180,preferred-120,preferred+120];
  if(used.length===1)opts.push(used[0]-(flat?90:120));
  if(onRing&&flat)opts.unshift(sx<0?180:0);
  for(let a=-180;a<180;a+=30)opts.push(a);
  let min=Infinity,chosen;
  for(const initial of opts){
   const gap=Math.min(...used.map(a=>Math.acos(Math.max(-1,Math.min(1,Math.cos((initial-a)*rad))))*deg));
   let base=Math.max(0,(flat?85:adj[parent].length===4?86:118)-gap)*2;
   base+=onRing&&flat?Math.abs(Math.sin(initial*rad))*8:0;
   if(gap<45)base+=200;
   for(const turn of [-1,1]){
    let cost=base,dir=initial,sign=turn,coords=[],prev=p;
    for(let k=0;k<path.length;k++){
     if(k&&!flat&&!cumulated(k>1?path[k-2]:parent,path[k-1],path[k])){dir+=60*sign;sign*=-1}
     const next=step(prev,dir);
     for(const i of placed){
      const d=dist(places.get(i),next);
      if(d<95)cost+=(95-d)*5;
     }
     coords.push(next);prev=next;
     if(cost>min+.001)break
    }
    if(cost<min-.001){min=cost;chosen=coords}
    if(min<.001)break
   }
   if(min<.001)break
  }
  path.forEach((i,k)=>set(i,chosen[k]))
 }
 for(let index=0;index<atoms.length;index++){
  if(seen.has(index))continue;
  const ids=[...component(index).keys()];ids.forEach(i=>seen.add(i));
  if(ids.length<2)continue;
  const core=ids.filter(i=>degree[i]>1);
  places.clear();placed.length=0;
  if(core.length)regularize(core);else mainChain(ids);
  for(const i of placed){
   const remaining=adj[i].filter(k=>!places.has(k));
   remaining.sort((a,b)=>Number(carbonyl(a))-Number(carbonyl(b)));
   for(const child of remaining)if(!places.has(child))branch(i,child)
  }
  const anchor=core.length?core:ids,orig=mean(anchor,i=>atoms[i]),now=mean(anchor,i=>places.get(i));
  ids.forEach(i=>{
   const p=places.get(i);
   atoms[i].x=+(p.x+orig.x-now.x).toFixed(6);
   atoms[i].y=+(p.y+orig.y-now.y).toFixed(6)
  })
 }
}
function linearMode(){return g.layout?g.layout==='linear':semi}
