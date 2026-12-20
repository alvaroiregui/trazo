"use strict";
const valence={C:4,O:2,N:3,F:1,Cl:1,Br:1,I:1,S:2};
const groups=[
 ['alcohol','Alcohol','–OH'],['aldehyde','Aldehído','–CHO'],['ketone','Cetona','–CO–'],['acid','Ácido carboxílico','–COOH'],
 ['ester','Éster','–COO–'],['ether','Éter','–O–'],['amine','Amina','–NH₂'],['amide','Amida','–CONH₂']
];
const molecules={blank:()=>({atoms:[],bonds:[],name:'Molécula'})};
let g, semi=false, abbreviated=false;
const rad=Math.PI/180,deg=180/Math.PI;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)*deg;
const step=(p,a,r=100)=>({x:p.x+r*Math.cos(a*rad),y:p.y+r*Math.sin(a*rad)});
const other=(e,i)=>e.a===i?e.b:e.a;
const edges=i=>g.bonds.filter(e=>e.a===i||e.b===i);
const edge=(i,j)=>g.bonds.find(e=>e.a===i&&e.b===j||e.a===j&&e.b===i);
const hCount=i=>valence[g.atoms[i].el]-edges(i).reduce((s,e)=>s+e.n,0);
const sub=s=>String(s).replace(/[0-9]/g,k=>'₀₁₂₃₄₅₆₇₈₉'[k]);
function atom(p,el='C'){return g.atoms.push({x:p.x,y:p.y,el})-1}
function connect(a,b,n=1){if(a===b)return;let e=edge(a,b);if(e)e.n=n;else g.bonds.push({a,b,n})}
function add(i,a,el='C',n=1){const j=atom(step(g.atoms[i],a),el);connect(i,j,n);return j}
function valid(m){
 if(m?.shortBonds!==undefined&&typeof m.shortBonds!=='boolean')return false;
 if(!m||!['angles','linear',undefined].includes(m.layout)||typeof m.name!=='string'||m.name.length>140||!Array.isArray(m.atoms)||!Array.isArray(m.bonds)||m.atoms.length>800||m.bonds.length>1200)return false;
 const seen=new Set(),h=[];
 for(const a of m.atoms){if(!a||typeof a.el!=='string'||!Object.hasOwn(valence,a.el)||![a.x,a.y].every(x=>Number.isFinite(x)&&Math.abs(x)<100000))return false;h.push(valence[a.el])}
 for(let e of m.bonds){
  if(!e)return false;
  let {a,b,n}=e,k=[Math.min(a,b),Math.max(a,b)].join('.');
  if(![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<h.length)||a===b||![1,2,3].includes(n)||seen.has(k))return false;
  seen.add(k);h[a]-=n;h[b]-=n;
 }
 return h.every(v=>v>=0)
}
function remove(hit){
 if(hit.i!=null){
  let i=hit.i;g.atoms.splice(i,1);
  g.bonds=g.bonds.filter(e=>e.a!==i&&e.b!==i);
  g.bonds.forEach(e=>{if(e.a>i)e.a--;if(e.b>i)e.b--})
 }else if(hit.b!=null)g.bonds.splice(hit.b,1)
}
function component(i,skip){
 let nodes=[i],map=new Map([[i,-1]]);
 for(let j of nodes)for(let e of edges(j)){
  if(e===skip)continue;let k=other(e,j);
  if(!map.has(k)){map.set(k,j);nodes.push(k)}
 }
 return map
}
function direction(i,n=1){
 const p=g.atoms[i],es=edges(i),aa=es.map(e=>(angle(p,g.atoms[other(e,i)])+360)%360).sort((a,b)=>a-b);
 if(!aa.length)return linearMode()?0:-30;
 if(aa.length===1){
  const a=aa[0];
  if(n+es[0].n>=4||linearMode()&&(Math.abs(Math.sin(a*rad))<.01))return a+180;
  const opts=[a+120,a-120];
  if(Math.abs(Math.cos(opts[0]*rad))-Math.abs(Math.cos(opts[1]*rad))<-.01)opts.reverse();
  if(Math.abs(Math.cos(a*rad))<.01&&Math.cos(opts[0]*rad)<0)opts.reverse();
  if(g.atoms.some(t=>dist(t,step(p,opts[0]))<48))opts.reverse();
  return opts[0];
 }
 const gaps=aa.map((a,j)=>[a,((aa[j+1]??(aa[0]+360))-a)]).sort((x,y)=>y[1]-x[1]);
 return gaps[0][0]+gaps[0][1]/2
}
function ring(p,size,benz=false,start=-90,first=null){
 const r=50/Math.sin(Math.PI/size),ids=[];
 for(let j=0;j<size;j++)ids.push(j===0&&first!=null?first:atom(step(p,start+j*360/size,r)));
 ids.forEach((v,j)=>connect(v,ids[(j+1)%size],benz&&j%2===0?2:1));
 return ids
}
function attachRing(p,i,key,dir){
 const benz=key==='benz',size=benz?6:+key.slice(1);
 if(i==null)return ring(p,size,benz,size===4?-135:-90);
 const a=dir??direction(i),c=step(g.atoms[i],a,100+50/Math.sin(Math.PI/size));
 const ids=ring(c,size,benz,a+180);connect(i,ids[0]);
}
function group(p,i,key,dir,side=1){
 const fresh=i==null;
 if(fresh){i=atom({x:p.x-90,y:p.y+25});dir=linearMode()?0:-30}
 const es=edges(i),a=dir??direction(i);
 if(key==='alcohol'||key==='amine')return add(i,a,key==='amine'?'N':'O');
 const flat=linearMode()&&Math.abs(Math.sin(a*rad))<.01;
 if(key==='ether'){let o=add(i,a,'O');return add(o,flat?a:a+60*side)}
 if(key==='ketone'&&hCount(i)===2&&g.atoms[i].el==='C'&&es.length===2&&es.every(e=>g.atoms[other(e,i)].el==='C'))return add(i,direction(i),'O',2);
 const c=add(i,a);
 add(c,a-(flat?90:60)*side,'O',2);
 if(key==='aldehyde')return;
 const t=add(c,flat?a:a+60*side,key==='amide'?'N':key==='ketone'?'C':'O');
 if(key==='ester')add(t,a)
}
function aspirin(){
 g=molecules.blank();
 const ids=ring({x:0,y:0},6,true,0);
 const o=add(ids[4],-120,'O'),c=add(o,180);
 add(c,-120,'O',2);add(c,120);
 const co=add(ids[5],-60);add(co,-120,'O',2);add(co,0,'O');
}
function place(key,p,i,dir){
 const before=structuredClone(g),cnt=g.atoms.length;
 const base=dir??(i!=null?direction(i):null);
 const opts=i==null||dir!=null?[0]:[0,60,-60,120,-120,180];
 let best=null,score=Infinity;
 for(let shift of opts)for(let side of [1,-1]){
  g=structuredClone(before);
  const a=base==null?undefined:base+shift;
  if(key.startsWith('r')||key==='benz')attachRing(p,i,key,a);else group(p,i,key,a,side);
  let cost=Math.abs(shift)/12+(side<0?.1:0);
  for(let j=cnt;j<g.atoms.length;j++)for(let k=0;k<j;k++){
   let d=dist(g.atoms[j],g.atoms[k]);if(d<86)cost+=86-d;
  }
  if(cost<score){score=cost;best=g}
  if(!cost)return
 }
 g=best
}
// Shortest alternate path gives the interior of a ring for the second bond stroke.
function inside(e){
 const path=component(e.a,e);if(!path.has(e.b))return 0;
 let i=e.b,x=0,y=0,count=0;
 while(i!==-1){const p=g.atoms[i];x+=p.x;y+=p.y;count++;i=path.get(i)}
 const a=g.atoms[e.a],b=g.atoms[e.b];
 return Math.sign((b.x-a.x)*(y/count-a.y)-(b.y-a.y)*(x/count-a.x))
}
// Aldehyde hydrogens belong to the drawing only. Keep the carbon as the
// editable atom so saved files and the other two views use the same graph.
function aldehydeHydrogens(i,es,h){
 if(!semi||!h||g.atoms[i].el!=='C')return [];
 const oxygen=es.find(e=>e.n===2&&g.atoms[other(e,i)].el==='O');
 if(!oxygen)return [];
 const p=g.atoms[i],o=angle(p,g.atoms[other(oxygen,i)]);
 const spread=linearMode()?90:120;
 if(h===2)return [step(p,o-spread),step(p,o+spread)];
 const neighbor=g.atoms[other(es.find(e=>e!==oxygen),i)];
 if(neighbor.el!=='C')return [];
 const chain=angle(p,neighbor);
 // A straight chain continues through C to H. Otherwise bisect the free angle.
 const square=Math.abs(Math.cos((o-chain)*rad))<.01;
 return [step(p,square?chain+180:direction(i))]
}
function label(i){
 const p=g.atoms[i],es=edges(i);
 if(!semi&&p.el==='C'&&es.length)return null;
 const count=hCount(i),hydrogens=aldehydeHydrogens(i,es,count);
 const h=hydrogens.length?0:count,hyd=h?'H'+(h>1?sub(h):''):'';
 const size=semi?23:35,w=size*(p.el.length===2?1.04:.75),hw=size*(h>1?1.13:h?.74:0);
 const dirs=es.map(e=>angle(p,g.atoms[other(e,i)])*rad);
 const left=dirs.some(a=>Math.cos(a)<-.35),right=dirs.some(a=>Math.cos(a)>.35);
 const carbon=semi&&p.el==='C';
 const flip=!carbon&&right&&(!left||dirs.reduce((s,a)=>s+Math.cos(a),0)>.1);
 const vertical=hyd&&left&&right&&!carbon;
 const above=dirs.reduce((s,a)=>s+Math.sin(a),0)>=0;
 // Always read carbon labels from C to H. Center the whole label on the
 // chain, but keep vertical branches aligned with the carbon itself.
 const centered=vertical||carbon&&es.length<=2&&dirs.every(a=>Math.abs(Math.cos(a))>.35);
 const cx=centered?p.x:p.x+(flip?-hw:hw)/2;
 const extra=carbon&&h>1?size*.32:0;
 const cy=p.y+(vertical?(above?-1:1)*size*.47:0)+extra/2;
 const rx=(vertical?Math.max(w,hw):w+hw)/2+size*(carbon ? .21 : .16);
 const ry=size*(vertical ? 1.02 : carbon ? .58 : .52)+extra/2;
 const txt=(x,y,s)=>'<text x="'+x+'" y="'+(y+size*.35)+'" font-size="'+size+'">'+s+'</text>';
 const markup=vertical?txt(p.x,p.y,p.el)+txt(p.x,p.y+(above?-1:1)*size*.94,hyd):txt(cx,p.y,flip?hyd+p.el:p.el+hyd);
 if(g.shortBonds)for(const z of hydrogens){
  const ratio=shortRatio(p,z,{cx,cy,rx,ry},{cx:z.x,cy:z.y,rx,ry});
  z.x=p.x+(z.x-p.x)*ratio;z.y=p.y+(z.y-p.y)*ratio
 }
 const attached=hydrogens.map(({x,y})=>({cx:x,cy:y,rx,ry}));
 return {cx,cy,rx,ry,attached,markup:markup+hydrogens.map(p=>txt(p.x,p.y,'H')).join('')}
}
function atomBoxes(p,q){
 return q?[q,...(q.attached||[])]:[{cx:p.x,cy:p.y,rx:2,ry:2}]
}
function bondOffset(order){
 if(order===2)return semi?4:5.6;
 if(order===3)return semi?7:10;
 return 0
}
function bondTrim(p,q,dx,dy,offset=0){
 if(!q)return 0;
 // Keep both outer strokes of a multiple bond outside the label.
 const x=q.rx+Math.abs(dy*offset),y=q.ry+Math.abs(dx*offset);
 return Math.min(Math.abs(dx)<1e-5?Infinity:(q.cx-p.x+Math.sign(dx)*x)/dx,
                 Math.abs(dy)<1e-5?Infinity:(q.cy-p.y+Math.sign(dy)*y)/dy)
}
// Filter the original drawing so copying a fragment keeps its visible
// hydrogen counts, condensed labels and ring bond directions.
function diagram(ids=null){
 const included=i=>!ids||ids.has(i);
 const projection=projectedStructure(),{points,owner,links}=projection;
 const labels=points.map((p,i)=>owner[i]!==i?null:abbreviated?compactLabel(i,projection):label(i));
 // Compute spacing before filtering, so a copied selection exactly matches the canvas.
 if(g.shortBonds)shortenBonds(projection,labels);
 if(ids)labels.forEach((q,i)=>{if(!included(i))labels[i]=null});
 let lines='',l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 points.forEach((p,i)=>{
  if(!included(i)||owner[i]!==i)return;
  const q=labels[i];
  for(const {cx,cy,rx,ry} of atomBoxes(p,q)){
   l=Math.min(l,cx-rx);r=Math.max(r,cx+rx);t=Math.min(t,cy-ry);b=Math.max(b,cy+ry)
  }
  for(const h of q?.attached||[]){
   drawBond(p,{x:h.cx,y:h.cy},q,h)
  }
 });
 const sw=semi?2.45:3.55;
 for(const [idx,e] of links.entries()){
  if(!e||!included(e.a)||!included(e.b))continue;
  drawBond(points[e.a],points[e.b],labels[e.a],labels[e.b],e,idx)
 }
 function drawBond(a,z,from,to,e,idx){
  const d=dist(a,z);if(d<1)return;
  const ux=(z.x-a.x)/d,uy=(z.y-a.y)/d;
  const line=(off,cut=0,join=false)=>{
   const margin=semi?off:0;
   const s=bondTrim(a,from,ux,uy,margin),f=d-bondTrim(z,to,-ux,-uy,margin);
   function junction(i){
    if(labels[i])return 0;
    const adjacent=edges(i).filter(k=>k!==e);
    if(adjacent.length!==2)return 0;
    const [u,v]=adjacent.map(k=>angle(g.atoms[i],g.atoms[other(k,i)]));
    return Math.cos((u-v)*rad)<-.995?0:3.2
   }
   let start=s+cut-(join?junction(e.a):0),end=f-cut+(join?junction(e.b):0);
   if(f-s<=2*cut)return;
   lines+='<path d="M'+(a.x+ux*start-uy*off)+' '+(a.y+uy*start+ux*off)+'L'+(a.x+ux*end-uy*off)+' '+(a.y+uy*end+ux*off)+'"/>'
  };
  if(!e||e.n===1)return line(0);
  const offset=bondOffset(e.n);
  if(e.n===2){
   const sign=inside(g.bonds[idx]);
   if(sign){
    const scale=g.shortBonds?d/dist(g.atoms[e.a],g.atoms[e.b]):1;
    line(0);line(sign*(semi?9:13)*scale,(semi?4:9)*scale)
   }else {line(offset,0,true);line(-offset,0,true)}
  }
  if(e.n===3){
   // The center stroke starts closer to the letters on a diagonal.
   // Split that difference between the two ends after shortening.
   const extra=(p,q,x,y)=>bondTrim(p,q,x,y,offset)-bondTrim(p,q,x,y);
   const cut=g.shortBonds&&semi?(extra(a,from,ux,uy)+extra(z,to,-ux,-uy))/4:0;
   line(0,cut);line(offset);line(-offset)
  }
 }
 if(!g.atoms.length){l=-100;r=100;t=-100;b=100}
 let dots='';
 if(!semi)points.forEach((p,i)=>{
  if(!included(i)||p.el!=='C')return;
  const es=edges(i);
  if(ids&&es.length&&!es.some(e=>included(other(e,i)))){
   dots+='<circle cx="'+p.x+'" cy="'+p.y+'" r="4.3" fill="#141414"/>';return
  }
  if(es.length!==2)return;
  const delta=angle(p,g.atoms[other(es[0],i)])-angle(p,g.atoms[other(es[1],i)]);
  if(Math.cos(delta*rad)<-.995&&(g.layout==='linear'||es.every(e=>e.n!==3)))dots+='<circle cx="'+p.x+'" cy="'+p.y+'" r="4.3" fill="#141414"/>';
 });
 const markup=dots+'<g stroke="#141414" stroke-width="'+sw+'" fill="none" stroke-linecap="round">'+lines+'</g><g font-family="Arial, Helvetica, sans-serif" fill="#141414" text-anchor="middle">'+labels.map(q=>q?.markup||'').join('')+'</g>';
 return {markup,labels,...projection,l,r,t,b,w:r-l,h:b-t,x:(l+r)/2,y:(t+b)/2}
}
// Alternate between conventional zigzags and horizontal semi-developed chains.
// Keep manually arranged branches and rings in their original positions.
function layoutChain(){
 const done=new Set();
 for(let index=0;index<g.atoms.length;index++){
  if(done.has(index))continue;
  const ids=[...component(index).keys()];ids.forEach(i=>done.add(i));
  if(ids.reduce((s,i)=>s+edges(i).length,0)>2*(ids.length-1))continue;
  const ox=ids.filter(i=>g.atoms[i].el==='O'&&edges(i).length===1&&edges(i)[0].n===2);
  const chain=ids.filter(i=>!ox.includes(i)).sort((i,j)=>g.atoms[i].x-g.atoms[j].x);
  if(chain.length<2)continue;
  const points=chain.map(i=>g.atoms[i]),count=points.length;
  let straight=true,standard=true,last=0;
  for(let j=1;j<count;j++){
   const a=points[j-1],b=points[j],e=edge(chain[j-1],chain[j]);
   if(!e||b.x-a.x<65||Math.abs(dist(a,b)-100)>1||edges(chain[j]).filter(k=>!ox.includes(other(k,chain[j]))).length>2){straight=false;standard=false;break}
   const dy=b.y-a.y;
   if(Math.abs(dy)>.01)straight=false;
   if(Math.abs(Math.abs(dy)-50)>.01||last*dy>0)standard=false;
   last=dy
  }
  if(semi?!standard:!straight)continue;
  let traversed=0,sign=1,coords=[{x:0,y:0}];
  for(let j=1;j<count;j++){
   if(j===1||edge(chain[j-2],chain[j-1]).n+edge(chain[j-1],chain[j]).n<4)sign*=-1;
   let p=step(coords[j-1],semi?0:30*sign);
   coords.push(p);traversed+=p.y
  }
  const cx=(points[0].x+points.at(-1).x-coords.at(-1).x)/2;
  const cy=(points.reduce((s,p)=>s+p.y,0)-traversed)/count;
  points.forEach((v,j)=>{v.x=cx+coords[j].x;v.y=cy+coords[j].y});
  for(let i of ox){
   const c=other(edges(i)[0],i),j=chain.indexOf(c),p=points[j];
   let a=semi||j%2?-90:90;
   Object.assign(g.atoms[i],step(p,a))
  }
 }
}
