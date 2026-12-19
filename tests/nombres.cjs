const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const env = vm.createContext({console});
for(const f of ['chem.js','verificar.js','nombres.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),env);
}

// Test-only shorthand for neutral molecules, with explicit alternating bonds.
// It is not a general SMILES parser and never runs in the browser.
function structure(str){
 const atoms=[],bonds=[],stack=[],rings=new Map();
 let prev=null,n=1;
 const tokens=str.match(/Cl|Br|[A-Z0-9()=#.]/g);
 assert.equal(tokens.join(''),str);
 for(const t of tokens){
  if(t==='(')stack.push(prev);
  else if(t===')')prev=stack.pop();
  else if(t==='.')prev=null;
  else if(t==='=')n=2;
  else if(t==='#')n=3;
  else if(/[0-9]/.test(t)){
   if(rings.has(t)){bonds.push({a:rings.get(t),b:prev,n});rings.delete(t);n=1}
   else rings.set(t,prev);
  }else{
   const b=atoms.push({el:t,x:0,y:0})-1;
   if(prev!==null)bonds.push({a:prev,b,n});
   n=1;prev=b;
  }
 }
 assert(!rings.size&&!stack.length,str);
 const graph={name:'Molécula',atoms,bonds};
 assert(env.valid(graph),str);
 return graph;
}

// Numbering, chain choice and suffixes are checked against explicit expected
// names. Renumber and reverse edges to simulate drawing from the other end.
const seen=new Set();
function check(str,expected,also,school){
 const m=structure(str),len=m.atoms.length;
 const reverse={
  ...m,atoms:m.atoms.slice().reverse(),
  bonds:m.bonds.map(({a,b,n})=>({a:len-1-b,b:len-1-a,n})).reverse()
 };
 for(const graph of [m,reverse]){
  const original=JSON.stringify(graph);
  const result=env.organicName(graph);
  assert.equal(result.name,expected,str+' → '+(result.name||result.error)+' (expected '+expected+')');
  if(also)assert.equal(result.also,also,str);
  if(school)assert.equal(result.school,school,str);
  assert.equal(JSON.stringify(graph),original);
 }
 seen.add(str);
}

// The old name describes the same connectivity. A formula or graph match
// alone must NOT let it through. Test the guard separately from generation.
const sample=structure('C=CCCC(=C)CC=C');
for(const [graph,badName,reason] of [
 [sample,'2-(prop-2-en-1-il)hexa-1,5-dieno','cadena o numeración'],
 [sample,'5-(metilideno)octa-1,7-dieno','cadena o numeración'],
 [sample,'3-(metilideno)octa-1,7-dieno','conectividad'],
 [sample,'4-metilocta-1,7-dieno','conectividad'],
 [structure('C=C(CC)C#C'),'2-etilbut-1-en-3-ino','cadena o numeración'],
 [structure('C#CCC=C'),'pent-4-en-1-ino','cadena o numeración'],
 [structure('CCC(CC)C(C)CC'),'4-etil-3-metilhexano','cadena o numeración'],
 [structure('CCC(CC)C(C)CC'),'3-metil-4-etilhexano','lectura del nombre']
]){
 const result=env.verifyHydrocarbon(graph,badName);
 assert.equal(result.ok,false,badName);
 assert.equal(result.reason,reason,badName);
}
assert.equal(env.organicName(sample).school,undefined);
assert.equal(env.organicName(structure('C=C(CC)C#C')).family,'Enino');

// If the second calculation disagrees, the app must withhold the name.
const verify=env.verifyHydrocarbon;
try{
 env.verifyHydrocarbon=()=>({ok:false,reason:'cadena o numeración'});
 const withheld=env.organicName(sample);
 assert(!withheld.name);
 assert.match(withheld.error,/confirmar/);
}finally{env.verifyHydrocarbon=verify}

const cases=[
 // Blue Book P-45.2.1 (7–8) and P-45.2.2. Translate the substituents
 // and order them alphabetically in Spanish before comparing.
 ['CC(C)C(CC)CCC','3-etil-2-metilhexano'],
 ['O=C(O)CCC(CCC)CC(C)C','ácido 6-metil-4-propilheptanoico'],
 ['C=CCC(C=C(C)C)C(C)=CC','5-metil-4-(2-metilprop-1-en-1-il)hepta-1,5-dieno'],
 ['O=C(O)CCC(C(Cl)CC)C(Br)C(Br)C','ácido 5,6-dibromo-4-(1-cloropropil)heptanoico'],
 ['OCC(N)CCC(CC(Cl)CCO)C(C)CCCO','2-amino-5-(2-cloro-4-hidroxibutil)-6-metilnonano-1,9-diol'],
 ['CC(O)C(Cl)C(C)C(CCC(O)C)C(C)CC(O)C','3-cloro-5-(3-hidroxibutil)-4,6-dimetilnonano-2,8-diol'],
 ['CCC(=C)C(=C)CCCC','3,4-di(metilideno)octano'],
 // PubChem reference structures, CID 53683358, 140064, 14502, 13856.
 ['C=CCCC(=C)CC=C','4-(metilideno)octa-1,7-dieno'],
 ['CCC(=C)C(=C)CC','3,4-dimetilidenohexano'],
 ['C=C1CCCCC1','metilidenociclohexano'],
 ['CC=C1CCCCC1','etilidenociclohexano'],
 ['CCCC(=CC)CCC','4-etilidenoheptano'],
 ['CC(=C1CCCCC1)C','(propan-2-ilideno)ciclohexano'],
 ['CCCCCCC1CC1','hexilciclopropano'],
 // Blue Book P-31.1.1 and P-14.4. All multiple bonds before double bonds.
 ['C#CC=CC','pent-3-en-1-ino'],
 ['C#CCC=C','pent-1-en-4-ino'],
 ['C=C=C','propa-1,2-dieno'],
 ['C=C(C)C=C','2-metilbuta-1,3-dieno'],
 ['OCCC=C','but-3-en-1-ol'],
 ['O=C(O)CC(=C)CC','ácido 3-metilidenopentanoico'],
 ['CCC(CC)C(C)CC','3-etil-4-metilhexano'],
 ['CC(=O)NC1=CC=C(O)C=C1','N-(4-hidroxifenil)etanamida','paracetamol'],
 ['CC(=O)OC1=CC=C(Cl)C=C1','etanoato de 4-clorofenilo','acetato de 4-clorofenilo'],
 ['OCCOCCO','2-(2-hidroxietoxi)etan-1-ol','dietilenglicol'],
 ['CC(C)C','2-metilpropano'],
 ['CC(C)(C)C','2,2-dimetilpropano'],
 ['CCC(CC)(CC)C(C)C(C(C)C)CCC','3,3-dietil-4-metil-5-(propan-2-il)octano','3,3-dietil-5-isopropil-4-metiloctano'],
 ['C=CC(C)=CC#CCC','3-metilocta-1,3-dien-5-ino'],
 ['C=C(CC)C#C','3-metilidenopent-1-ino'], // CID 74087
 ['C#CC(CC)C=C(C)C','3-etil-5-metilhex-4-en-1-ino'],
 ['C=CC(CCC)CCCC','4-eteniloctano','4-viniloctano','3-propilhept-1-eno'],
 ['C=CC(C)(CCC)C=CC','4-etenil-4-metilhept-2-eno',null,'3-metil-3-propilhexa-1,4-dieno'],
 ['C=C(Cl)C(F)C=C','2-cloro-3-fluoropenta-1,4-dieno'],
 ['BrCCCl','1-bromo-2-cloroetano'],
 ['OC1C(C)=CCC1','2-metilciclopent-2-en-1-ol'],
 ['OC1C(C)=CC(C)=CC1','2,4-dimetilciclohexa-2,4-dien-1-ol'],
 ['O=C1C(C)(C)C=CCC1','2,2-dimetilciclohex-3-en-1-ona'],
 ['C1CCCC1C1CCCCC1','ciclopentilciclohexano'],
 ['C=CC(C)(C1CCCC1)CC#CC','(3-metilhept-1-en-5-in-3-il)ciclopentano',null,'3-ciclopentil-3-metilhept-1-en-5-ino'],
 ['C1=CC=CC=C1C1=CC=CC=C1','fenilbenceno','bifenilo'],
 ['C1=CC=CC=C1C=C','etenilbenceno','estireno'],
 ['CCC1=CC=C(C)C=C1','1-etil-4-metilbenceno','p-etiltolueno'],
 ['ClC1=CC=CC=C1Cl','1,2-diclorobenceno','o-diclorobenceno'],
 ['CC1=CC(O)=CC=C1','3-metilfenol','m-metilfenol'],
 ['CC1=CC=C(C)C=C1','1,4-dimetilbenceno','p-dimetilbenceno'],
 ['CC1=CC=CC=C1C2CCCC2','1-ciclopentil-2-metilbenceno','o-ciclopentiltolueno'],
 ['CC1=C(CCC)C(C)=CC=C1','1,3-dimetil-2-propilbenceno'],
 ['NC(O)C=CCO','1-aminobut-2-eno-1,4-diol'],
 ['OCC(O)CO','propano-1,2,3-triol'],
 ['O=CC=CCC=O','pent-2-enodial'],
 ['O=CCC=CC#CC','hept-3-en-5-inal'],
 ['O=CC(C)(CC)C(=O)C','2-etil-2-metil-3-oxobutanal'],
 ['O=CC(C1=CC=CC=C1)C(CC)=CC','3-etil-2-fenilpent-3-enal'],
 ['CC(=O)C(C)C(=O)C','3-metilpentano-2,4-diona'],
 ['OCC(=O)C(O)(CC)CCC','3-etil-1,3-dihidroxihexan-2-ona'],
 ['O=C(O)C(=O)C(CC)CC(=O)O','ácido 3-etil-2-oxopentanodioico'],
 ['O=C(O)C=CC(Cl)C(=O)O','ácido 4-cloropent-2-enodioico'],
 ['O=C(O)CC(C=C)CC(=O)O','ácido 3-etenilpentanodioico','ácido 3-vinilpentanodioico'],
 ['O=C(O)C1=CC=CC=C1C(=O)O','ácido benceno-1,2-dicarboxílico','ácido ftálico'],
 ['O=C(O)CC(O)(CC(=O)O)C(=O)O','ácido 2-hidroxipropano-1,2,3-tricarboxílico','ácido cítrico'],
 ['CC(=O)OC(C)C','etanoato de propan-2-ilo','acetato de isopropilo'],
 ['CC(=O)OC(C)(C)C','etanoato de 2-metilpropan-2-ilo','acetato de terc-butilo'],
 ['CC(=O)OCC(C)C','etanoato de 2-metilpropilo','acetato de isobutilo'],
 ['CC(=O)OC(C)CC','etanoato de butan-2-ilo','acetato de sec-butilo'],
 ['CC(N)CC(=O)OC(C)C','3-aminobutanoato de propan-2-ilo','3-aminobutanoato de isopropilo'],
 ['CC(O)C(O)C(=O)OC1=CC=CC=C1','2,3-dihidroxibutanoato de fenilo'],
 ['CCOC(=O)C(=O)OCC','etanodioato de dietilo'],
 ['C=CCC(=O)OC1=CC=CC=C1','but-3-enoato de fenilo'],
 ['CCCOC1=CC=CC=C1','propoxibenceno','fenil propil éter'],
 ['COC1CCCCC1','metoxiciclohexano','ciclohexil metil éter'],
 ['CC(C)OC(C)C','2-(propan-2-iloxi)propano','diisopropil éter'],
 ['COC=C','metoxieteno','metil vinil éter'],
 ['CCOCCOCC','1,2-dietoxietano'],
 ['CCN(CC)CC','N,N-dietiletanamina','trietilamina'],
 ['CC(C)NC(C)C','N-(propan-2-il)propan-2-amina','diisopropilamina'],
 ['C1CCCC1NC=C','N-etenilciclopentanamina','ciclopentilvinilamina'],
 ['N#CCC(=O)O','ácido 2-cianoetanoico'],
 ['CC#N','etanonitrilo','cianuro de metilo'],
 ['NC(=O)CC(=O)N','propanodiamida'],
 ['CCCC(=O)NC1=CC=CC=C1','N-fenilbutanamida'],
 ['C=CNC(=O)CC','N-etenilpropanamida','N-vinilpropanamida'],
 ['CN(C)C(=O)C1=CC=CC=C1','N,N-dimetilbenzamida'],
 ['C1=CC=NC=C1','piridina'],
 ['C1=CC=CO1','furano'],
 ['C1=CC=CN1','pirrol'],
 ['C1CCOC1','oxolano','tetrahidrofurano'],
 ['C1CCNCC1','piperidina']
];
for(const row of cases)check(...row);

const roots=['','met','et','prop','but','pent','hex','hept','oct','non','dec','undec','dodec'];
for(let n=1;n<roots.length;n++){
 const c='C'.repeat(n),base=roots[n]+'an',pos=n<3?'':'-1-';
 check(c,base+'o');
 check(c+'O',base+pos+'ol');
 check(c+'N',base+pos+'amina');
 check(c+'=O',base+'al');
 check(c+'(=O)O','ácido '+base+'oico');
 check(c+'(=O)N',base+'amida');
 if(n>=2)check(c+'#N',base+'onitrilo');
 for(let i=1;i<=Math.floor(n/2);i++){
  const left=c.slice(0,i),right=c.slice(i);
  check(left+'='+right,roots[n]+(n<4?'':'-'+i+'-')+'eno');
  check(left+'#'+right,roots[n]+(n<4?'':'-'+i+'-')+'ino');
 }
 if(n>=3)check('C1'+c.slice(1)+'1','ciclo'+base+'o');
 for(let j=1;j<=6;j++){
  const alkyl=roots[j]+'ilo';
  check(c+'(=O)O'+'C'.repeat(j),base+'oato de '+alkyl);
 }
 for(let j=1;j<=n;j++){
  const alkoxy=roots[j]+'oxi';
  check(c+'O'+'C'.repeat(j),(n>2?'1-':'')+alkoxy+base+'o');
 }
}
for(const [str,re] of [
 ['CC.CC',/varias estructuras/],['CCS',/elemento S/],['COOC',/O–O/],
 ['CC=N',/C=N/],['CC(=O)Cl',/haluros/],['CC(=O)OC(=O)C',/carbonilos/],
 ['C1=CC=C2C=CC=CC2=C1',/fusionados/],['C1CC2CC1C2',/puentes/],
 ['C1CCCCCCCCCCCC1',/12/],['C'.repeat(21),/20/],['C'.repeat(81),/80/]
]){
 const r=env.organicName(structure(str));
 assert(!r.name,str);assert.match(r.error,re,str);
}
console.log('OK · '+seen.size+' estructuras en dos órdenes de dibujo y 11 casos fuera de alcance');
