const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const options={args:['--no-sandbox','--disable-gpu']};
 if(process.env.CHROME)options.executablePath=process.env.CHROME;
 const browser=await chromium.launch(options);
 try{
 const page=await browser.newPage({viewport:{width:1350,height:875},locale:'es-ES'});
 const errors=[];
 page.setDefaultTimeout(4500);page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.hostname!=='test.invalid')return r.abort();
   const file=path.resolve(__dirname,'..','.'+u.pathname);
   if(!file.startsWith(path.resolve(__dirname,'..')+'/')||!fs.existsSync(file))return r.abort();
   return r.fulfill({path:file,contentType:file.endsWith('.mjs')?'text/javascript':undefined});
 });
 await page.goto('https://test.invalid/organic-molecule-draw/index.html');
 await page.click('.figure');
 const ui=page.frameLocator('iframe');
 const frame=()=>page.frames()[1];
 await ui.locator('#abbr').click();
 assert.equal(await ui.locator('#export').innerText(),'Actualizar');
 await ui.locator('#export').click();
 await page.locator('#editor').waitFor({state:'hidden'});
 assert.equal(await page.locator('.figure').count(),1);
 assert.match(await page.locator('.figure img').getAttribute('src'),/^data:image\/png;base64,/);
 assert.equal(await page.evaluate(()=>{let c=document.createElement('canvas'),ctx=c.getContext('2d');ctx.drawImage(document.querySelector('.figure img'),0,0);return ctx.getImageData(0,0,1,1).data[3]}),0);
 await page.click('.figure');await ui.locator('#abbr[aria-pressed=true]').waitFor();
 await ui.locator('#language').click();
 assert.equal(await ui.locator('#export').innerText(),'Update');
 assert.match(await ui.locator('#groups').innerText(),/Carboxylic acid/);
 await page.click('#close');await page.click('#add');
 assert.ok(await ui.locator('#export').isDisabled());
 await ui.locator('#linear').click();await ui.locator('#abbr').click();
 await ui.locator('[data-tool=ketone]').click();
 await ui.locator('#board').click({position:{x:420,y:285}});
 assert.equal(await frame().evaluate(()=>g.atoms.length),4);
 await ui.locator('#export').click();await page.locator('#editor').waitFor({state:'hidden'});
 assert.equal(await page.locator('.figure').count(),2);
 await page.locator('.figure').last().click();
 await ui.locator('#linear[aria-pressed=true]').waitFor();
 assert.deepEqual(await frame().evaluate(()=>[g.atoms.length,g.layout,abbreviated]),[4,'linear',true]);
 await ui.locator('#semi').click();await ui.locator('#angles').click();
 await ui.locator('#export').click();await page.locator('#editor').waitFor({state:'hidden'});
 assert.equal(await page.locator('.figure').count(),2);
 await page.locator('.figure').last().click();await ui.locator('#angles[aria-pressed=true]').waitFor();
 assert.deepEqual(await frame().evaluate(()=>[g.atoms.length,g.layout,abbreviated,semi]),[4,'angles',false,true]);
 await page.click('#close');
 await page.click('#lang');
 await page.click('#add');
 await ui.locator('#help').click();await ui.locator('#example').click();
 await ui.locator('#export').click();await page.locator('#editor').waitFor({state:'hidden'});
 await page.click('summary');
 await page.click('#copy');
 await page.waitForFunction(()=>document.querySelector('#copy').textContent==='Code copied'||!document.querySelector('#manual').hidden);
 for (const width of [320,390,800,1024]){
   await page.setViewportSize({width,height:700});
   await page.locator('.figure').first().click();await ui.locator('#export').waitFor();
   assert.ok(await frame().evaluate(()=>document.querySelector('#export').getBoundingClientRect().right<=innerWidth+1),'width '+width);
   await page.click('#close');
 }
 assert.deepEqual(errors,[]);
 console.log('OK: demo, example edit, transparent PNG, bilingual UI, new ketone, re-edit, copy installer, four widths.');
 }finally{await browser.close()}
})()
