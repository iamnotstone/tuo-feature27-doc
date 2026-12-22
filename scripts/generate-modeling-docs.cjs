const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const vm=require('node:vm');
const {parse}=require('@babel/parser');
const generate=require('@babel/generator').default;
const root=path.resolve(__dirname,'..');
const code=fs.readFileSync(path.join(root,'static/examples/modeling/cases.js'),'utf8');
const items=[...code.matchAll(/\{id:'([^']+)',title:'([^']+)',purpose:'([^']+)'/g)].map(([,id,title,purpose])=>({id,title,purpose}));
const digest=text=>crypto.createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');
const fixtures=JSON.parse(fs.readFileSync(path.join(root,'static/examples/modeling/fixtures.json'),'utf8'));
const declarations=parse(code,{sourceType:'module'}).program.body
 .flatMap(s=>(s.type==='ExportNamedDeclaration'?s.declaration:s)?.declarations??[]);
const helpers=declarations.filter(d=>d.id.name!=='cases');
const definitions=declarations.find(d=>d.id.name==='cases').init.elements;
const print=node=>generate(node,{comments:false,jsescOption:{minimal:true}}).code;
const catalog=vm.runInNewContext(code.replace(/export /g,'').replace(/const fixtures=.*?;\r?\n/,`const fixtures=${JSON.stringify(fixtures)};\n`)+';cases',{structuredClone});
function exampleSource(item){
 const definition=definitions.find(d=>d.properties.find(p=>p.key.name==='id')?.value.value===item.id);
 const variants=definition.properties.find(p=>p.key.name==='variants').value;
 const needed=new Set();let remaining=print(variants);
 for(let pass=0;pass<helpers.length;pass++)for(const helper of helpers){
  const name=helper.id.name;
  if(!needed.has(name)&&new RegExp(`\\b${name}\\b`).test(remaining)){needed.add(name);remaining+='\n'+print(helper.init);}
 }
 const blocks=helpers.filter(h=>needed.has(h.id.name)).map(h=>{
  if(h.id.name!=='fixtures')return `const ${h.id.name} = ${print(h.init)};`;
  const used=Object.fromEntries(Object.entries(fixtures).filter(([key])=>remaining.includes(key)));
  return `const fixtures = ${JSON.stringify(used,null,2)};`;
 });
 const source=print(parse(blocks.join('\n\n')+`\n\nconst variants = ${print(variants)};`,{sourceType:'module'}));
 const actual=vm.runInNewContext(source+';variants',{structuredClone});
 const expected=catalog.find(c=>c.id===item.id).variants;
 if(JSON.stringify(actual)!==JSON.stringify(expected))throw new Error(`Displayed source differs from executable inputs: ${item.id}`);
 item.variantsHash=digest(JSON.stringify(expected));
 return source;
}
function modelingCall(item){
 const needsRotation=item.id==='directions';
 const rotation=needsRotation?`\nimport * as THREE from 'three';\n\n${fs.readFileSync(path.join(root,'static/examples/modeling/geometry.js'),'utf8').match(/export function rotateInput[\s\S]*$/)[0].replace('export function','function')}\n`:'';
 return `import { Builder, setDefaultFeature27Tolerance, resetDefaultFeature27Tolerance } from '@tuo/feature27';\n${rotation}\n// 接在上方 variants 定义后执行；object 是可加入 Three.js 场景的结果。\nfor (const variant of variants) {\n  resetDefaultFeature27Tolerance();\n  try {\n    if (variant.defaults) setDefaultFeature27Tolerance(variant.defaults);\n    const input = ${needsRotation?'rotateInput(structuredClone(variant.input), variant.rotation, THREE)':'structuredClone(variant.input)'};\n    const object = new Builder().getThreeObject(input, variant.options);\n    console.log(variant.label, object);\n  } catch (error) {\n    console.error(variant.label, error);\n  } finally {\n    resetDefaultFeature27Tolerance();\n  }\n}`;
}
function analysisCode(item){
 if(item.id!=='analysis')return '';
 const helper=fs.readFileSync(path.join(root,'static/examples/modeling/geometry.js'),'utf8').split('export function probeJunction')[0].replace('export function','function');
 const snippet=`import * as Feature27 from '@tuo/feature27';\nimport { Plane, Cylinder } from '@tuo/topological-core-frontend';\nimport * as THREE from 'three';\n\nconst api = { ...Feature27, Plane, Cylinder };\n\n${helper}\nfor (const variant of variants) {\n  const feature = makeFeature(variant.input, api, THREE, variant.options);\n  const curves = feature.outer.walls.map(wall => Feature27.analyzeWallSection(wall, {\n    distance: variant.distance,\n    offset: variant.sectionOffset ?? 0,\n  }));\n  const samples = curves.map(curve => curve\n    ? Array.from({ length: 101 }, (_, i) => curve.pointAtNormalized(i / 100))\n    : []);\n  console.log(variant.label, samples);\n}`;
 return `## 截面计算代码\n\n以下调用在同一特征上分别设置分析深度和额外偏移，返回曲线及世界坐标采样点。\n\n\`\`\`js title="截面分析"\n${snippet}\n\`\`\`\n\n`;
}
const groups=[
 ['基础特征表达',['planes','origin','directions','cylinders','slot','islands']],
 ['方向与交点对比',['side-angle','angle-side','angle-angle','four-hits','mixed-arcs']],
 ['边缘与体积修饰',['bevel','round','offset','arc-offset','bottom','split','parasite']],
 ['公差与截面分析',['mesh-tolerance','sampling-compat','tolerance-levels','near-hit','intersection-tolerance','analysis','legacy']],
 ['组合应用',['composite']],
];
const details={
 'planes':'四面墙分别位于 Y=0、X=30、Y=20、X=0；normal 分别朝 +Y、−X、−Y、+X，指向切削区域。默认从 +Z 看向 −Z，外环逆时针连接。数字深度与对象深度使用同一解释。',
 'directions':'前三个正交方向和一个斜向由同一局部模型旋转得到，保证墙、内法线和加工轴一起变换。右手坐标系中的旋转保留局部环连接顺序；不能只翻转 direction 而原样保留世界坐标中的环顺序。每个变体展开后给出已经变换好的完整输入。',
 'side-angle':'此处 Side 支撑线有两个交点，参数分别为 −8 和 +8。nearCross=true 选择有向参数较小的 −8，false 选择 +8。选点与距 Side.origin 的绝对距离不是同一个概念。本例固定 Angle.nearCross=false，用于控制圆弧与外环首壁的连接；Side.nearCross=false 是法线与切削区域一致的基准，切成 true 后 Side[1] 的局部内侧反转，页面明确报告这项不一致。',
 'angle-side':'四列按前弧 clockwise=false/true、nearCross=true/false 排列。绿色方块为算法选点时采用的参数起点，箭头为参数遍历方向；起点是支撑曲线的选点参考，不一定等于最终裁剪圆弧端点。其中三种组合会使某些直壁法线与当前轮廓的局部内侧相反，页面逐项标出墙索引；这些是参数诊断组合，不能直接用作有效切削体。',
 'angle-angle':'完整展示 2×2×2 组合。这里有四个组合会生成退化网格，页面明确标为不能作为有效切削体积使用。其余组合表达不同的外侧弧或月牙轮廓。两壁的当前/前一关系会在闭环中循环，改变一个属性同时影响两个连接处，不能把所有开关组合都理解成可用口袋。',
 'four-hits':'轴向为 (√3,0,−1) 与 (0,√3,−1)，均与加工方向 (0,0,−1) 点积为正。在起始截面得到两个正交椭圆及四个候选点。候选按求交器返回顺序编号 A～D，编号不代表固定的上下或远近顺序。',
 'slot':'上、下直壁与左右两圆柱相切。两列仅切换首条 Side.nearCross，预期几何指纹相同；这说明 nearCross 只有在有可选交点时才有对比效果。',
 'offset':'三个变体共用相同的内外环。预期 X 范围分别为 [1,29]、[0,30]、[−1,31]；灰色虚线是 offset=0 的实际截面。内岛由切削体积扩张而缩小，不能把所有圆弧半径都统一加 offset。',
 'split':'X=15 的平面把宽度 30 的切削体分成两半。normal=+X 时保留 X≤15，normal=−X 时保留 X≥15。下方二维壁截面展示分割前的定义轮廓，最终裁切结果以三维网格和包围盒为准。',
 'parasite':'灰色方块仅作宿主空间参照，本例不执行宿主减去切削体的布尔运算。当前版本 parasite=true 返回空的特征自身网格，即使宿主可见也不能认为寄生建模成功；页面保留这个真实限制。',
 'bottom':'同样的底部倒角尺寸分别传给 Blind 与 Through。当前版本两者可能生成相同网格，且保留底盖；本例不把 Through 宣传为自动识别宿主厚度或自动移除底盖。',
 'near-hit':'间隙 0 为精确相切、0.05 在近交阈值 0.1 内、0.3 超出阈值。该两壁轮廓特意不能围成非零面积口袋，用于诊断求交边界，不是可直接加工的模型。即使闭环构造失败，虚线仍显示原始支撑曲线及真实局部选点；同时保留完整建模错误。',
 'intersection-tolerance':'固定间隙 0.05，近交补偿阈值保持 0.001，仅把求交距离公差从 1e−8 改为 0.1。页面展示局部命中类型及完整闭环错误，不能把公差放宽后的命中当成精确相交。',
 'analysis':'在同一带锥度的两圆弧特征上调用 analyzeWallSection。前三列只改变 distance=0、6、12；第四列与第二列相比只增加 offset=1。三维橙线和二维曲线来自同一分析结果，坐标属于世界坐标。独立完整圆环示例直接读取其完整截面，不对重合的自身边界执行两壁求交。',
 'sampling-compat':'两列仅改变 cylinderPlaneSamplingTolerance。当前解析圆柱截面路径产生相同几何指纹，这是实际效果，不代表示例未切换参数。需要控制显示网格的精度时比较 meshChordTolerance。',
 'legacy':'采用固定历史共线圆弧数据，不改原始坐标和法线，仅切换 intersectionMode。当前 new 与 legacy 会生成不同离散几何。历史消息中的附带字段保留便于核对，并不表示这些字段均由 Feature27 解释。',
 'mixed-arcs':'该固定历史侧向口袋含 clockwise=true/false 的相邻圆弧，展示凹凸过渡与圆弧到圆弧连接。第二列仅删除顶部倒角。原始数据不是新建矩形法线方向的替代规范。',
};
const dir=path.join(root,'docs/use-cases/modeling');fs.mkdirSync(dir,{recursive:true});
for(const [position,item] of items.entries()){
 const source=exampleSource(item);
 const text=`---\nsidebar_position: ${position+1}\n---\n\nimport ModelingExample from '@site/src/components/ModelingExample';\n\n# ${item.title}\n\n${item.purpose}\n\n## 建模步骤与观察方法\n\n${details[item.id]??'先执行基准模型，再只改变标注的参数。各变体共用三维视角和比例；下方截面、包围盒、网格数量与几何指纹均从实际计算结果取得。'}\n\n## 特征定义与参数变体\n\n下面的代码包含本例使用的辅助函数和全部参数变体，与交互演示使用相同的建模输入。\n\n\`\`\`js title="特征定义与参数变体"\n${source}\n\`\`\`\n\n## 执行建模\n\n安装公开包后，将下面的调用接在上方定义后执行。每个变体独立建模，返回的对象可交给 Three.js 场景显示；浏览器中的 CDN Viewer 已完成显示接入。\n\n\`\`\`js title="建模调用"\n${modelingCall(item)}\n\`\`\`\n\n## 交互结果与对比\n\n展开演示中的“本变体的完整建模输入”可以核对执行的 JSON，独立页面还提供完整 HTML 与 JavaScript 源码。二维线条是指定深度下的壁截面，倒角和裁切后的体积以三维结果为准。网格存在与包围盒非退化只是基本检查，不等于已验证流形、无自交或可加工。\n\n<ModelingExample id="${item.id}" />\n\n## 参数与接口\n\n参见[特征消息和全部字段](../../feature-modules/modeling)、[截面分析](../../feature-modules/analysis)及[接口参考](../../api/reference)。\n`;
 fs.writeFileSync(path.join(dir,`${item.id}.mdx`),text.replace('## 交互结果与对比',analysisCode(item)+'## 交互结果与对比'));
}
const intro=`---\nsidebar_position: 3\n---\n\n# 直接建模与参数对比\n\n本组包含 ${items.length} 个可运行案例，使用当前版本的 Feature27 计算几何，直接引用[官方 CDN Viewer](https://resource.api.tiangongtuxue.com/tuo-visual-viewer/latest/tuo-visual-viewer.umd.js) 显示结果。所有示例使用原生 JavaScript + HTML，提供完整执行源码与输入。Viewer 内置的其他版本建模器不参与这些参数对比。\n\n先从矩形、槽和岛了解特征表达，再查看交点参数如何改变实际轮廓。对比变体共用相机与比例，显示三维体积、二维截面、候选交点、选中点与数值统计。\n\n${groups.map(([title,ids])=>`## ${title}\n\n| 示例 | 观察重点 |\n| --- | --- |\n${ids.map(id=>{const x=items.find(x=>x.id===id);return `| [${x.title}](./modeling/${id}) | ${x.purpose} |`;}).join('\n')}\n`).join('\n')}\n## 结果边界\n\n同一参数在不同拓扑中不一定都产生有效特征。两圆弧的部分开关组合、相切退化轮廓会明确报告退化或闭环错误；寄生案例目前没有自身网格。兼容采样参数与贯穿属性在当前路径中可能没有可见差异，页面如实保留结果。\n\n页面中的状态、完整输入和错误来自实际执行；工程应用仍需检查环顺序、局部内部和整体轮廓的一致性。\n`;
fs.writeFileSync(path.join(root,'docs/use-cases/modeling-examples.md'),intro);
fs.mkdirSync(path.join(root,'maintenance'),{recursive:true});
fs.writeFileSync(path.join(root,'maintenance/modeling-examples.json'),JSON.stringify({catalogHash:digest(code),groups:groups.map(([label,ids])=>({label,ids})),cases:items},null,2)+'\n');
console.log(`Generated ${items.length} modeling example chapters`);
