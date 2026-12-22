---
sidebar_position: 6
---

# Wall 局部截面分析

`analyzeWallSection` 对已经挂接到 `Feature/Loop` 的目标 wall 做一次纯临时分析：

```ts
const section = analyzeWallSection(targetWall, {
  distance: 10,
  offset: 0.2,
  tolerance: {intersectionDistanceTolerance: 1e-8},
});

const midpoint = section?.pointAtNormalized(0.5);
const polyline = section?.toPolyline({chordTolerance: 0.02});
```

`distance` 是沿 `Feature.direction` 从顶部起算的切片位置；`offset` 同时作用于目标 wall、previous wall 和 next wall。函数返回世界坐标 `Polyline | null`，点序为 `previousWall → targetWall → nextWall`。闭合圆柱截线按目标曲线正方向截取，不自动选择较短弧。

分析使用 `isMain=false` 的临时 slicer，不写入现有 `slicerMap` 或 slicer 数组。无法生成目标截线或任一端交点时返回 `null`；非法 distance/offset 或未挂接的 wall 属于调用错误。

完整流程是：同一 distance/offset 为三个 wall 生成 slicer，求两端交点，把不同 slicer 坐标系转换到目标 slicer，再按容差离散目标曲线。
