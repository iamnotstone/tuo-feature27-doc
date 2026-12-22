---
sidebar_position: 3
---

# 数据类型索引

完整字段说明集中在[特征建模](./feature-modules/modeling)，包括类型、必填性、默认值、坐标与单位语义、限制及配置示例。下表用于按公开类型名查找。

| 公开类型 | 详细说明 |
| --- | --- |
| Vec3Msg | [三维消息向量](./feature-modules/modeling#vec3msg) |
| Feature27_MsgUnit | [完整特征消息](./feature-modules/modeling#feature27-msgunit) |
| Feature27_LoopPlaneMsg | [平面侧壁消息](./feature-modules/modeling#feature27-loopplanemsg) |
| Feature27_LoopCylinderMsg | [轴向侧壁消息](./feature-modules/modeling#feature27-loopcylindermsg) |
| Feature27_LoopFaceMsg | [侧壁联合类型](./feature-modules/modeling#feature27-loopfacemsg) |
| PlaneData | [平面几何数据](./feature-modules/modeling#planedata) |
| CylinderData | [圆柱几何数据](./feature-modules/modeling#cylinderdata) |
| ConeData | [圆锥几何数据](./feature-modules/modeling#conedata) |
| GeoData | [几何联合类型](./feature-modules/modeling#geodata) |
| Feature27ToleranceConfig | [完整容差配置](./feature-modules/modeling#tolerance) |
| Feature27ToleranceOverride | [部分容差覆盖](./feature-modules/modeling#tolerance) |
| WallSectionAnalysisOptions | [截面分析选项](./feature-modules/modeling#wallsectionanalysisoptions) |
| Feature27ValidationInput | [检测消息](./feature-modules/validation#validation-input) |
| Feature27ValidationOptions | [检测选项](./feature-modules/validation#validation-options) |
| Feature27ValidationResult | [检测结果](./feature-modules/validation#validation-result) |
| Feature27ValidationIssue | [诊断条目](./feature-modules/validation#validation-issue) |
| Feature27CheckStatus | [检查状态](./feature-modules/validation#validation-status) |
| Feature27ValidationStage | [检查阶段](./feature-modules/validation#validation-stage) |

内联对象同样有独立说明：[深度与环](./feature-modules/modeling#feature27-msgunit)、[共用倒角配置](./feature-modules/modeling#chamfer)、[裁切平面](./feature-modules/modeling#split-plane)。这些说明不意味着存在对应的独立公开导出类型。

公开运行时类 Builder、Feature、Loop、WallPlane、WallCylinder、WallFace 和 Unit 与消息的关系见[运行时对象与消息的区别](./feature-modules/modeling#运行时对象与消息的区别)。调用入口见[接口参考](./api/reference)。
