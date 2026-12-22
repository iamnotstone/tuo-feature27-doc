---
sidebar_position: 3
---

# 直接建模与参数对比

本组包含 26 个可运行案例，使用当前版本的 Feature27 计算几何，直接引用[官方 CDN Viewer](https://resource.api.tiangongtuxue.com/tuo-visual-viewer/latest/tuo-visual-viewer.umd.js) 显示结果。所有示例使用原生 JavaScript + HTML，提供完整执行源码与输入。Viewer 内置的其他版本建模器不参与这些参数对比。

先从矩形、槽和岛了解特征表达，再查看交点参数如何改变实际轮廓。对比变体共用相机与比例，显示三维体积、二维截面、候选交点、选中点与数值统计。

## 基础特征表达

| 示例 | 观察重点 |
| --- | --- |
| [矩形口袋与内法线](./modeling/planes) | 四个 Side 表达矩形切削体积；绿色箭头指向切削体积内部。尺寸单位由模型统一约定。 |
| [起点与深度](./modeling/origin) | origin 确定起始截面，depth 沿 direction 延伸。平面支撑位置与起点一起平移。 |
| [加工方向与环顺序](./modeling/directions) | 从 origin − direction × L 看向 origin。局部外环逆时针；旋转坐标系时同时变换 origin、normal 和 Angle.direction。 |
| [圆柱与锥度](./modeling/cylinders) | 一个完整 Angle 可独立闭环。angle 是弧度制锥度，不是圆弧扫过角；沿深度半径减小。 |
| [直槽与相切圆弧](./modeling/slot) | Side 与 Angle 交替表达胶囊形槽。相切只有一个交点，切换 nearCross 不应凭空产生第二种轮廓。 |
| [圆岛与矩形岛](./modeling/islands) | innerLoops 表达切削体积中保留的岛。内环按顺时针连接，圆岛 clockwise=true；岛的内法线指向岛外的切削区域。 |

## 方向与交点对比

| 示例 | 观察重点 |
| --- | --- |
| [直壁到圆弧的交点选择](./modeling/side-angle) | 只切换前一 Side.nearCross。true 选择有向参数较小的交点，false 选择较大的交点；参数可以为负数。橙色为前壁，蓝色为当前壁。 |
| [圆弧到直壁的四种组合](./modeling/angle-side) | 前一 Angle.clockwise 改变遍历方向；前一 Angle.nearCross 选择交点。四种组合真实计算；不能形成有效闭环的组合会显示诊断。 |
| [两圆弧的八种组合](./modeling/angle-angle) | 分别改变前弧 clockwise、当前弧 clockwise 和前弧 nearCross。当前弧 clockwise 还决定其圆内/圆外判定。两圆相交形成透镜或外侧弧，组合需结合整体闭环判断。 |
| [斜轴圆柱与四个候选交点](./modeling/four-hits) | 两个圆柱的轴向分别向 X、Y 倾斜；截面形成长轴相互垂直的椭圆，存在四个交点。选点来自实际壁截面计算，不能简化为固定的上下两个点。 |
| [真实凹凸圆弧与侧向口袋](./modeling/mixed-arcs) | 历史侧向加工案例同时包含 Side、凸圆弧、凹圆弧和顶部倒角。原始几何完整保留；对照去掉倒角后的结果。 |

## 边缘与体积修饰

| 示例 | 观察重点 |
| --- | --- |
| [上下倒斜角](./modeling/bevel) | topChamferSize 与 bottomChamferSize 分别控制顶部和底部。相邻侧壁可以设置不同尺寸。 |
| [上下圆角](./modeling/round) | Round 通过多层截面形成圆角；与相同尺寸 Bevel 对比边缘过渡。 |
| [整体正负偏移](./modeling/offset) | 正 offset 使切削体积向外扩张，负值收缩，同时影响顶部和底部。灰色虚线为零偏移截面；圆岛在正偏移时收缩。 |
| [圆弧偏移与锥度](./modeling/arc-offset) | 比较圆弧偏移与 angle：offset 改变整体边界，angle 使半径随深度变化。 |
| [盲特征与贯穿特征](./modeling/bottom) | Blind 与 Through 的底部倒角语义不同。当前实现常规建模仍生成底盖，不能把 Through 理解成自动删除底面。 |
| [分割平面及法线反转](./modeling/split) | splitPlane.normal 指向被移除的一侧。这里 X=15 分割；反转法线保留相反半体。此法线与 Side.normal 的含义不同。 |
| [寄生特征与宿主](./modeling/parasite) | 显示独立切削体与 parasite 模式的实际输出。宿主为灰色参考实体；仅宿主存在不代表寄生特征生成成功。统计仅计特征自身网格。 |

## 公差与截面分析

| 示例 | 观察重点 |
| --- | --- |
| [弦高公差与网格精度](./modeling/mesh-tolerance) | meshChordTolerance 越小，圆弧离散通常越细。比较实际三角形数与顶点数；不把网格离散误差当作解析求交误差。 |
| [兼容采样参数](./modeling/sampling-compat) | cylinderPlaneSamplingTolerance 为兼容参数；当前解析路径可能无可见差异。页面显示实际几何指纹，不人为制造变化。 |
| [默认、特征与调用公差](./modeling/tolerance-levels) | 先设置全局默认，再由 unit.tolerance 覆盖，最后 getThreeObject 的 options.tolerance 覆盖。每次计算后恢复默认，显示实际配置及网格。 |
| [精确相交、近交与无交点](./modeling/near-hit) | 圆弧与直壁从精确相切到小间隙、再到超出近交容差。slicerNearIntersectionTolerance 控制无解析交点时的最近点补偿；接受近交不代表存在精确闭合轮廓。 |
| [求交距离公差](./modeling/intersection-tolerance) | 固定小间隙，只改变 intersectionDistanceTolerance。结果同时显示命中类型和最近点补偿；不同求交器路径可能得到相同输出，应以实际统计为准。 |
| [任意深度的壁截面分析](./modeling/analysis) | analyzeWallSection 返回世界坐标曲线。比较锥面不同深度及额外偏移后的截面，橙色三维线和下方曲线均为实际采样。 |
| [真实共线圆弧的新旧算法对比](./modeling/legacy) | 使用固定的共线圆弧历史数据，保留原始坐标与轴向。只改变 intersectionMode；该兼容案例不应当作新数据的法线模板。 |

## 组合应用

| 示例 | 观察重点 |
| --- | --- |
| [带岛、倒角与偏移的组合口袋](./modeling/composite) | 从矩形外环、圆岛、顶部斜角到偏移逐步组合。所有参数均保留在页面完整输入中。 |

## 结果边界

同一参数在不同拓扑中不一定都产生有效特征。两圆弧的部分开关组合、相切退化轮廓会明确报告退化或闭环错误；寄生案例目前没有自身网格。兼容采样参数与贯穿属性在当前路径中可能没有可见差异，页面如实保留结果。

页面中的状态、完整输入和错误来自实际执行；工程应用仍需检查环顺序、局部内部和整体轮廓的一致性。
