const fs = require('fs');
const path = require('path');

const manualRoot = path.resolve(__dirname, '..');
const target = path.join(manualRoot, 'static', 'examples', 'cdn-feature27');
fs.mkdirSync(target, {recursive: true});

fs.writeFileSync(path.join(target, 'index.html'), `<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>tuo-feature27 CDN 示例</title>
<style>html,body{height:100%;margin:0;font-family:system-ui,sans-serif}body{display:grid;grid-template-rows:auto 1fr auto}header,pre{padding:10px 14px;margin:0}#view{min-height:0}pre{background:#f4f6f8}button{margin-left:12px}</style></head>
<body data-state="loading"><header><strong>tuo-feature27 · CDN Viewer</strong><button id="reset">重置案例</button></header><main id="view" aria-label="三维特征场景"></main><pre id="status">正在加载官方 Viewer…</pre>
<script>document.querySelector('#reset').onclick=()=>location.reload();window.addEventListener('error',e=>{document.body.dataset.state='error';document.querySelector('#status').textContent='执行失败：'+(e.error?.message||e.message)});</script>
<script src="https://resource.api.tiangongtuxue.com/tuo-visual-viewer/latest/tuo-visual-viewer.umd.js"></script><script type="module" src="./main.js"></script></body></html>`);

fs.writeFileSync(path.join(target, 'main.js'), `const status=document.querySelector('#status');
const report=value=>status.textContent=typeof value==='string'?value:JSON.stringify(value,null,2);
const {TuoVisualViewer}=window.TuoVisualViewer;
const viewer=new TuoVisualViewer(document.querySelector('#view'),{locale:'zh-Hans'});
try {
  await viewer.load(new URL('./motor.tgvdata',import.meta.url).href,{format:'tgvdata'});
  const doc=viewer.doc; doc.clear();
  doc.addNode({build_description:{type:'Feature2_7',origin:{x:0,y:0,z:0},direction:{x:0,y:0,z:-1},depth:20,bottomType:'Blind',loop:[
    {type:'Side',origin:{x:0,y:0,z:0},normal:{x:0,y:1,z:0}},
    {type:'Side',origin:{x:30,y:0,z:0},normal:{x:-1,y:0,z:0}},
    {type:'Side',origin:{x:30,y:20,z:0},normal:{x:0,y:-1,z:0}},
    {type:'Side',origin:{x:0,y:20,z:0},normal:{x:1,y:0,z:0}},
  ]},material:{face:{color:0x2c7be5,transparent:true,opacity:.55},line:{color:0x102030}}});
  await new Promise(resolve=>doc.callAfterComplete(resolve));
  doc.viewDocument.setViewPointByDirection([1,1,1],[0,0,1],false); doc.viewDocument.fitScene(true,false,10000);
  document.body.dataset.state='ready'; report('就绪：CDN Viewer → Document → Feature2_7 → 完成。拖动旋转，滚轮缩放。');
  window.example={viewer,doc,dispose:()=>viewer.destroy()};
} catch(error) { document.body.dataset.state='error'; report('执行失败：'+(error?.message||error)); viewer.destroy(); throw error; }
window.addEventListener('pagehide',()=>viewer.destroy(),{once:true});`);

const seed = path.join(target, 'motor.tgvdata');
if (!fs.existsSync(seed)) throw new Error('Missing committed example fixture: ' + seed);
console.log(`Generated CDN example at ${target}`);
require('./check-modeling-content.cjs');
require('./check-validation-examples.cjs');
