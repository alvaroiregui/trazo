"use strict";
// Families refer to the requested feature. Aromatic bonds are part of the
// scaffold and never count as a separate alkene exercise.
const worksheets=(()=>{
 const families={
  simple:'Simples',double:'Dobles',triple:'Triples',alcohol:'Alcoholes',phenol:'Fenoles',ether:'Éteres',
  aldehyde:'Aldehídos',ketone:'Cetonas',acid:'Ácidos',ester:'Ésteres',amine:'Aminas',
  amide:'Amidas',nitrile:'Nitrilos',halogen:'Halogenados'
 };
 const shapes={open:'Lineales',cycle:'Ciclos',aromatic:'Aromáticas'};
 const lengths={short:'Cortas',medium:'Medias',long:'Largas'};
 const ranges={open:[6,9,12],cycle:[6,9,12],aromatic:[8,10,12]};
 const halogens=['F','Cl','Br','I'];
 const catalog=[];
 const fields=['kind','shape','length'];
 const matches=(e,options)=>fields.every(k=>!options[k]?.length||options[k].includes(e[k]));
 function register(shape,kind,count,build){
  const level=ranges[shape].findIndex(n=>count<=n);
  if(level>=0)catalog.push({shape,kind,count,length:Object.keys(lengths)[level],build})
 }
 // Build a private graph. The drawing in the editor is never used as a seed.
 function builder(){
  const m=molecules.blank();
  function append(i,el='C',n=1){
   const b=m.atoms.push({el,x:m.atoms.length*100,y:0})-1;
   if(i!=null)m.bonds.push({a:i,b,n});
   return b
  }
  function chain(start,count,order=1){
   let i=start;
   for(let j=0;j<count;j++)i=append(i,'C',j===1?order:1);
   return i
  }
  function decorate(i,kind,tail=0){
   if(kind==='alcohol')append(i,'O');
   else if(kind==='amine')append(i,'N');
   else if(kind==='nitrile')append(i,'N',3);
   else if(kind==='ether')chain(append(i,'O'),tail);
   else if(halogens.includes(kind))append(i,kind);
   else{
    append(i,'O',2);
    if(kind==='amide')append(i,'N');
    if(kind==='acid'||kind==='ester')chain(append(i,'O'),tail);
    if(kind==='ketone')chain(i,tail)
   }
  }
  return {m,chain,decorate}
 }
 // Mirror-equivalent locants are excluded where possible. Terminal functions
 // use an existing carbon, so e.g. the carbonyl counts towards the size.
 function linear(n,kind,modify){
  register('open',kind,n,()=>{
   const b=builder();b.chain(null,n);modify(b);return b.m
  })
 }
 for(let n=1;n<=12;n++){
  linear(n,'simple',()=>{});
  for(const [kind,v] of [['double',2],['triple',3]]){
   for(let i=0;i<Math.floor(n/2);i++){
    linear(n,kind,({m})=>m.bonds[i].n=v);
    for(let j=i+2;j<=n-2-i;j++)linear(n,kind,({m})=>m.bonds[i].n=m.bonds[j].n=v)
   }
  }
  for(const kind of ['alcohol','amine','ketone',...halogens]){
   const family=halogens.includes(kind)?'halogen':kind;
   const start=kind==='ketone'?1:0;
   for(let i=start;i<Math.ceil(n/2);i++){
    linear(n,family,({decorate})=>decorate(i,kind));
    if(family==='halogen')continue;
    for(let j=i+1;j<=n-1-i;j++)linear(n,family,({decorate})=>{
     decorate(i,kind);decorate(j,kind)
    })
   }
  }
  for(const kind of ['acid','aldehyde','amide','nitrile']){
   if(n<2&&kind==='nitrile')continue;
   linear(n,kind,({decorate})=>decorate(0,kind));
   if(n>=2)linear(n,kind,({decorate})=>{decorate(0,kind);decorate(n-1,kind)})
  }
  for(let i=1;i<n;i++)for(const kind of ['ether','ester']){
   if(kind==='ether'&&i>n-i)continue;
   register('open',kind,n,()=>{
    const b=builder();b.chain(null,i);b.decorate(i-1,kind,n-i);return b.m
   })
  }
 }
 // Carbocycles with 3–6 members and benzene. Triple bonds are placed on
 // side chains only. No small-ring cycloalkynes or triple bonds in benzene.
 for(const shape of ['cycle','aromatic']){
  const aromatic=shape==='aromatic';
  for(const size of aromatic?[6]:[3,4,5,6]){
   function scaffold(kind,extra,attach,unsaturated=false){
    for(let k=0;k<=12-size-extra;k++){
     // One optional alkyl group, on a different atom from the main group.
     const last=k?Math.floor(size/2):0;
     for(let pos=k?1:0;pos<=last;pos++){
      if(kind==='simple'&&extra===0&&k)continue;
      if(kind==='simple'&&k>extra)continue;
      register(shape,kind,size+extra+k,()=>{
       const b=builder(),{m}=b;
       const radius=50/Math.sin(Math.PI/size);
       for(let i=0;i<size;i++){
        m.atoms.push({...step({x:0,y:0},i*360/size,radius),el:'C'});
        m.bonds.push({a:i,b:(i+1)%size,n:(aromatic?i%2===0:unsaturated&&i===0)?2:1})
       }
       attach(b);
       if(k)b.chain(pos,k);
       return m
      })
     }
    }
   }
   for(let n=0;n<=12-size;n++)scaffold('simple',n,b=>b.chain(0,n));
   if(!aromatic&&size>=4)scaffold('double',0,()=>{},true);
   for(const kind of ['double','triple']){
    for(let n=2;n<=12-size;n++)scaffold(kind,n,b=>b.chain(0,n,kind==='double'?2:3))
   }
   for(const kind of ['alcohol','amine',...halogens]){
    if(aromatic&&kind==='alcohol'){
     scaffold('phenol',0,b=>b.decorate(0,'alcohol'));
     for(let n=1;n<=12-size;n++)scaffold('alcohol',n,b=>b.decorate(b.chain(0,n),'alcohol'))
    }else scaffold(halogens.includes(kind)?'halogen':kind,0,b=>b.decorate(0,kind))
   }
   for(const kind of ['aldehyde','acid','amide','nitrile']){
    scaffold(kind,1,b=>b.decorate(b.chain(0,1),kind))
   }
   if(!aromatic&&size>=4)scaffold('ketone',0,b=>b.decorate(0,'ketone'));
   for(let n=1;n<=12-size;n++){
    scaffold('ether',n,b=>b.decorate(0,'ether',n));
    scaffold('ester',1+n,b=>b.decorate(b.chain(0,1),'ester',n));
    if(aromatic)scaffold('ketone',1+n,b=>b.decorate(b.chain(0,1),'ketone',n))
   }
  }
 }
 // Isolate the editor's synchronous layout and SVG routines. Never store
 // this temporary graph in the editor history or in localStorage.
 function draw(item,mode){
  const previous=[g,semi,abbreviated];
  try{
   g=structuredClone(item.graph);semi=mode!=='skeleton';abbreviated=mode==='abbr';
   // An edited exercise keeps the teacher's positions, including any
   // manual changes to bond angles, in every representation.
   if(!item.manual){
    arrange(semi&&item.shape==='open'?'linear':'angles');
    // The answer boxes are wide and low. Try rigid rotations of cyclic
    // structures, then lay out their labels in the final orientation.
    const atoms=g.atoms;
    let best=Infinity,chosen=atoms;
    for(const a of item.shape==='open'?[0]:[0,90,30,-30,60,-60,15,-15,45,-45,75,-75]){
     const c=Math.cos(a*rad),s=Math.sin(a*rad);
     const rotated=atoms.map(({x,y,el})=>({x:x*c-y*s,y:x*s+y*c,el}));
     const span=k=>Math.max(...rotated.map(p=>p[k]))-Math.min(...rotated.map(p=>p[k]));
     const score=Math.max((span('x')+88)/2.65,span('y')+70);
     if(score<best*.95){best=score;chosen=rotated}
    }
    g.atoms=chosen;
   }
   // For small print enlarge text only when each bond remains visible.
   let picture;
   for(const factor of semi?[1.32,1.16,1]:[1]){
    picture=diagram(null,factor);
    const labels=picture.labels.filter(Boolean);
    const overlap=labels.some((a,i)=>labels.slice(i+1).some(b=>
     Math.abs(a.cx-b.cx)<a.rx+b.rx-3&&Math.abs(a.cy-b.cy)<a.ry+b.ry-3));
    const strokes=picture.links.reduce((sum,e)=>sum+(e?.n||0),0);
    if(!overlap&&(picture.markup.match(/<path/g)||[]).length===strokes)break
   }
   return {graph:g,picture}
  }finally{[g,semi,abbreviated]=previous}
 }
 function resolve(entry){
  if(entry.item!==undefined)return entry.item;
  const graph=entry.build();
  const result=organicName(graph);
  if(!result.name||entry.shape==='open'&&graph.atoms.every(a=>a.el==='C')&&!result.checked)return entry.item=null;
  const {kind,shape,length,count}=entry;
  return entry.item={kind,shape,length,count,graph,name:result.name}
 }
 function shuffled(items){
  const arr=[...items];
  for(let i=arr.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]
  }
  return arr
 }
 // Alternate families, scaffolds and lengths independently. Otherwise a
 // large family (e.g. substituted halides) would dominate a random draw.
 function generate(options,avoid=[],exclude=[]){
  const counts=new Map(),used=new Set(exclude),result=[],spares=[];
  const keys=e=>fields.map(k=>e[k]);
  const frequency=k=>counts.get(k)||0;
  const buckets=new Map();
  for(const e of catalog){
   if(!matches(e,options))continue;
   const key=keys(e).join('/');
   if(!buckets.has(key))buckets.set(key,{keys:keys(e),entries:[]});
   buckets.get(key).entries.push(e)
  }
  const pool=shuffled(buckets.values());
  for(const b of pool)b.entries=shuffled(b.entries);
  while(pool.length&&result.length<options.count){
   let best=0,min=Infinity;
   for(const [i,b] of pool.entries()){
    // Cover explicitly requested topics before repeating one.
    const repeated=options.kind?.length&&frequency(b.keys[0])>0;
    const score=(repeated?100:0)+b.keys.reduce((s,k)=>s+frequency(k),0)+Math.random()*.2;
    if(score<min){best=i;min=score}
   }
   const bucket=pool[best],item=resolve(bucket.entries.pop());
   if(!bucket.entries.length)pool.splice(best,1);
   if(!item||used.has(item.name))continue;
   used.add(item.name);
   if(avoid.includes(item.name)){spares.push(item);continue}
   result.push(item);
   for(const k of bucket.keys)counts.set(k,frequency(k)+1)
  }
  return shuffled(result.concat(spares.slice(0,options.count-result.length)))
 }
 return {families,shapes,lengths,ranges,generate,draw,catalog,resolve,matches}
})();
