import {cases} from './cases.js';
import {makeFeature,meshStats,rotateInput,probeJunction,checkPlaneNormals} from './geometry.js';
const $=s=>document.querySelector(s);
const selected=new URL(location.href).searchParams.get('case')??'planes';
const example=cases.find(c=>c.id===selected)??cases[0];
$('#title').textContent=example.title;$('#purpose').textContent=example.purpose;
for(const c of cases){const option=new Option(c.title,c.id,c.id===example.id,c.id===example.id);$('#cases').add(option);}
$('#cases').onchange=e=>{const url=new URL(location.href);url.searchParams.set('case',e.target.value);location.href=url;};
const report=s=>$('#status').textContent=s;
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const viewer=new window.TuoVisualViewer.TuoVisualViewer($('#view'),{locale:'zh-Hans'});
window.example={viewer,results:[],dispose:()=>viewer.destroy()};
window.addEventListener('pagehide',()=>viewer.destroy(),{once:true});
try {
  await viewer.load(new URL('../cdn-feature27/motor.tgvdata',import.meta.url).href,{format:'tgvdata'});
  report('Viewer 已加载，正在初始化当前建模引擎…');
  const doc=viewer.doc;doc.clear();window.example.doc=doc;
  const T=doc.getUtils().THREE;window.__FEATURE27_THREE__=T;
  await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL('../../runtime/feature27.js',import.meta.url);script.onload=resolve;script.onerror=reject;document.head.append(script);});
  const R=window.Feature27Runtime;
  report('建模引擎已加载，正在计算各变体…');
  const groups=new Map();
  class ExampleBuilder extends R.Builder {getThreeObject(unit){return groups.get(unit.exampleKey);}}
  doc.registeBuilder('CustomFeature2_7',ExampleBuilder);
  const sections=[];
  for(const [index,variant] of example.variants.entries()) {
    const input=rotateInput(structuredClone(variant.input),variant.rotation,T);
    const errors=[];let object,feature,stats,curves=[],selection=null;
    R.resetDefaultFeature27Tolerance();if(variant.defaults)R.setDefaultFeature27Tolerance(variant.defaults);
    const effectiveTolerance=R.resolveFeature27Tolerance({...input.tolerance,...variant.options?.tolerance});
    try {
      object=new R.Builder().getThreeObject(input,variant.options);
      stats=meshStats(object,T);
      if(!stats.valid)errors.push(stats.meshes?'网格退化：不能作为有效切削体积使用。':'未生成特征自身网格。');
      feature=makeFeature(input,R,T,variant.options);
      const distance=variant.distance??0;
      for(const [li,loop] of [feature.outer,...feature.innerLoops].entries()) for(const [wi,wall] of loop.walls.entries()) {
        // Full-circle loops have no distinct previous/next wall. Use their actual initialized section.
        const curve=loop.walls.length===1?null:R.analyzeWallSection(wall,{distance,offset:variant.sectionOffset??0,tolerance:effectiveTolerance});
        let points=curve?Array.from({length:101},(_,i)=>curve.pointAtNormalized(i/100)):wall.bodySlicers?.[0]?.polyline?.points;
        if(!curve && loop.walls.length===1 && (distance!==0 || variant.sectionOffset)) {
          const slice=wall.generateEmptySlicer(distance,variant.sectionOffset??0,false,effectiveTolerance);slice.computePolyline(true);points=slice.polyline?.points;
        }
        if(points?.length)curves.push({loop:li,wall:wi,points:points.map(p=>[p.x,p.y,p.z])});
      }
    }catch(error){errors.push(error.message);object??=new T.Group();stats??=meshStats(object,T);}
    if(example.pair)try{selection=probeJunction(input,example.pair,R,T,variant.options,effectiveTolerance);}catch(error){errors.push(`交点分析：${error.message}`);}
    R.resetDefaultFeature27Tolerance();
    const warnings=checkPlaneNormals(input,curves,T);
    const result={label:variant.label,input,effectiveTolerance,analysis:example.analysis?{distance:variant.distance,offset:variant.sectionOffset??0}:null,stats,selection,curves,errors,warnings};window.example.results.push(result);
    const position=[(index%4)*65,-Math.floor(index/4)*55,0];object.position.add(new T.Vector3(...position));
    // Document owns the root transform. Keep comparison placement on a child.
    const wrapper=new T.Group();wrapper.add(object);groups.set(String(index),wrapper);
    if(example.analysis)for(const c of curves){const geometry=new T.BufferGeometry().setFromPoints(c.points.map(p=>new T.Vector3(...p)));object.add(new T.Line(geometry,new T.LineBasicMaterial({color:0xff5511,depthTest:false})));}
    doc.addNode({build_description:{type:'CustomFeature2_7',exampleKey:String(index)},material:{face:{color:0x388dde,transparent:true,opacity:.8},line:{color:0x183650}}});
    if(example.host) {
      const host=new T.Mesh(new T.BoxGeometry(40,30,18),new T.MeshStandardMaterial({color:0x888888,transparent:true,opacity:.15}));host.position.set(15,10,-12);host.position.add(new T.Vector3(...position));const key=`host-${index}`;const hostWrapper=new T.Group();hostWrapper.add(host);groups.set(key,hostWrapper);
      doc.addNode({build_description:{type:'CustomFeature2_7',exampleKey:key},material:{face:{color:0x888888,transparent:true,opacity:.15}}});
    }
    sections.push(result);
  }
  renderSections(sections,T);
  report('网格已计算，等待 Viewer 完成显示…');
  await new Promise(resolve=>doc.callAfterComplete(resolve));
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  // Allow the Viewer's initial document camera transition to finish before
  // applying a reproducible comparison view.
  for(let frameIndex=0;frameIndex<32;frameIndex++)await frame();
  const fit=async()=>{doc.viewDocument.fitScene(true,false,10000);await frame();doc.viewDocument.setViewPointByDirection([1,-2,2],[0,0,1],false);await frame();};await fit();$('#fit').onclick=fit;
  $('#source').textContent=(await Promise.all(['index.html','main.js','cases.js','geometry.js','fixtures.json'].map(async f=>`// ${f}\n${await (await fetch(new URL(f,import.meta.url))).text()}`))).join('\n\n');
  document.body.dataset.state='ready';report(`完成 ${sections.length} 个变体；${sections.filter(s=>s.stats.valid).length} 个生成非退化特征网格。下方显示实际输入、统计和诊断。`);
}catch(error){document.body.dataset.state='error';report(`执行失败：${error.message??error}`);console.error(error);}

