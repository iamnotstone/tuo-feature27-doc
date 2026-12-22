---
sidebar_position: 5
---

# 宏观几何容差

2.0 将参数曲线求交容差与最终网格误差分开管理：

```ts
interface Feature27ToleranceConfig {
  cylinderPlaneSamplingTolerance: number; // 默认 0.1
  slicerNearIntersectionTolerance: number; // 默认 0.15
  meshChordTolerance: number; // 默认 0.1
  intersectionDistanceTolerance: number; // 默认 1e-8
}
```

```ts
import {setDefaultFeature27Tolerance, resetDefaultFeature27Tolerance} from '@tuo/feature27';

setDefaultFeature27Tolerance({meshChordTolerance: 0.05});
// 单次分析可以覆盖默认值
resetDefaultFeature27Tolerance();
```

`meshChordTolerance` 只控制最终网格和显式 `toPolyline` 的弦高误差。`intersectionDistanceTolerance` 控制参数曲线拓扑求交；`slicerNearIntersectionTolerance` 控制没有精确交点时是否接受近距离补偿点。近距离补偿使用参数曲线上的最近点，不使用网格弦高采样点估算距离。`cylinderPlaneSamplingTolerance` 仅为迁移期兼容字段，不再影响求交结果。

每次计算开始时会解析独立快照，配置值必须为有限正数。core 内部用于参数、角度和去重的浮点容差不属于此公共配置。

## 圆角倒角的 slicer 分层误差

当面部倒角为圆角时，圆角高度方向的 slicer 数量主要由 `meshChordTolerance` 决定。它表示用相邻 slicer 之间的线段近似圆弧时，圆弧中点到该弦的最大允许距离，也就是弦高误差。

设圆角半径为 `R`，允许的弦高误差为 `e`，相邻 slicer 之间允许的最大弦长为 `c`。由圆心、弦中点和弦端点组成的直角三角形可得：

```text
圆心到弦的距离 = R - e
半弦长 = sqrt(R² - (R - e)²)
```

因此：

```text
c = 2 * sqrt(R² - (R - e)²)
  = 2 * sqrt(2 * R * e - e²)
```

代码中的计算对应：

```ts
const chordStep = 2 * Math.sqrt(
  2 * radius * chordTolerance
    - chordTolerance * chordTolerance
);
```

例如 `chordTolerance = 0.01`、圆角半径 `R = 2` 时，`chordStep ≈ 0.3995`。这里 `0.01` 是允许的弦高误差，约 `0.4` 是相邻 slicer 允许的最大弦长，两者不是同一个量。

实际圆角层间距还会受到 `loop.sliceDeta` 的最大步长限制：

```text
实际层间距 = min(sliceDeta, chordStep)
```

减小 `meshChordTolerance` 或 `loop.sliceDeta` 会增加圆角高度方向的 slicer 数量；`sliceDeta = Infinity` 时，层间距由弦高公式决定。圆角顶部、底部和倒角边界等关键高度会被强制保留，因此最终层数还包含这些边界层。`intersectionDistanceTolerance`、`slicerNearIntersectionTolerance` 和迁移期的 `cylinderPlaneSamplingTolerance` 不控制圆角分层数量。
