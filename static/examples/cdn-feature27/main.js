const status=document.querySelector('#status');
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
window.addEventListener('pagehide',()=>viewer.destroy(),{once:true});