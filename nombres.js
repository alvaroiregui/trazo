"use strict";
// Spanish school-level nomenclature. Work exclusively from connectivity.
// Reject unsupported patterns instead of naming a partial structure.
function organicName(m){
 const fail=reason=>({error:reason});
 const unsupported='Esta estructura queda fuera de las reglas de nomenclatura disponibles. Puedes asignarle un título manualmente en Trazo.';
 if(!m.atoms.length)return fail('Dibuja una molécula antes de generar su nombre.');
 if(!valid(m)||m.atoms.length>80)return fail(unsupported);
 const atoms=m.atoms,ids=atoms.map((_,i)=>i),el=i=>atoms[i].el,C=i=>el(i)==='C';
 const adj=ids.map(()=>[]),orders=ids.map(()=>new Map());
 for(const {a,b,n} of m.bonds){adj[a].push(b);adj[b].push(a);orders[a].set(b,n);orders[b].set(a,n)}
 const degree=i=>adj[i].length,bond=(i,j)=>orders[i].get(j),carbons=i=>adj[i].filter(C);
 function connected(root,block=new Set()){
  const all=new Set([root]);
  for(const a of all)for(const b of adj[a])if(!block.has(b))all.add(b);
  return [...all]
 }
 if(connected(0).length!==ids.length)return fail('Hay varias estructuras en el lienzo. Deja una sola molécula para generar su nombre.');
 const hal={Cl:'cloro',Br:'bromo',F:'fluoro',I:'yodo'};
 const stems=['','met','et','prop','but','pent','hex','hept','oct','non','dec','undec','dodec','tridec','tetradec','pentadec','hexadec','heptadec','octadec','nonadec','icos'];
 const mult=['','','di','tri','tetra','penta','hexa','hepta','octa','nona','deca'];
 const need=x=>{if(!x)throw new RangeError('pattern')};
 const mul=n=>{need(n>0&&n<mult.length);return mult[n]};
 const num=(a,b)=>a-b;
 function compare(a,b){
  for(let i=0;i<Math.max(a.length,b.length);i++){
   const x=a[i]??-1,y=b[i]??-1;
   if(Array.isArray(x)){const c=compare(x,y);if(c)return c}
   else if(x!==y)return x<y?-1:1
  }
  return 0
 }
 try{
  const cs=ids.filter(C);
  need(cs.length>0&&m.bonds.length<=ids.length);
  for(const i of ids)if(!C(i)){
   need(['O','N',...Object.keys(hal)].includes(el(i))&&adj[i].every(C));
   if(el(i)==='N')need(adj[i].every(j=>bond(i,j)===1||bond(i,j)===3))
  }
  const deg=ids.map(degree),leaves=ids.filter(i=>deg[i]<2);
  for(const i of leaves)for(const j of adj[i])if(--deg[j]===1)leaves.push(j);
  const ring=ids.filter(i=>deg[i]>1);
  need(ring.every(C)&&ring.length<=12);
  const inRing=i=>ring.includes(i);
  const aromatic=ring.length===6&&ring.every(i=>carbons(i).filter(inRing).map(j=>bond(i,j)).sort().join('')==='12');
  const doubleO=i=>adj[i].filter(j=>el(j)==='O'&&bond(i,j)===2);
  const singleO=i=>adj[i].filter(j=>el(j)==='O'&&bond(i,j)===1);
  const singleN=i=>adj[i].filter(j=>el(j)==='N'&&bond(i,j)===1);
  const tripleN=i=>adj[i].filter(j=>el(j)==='N'&&bond(i,j)===3);
  const attachedCarbon=(i,j)=>carbons(j).find(k=>k!==i);
  const acyl=i=>doubleO(i).length>0;
  const priority=['acid','ester','amide','nitrile','al','one','ol','amine'];
  const functions=[];
  for(const i of cs){
   const os=singleO(i),ns=singleN(i);
   const add=(type,j)=>functions.push({type,i,j});
   if(acyl(i)){
    need(doubleO(i).length===1&&os.length+ns.length<2&&carbons(i).every(j=>bond(i,j)===1));
    need(adj[i].every(j=>C(j)||['N','O'].includes(el(j))));
    if(os.length||ns.length)need(carbons(i).length||degree(i)===2);
    if(os.length)add(degree(os[0])===1?'acid':'ester',os[0]);
    else if(ns.length)add('amide',ns[0]);
    else if(carbons(i).length===2)add('one');
    else{need(degree(i)===carbons(i).length+1);add('al')}
   }else if(tripleN(i).length)add('nitrile');
   else{
    for(const j of os)if(degree(j)===1)add('ol',j);
    for(const j of ns)if(!carbons(j).some(acyl))add('amine',j)
   }
  }
  const main=priority.find(t=>functions.some(f=>f.type===t))||'';
  // A lower-ranking cyano substituent requires excluding its carbon from the parent.
  if(main!=='nitrile')need(!functions.some(f=>f.type==='nitrile'));
  const fg=functions.filter(f=>f.type===main);
  const terminal=['acid','ester','amide','nitrile','al'].includes(main);
  const names={acid:'Ácido carboxílico',ester:'Éster',amide:'Amida',nitrile:'Nitrilo',al:'Aldehído',one:'Cetona',ol:'Alcohol',amine:'Amina'};
  const ether=ids.some(i=>el(i)==='O'&&degree(i)===2&&!carbons(i).some(acyl));
  const alternative={'propanona':'acetona','ácido etanoico':'ácido acético','ácido metanoico':'ácido fórmico','metanal':'formaldehído','etanal':'acetaldehído','metilbenceno':'tolueno','metanamina':'metilamina','etanamina':'etilamina','metoximetano':'éter dimetílico','ácido 2-(acetiloxi)benzoico':'ácido acetilsalicílico (aspirina)'};
  // A substituent may be a straight alkyl, a simple secondary alkyl or a small ring.
  function radical(root,anchor){
   const nodes=connected(root,new Set([anchor]));
   need(nodes.every(C)&&nodes.length<stems.length);
   const n=nodes.length;
   if(inRing(root)&&nodes.length===ring.length){
    if(aromatic)return 'fenil';
    need(nodes.every(a=>adj[a].filter(inRing).every(b=>bond(a,b)===1)));
    return 'ciclo'+stems[n]+'il'
   }
   need(nodes.every(i=>!inRing(i)&&adj[i].filter(j=>j!==anchor).every(j=>bond(i,j)===1)));
   const count=i=>adj[i].filter(j=>j!==anchor).length;
   if(nodes.every(i=>count(i)<=2)){
    if(count(root)<=1)return stems[n]+'il';
    const arms=adj[root].filter(a=>a!==anchor).map(a=>connected(a,new Set([root])).length);
    return '('+stems[n]+'an-'+(Math.min(...arms)+1)+'-il)'
   }
   if(n===4&&count(root)===1&&nodes.some(i=>count(i)===3))return '(2-metilpropil)';
   if(n===4&&count(root)===3)return '(1,1-dimetiletil)';
   need(false)
  }
  function linearRadical(a,j){
   const s=radical(a,j);need(!s.includes('(')&&!s.startsWith('ciclo')&&s!=='fenil');return s
  }
  const tail=(i,j)=>linearRadical(attachedCarbon(i,j),j);
  function alkoxy(i,j){
   const k=attachedCarbon(i,j);
   if(acyl(k)){
    need(carbons(k).length===1&&degree(carbons(k)[0])===1);
    return '(acetiloxi)'
   }
   const r=tail(i,j);
   return r==='metil'?'metoxi':r==='etil'?'etoxi':r.slice(0,-2)+'oxi'
  }
  function pathBetween(start,end){
   const prev=new Map([[start,null]]);
   for(const i of prev.keys())for(const j of carbons(i))if(!inRing(j)&&!prev.has(j))prev.set(j,i);
   if(!prev.has(end))return null;
   let p=[];
   for(let i=end;i!=null;i=prev.get(i))p.unshift(i);
   return p
  }
  const candidates=[];
  function consider(path,cyclic=false){
   const n=path.length;
   need(n<stems.length);
   const external=f=>cyclic&&!inRing(f.i)&&terminal&&carbons(f.i).some(inRing);
   const relevant=fg.filter(f=>path.includes(f.i)||external(f));
   const principal=relevant.map(f=>path.indexOf(external(f)?carbons(f.i).find(inRing):f.i)+1).sort(num);
   if(main&&!principal.length)return;
   if(main==='amine'&&new Set(relevant.map(f=>f.j)).size!==relevant.length)return;
   if(cyclic&&aromatic&&path.some(i=>acyl(i)))return;
   let en=[],yn=[],sub=[],numC=0;
   for(let x=0;x<n;x++){
    let i=path[x],j=path[(x+1)%n];
    if(x<n-1||cyclic){
     if(bond(i,j)===2&&!(cyclic&&aromatic))en.push(x+1);
     if(bond(i,j)===3)yn.push(x+1)
    }
    for(const k of adj[i]){
     if(path.includes(k)||relevant.some(f=>external(f)&&f.i===k))continue;
     if(C(k))numC++;
     if(!relevant.some(f=>f.i===i&&(f.j===k||bond(i,k)>1)))sub.push(x+1)
    }
   }
   const rank=[-principal.length,-n,-(en.length+yn.length),-en.length,principal,[...en,...yn].sort(num),en,-numC,sub];
   candidates.push({path,cyclic,n,en,yn,principal,relevant,rank})
  }
  if(ring.length){
   const start=ring[0];
   for(const second of carbons(start).filter(inRing)){
    const loop=[start,second];
    while(loop.length<ring.length)loop.push(carbons(loop.at(-1)).find(i=>inRing(i)&&!loop.includes(i)));
    for(let i=0;i<loop.length;i++)consider([...loop.slice(i),...loop.slice(0,i)],true)
   }
  }
  const ends=cs.filter(i=>!inRing(i)&&carbons(i).filter(j=>!inRing(j)).length<=1);
  for(const a of ends)for(const b of ends){
   if(a===b&&carbons(a).some(j=>!inRing(j)))continue;
   const p=pathBetween(a,b);if(p)consider(p)
  }
  need(candidates.length);
  candidates.sort((a,b)=>compare(a.rank,b.rank));
  const best=candidates[0];
  need(!main||main==='amine'||best.principal.length===fg.length);
  function describe({path,n,cyclic,en,yn,principal,relevant}){
   const benz=cyclic&&aromatic,unsat=en.length+yn.length;
   const external=cyclic&&terminal;
   const prefix=new Map();
   const add=(name,loc)=>{
    need(name);if(!prefix.has(name))prefix.set(name,[]);
    prefix.get(name).push(loc)
   };
   let alkyl='';
   const total=principal.length;
   if(terminal&&!cyclic)need(total<=2&&principal.every(k=>k===1||k===n));
   if(['amide','ester'].includes(main))need(total===1);
   if(external)need(total===1);
   if(main==='amine')need(new Set(fg.map(f=>f.j)).size===total);
   if(benz&&['one','ol','amine'].includes(main)&&total===1)need(main!=='one');
   for(const f of relevant){
    if(main==='ester')alkyl=tail(f.i,f.j)+'o';
    if(main==='amine'||main==='amide'){
     if(total>1)need(degree(f.j)===1);
     for(const a of carbons(f.j))if(a!==f.i)add(linearRadical(a,f.j),'N')
    }
   }
   for(let x=0;x<n;x++){
    const i=path[x],loc=x+1;
    const here=relevant.filter(f=>f.i===i);
    for(const k of adj[i]){
     if(path.includes(k)||here.some(f=>f.j===k)||external&&relevant.some(f=>f.i===k))continue;
     if(C(k)){
      need(bond(i,k)===1);
      add(radical(k,i),loc);continue
     }
     if(hal[el(k)]){add(hal[el(k)],loc);continue}
     if(el(k)==='O'){
      if(bond(i,k)===2){
       if(!here.length){
        need(!functions.some(f=>f.i===i&&['acid','amide','ester'].includes(f.type)));
        add('oxo',loc)
       }
      }else if(degree(k)===1)add('hidroxi',loc);
      else add(alkoxy(i,k),loc)
     }else if(el(k)==='N'){
      if(bond(i,k)===3){need(main==='nitrile');continue}
      need(degree(k)===1);
      add('amino',loc)
     }else need(false)
    }
   }
   const ordered=[...prefix.keys()].sort((a,b)=>a.replace(/[()0-9-]/g,'').localeCompare(b.replace(/[()0-9-]/g,''),'es'));
   const singles=ordered.length===1&&prefix.get(ordered[0]).length===1;
   let first='',alpha=[];
   for(const key of ordered){
    const locs=prefix.get(key).sort((a,b)=>a==='N'?(b==='N'?0:-1):b==='N'?1:a-b);
    const omit=locs[0]!=='N'&&(n===1||singles&&!main&&!unsat&&(cyclic||n===2));
    need(!key.includes('(')||locs.length===1);
    first+=(omit?'':(first?'-':'')+locs.join(',')+'-')+mul(locs.length)+key;
    alpha.push(...locs.map(x=>x==='N'?0:x))
   }
   let base=(cyclic?'ciclo':'')+stems[n];
   if(benz)base='bencen';
   else if(!unsat)base+='an';
   else{
    if(en.length>1||(!en.length&&yn.length>1))base+='a';
    for(const [array,ending] of [[en,'en'],[yn,'in']]){
     if(!array.length)continue;
     const omit=unsat===1&&!main&&((cyclic&&!first)||(!cyclic&&n<=3))||unsat===1&&n===2;
     base+=(omit?'':'-'+array.join(',')+'-')+mul(array.length)+ending
    }
   }
   let text;
   if(!main)text=first+base+'o';
   else if(external){
    if(benz){
     const retained={acid:'benzoico',ester:'benzoato',amide:'benzamida',al:'benzaldehído',nitrile:'benzonitrilo'};
     text=first+retained[main]
    }else{
     const end={acid:'carboxílico',ester:'carboxilato',amide:'carboxamida',al:'carbaldehído',nitrile:'carbonitrilo'};
     text=first+base+'o'+end[main]
    }
   }else if(benz&&total===1&&['ol','amine'].includes(main))text=first+(main==='ol'?'fenol':'anilina');
   else{
    let suffix={acid:'oico',ester:'oato',amide:'amida',al:'al',one:'ona',ol:'ol',amine:'amina',nitrile:'nitrilo'}[main];
    const implicit=terminal||total===1&&(cyclic&&!unsat||!cyclic&&(n===1||n===2&&!first||main==='one'&&n===3&&!first||n===2&&ordered.every(key=>prefix.get(key).every(loc=>loc==='N'))));
    const marker=implicit?'':'-'+principal.join(',')+'-';
    if(total>1||main==='nitrile')base+='o';
    text=first+base+marker+mul(total)+suffix
   }
   if(main==='acid')text='ácido '+text;
   if(main==='ester')text+=' de '+alkyl;
   const halogenated=ordered.some(k=>Object.values(hal).includes(k));
   const family=benz&&main==='ol'?'Fenol':names[main]||(ether?'Éter':halogenated?'Derivado halogenado':benz?'Aromático':cyclic?'Hidrocarburo cíclico':yn.length&&en.length?'Enino':yn.length?'Alquino':en.length?'Alqueno':'Alcano');
   return {name:text,also:alternative[text],family,alpha}
  }
  const tied=candidates.filter(c=>compare(c.rank,best.rank)===0);
  const choices=tied.map(describe).sort((a,b)=>compare(a.alpha,b.alpha)||a.name.localeCompare(b.name,'es'));
  return choices[0]
 }catch(err){
  if(!(err instanceof RangeError))console.error(err);
  return fail(unsupported)
 }
}
