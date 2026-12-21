const $=s=>document.querySelector(s);
const report=s=>$('#status').textContent=s;
const decode=value=>value&&typeof value==='object'
  ? ('$number' in value?Number(value.$number):Array.isArray(value)?value.map(decode):Object.fromEntries(Object.entries(value).map(([k,v])=>[k,decode(v)])))
  :value;
const viewer=new window.TuoVisualViewer.TuoVisualViewer($('#view'),{locale:'zh-Hans'});
const state=window.example={viewer,doc:null,lastReport:null,lastInput:null,createdCount:0,caseResults:[]};
window.addEventListener('pagehide',()=>viewer.destroy(),{once:true});
function table(headers,rows){const t=document.createElement('table'),head=t.createTHead().insertRow();for(const h of headers){const th=document.createElement('th');th.textContent=h;head.append(th);}const body=t.createTBody();for(const row of rows){const tr=body.insertRow();for(const cell of row)tr.insertCell().textContent=String(cell??'');}return t;}
try{
  const cases=await (await fetch(new URL('./cases.json',import.meta.url))).json();
  await viewer.load(new URL('../cdn-feature27/motor.tgvdata',import.meta.url).href,{format:'tgvdata'});
  const doc=viewer.doc;doc.clear();state.doc=doc;window.__FEATURE27_THREE__=doc.getUtils().THREE;
  await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL('../../runtime/feature27.js',import.meta.url);script.onload=resolve;script.onerror=reject;document.head.append(script);});
  const {validateFeature27,Builder}=window.Feature27Runtime;
  // Use the same current implementation for validation and Document construction.
  doc.registeBuilder('CustomFeature2_7',Builder);
  for(const item of cases)$('#cases').add(new Option(`${item.expected.valid?'正例':'反例'} · ${item.topic} · ${item.description}`,item.id));
  let selected=cases[0],validatedText=null;
  const loadCase=()=>{
    selected=cases.find(c=>c.id===$('#cases').value)??cases[0];
    $('#input').value=JSON.stringify(selected.input,null,2);state.lastReport=null;validatedText=null;$('#create').disabled=true;
    $('#options').textContent=JSON.stringify(selected.options??{},null,2);
    $('#summary').textContent='尚未检测';$('#report-json').textContent='';$('#issues').replaceChildren();
  };
  function runValidation(){
    try{
      const input=decode(JSON.parse($('#input').value));
      const result=validateFeature27(input,decode(selected.options));
      state.lastReport=result;state.lastInput=input;validatedText=$('#input').value;$('#create').disabled=!result.valid;
      $('#summary').textContent=JSON.stringify({valid:result.valid,complete:result.complete,checks:result.checks,tolerance:result.tolerance,coverage:result.coverage},null,2);
      $('#report-json').textContent=JSON.stringify(result,null,2);
      $('#issues').replaceChildren(table(['级别 / 错误码','数据路径','关联参数','深度 / 世界坐标','说明'],result.issues.map(i=>[`${i.severity} / ${i.code}`,i.path,(i.relatedPaths??[]).join(', '),`${i.distance??''} ${i.position?JSON.stringify(i.position):''}`,i.message])));
      report(`检测${result.valid?'通过':'未通过'}：${result.issues.length} 条诊断；已创建节点 ${state.createdCount} 个。`);
      return result;
    }catch(error){state.lastReport=null;$('#create').disabled=true;report(`输入 JSON 无法解析：${error.message}`);return null;}
  }
  $('#cases').onchange=loadCase;
  $('#input').oninput=()=>{state.lastReport=null;$('#create').disabled=true;report('参数已修改，请重新检测。');};
  $('#validate').onclick=runValidation;
  $('#create').onclick=async()=>{
    if(!state.lastReport?.valid||validatedText!==$('#input').value){report('当前参数尚未通过检测。');return;}
    $('#create').disabled=true;
    // Only this user action creates a node; validation itself never does.
    doc.clear();
    doc.addNode({build_description:{...state.lastInput,type:'CustomFeature2_7',tolerance:state.lastReport.tolerance},material:{face:{color:0x368cda,transparent:true,opacity:.8},line:{color:0x24405a}}});
    await new Promise(resolve=>doc.callAfterComplete(resolve));
    state.createdCount++;
    for(let i=0;i<32;i++)await new Promise(resolve=>requestAnimationFrame(resolve));
    doc.viewDocument.fitScene(true,false,10000);
    await new Promise(resolve=>requestAnimationFrame(resolve));
    doc.viewDocument.setViewPointByDirection([1,-2,2],[0,0,1],false);
    report(`主动创建完成，累计创建节点 ${state.createdCount} 个。`);$('#create').disabled=false;
  };
  $('#accept').onclick=async()=>{
    $('#accept').disabled=true;state.caseResults=[];
    for(const [index,item] of cases.entries()){
      const result=validateFeature27(decode(item.input),decode(item.options)),expected=item.expected;
      const matched=result.valid===expected.valid
        &&(expected.complete===undefined||result.complete===expected.complete)
        &&(!expected.code||result.issues.some(i=>i.code===expected.code&&(!expected.path||i.path===expected.path)))
        &&(expected.absentCodes??[]).every(code=>!result.issues.some(i=>i.code===code))
        &&Object.entries(expected.checks??{}).every(([stage,status])=>result.checks[stage]===status);
      state.caseResults.push({id:item.id,passed:matched,expected,result});
      report(`正在验收 ${index+1}/${cases.length}：${item.description}`);
      if(index%4===0)await new Promise(resolve=>requestAnimationFrame(resolve));
    }
    const failures=state.caseResults.filter(c=>!c.passed);
    $('#acceptance').replaceChildren(table(['案例','预期检测','实际检测','验收','错误码'],state.caseResults.map(c=>[c.id,c.expected.valid?'通过':'拒绝 / 未完成',c.result.valid?'通过':'拒绝 / 未完成',c.passed?'通过':'失败',[...new Set(c.result.issues.map(i=>i.code))].join(', ')])));
    report(`验收完成：${cases.length-failures.length}/${cases.length} 通过；节点创建次数仍为 ${state.createdCount}。`);$('#accept').disabled=false;
    document.body.dataset.acceptance=failures.length?'failed':'passed';
  };
  loadCase();runValidation();
  $('#source').textContent=(await Promise.all(['index.html','main.js'].map(async f=>`// ${f}\n${await (await fetch(new URL(f,import.meta.url))).text()}`))).join('\n\n');
  document.body.dataset.state='ready';
}catch(error){document.body.dataset.state='error';report(`加载失败：${error.message??error}`);console.error(error);}
