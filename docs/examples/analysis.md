---
sidebar_label: 局部 Wall 截面分析
---

import ExampleSource from '@site/src/components/ExampleSource';

# 局部 Wall 截面分析

关键代码：先构建平面—圆柱—平面模型，等待 `tuo-document` 完成后从视图对象取出 feature 和目标 Wall，调用分析函数，再把世界坐标 Polyline 转成 `Path` 节点渲染。

```ts
const doc = new Document({baseUrl: window.location.origin, logger: true});
const nodeId = doc.addNode({build_description: {
  type: 'Feature2_7', origin: {x: 0, y: 0, z: 0}, direction: {x: 0, y: 0, z: -1},
  depth: 10, bottomType: 'Plane', loop: [
    {type: 'Side', origin: {x: 0, y: 0, z: 0}, normal: {x: 0, y: -1, z: 0}},
    {type: 'Angle', origin: {x: 10, y: 5, z: 0}, direction: {x: 0, y: 0, z: -1}, radius: 4},
    {type: 'Side', origin: {x: 0, y: 10, z: 0}, normal: {x: 0, y: 1, z: 0}},
  ],
}});
doc.callAfterComplete(() => {
  const feature = doc.viewDocument.viewObjects.get(nodeId).userData.object;
  const section = analyzeWallSection(feature.outer.walls[1], {
    distance: 2, offset: 0.2,
    tolerance: {intersectionDistanceTolerance: 1e-8, slicerNearIntersectionTolerance: 0.05},
  });
  const polyline = section?.toPolyline({chordTolerance: 0.02});
  if (polyline && polyline.points.length >= 2) doc.addNode({build_description: {type: 'Path', path: [{
    curveType: 'Polyline', color: 0x00ff00, dashed: false,
    data: polyline.points.map((p) => [p.x, p.y, p.z]),
  }]}});
});
ReactDOM.createRoot(document.getElementById('root')!).render(<TuoDocumentReact doc={doc} />);
```

<iframe className="example-preview" src="/tuo-feature27/examples/analysis/index.html" title="analysis 运行示例" />

<a href="/tuo-feature27/examples/analysis/index.html" target="_blank" rel="noreferrer">在新窗口打开示例</a>

<ExampleSource source="/tuo-feature27/examples-source/analysis/index.tsx" />
