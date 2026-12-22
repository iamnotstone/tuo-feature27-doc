// The public low-level API is used for section analysis; Builder produces the mesh.
export function makeFeature(input, R, T, options, initialize=true) {
  const vec=p=>new T.Vector3(p.x,p.y,p.z);
  const walls=list=>list.map((w,i)=>{
    const result=w.type==='Side'
      ? new R.WallPlane(new R.Plane(`plane-${i}`,vec(w.origin),vec(w.normal).normalize()))
      : new R.WallCylinder(new R.Cylinder(`cylinder-${i}`,vec(w.direction).normalize(),vec(w.origin),w.radius));
    if(w.type==='Angle') { result.clockwise=w.clockwise===true; result.angle=w.angle??0; }
    result.nearCross=w.nearCross!==false;
    for(const edge of ['top','bottom']) if(w[`${edge}ChamferSize`]>0)
      result[`${edge}Chamfer`]={type:w[`${edge}ChamferType`],size:w[`${edge}ChamferSize`]};
    return result;
  });
  const outer=new R.Loop(walls(input.loop),false);
  const inner=(input.innerLoops??[]).map(l=>new R.Loop(walls(l),true));
  const feature=new R.Feature(initialize?outer:new R.Loop([]),initialize?inner:[],vec(input.origin),vec(input.direction).normalize(),typeof input.depth==='number'?input.depth:input.depth.value,input.bottomType==='Through'?'Through':'Plane',input.offset??(input.parasite ? .01 : 0),R.resolveFeature27Tolerance({...input.tolerance,...options?.tolerance}),input.intersectionMode??'new');
  // An uninitialized public Feature/Loop graph permits inspecting the exact wall
  // sections even when closing the complete contour throws. No replacement mesh.
  if(!initialize){feature.outer=outer;feature.innerLoops=inner;for(const loop of [outer,...inner]){loop.feature=feature;for(const wall of loop.walls)wall.baseOffset=feature.offset;}}
  return feature;
}
export function probeJunction(input,pair,R,T,options,tolerance){
  const feature=makeFeature(input,R,T,options,false);
  const previous=feature.outer.walls[pair[0]].generateEmptySlicer(0,0,false,tolerance);
  const current=feature.outer.walls[pair[1]].generateEmptySlicer(0,0,false,tolerance);
  const intersections=R.intersectCurves2d(current.wallCurve2d,previous.wallCurve2d,{distanceTolerance:tolerance.intersectionDistanceTolerance});
  let candidates=intersections.filter(h=>h.kind!=='overlap').map(h=>h.pointA);
  if(!candidates.length)candidates=R.intersectCurve2dAndCurve2d(previous.wallCurve2d,current.wallCurve2d);
  const hit=current.intersectWithPreviousSlicerParameter(previous);
  const world=p=>previous.plane.convertPoint2dtoPoint3d([p])[0].toArray();
  const support=s=>{
    const curve=s.wallCurve2d;
    const params=candidates.map(p=>curve.parameterAt(p).parameter).filter(Number.isFinite);
    const start=curve.isClosed?(s.parameterStart??curve.domain.min):Math.min(-10,...params)-2;
    const span=curve.isClosed?(curve.domain.max-curve.domain.min)*s.parameterDirection:Math.max(10,...params)+2-start;
    return Array.from({length:81},(_,i)=>world(curve.pointAt(start+span*i/80)));
  };
  return {candidates:candidates.map(p=>({point:world(p),parameter:previous.wallCurve2d.parameterAt(p).parameter})),chosen:hit?world(hit.point):null,start:previous.parameterStart,startPoint:previous.parameterStart===null?world(previous.wallCurve2d.pointAt(0)):world(previous.wallCurve2d.pointAt(previous.parameterStart)),parameterDirection:previous.parameterDirection,kind:hit?.kind??'none',supports:[support(previous),support(current)]};
}
export function meshStats(object,T) {
  let meshes=0,vertices=0,triangles=0,finite=true,hash=2166136261;
  object.traverse(child=>{
    if(!child.isMesh)return;
    const p=child.geometry?.attributes?.position;
    if(!p)return;
    meshes++;vertices+=p.count;triangles+=(child.geometry.index?.count??p.count)/3;
    for(const n of p.array){finite=finite&&Number.isFinite(n);hash=Math.imul(hash^Math.round(n*1e5),16777619);}
  });
  const box=new T.Box3().setFromObject(object);
  const size=box.getSize(new T.Vector3());
  const nondegenerate=Math.min(size.x,size.y,size.z)>1e-6;
  return {meshes,vertices,triangles,finite,nondegenerate,fingerprint:(hash>>>0).toString(16),bounds:box.isEmpty()?null:{min:box.min.toArray(),max:box.max.toArray()},valid:meshes>0&&triangles>0&&finite&&nondegenerate};
}
export function checkPlaneNormals(input,curves,T){
  const warnings=[];
  for(const [li,walls] of [input.loop,...(input.innerLoops??[])].entries()){
    const sections=curves.filter(c=>c.loop===li);
    const points=sections.flatMap(c=>c.points).map(p=>new T.Vector3(...p));
    if(points.length<3)continue;
    const area=new T.Vector3(),origin=points[0];
    for(let i=0;i<points.length;i++)area.add(points[i].clone().sub(origin).cross(points[(i+1)%points.length].clone().sub(origin)));
    if(area.lengthSq()<1e-12)continue;
    const reversed=[];
    for(const [wi,wall] of walls.entries()){
      if(wall.type!=='Side')continue;
      const p=sections.find(c=>c.wall===wi)?.points;if(!p||p.length<2)continue;
      const tangent=new T.Vector3(...p.at(-1)).sub(new T.Vector3(...p[0]));
      const inward=new T.Vector3().crossVectors(area,tangent).multiplyScalar(li===0?1:-1).normalize();
      if(inward.dot(new T.Vector3(wall.normal.x,wall.normal.y,wall.normal.z).normalize())<-.01)reversed.push(wi);
    }
    if(reversed.length)warnings.push(`${li===0?'外环':`内环 ${li}`}的 Side[${reversed.join(', ')}] 法线与当前选点形成的轮廓局部内侧相反。此组合用于参数诊断，请勿直接作为有效切削体定义。`);
  }
  return warnings;
}
export function rotateInput(input,angles,T) {
  if(!angles)return input;
  const q=new T.Quaternion().setFromEuler(new T.Euler(...angles));
  // Vector3.toJSON is not available in every Viewer Three version.
  const rotate=p=>{const a=new T.Vector3(p.x,p.y,p.z).applyQuaternion(q);return {x:a.x,y:a.y,z:a.z};};
  input.origin=rotate(input.origin);input.direction=rotate(input.direction);
  for(const w of [input.loop,...(input.innerLoops??[])].flat()) {w.origin=rotate(w.origin);if(w.normal)w.normal=rotate(w.normal);if(w.direction)w.direction=rotate(w.direction);}
  return input;
}
