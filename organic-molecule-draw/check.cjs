const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),z=require('node:zlib');
const source=fs.readFileSync(__dirname+'/dist/Organic-Molecule-Draw.gs','utf8');
function setup(){
 const children=[],data=new Map(),alerts=[],menu=[];
 const env={children,data,alerts,menu,tab:'doc1',locale:'es',cursor:true};
 const parent={
   getType:()=>'P',getChildIndex:im=>children.indexOf(im),
   insertInlineImage(index){
     const im={
       asInlineImage(){return this},getType:()=>'I',getParent:()=>parent,
       getAltTitle(){return this.title},getAltDescription(){return this.description},
       getWidth(){return this.w},getLinkUrl(){return this.url},
       setAltTitle(v){if(env.fail)throw Error('error');this.title=v;return this},
       setAltDescription(v){this.description=v;return this},setLinkUrl(v){this.url=v;return this},
       setWidth(v){this.w=v;return this},setHeight(v){this.h=v;return this},
       removeFromParent(){children.splice(children.indexOf(this),1)}
     };
     children.splice(index,0,im);return im;
   }
 };
 const doc={
   getActiveTab:()=>({getId:()=>env.tab}),
   getSelection:()=>env.sel&&({getRangeElements:()=>env.sel.map(im=>({isPartial:()=>false,getElement:()=>im}))}),
   getCursor:()=>env.cursor&&({insertInlineImage:()=>parent.insertInlineImage(children.length)})
 };
 const ui={showModalDialog(html){env.open=JSON.parse(html.text.match(/const boot = (.*);/)[1])},
   alert(text){alerts.push(text)},createAddonMenu(){return this},addSeparator(){return this},
   addItem(s){menu.push(s);return this},addToUi(){}};
 const blob=v=>({getBytes:()=>Buffer.from(v),getDataAsString:()=>Buffer.from(v).toString()});
 const api={
   Session:{getActiveUserLocale:()=>env.locale},
   DocumentApp:{getActiveDocument:()=>doc, getUi:()=>ui, ElementType:{INLINE_IMAGE:'I',PARAGRAPH:'P',LIST_ITEM:'L'}},
   HtmlService:{createHtmlOutput:text=>({text,setWidth(){return this},setHeight(){return this}})},
   PropertiesService:{getDocumentProperties:()=>({setProperty:(k,v)=>data.set(k,v),getProperty:k=>data.get(k),deleteProperty:k=>data.delete(k)})},
   LockService:{getDocumentLock:()=>({tryLock:()=>!env.busy,releaseLock(){}})},
   Utilities:{base64Encode:v=>v.toString('base64'),base64Decode:v=>Buffer.from(v,'base64'),newBlob:blob,
    gzip:b=>blob(z.gzipSync(b.getBytes())),ungzip:b=>blob(z.gunzipSync(b.getBytes())),getUuid:()=>crypto.randomUUID()}
 };
 vm.runInNewContext(source,api);
 const req={state:{g:{atoms:[{x:0,y:0,el:'C'},{x:100,y:0,el:'O'}],bonds:[{a:0,b:1,n:2}],layout:'linear'},semi:true,abbreviated:true},
   png:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+XgW7AAAAAElFTkSuQmCC',
   target:null,width:140,tab:'doc1',lang:'es'};
 return Object.assign(env,{req,api,save:()=>api.saveMolecule(req)});
}
test('menus and cursor checks',()=>{
 const s=setup();s.api.onOpen();s.locale='en-US';s.api.onInstall();
 assert.deepEqual(s.menu,['Dibujar molécula','Editar molécula seleccionada','Ayuda','Draw molecule','Edit selected molecule','Help']);
 s.api.drawMolecule();assert.equal(s.open.lang,'en');assert.equal(s.open.target,null);
 s.cursor=false;s.api.drawMolecule();assert.equal(s.alerts.length,1);assert.equal(s.save(),'cursor');
});
test('reopen and replace one copy, retain position, width, link, description and old revision',()=>{
 const s=setup();assert.equal(s.save(),'ok');
 const original=s.children[0];original.w=208;original.description='Example';original.url='https://example.org/';
 const copy={...original};s.children.unshift(copy);
 s.sel=[original];s.api.editMolecule();assert.equal(s.open.state.g.layout,'linear');assert.equal(s.open.state.abbreviated,true);
 s.req.target=s.open.target;s.req.state.g.bonds[0].n=1;
 assert.equal(s.save(),'ok');const current=s.children[1];
 assert.equal(s.children.length,2);assert.equal(s.children[0],copy);assert.equal(current.w,208);
 assert.equal(current.url,original.url);assert.equal(current.description,original.description);
 s.sel=[current];s.api.editMolecule();assert.equal(s.open.state.g.bonds[0].n,1);
 assert.equal(s.save(),'changed');
 s.sel=[copy];s.api.editMolecule();assert.equal(s.open.state.g.bonds[0].n,2);
});
test('never replace unrelated images, multiple selections or changed tabs',()=>{
 const s=setup();s.save();const first=s.children[0];s.sel=[first];s.api.editMolecule();s.req.target=s.open.target;
 s.tab='doc2';assert.equal(s.save(),'changed');s.tab='doc1';
 for(const sel of [null,[first,first],[{...first,title:'Other'}]]){
   s.sel=sel;assert.equal(s.save(),'changed');
 }
 assert.deepEqual(s.children,[first]);
});
test('a failed replacement keeps the original drawing intact',()=>{
 const s=setup();s.save();const first=s.children[0];s.sel=[first];s.api.editMolecule();s.req.target=s.open.target;
 s.busy=true;assert.equal(s.save(),'busy');s.busy=false;
 s.fail=true;assert.equal(s.save(),'write');assert.deepEqual(s.children,[first]);assert.equal(s.data.size,1);
 s.data.clear();s.api.editMolecule();assert.equal(s.alerts.length,1);
});
test('bad valence, markup and corrupt PNG are rejected before insertion',()=>{
 const s=setup();s.req.state.g.bonds[0].n=3;assert.equal(s.save(),'invalid');
 s.req.state.g.bonds[0].n=2;s.req.state.g.atoms[0].el='</script>';assert.equal(s.save(),'invalid');
 s.req.state.g.atoms[0].el='C';s.req.png='no';assert.equal(s.save(),'invalid');assert.equal(s.children.length,0);
});
