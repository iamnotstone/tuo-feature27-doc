const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const manual=path.resolve(__dirname,'..'),root=path.dirname(manual);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||require.resolve('playwright',{paths:[manual,path.join(root,'../tuo-document-doc')]}));
const base=(process.env.TEST_URL||'http://127.0.0.1:8247/tuo-feature27/').replace(/\/?$/,'/');
const output=path.join(manual,'artifacts/validation');fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1500,height:1050}});page.setDefaultTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(`${r.url()}: ${r.failure()?.errorText}`));
 try{
  const documentPage=process.env.DOC_PAGE==='1';
  await page.goto(base+(documentPage?'docs/use-cases/validation':'examples/validation/'),{waitUntil:'domcontentloaded'});
  let app=page;
  if(documentPage){
   assert.ok((await page.locator('article pre code').allTextContents()).some(code=>code.includes('validateFeature27')&&code.includes('doc.addNode')));
   const iframe=await page.waitForSelector('iframe[title="独立参数检测与正反例验收"]');await iframe.scrollIntoViewIfNeeded();app=await iframe.contentFrame();
  }
  await app.waitForFunction(()=>['ready','error'].includes(document.body.dataset.state));
  assert.equal(await app.evaluate(()=>document.body.dataset.state),'ready');
  assert.equal(await app.evaluate(()=>window.example.lastReport.valid),true);
  assert.equal(await app.evaluate(()=>window.example.createdCount),0);
  assert.equal(await app.evaluate(()=>window.example.doc.mainStore.getState().nodes.present.allIds.length),0,'Validation must not add a node');
  await app.locator('#create').click();await app.waitForFunction(()=>window.example.createdCount===1);
  const mesh=await app.evaluate(()=>{
   const doc=window.example.doc;let vertices=0,finite=true;
   for(const id of doc.mainStore.getState().nodes.present.allIds)doc.viewDocument.getViewObject(id)?.traverse(c=>{if(c.isMesh&&c.geometry?.attributes.position){vertices+=c.geometry.attributes.position.count;for(const x of c.geometry.attributes.position.array)finite=finite&&Number.isFinite(x);}});
   return {vertices,finite};
  });
  assert.ok(mesh.vertices>0&&mesh.finite,'Explicit node creation must display a real feature mesh');
  await app.locator('#cases').selectOption('outward-normal');await app.locator('#validate').click();
  assert.equal(await app.evaluate(()=>window.example.lastReport.valid),false);
  assert.ok(await app.evaluate(()=>window.example.lastReport.issues.some(i=>i.code==='SIDE_NORMAL_OUTWARD'&&i.path==='loop[2].normal'&&i.position)));
  assert.ok(await app.locator('#create').isDisabled());
  await app.evaluate(()=>document.querySelector('#create').click());assert.equal(await app.evaluate(()=>window.example.createdCount),1);
  await page.screenshot({path:path.join(output,documentPage?'document-validation.png':'validation.png'),fullPage:false});
  await app.locator('#cases').selectOption('rectangle');await app.locator('#validate').click();
  const changed=await app.locator('#input').inputValue();const value=JSON.parse(changed);value.direction={x:0,y:0,z:0};
  await app.locator('#input').fill(JSON.stringify(value));assert.ok(await app.locator('#create').isDisabled());
  assert.equal(await app.evaluate(()=>window.example.lastReport),null,'Editing input invalidates the previous approval');
  await app.locator('#accept').click();await app.waitForFunction(()=>['passed','failed'].includes(document.body.dataset.acceptance));
  const results=await app.evaluate(()=>window.example.caseResults);
  const expected=JSON.parse(fs.readFileSync(path.join(manual,'static/examples/validation/cases.json'),'utf8'));
  assert.equal(results.length,expected.length);assert.deepEqual(results.filter(c=>!c.passed).map(c=>({id:c.id,issues:c.result.issues})),[]);
  assert.equal(await app.evaluate(()=>window.example.createdCount),1,'Batch acceptance must not create nodes');
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(output,documentPage?'browser-document-results.json':'browser-results.json'),JSON.stringify({base,documentPage,mesh,passed:true,results},null,2)+'\n');
  console.log(`PASS validation browser: ${results.length}/${expected.length} acceptance cases; independent validation and explicit Document node creation verified`);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
