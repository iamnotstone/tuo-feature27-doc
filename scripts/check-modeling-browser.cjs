const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const manual=path.resolve(__dirname,'..'),root=path.dirname(manual);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || require.resolve('playwright',{paths:[manual,path.join(root,'../tuo-document-doc')]}));
const inventory=require('../maintenance/modeling-examples.json');
const base=(process.env.TEST_URL||'http://127.0.0.1:8236/').replace(/\/?$/,'/');
const output=path.join(manual,'artifacts/modeling');fs.mkdirSync(output,{recursive:true});
const invalid={'angle-angle':[1,2,4,7],'near-hit':[0,1,2],'intersection-tolerance':[0,1],parasite:[1]};
const reversedNormals={'side-angle':[0],'angle-side':[0,1,3]};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} != ${b}`);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1500,height:1000}});page.setDefaultTimeout(60000);
 let pageErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));page.on('requestfailed',r=>pageErrors.push(`${r.url()}: ${r.failure()?.errorText}`));
 const ids=process.argv.slice(2),list=ids.length?ids:inventory.cases.map(c=>c.id),results=[];
 try {for(const id of list){
  pageErrors=[];
  try{
   const documentPage=process.env.DOC_PAGE==='1';
   await page.goto(documentPage?`${base}docs/use-cases/modeling/${id}`:`${base}examples/modeling/?case=${id}`,{waitUntil:'domcontentloaded',timeout:120000});
   let app=page;
   if(documentPage){
    const bodyCode=await page.locator('article pre code').allTextContents();
    assert.ok(bodyCode.some(code=>code.includes('const variants =')),`${id}: page must show its parameter definitions`);
    assert.ok(bodyCode.some(code=>code.includes('new Builder().getThreeObject')),`${id}: page must show the modeling call`);
    const sidebar=await page.evaluate(()=>{
     const link=[...document.querySelectorAll('.theme-doc-sidebar-menu .menu__link')].find(e=>e.textContent==='典型用例');
     const children=link?.closest('li').querySelector(':scope > ul');
     return {count:children?.children.length,nested:children?.querySelectorAll('.theme-doc-sidebar-item-category').length,text:children?.textContent};
    });
    assert.equal(sidebar.count,inventory.cases.length+1);assert.equal(sidebar.nested,0);
    assert.ok(!sidebar.text.includes('使用案例')&&!sidebar.text.includes('用 CDN Viewer 创建 Feature2_7'));
    const frame=await page.waitForSelector('iframe[title="交互建模与参数对比"]');await frame.scrollIntoViewIfNeeded();assert.equal(await frame.getAttribute('src'),new URL(`${base}examples/modeling/?case=${id}`).pathname+`?case=${id}`);app=await frame.contentFrame();
   }
   await app.waitForFunction(()=>['ready','error'].includes(document.body.dataset.state));
   const result=await app.evaluate(()=>{
    const doc=window.example.doc,T=doc.getUtils().THREE,displayed={};
    for(const nodeId of doc.mainStore.getState().nodes.present.allIds){
     const unit=doc.getNodeById(nodeId).build_description;
     if(unit?.type!=='CustomFeature2_7'||unit.exampleKey.startsWith('host-'))continue;
     const object=doc.viewDocument.getViewObject(nodeId);let vertices=0,finite=true;
     const box=new T.Box3();object?.updateMatrixWorld(true);
     object?.traverse(c=>{if(c.isMesh&&c.geometry?.attributes.position){vertices+=c.geometry.attributes.position.count;for(const n of c.geometry.attributes.position.array)finite=finite&&Number.isFinite(n);c.geometry.computeBoundingBox();box.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld));}});
     displayed[unit.exampleKey]={vertices,finite,bounds:box&&!box.isEmpty()?{min:box.min.toArray(),max:box.max.toArray()}:null};
    }
    const camera=doc.scene.views.get('main').camera;
    return {state:document.body.dataset.state,cameraDirection:camera.position.clone().sub(camera.target).normalize().toArray(),sourceLength:document.querySelector('#source').textContent.length,results:window.example.results.map(({curves,selection,...r})=>({...r,selection:selection?(({supports,...rest})=>rest)(selection):null,curveCount:curves.length,curveSamples:curves.map(c=>[c.points[0],c.points[Math.floor(c.points.length/2)],c.points.at(-1)])})),displayed};
   });
   assert.equal(result.state,'ready');assert.ok(result.sourceLength>10000);assert.deepEqual(pageErrors,[]);
   result.cameraDirection.forEach((n,i)=>close(n,[1/3,-2/3,2/3][i]));
   for(const [i,r] of result.results.entries()){
    const expectedInvalid=invalid[id]?.includes(i)??false;
    assert.equal(r.stats.valid,!expectedInvalid,`${id}/${i}: ${r.errors}`);
    assert.equal(r.warnings.length>0,reversedNormals[id]?.includes(i)??false,`${id}/${i}: unexpected plane normal orientation`);
    if(expectedInvalid)assert.ok(r.errors.length>0,`${id}/${i} must explain limitation`);else assert.deepEqual(r.errors,[]);
    assert.ok(r.stats.finite);
    const view=result.displayed[String(i)];assert.ok(view,`${id}/${i} missing Viewer node`);
    assert.equal(view.vertices,r.stats.vertices,`${id}/${i} Viewer mesh must match computed mesh`);assert.ok(view.finite);
    if(r.stats.bounds&&r.stats.vertices)for(let axis=0;axis<3;axis++){
      const offset=axis===0?(i%4)*65:axis===1?-Math.floor(i/4)*55:0;
      close(view.bounds.min[axis],r.stats.bounds.min[axis]+offset);close(view.bounds.max[axis],r.stats.bounds.max[axis]+offset);
    }
   }
   const rs=result.results;
   if(id==='side-angle'){close(rs[0].selection.chosen[1],-8);close(rs[1].selection.chosen[1],8);assert.notEqual(rs[0].stats.fingerprint,rs[1].stats.fingerprint);}
   if(id==='angle-side'||id==='angle-angle')for(const r of rs)assert.equal(r.selection.candidates.length,2);
   if(id==='four-hits')for(const r of rs)assert.equal(r.selection.candidates.length,4);
   if(id==='near-hit')assert.deepEqual(rs.map(r=>r.selection.kind),['tangent','near','none']);
   if(id==='intersection-tolerance')assert.deepEqual(rs.map(r=>r.selection.kind),['none','tangent']);
   if(id==='slot'||id==='sampling-compat')assert.equal(rs[0].stats.fingerprint,rs[1].stats.fingerprint);
   if(id==='mesh-tolerance'||id==='tolerance-levels')assert.ok(rs[0].stats.vertices<rs[1].stats.vertices&&rs[1].stats.vertices<rs[2].stats.vertices);
   if(id==='offset')for(const [i,r] of rs.entries()){close(r.stats.bounds.min[0],1-i);close(r.stats.bounds.max[0],29+i);}
   if(id==='split'){close(rs[1].stats.bounds.max[0],15);close(rs[2].stats.bounds.min[0],15);}
   if(id==='analysis'){assert.ok(rs.every(r=>r.curveCount===2));assert.notDeepEqual(rs[0].curveSamples,rs[1].curveSamples);assert.notDeepEqual(rs[1].curveSamples,rs[3].curveSamples);}
   if(id==='legacy')assert.notEqual(rs[0].stats.fingerprint,rs[1].stats.fingerprint);
   results.push({id,passed:true,...result});console.log(`PASS ${id}: ${rs.length} variants, ${rs.filter(r=>r.stats.valid).length} nondegenerate meshes`);
   if(process.env.SCREENSHOTS==='1')await page.screenshot({path:path.join(output,`${id}.png`),fullPage:true});
  }catch(error){results.push({id,passed:false,error:error.message,pageErrors});console.log(`FAIL ${id}: ${error.message}`);}
 }}finally{await browser.close();fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({base,results},null,2)+'\n');}
 if(results.some(r=>!r.passed))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