function renderSections(results,T) {
  // A shared local XY projection and shared scale make section comparisons measurable.
  const projection=r=>{
    const d=r.input.direction,direction=new T.Vector3(d.x,d.y,d.z).normalize();
    const reference=Math.abs(direction.z)>.9?new T.Vector3(1,0,0):new T.Vector3(0,0,1);
    const u=reference.clone().addScaledVector(direction,-reference.dot(direction)).normalize();
    const up=new T.Vector3().crossVectors(direction,u).negate();
    return p=>{const q=new T.Vector3(...p);return [q.dot(u),-q.dot(up)];};
  };
  let project=projection(results[0]);
  const all=results.flatMap(r=>{const p=projection(r);return [...r.curves.flatMap(c=>c.points.map(p)),...(r.selection?.supports??[]).flatMap(c=>c.map(p))];});
  if(!all.length)all.push([0,0],[30,20]);
  const min=all.reduce((a,p)=>a.map((v,i)=>Math.min(v,p[i])),[Infinity,Infinity]);
  const max=all.reduce((a,p)=>a.map((v,i)=>Math.max(v,p[i])),[-Infinity,-Infinity]);
  const span=Math.max(max[0]-min[0],max[1]-min[1],1);const margin=span*.18;
  const path=pts=>pts.map(p=>project(p).join(',')).join(' ');
  for(const r of results) {
    project=projection(r);
    const article=document.createElement('article');
    let lines=(r.selection?.supports??[]).map((p,i)=>`<polyline points="${path(p)}" fill="none" stroke="${i?'#1976d2':'#ed8c22'}" opacity=".4" stroke-dasharray=".3 .3" stroke-width="${span*.003}"/>`).join('');
    const directed=(p,color)=>{const middle=Math.floor(p.length/2);const a=project(p[middle-1]),b=project(p[middle]);return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${span*.006}" marker-end="url(#arrow)"/>`;};
    lines+=r.curves.map(c=>{const color=example.pair?(c.wall===example.pair[0]?'#ed8c22':c.wall===example.pair[1]?'#1976d2':'#a0a9b2'):(c.loop?'#a650a8':'#1976d2');return `<polyline points="${path(c.points)}" fill="none" stroke="${color}" stroke-width="${span*.006}"/>${c.points.length>2?directed(c.points,color):''}`;}).join('');
    if(example.id.includes('offset')) {const base=results.find(s=>s.input.offset===0);if(base)lines+=base.curves.map(c=>`<polyline points="${path(c.points)}" fill="none" stroke="#8a929b" stroke-width="${span*.003}" stroke-dasharray=".5 .4"/>`).join('');}
    if(r.selection) {
      lines+=directed(r.selection.supports[0],'#ed8c22');
      const [sx,sy]=project(r.selection.startPoint);lines+=`<rect x="${sx-span*.018}" y="${sy-span*.018}" width="${span*.036}" height="${span*.036}" fill="#168755"/><text x="${sx+span*.02}" y="${sy}" font-size="${span*.04}">起点</text>`;
      for(const [i,c] of r.selection.candidates.entries()){const [x,y]=project(c.point);lines+=`<circle cx="${x}" cy="${y}" r="${span*.016}" fill="#e78b21"/><text x="${x+span*.02}" y="${y}" font-size="${span*.05}">${String.fromCharCode(65+i)}</text>`;}
      if(r.selection.chosen){const [x,y]=project(r.selection.chosen);lines+=`<circle cx="${x}" cy="${y}" r="${span*.032}" fill="none" stroke="#c12c38" stroke-width="${span*.006}"/>`;}
    }
    if(example.id==='planes')for(const [wi,wall] of r.input.loop.entries()){const curve=r.curves.find(c=>c.loop===0&&c.wall===wi);const o=curve?curve.points[Math.floor(curve.points.length/2)]:Object.values(wall.origin),end=o.map((n,i)=>n+Object.values(wall.normal)[i]*4);const a=project(o),b=project(end);lines+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#168755" stroke-width=".2" marker-end="url(#normal)"/>`;}
    const selection=r.selection?(({supports,...rest})=>rest)(r.selection):null;
    article.innerHTML=`<h2>${escape(r.label)}</h2><svg viewBox="${min[0]-margin} ${min[1]-margin} ${max[0]-min[0]+2*margin} ${max[1]-min[1]+2*margin}" aria-label="实际壁截面"><defs><marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="#5582a5"/></marker><marker id="normal" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="#168755"/></marker></defs>${lines}</svg><p class="legend">沿本变体 direction 观察的截面。橙：前壁；蓝：当前壁；红圈：选中点；绿方块：参数起点。虚线为支撑曲线。分割/倒角以三维网格为准。</p>${r.errors.map(e=>`<p class="error">${escape(e)}</p>`).join('')}<pre>${escape(JSON.stringify({analysis:r.analysis,stats:r.stats,selection,tolerance:r.effectiveTolerance},null,2))}</pre><details><summary>本变体的完整建模输入</summary><pre>${escape(JSON.stringify(r.input,null,2))}</pre></details>`;
    for(const warning of r.warnings){const p=document.createElement('p');p.className='warning';p.textContent=warning;article.querySelector('svg').after(p);}
    $('#results').append(article);
  }
}

