---
sidebar_position: 2
---

# 数据模型与方向约定

一个 `Feature27_MsgUnit` 由特征参考点、加工方向、深度、外环 `loop` 和可选 `innerLoops` 组成。外环墙按边界遍历顺序排列；当前版本的 `Side.normal` 使用内法线，局部内部位于其正半空间。完整字段见[特征建模](../feature-modules/modeling)，选点组合表见[数据模型与交点选择](../data-model)。

## 方向

`direction` 是沿深度建立层的方向。圆柱墙的 `Angle.direction` 与特征方向必须处于同一半球；示例统一使用“沿该方向观察”的视角说明 `clockwise`。`clockwise=false` 表示局部圆/椭圆内部，`true` 表示外部。

## 生命周期

独立使用时由 `Builder.getThreeObject()` 生成 Three.js 对象；在 `tuo-document` 中提交 `Feature2_7` 描述，由 Viewer 管理 Document、Worker、尺寸适配和销毁。局部分析使用临时 slicer，不改写已有建模状态。

## 输入到结果

```text
消息对象 → Feature/Loop/Wall → 分层 Slicer → 参数曲线/网格 → Three.js 或 Document 节点
```

交点、弦高和近交补偿的含义见[几何分析](../feature-modules/analysis)；公开调用见[接口参考](../api/reference)。
