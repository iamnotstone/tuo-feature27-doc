---
sidebar_position: 1
---

# 接口参考

本页汇总公开入口；字段的坐标、方向和限制语义与 [数据模型](../concepts/data-model) 一致。

## 建模入口

| API | 参数 | 返回 | 说明 |
| --- | --- | --- | --- |
| `new Builder()` | 无 | `Builder` | 创建独立建模入口。 |
| `Builder.getThreeObject(unit, options?)` | `Feature27_MsgUnit`；可选容差 | `THREE.Group` | 根据消息生成可渲染对象。 |
| `new Unit(...)` | 原点、方向、深度、墙数据 | `Unit` | 底层建模运行时，通常由 Builder 使用。 |

## 独立检测入口

| API | 参数 | 返回 | 说明 |
| --- | --- | --- | --- |
| `validateFeature27(input, options?)` | 未可信的特征参数；可选容差、闭合阈值和资源上限 | `Feature27ValidationResult` | 主动检测 Document 或 Builder 特征消息，返回具体参数路径、阶段和几何诊断；不会自动创建节点。详见[完整接口与数据类型](../feature-modules/validation)。 |

## 截面分析入口

| API | 参数 | 返回 | 说明 |
| --- | --- | --- | --- |
| `analyzeWallSection(wall, options)` | `distance`、可选 `offset` 和容差覆盖 | `ParametricCurve3d \| null` | 返回世界坐标截面曲线，不改写现有 slicer。 |

## 容差入口

| API | 参数 | 返回 | 说明 |
| --- | --- | --- | --- |
| `getDefaultFeature27Tolerance()` | 无 | `Feature27ToleranceConfig` | 读取全局默认值。 |
| `setDefaultFeature27Tolerance(override)` | 部分容差对象 | `Feature27ToleranceConfig` | 修改后续调用的默认值，返回配置副本。 |
| `resetDefaultFeature27Tolerance()` | 无 | `Feature27ToleranceConfig` | 恢复默认值，返回配置副本。 |
| `resolveFeature27Tolerance(override?)` | 可选覆盖 | `Feature27ToleranceConfig` | 合并并校验容差。 |

## 数据类型

全部公开数据类型及嵌套字段的完整说明见[特征建模](../feature-modules/modeling)，按类型查找见[数据类型索引](../data-types)。其中 `GeoData` 包含平面、圆柱和圆锥三个分支。

独立检测新增 `Feature27ValidationInput`、`Feature27ValidationOptions`、`Feature27ValidationResult`、`Feature27ValidationIssue`、`Feature27CheckStatus` 和 `Feature27ValidationStage`，完整字段见[特征参数独立检测](../feature-modules/validation)。
