---
sidebar_position: 2
---

# 几何分析与容差

`analyzeWallSection(wall, options)` 在指定深度和偏置处计算目标 Wall 的世界坐标参数曲线。成功返回 `ParametricCurve3d`，没有有效交点返回 `null`；输入不合法时抛出异常。

`meshChordTolerance` 控制最终网格和显式多段线的弦高误差；`intersectionDistanceTolerance` 控制参数曲线求交；`slicerNearIntersectionTolerance` 处理无精确交点时的近距离补偿。`cylinderPlaneSamplingTolerance` 仅是迁移期兼容字段。

分析结果需要离散时显式调用 `section.toPolyline({chordTolerance})`。容差应与模型尺度和最终用途一起选择，不能把采样误差当成连续几何证明。
