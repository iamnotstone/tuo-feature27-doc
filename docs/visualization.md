---
sidebar_position: 7
---

# 可视化

## Three.js

分析结果的 `Polyline.points` 是世界坐标点，可以直接创建 `BufferGeometry` 和 `LineSegments`：

```ts
const geometry = new THREE.BufferGeometry().setFromPoints(polyline.points);
const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({color: 0x00ff00}));
scene.add(line);
```

## tuo-document Path

`tuo-document` 的 Path worker 使用路径对象数组：

```ts
theDoc.addNode({
  build_description: {
    type: 'Path',
    path: [{
      curveType: 'Polyline',
      color: 0x00ff00,
      dashed: false,
      data: polyline.points.map(p => [p.x, p.y, p.z]),
    }],
  },
});
```

Path worker 会将相邻点展开为 `LineSegments`。分析返回 `null` 或点数少于 2 时不应创建 Path 节点。可参考 `examples/demos/analysis`。
