"use strict";
// Spanish school-level nomenclature. Work exclusively from connectivity.
// Reject unsupported patterns instead of naming a partial structure.
function organicName(m){
 const fail=reason=>({error:reason});
 const unsupported='Aún no se reconoce esta combinación de grupos funcionales y ramificaciones.';
 if(!m.atoms.length)return fail('Dibuja una molécula antes de generar su nombre.');
 if(!valid(m))return fail('Revisa la valencia de los átomos y los enlaces del dibujo.');
 if(m.atoms.length>80)return fail('El generador admite un máximo de 80 átomos dibujados, sin contar los hidrógenos implícitos.');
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
 class Unsupported extends Error {}
 const need=(x,message=unsupported)=>{if(!x)throw new Unsupported(message)};
 const mul=n=>{need(n>0&&n<mult.length,'Se admiten hasta diez grupos idénticos por prefijo.');return mult[n]};
 const alphabet=(a,b)=>a.replace(/[()0-9,-]/g,'').localeCompare(b.replace(/[()0-9,-]/g,''),'es');
 const ungroup=s=>s.startsWith('(')&&s.endsWith(')')?s.slice(1,-1):s;
 function repeated(key,n){
  if(n===1||!key.startsWith('('))return mul(n)+key;
  const many=['','','bis','tris','tetrakis','pentakis','hexakis'];
  need(many[n],'Demasiadas ramificaciones complejas repetidas.');
  return many[n]+key
 }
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
  need(cs.length,'El dibujo debe contener al menos un carbono.');
  for(const i of ids)if(!C(i)){
   need(['O','N',...Object.keys(hal)].includes(el(i)),'El generador aún no admite el elemento '+el(i)+'.');
   need(adj[i].every(C),'Aún no se admiten enlaces entre dos átomos distintos del carbono, como O–O o N–O.');
  }
  // An edge belongs to a cycle if its ends remain connected without it.
  // This keeps two rings joined by a chain separate, even via O or N.
  const cyclicEdges=ids.map(()=>[]);
  for(const {a,b} of m.bonds){
   const seen=new Set([a]);
   for(const v of seen){
    for(const j of adj[v])if(!(v===a&&j===b))seen.add(j);
    if(seen.has(b))break
   }
   if(seen.has(b)){cyclicEdges[a].push(b);cyclicEdges[b].push(a)}
  }
  const rings=[],ringOf=new Map(),aromatics=new Set();
  for(const start of ids){
   if(!cyclicEdges[start].length||ringOf.has(start))continue;
   const loop=[];
   let i=start;
   do{
    need(cyclicEdges[i].length===2,'Aún no se admiten anillos fusionados, con puentes o con átomos compartidos.');
    ringOf.set(i,loop);loop.push(i);
    i=cyclicEdges[i].find(k=>k!==loop.at(-2))
   }while(i!==start);
   need(loop.length<=12,'El generador admite anillos de hasta 12 átomos.');
   if(!loop.every(C)){
    const hetero=loop.filter(i=>!C(i)),n=loop.length;
    const pattern=loop.map(i=>cyclicEdges[i].map(j=>bond(i,j)).sort().join(''));
    if(ids.length===n&&hetero.length===1){
     const x=el(hetero[0]),sat=pattern.every(p=>p==='11');
     const diene=n===5&&pattern.every((p,k)=>p===(C(loop[k])?'12':'11'));
     const name=(x==='N'?n===6&&pattern.every(p=>p==='12')?'piridina':diene?'pirrol':sat&&n===6?'piperidina':sat&&n===5?'pirrolidina':'':
      x==='O'?diene?'furano':sat&&n===5?'oxolano':sat&&n===6?'oxano':'':'');
     if(name)return {name,family:'Heterociclo',also:name==='oxolano'?'tetrahidrofurano':undefined}
    }
    need(false,'Este anillo contiene un heteroátomo. Por ahora solo se reconocen algunos heterociclos sencillos sin sustituyentes.')
   }
   if(loop.length===6&&loop.every(i=>cyclicEdges[i].map(j=>bond(i,j)).sort().join('')==='12'))aromatics.add(loop);
   rings.push(loop)
  }
  const inRing=i=>ringOf.has(i);
  need(!ids.some(i=>el(i)==='N'&&adj[i].some(j=>bond(i,j)===2)),'Aún no se reconocen grupos con un doble enlace C=N.');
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
    need(doubleO(i).length===1&&os.length+ns.length<2&&carbons(i).every(j=>bond(i,j)===1),
     'Este tipo de carbonilo aún no está incluido. Se admiten aldehídos, cetonas, ácidos, ésteres y amidas sencillos.');
    need(![...os,...ns].some(j=>carbons(j).some(k=>k!==i&&acyl(k))),'No se admiten dos carbonilos unidos por el mismo oxígeno o nitrógeno.');
    need(adj[i].every(j=>C(j)||['N','O'].includes(el(j))),'Los haluros de acilo todavía no están incluidos.');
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
  if(cs.length===1&&ids.length===2&&tripleN(cs[0]).length)return {name:'cianuro de hidrógeno',family:'Cianuro'};
  const main=priority.find(t=>functions.some(f=>f.type===t))||'';
  const fg=functions.filter(f=>f.type===main);
  const terminal=['acid','ester','amide','nitrile','al'].includes(main);
  const cyano=new Set(functions.filter(f=>main!=='nitrile'&&f.type==='nitrile').map(f=>f.i));
  // Three or more acid groups are expressed with the carboxylic suffix.
  const polyacid=main==='acid'&&fg.length>2;
  const excluded=i=>inRing(i)||cyano.has(i)||polyacid&&fg.some(f=>f.i===i);
  const names={acid:'Ácido carboxílico',ester:'Éster',amide:'Amida',nitrile:'Nitrilo',al:'Aldehído',one:'Cetona',ol:'Alcohol',amine:'Amina'};
  const ether=ids.some(i=>el(i)==='O'&&degree(i)===2&&!carbons(i).some(acyl));
  const alternative={'N-(4-hidroxifenil)etanamida':'paracetamol','2-(2-hidroxietoxi)etan-1-ol':'dietilenglicol','ácido 2-hidroxibenzoico':'ácido salicílico','ácido 2-hidroxibutanodioico':'ácido málico',
   'etanamida':'acetamida','etanonitrilo':'acetonitrilo','ácido 2-hidroxipropano-1,2,3-tricarboxílico':'ácido cítrico','ácido benceno-1,2-dicarboxílico':'ácido ftálico',
   'ácido 2-hidroxipropanoico':'ácido láctico','ácido 2-aminoetanoico':'glicina','ácido etanodioico':'ácido oxálico',
   'fenilbenceno':'bifenilo','etenilbenceno':'estireno','metoxibenceno':'anisol','propanona':'acetona','ácido etanoico':'ácido acético','ácido metanoico':'ácido fórmico','metanal':'formaldehído','etanal':'acetaldehído','metilbenceno':'tolueno','metanamina':'metilamina','etanamina':'etilamina','metoximetano':'éter dimetílico','ácido 2-(acetiloxi)benzoico':'ácido acetilsalicílico (aspirina)'};
  // Name each rooted branch from the bond that joins it to the parent.
  // Cache by directed edge, since equivalent numberings visit the same branch.
  const cache=new Map();
  const common={'(propan-2-il)':'isopropil','(butan-2-il)':'sec-butil','(2-metilpropil)':'isobutil',
   '(2-metilpropan-2-il)':'terc-butil',etenil:'vinil','(prop-2-en-1-il)':'alil','(fenilmetil)':'bencil'};
  const classroom=s=>common[s]||s;
  function groupedRadicals(list,join=' '){
   const keys=[...new Set(list)].sort(alphabet);
   return keys.map(k=>repeated(k,list.filter(r=>r===k).length)).join(join)
  }
  function radical(root,anchor){
   const key=root+':'+anchor;
   if(!cache.has(key))cache.set(key,branch(root,anchor));
   return cache.get(key)
  }
  // The attachment atom fixes position 1. Try both orientations for
  // phenyl and cycloalkyl groups carrying their own substituents.
  function ringBranch(ring,root,anchor){
   const aromatic=aromatics.has(ring);
   need(aromatic||ring.every(a=>cyclicEdges[a].every(b=>bond(a,b)===1)),
    'Aún no se reconocen radicales cíclicos insaturados distintos del fenilo.');
   const base=aromatic?'fenil':'ciclo'+stems[ring.length]+'il';
   const k=ring.indexOf(root),loop=[...ring.slice(k),...ring.slice(0,k)];
   const options=[loop,[root,...loop.slice(1).reverse()]].map(path=>{
    const groups=new Map(),locs=[],alpha=[];
    for(const [x,i] of path.entries())for(const j of adj[i]){
     if(j===anchor||path.includes(j))continue;
     need(C(j)||bond(i,j)===1,'Hay un enlace múltiple fuera del anillo que aún no se puede nombrar.');
     const name=C(j)?radical(j,i):hal[el(j)]||(el(j)==='O'?(degree(j)===1?'hidroxi':alkoxy(i,j)):
      el(j)==='N'&&degree(j)===1?'amino':null);
     need(name,'Este sustituyente del anillo no se puede nombrar como parte de un radical.');
     if(!groups.has(name))groups.set(name,[]);
     groups.get(name).push(x+1);locs.push(x+1)
    }
    const prefix=[...groups.keys()].sort(alphabet).map(name=>{
     const at=groups.get(name);
     alpha.push(...at);
     return at.join(',')+'-'+repeated(name,at.length)
    }).join('-');
    return {rank:[locs,alpha],name:prefix?'('+prefix+base+')':base}
   });
   return options.sort((a,b)=>compare(a.rank,b.rank))[0].name
  }
  // P-29, P-32 and P-46. The order of the attachment bond gives the
  // suffix. It must not be counted as an internal unsaturation.
  function branch(root,anchor){
   need(C(root));
   const link=bond(root,anchor),ending=['','il','ilideno','ilidino'][link];
   const ring=ringOf.get(root);
   if(ring){
    if(link===1)return ringBranch(ring,root,anchor);
    need(link===2&&!inRing(anchor)&&ring.every(i=>cyclicEdges[i].every(j=>bond(i,j)===1)&&
     adj[i].every(j=>j===anchor||ring.includes(j))),
     'No se admite este enlace múltiple entre un anillo y el resto de la estructura.');
    return 'ciclo'+stems[ring.length]+'ilideno'
   }
   const next=i=>adj[i].filter(j=>j!==anchor);
   // Cut the parent edge. Build all maximal paths *through* the point of
   // attachment, not just paths starting there, e.g. but-3-en-2-yl.
   function paths(i,previous){
    const children=next(i).filter(j=>C(j)&&!inRing(j)&&j!==previous);
    if(!children.length)return [[i]];
    return children.flatMap(j=>paths(j,i).map(p=>[i,...p]))
   }
   const arms=next(root).filter(j=>C(j)&&!inRing(j)).map(j=>paths(j,root));
   while(arms.length<2)arms.push([[]]);
   const options=[];
   for(let a=0;a<arms.length;a++)for(let b=0;b<arms.length;b++){
    if(a===b)continue;
    for(const left of arms[a])for(const right of arms[b]){
     const path=[...left].reverse().concat(root,right),point=left.length+1;
     const en=[],yn=[],locs=[],groups=new Map();
     for(const [x,i] of path.entries()){
      if(x&&bond(path[x-1],i)===2)en.push(x);
      if(x&&bond(path[x-1],i)===3)yn.push(x);
      for(const j of next(i)){
       if(path.includes(j))continue;
       if(!groups.has(x+1))groups.set(x+1,[]);
       groups.get(x+1).push([j,i]);locs.push(x+1)
      }
     }
     const rank=[-path.length,-en.length-yn.length,-en.length,point,[...en,...yn].sort(num),en,-locs.length,locs];
     options.push({rank,len:path.length,point,en,yn,groups})
    }
   }
   options.sort((a,b)=>compare(a.rank,b.rank));
   const format=({len,point,en,yn,groups})=>{
    need(len<stems.length,'Una de las ramificaciones supera los 20 carbonos.');
    const labels=new Map(),alpha=[];
    for(const [loc,attachments] of groups)for(const [j,i] of attachments){
     const key=C(j)?radical(j,i):hal[el(j)]||
      (degree(j)===1&&el(j)==='O'?(bond(i,j)===2?'oxo':'hidroxi'):null);
     need(key,'Esta ramificación contiene un grupo que todavía no se puede nombrar con seguridad.');
     if(!labels.has(key))labels.set(key,[]);
     labels.get(key).push(loc)
    }
    const prefix=[...labels.keys()].sort(alphabet).map(name=>{
     const at=labels.get(name);alpha.push(...at);
     return (len>1?at.join(',')+'-':'')+repeated(name,at.length)
    }).join('-');
    let base=stems[len];
    if(!en.length&&!yn.length)base+=(point===1?'':'an-'+point+'-')+ending;
    else if(len===2&&!prefix&&link===1)base+=(en.length?'enil':'inil');
    else base+=multipleEndings(en,yn,false)+'-'+point+'-'+ending;
    const label=prefix+base;
    return {alpha,label:prefix||base.includes('-')?'('+label+')':label}
   };
   return options.filter(o=>compare(o.rank,options[0].rank)===0).map(format)
    .sort((a,b)=>compare(a.alpha,b.alpha)||a.label.localeCompare(b.label,'es'))[0].label
  }
  function multipleEndings(en,yn,omit,cyclicSize=0){
   let result=en.length>1||(!en.length&&yn.length>1)?'a':'';
   for(const [array,ending] of [[en,'en'],[yn,'in']]){
    if(!array.length)continue;
    const positions=array.map(k=>k===cyclicSize?'1('+k+')':k);
    result+=(omit?'':'-'+positions.join(',')+'-')+mul(array.length)+ending
   }
   return result
  }
  const tail=(i,j)=>radical(attachedCarbon(i,j),j);
  function alkoxy(i,j){
   const k=attachedCarbon(i,j);
   if(acyl(k)){
    need(carbons(k).length===1&&degree(carbons(k)[0])===1);
    return '(acetiloxi)'
   }
   const r=tail(i,j);
   if(r==='fenil')return 'fenoxi';
   if(r.startsWith('(')){
    const side=ungroup(r);
    return '('+(/(met|et|prop|but)il$/.test(side)?side.slice(0,-2):side)+'oxi)'
   }
   if(r.startsWith('ciclo')||r==='etenil'||r==='etinil')return r+'oxi';
   return r.slice(0,-2)+'oxi'
  }
  function pathBetween(start,end){
   const prev=new Map([[start,null]]);
   for(const i of prev.keys())for(const j of carbons(i))if(!excluded(j)&&!prev.has(j))prev.set(j,i);
   if(!prev.has(end))return null;
   let p=[];
   for(let i=end;i!=null;i=prev.get(i))p.unshift(i);
   return p
  }
  const candidates=[];
  function consider(path,cyclic=false){
   const n=path.length,aromatic=cyclic&&aromatics.has(ringOf.get(path[0]));
   const external=f=>(cyclic||polyacid)&&terminal&&!inRing(f.i)&&carbons(f.i).some(k=>path.includes(k));
   const relevant=fg.filter(f=>path.includes(f.i)||external(f));
   const principal=relevant.map(f=>path.indexOf(external(f)?carbons(f.i).find(k=>path.includes(k)):f.i)+1).sort(num);
   if(main&&!principal.length)return;
   if(main==='amine'&&new Set(relevant.map(f=>f.j)).size!==relevant.length)return;
   // Terminal groups directly on a ring use the ring parent.
   if(!cyclic&&terminal&&relevant.some(f=>carbons(f.i).some(inRing)))return;
   const en=[],yn=[],sub=[];
   for(let x=0;x<n;x++){
    let i=path[x],j=path[(x+1)%n];
    if(x<n-1||cyclic){
     if(bond(i,j)===2&&!(cyclic&&aromatic))en.push(x+1);
     if(bond(i,j)===3)yn.push(x+1)
    }
    for(const k of adj[i]){
     if(path.includes(k)||relevant.some(f=>external(f)&&f.i===k))continue;
     if(!relevant.some(f=>f.i===i&&(f.j===k||!C(k)&&bond(i,k)>1)))sub.push(x+1)
    }
   }
   // P-44/P-45. Rank ALL parents before trying to spell any branch.
   // If the winner cannot be described we must report that, not silently
   // demote it in favour of a shorter chain. Benzene counts as three C=C.
   const doubles=aromatic?3:en.length;
   const rank=[-principal.length,cyclic?0:1,-n,-(doubles+yn.length),-doubles,
    principal,[...en,...yn].sort(num),en,-sub.length,sub];
   candidates.push({path,cyclic,aromatic,n,en,yn,principal,relevant,rank})
  }
  for(const ring of rings){
   for(const loop of [ring,[...ring].reverse()]){
    for(let i=0;i<loop.length;i++)consider([...loop.slice(i),...loop.slice(0,i)],true)
   }
  }
  const neighbors=i=>carbons(i).filter(j=>!excluded(j));
  const ends=cs.filter(i=>!excluded(i)&&neighbors(i).length<=1);
  for(const a of ends)for(const b of ends){
   if(a===b&&neighbors(a).length)continue;
   const p=pathBetween(a,b);if(p)consider(p)
  }
  need(candidates.length,'No se ha encontrado una cadena compatible con los grupos y las insaturaciones del dibujo.');
  function describe({path,n,cyclic,aromatic,en,yn,principal,relevant}){
   const benz=cyclic&&aromatic,unsat=en.length+yn.length;
   const external=(cyclic||polyacid)&&terminal;
   need(n<stems.length,'La cadena principal supera el límite de 20 carbonos.');
   const prefix=new Map();
   const add=(name,loc)=>{
    need(name);if(!prefix.has(name))prefix.set(name,[]);
    prefix.get(name).push(loc)
   };
   let alkyl='';
   const total=principal.length;
   if(terminal&&!external)need(total<=2&&principal.every(k=>k===1||k===n));
   if(main==='amine')need(new Set(fg.map(f=>f.j)).size===total,'No se han podido incluir todas las aminas en la misma cadena.');
   for(const f of relevant){
    if(main==='ester'){
     const side=ungroup(tail(f.i,f.j))+'o';
     need(!alkyl||alkyl===side,'Aún no se admiten diésteres con dos radicales diferentes.');
     alkyl=side
    }
    if(main==='amine'||main==='amide'){
     if(total>1)need(degree(f.j)===1,'Solo se admiten diaminas y diamidas sin sustituyentes adicionales en los nitrógenos.');
     for(const a of carbons(f.j))if(a!==f.i)add(radical(a,f.j),'N')
    }
   }
   for(let x=0;x<n;x++){
    const i=path[x],loc=x+1;
    const here=relevant.filter(f=>f.i===i);
    for(const k of adj[i]){
     if(path.includes(k)||here.some(f=>f.j===k)||external&&relevant.some(f=>f.i===k))continue;
     if(C(k)){
      add(cyano.has(k)?'ciano':radical(k,i),loc);continue
     }
     if(hal[el(k)]){add(hal[el(k)],loc);continue}
     if(el(k)==='O'){
      if(bond(i,k)===2){
       if(!here.length){
        need(!functions.some(f=>f.i===i&&['acid','amide','ester'].includes(f.type)),
         'Aún no se puede nombrar esta combinación de derivados de ácidos carboxílicos.');
        add('oxo',loc)
       }
      }else if(degree(k)===1)add('hidroxi',loc);
      else add(alkoxy(i,k),loc)
     }else if(el(k)==='N'){
      if(bond(i,k)===3){need(main==='nitrile');continue}
      const branches=carbons(k).filter(a=>a!==i).map(a=>radical(a,k));
      add(branches.length?'('+groupedRadicals(branches,'')+'amino)':'amino',loc)
     }else need(false)
    }
   }
   const ordered=[...prefix.keys()].sort(alphabet);
   const singles=ordered.length===1&&prefix.get(ordered[0]).length===1;
   const omitPrefix=locs=>locs[0]!=='N'&&(n===1||singles&&!main&&(cyclic&&!unsat||!cyclic&&n===2));
   let first='',alpha=[];
   for(const key of ordered){
    const locs=prefix.get(key).sort((a,b)=>a==='N'?(b==='N'?0:-1):b==='N'?1:a-b);
    const omit=omitPrefix(locs);
    first+=(omit?'':(first?'-':'')+locs.join(',')+'-')+repeated(key,locs.length);
    alpha.push(...locs.map(x=>x==='N'?0:x))
   }
   let base=(cyclic?'ciclo':'')+stems[n];
   if(benz)base='bencen';
   else if(!unsat)base+='an';
   else{
    const omit=unsat===1&&(!main&&((cyclic&&!first)||(!cyclic&&n<=3))||n===2);
    base+=multipleEndings(en,yn,omit,cyclic?n:0)
   }
   // Separate the two adjacent 'o' vowels at the prefix/parent boundary.
   const last=ordered.at(-1);
   if(base.startsWith('o')&&last?.endsWith('ilideno')){
    first=first.slice(0,-last.length)+'('+last+')'
   }
   let text;
   if(!main)text=first+base+'o';
   else if(external){
    if(benz&&total===1){
     const retained={acid:'benzoico',ester:'benzoato',amide:'benzamida',al:'benzaldehído',nitrile:'benzonitrilo'};
     text=first+retained[main]
    }else{
     const end={acid:'carboxílico',ester:'carboxilato',amide:'carboxamida',al:'carbaldehído',nitrile:'carbonitrilo'};
     const marker=total>1?'-'+principal.join(',')+'-':'';
     text=first+base+'o'+marker+mul(total)+end[main]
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
   if(main==='ester')text+=' de '+(total===1?alkyl:repeated(/[0-9]/.test(alkyl)?'('+alkyl+')':alkyl,total));
   const halogenated=ordered.some(k=>Object.values(hal).includes(k));
   const exocyclic=ordered.some(k=>k.endsWith('ilideno')||k.endsWith('ilideno)'));
   const hasDouble=m.bonds.some(b=>b.n===2&&C(b.a)&&C(b.b));
   const hasTriple=m.bonds.some(b=>b.n===3&&C(b.a)&&C(b.b));
   const family=benz&&main==='ol'?'Fenol':names[main]||(ether?'Éter':halogenated?'Derivado halogenado':benz?'Aromático':cyclic?'Hidrocarburo cíclico':hasTriple&&hasDouble?'Enino':hasTriple?'Alquino':hasDouble?'Alqueno':'Alcano');
   let also=alternative[text];
   // Supply the classroom forms without changing the main, numbered name.
   const sites=ordered.flatMap(k=>prefix.get(k)).filter(v=>v!=='N');
   if(benz&&sites.length+(main?total:0)===2&&(!main||total===1)&&!alpha.includes(0)){
    const [a,b]=[...sites,...principal].sort(num);
    const pos=['','o-','m-','p-'][Math.min(b-a,6-b+a)];
    if(pos){
     const groups=ordered.map(k=>repeated(classroom(k),prefix.get(k).length));
     if(!main){
      also=pos+groups.join('')+'benceno';
      if(groups.length===2&&groups.includes('metil'))also=pos+groups.find(x=>x!=='metil')+'tolueno'
     }else if(main==='ol'||main==='amine')also=pos+groups[0]+(main==='ol'?'fenol':'anilina')
    }
   }
   // An optional common name must never prevent a valid systematic result.
   try{
    if(!main&&ether&&ids.filter(i=>el(i)==='O').length===1){
     const o=ids.find(i=>el(i)==='O');
     if(ids.every(i=>C(i)||i===o)){
      const parts=carbons(o).map(i=>classroom(radical(i,o)));
      if(!parts.some(r=>r.includes('fenil)')))also=groupedRadicals(parts)+' éter'
     }
    }
    if(main==='amine'&&total===1&&ids.every(i=>C(i)||i===relevant[0].j)){
     const nitrogen=relevant[0].j;
     const parts=carbons(nitrogen).map(i=>classroom(radical(i,nitrogen)));
     if(!parts.some(r=>r.includes('(')))also=groupedRadicals(parts,'')+'amina'
    }
    if(main==='nitrile'&&total===1&&ids.every(i=>C(i)||el(i)==='N')&&carbons(relevant[0].i).length){
     const c=relevant[0].i;
     also='cianuro de '+ungroup(classroom(radical(carbons(c)[0],c)))+'o'
    }
    if(main==='ester'&&total===1){
     const f=relevant[0],alk=ungroup(classroom(tail(f.i,f.j)))+'o';
     const short=text.replace(/ de .+$/,'').replace(/^etanoato$/,'acetato').replace(/^metanoato$/,'formiato')+' de '+alk;
     if(short!==text)also=short
    }
   }catch(err){if(!(err instanceof Unsupported))throw err}
   if(!also&&ordered.some(k=>common[k])){
    const parts=ordered.map(k=>[classroom(k),prefix.get(k)]).sort((a,b)=>alphabet(a[0],b[0]));
    const other=parts.map(([k,locs])=>{
     const omit=omitPrefix(locs);
     return (omit?'':locs.join(',')+'-')+repeated(k,locs.length)
    }).join('-');
    also=text.replace(first,other)
   }
   return {name:text,also:also===text?undefined:also,family,alpha,exocyclic}
  }
  function choose(pool){
   pool.sort((a,b)=>compare(a.rank,b.rank));
   const best=pool[0];
   // Remaining OH groups are expressed as hydroxy prefixes on branches
   // after maximising the number expressed by suffixes (P-45.2.2 examples).
   need(!main||main==='amine'||main==='ol'||best.principal.length===fg.length,
    'No se pueden incluir todos los grupos principales en la misma cadena o ciclo.');
   const tied=pool.filter(c=>compare(c.rank,best.rank)===0);
   return tied.map(describe).sort((a,b)=>compare(a.alpha,b.alpha)||a.name.localeCompare(b.name,'es'))[0]
  }
  const result=choose(candidates);
  // Some school exercises maximise multiple bonds before chain length.
  const best=candidates[0];
  const open=candidates.filter(c=>!c.cyclic&&c.principal.length===best.principal.length);
  const max=Math.max(...open.map(c=>c.en.length+c.yn.length));
  const moreBonds=max>best.en.length+best.yn.length;
  if(!main&&!ether&&!result.exocyclic&&moreBonds&&(!best.aromatic||!result.also)){
   try{
    const school=choose(open.filter(c=>c.en.length+c.yn.length===max));
    if(school.name!==result.name)result.school=school.name
   }catch(err){if(!(err instanceof Unsupported))throw err}
  }
  if(!rings.length&&cs.length===ids.length){
   const verification=verifyHydrocarbon(m,result.name);
   if(!verification.ok)return fail('No se ha podido confirmar el nombre al comprobar la estructura y la cadena principal.');
   result.checked=true
  }
  return result
 }catch(err){
  if(err instanceof Unsupported)return fail(err.message);
  console.error(err);
  return fail(unsupported)
 }
}
