---
sidebar_position: 3
---

# Feature27 数据模型与交点选择

本页说明 Feature27 如何由有序侧壁构建特征，以及 `intersectionMode: 'new'` 下的交点选择规则。省略 `intersectionMode` 时默认使用新方案；需要兼容历史交点选择时，必须显式设置 `intersectionMode: 'legacy'`。

## 数据模型：Feature → Loop → Wall → Slicer

Feature27 的输入是**侧壁的支撑几何、排列顺序和构建参数**。不需要预先指定每段圆弧的起止点或扫角：在各深度截面上，先求侧壁的完整截线，再通过相邻侧壁的交点裁剪，得到实际边界。

```text
Feature
├─ origin / direction / depth：顶部参考点、深度方向、深度
├─ loop：一个外环，由有序 Wall 构成
│  ├─ Side：平面侧壁
│  └─ Angle：圆柱或带锥度侧壁
├─ innerLoops：零个或多个内环，每个环也是有序 Wall 数组
└─ offset / bottomType / splitPlane / tolerance / intersectionMode

Wall
├─ 支撑几何：平面或圆柱；Angle 还可设置锥度
├─ nearCross：该 wall 作为 previous 时与下一个 wall 的选点开关
├─ clockwise：仅 Angle 支持，定义绕行方向与局部内部区域
├─ 顶部 / 底部倒角参数
└─ Slicer：顶部倒角层、主体层、底部倒角层的截面
   ├─ wallCurve2d：未裁剪的支撑曲线
   ├─ start / end：与 previous / next 的连接位置
   └─ sectionCurve2d：裁剪后参与实际轮廓的曲线
```

| 层级 | 输入含义 | 构建结果 |
| --- | --- | --- |
| Feature | 放置、深度、外环、内环及构建选项 | 特征的截面、侧面和顶底网格 |
| Loop | 首尾相连的有序 wall 数组 | 循环邻接关系 `previous → current → next` |
| Side | `origin + normal` 定义的无限平面 | 与切片相交得到 `Line2d`，再裁剪为线段 |
| Angle | `origin + direction + radius` 定义的轴向侧壁，`angle` 定义锥度 | 截面上的圆或椭圆，按邻接交点裁剪为弧段 |
| 相邻连接 | 两条截面支撑曲线及 previous 的选点设置 | previous 的终点和 current 的起点；近交及偏移回退时可能分别落在各自曲线上 |
| 离散输出 | 裁剪曲线与弦高容差 | 折线与网格；离散点不是输入拓扑的定义 |

输入消息类型如下，wall 的完整类型见[数据类型参考](./data-types)。

```ts
type Feature27_MsgUnit = {
  type: 'CustomFeature2_7';
  origin: Vec3Msg;
  direction: Vec3Msg;
  depth: number | {value: number};
  loop: Feature27_LoopFaceMsg[];
  innerLoops?: Feature27_LoopFaceMsg[][];
  offset?: number;
  bottomType?: 'Through' | 'Blind';
  parasite?: boolean;
  splitPlane?: {origin: Vec3Msg; normal: Vec3Msg};
  tolerance?: Partial<Feature27ToleranceConfig>;
  intersectionMode?: 'legacy' | 'new';
};
```

### Feature 参数

所有坐标、半径、深度、偏移和距离容差使用同一工程单位，例如毫米；角度使用弧度。方向必须非零，Builder 会归一化方向向量；位置点允许为零点。

| 参数 | 含义与示例 |
| --- | --- |
| `type` | 独立 Builder 使用 `'CustomFeature2_7'`；tuo-document 公共入口使用 `'Feature2_7'`，见[快速开始](./quick-start) |
| `origin` | 顶部参考截面上的点，不要求是轮廓中心或顶点，例如 `{x:0,y:0,z:10}` |
| `direction` | 从顶部向底部的深度方向，例如 `{x:0,y:0,z:-1}` |
| `depth` | 正深度，支持 `10` 或 `{value:10}`；读取 `value`，不解释额外公差字段 |
| `loop` | 必填外环，wall 按邻接顺序排列，末项接首项；单个闭合 Angle 可构成整环 |
| `innerLoops` | 默认 `[]`；每项是一个内环，例如外圆 R20 加内圆 R5 得到环形截面 |
| `offset` | 显式数值优先；未设置时普通特征为 `0`，`parasite=true` 时为 `0.01`。例如 `0.2`；凹弧和内环的偏移不能直接视为完整实体布尔膨胀 |
| `bottomType` | `'Blind'` 或 `'Through'`，省略按盲特征处理；Blind 内部映射为 Plane。普通网格路径仍会添加底盖，不能仅凭 Through 推断没有底盖 |
| `parasite` | 默认 `false`；true 使用寄生体网格路径 |
| `splitPlane` | 可选裁切平面；例如 `origin={x:10,y:0,z:0}`、`normal=+X` 去除 x 大于 10 的部分。它的 normal 是裁切方向，不采用 Side 内法线语义 |
| `tolerance` | 单次容差覆盖，例如 `{meshChordTolerance:0.05,slicerNearIntersectionTolerance:0.15}`，见[容差配置](./tolerance) |
| `intersectionMode` | 默认 `'new'`，采用本文组合表中的规则；显式设为 `'legacy'` 时保留历史交点选择 |

深度 `h` 的截面经过 `origin + normalize(direction) * h`，法线为 `direction`。相邻求交必须使用同一深度、同一二维切片坐标系；倒角和偏移影响该层的支撑曲线，但不改变 wall 的数组邻接关系。

### Side 与 Angle 参数

| 参数 | Side（平面墙） | Angle（圆柱或带锥度墙） |
| --- | --- | --- |
| `type` | `'Side'` | `'Angle'` |
| `origin` | 平面上任意参考点，不要求是轮廓端点，也不保证等于生成的 `Line2d.origin` | 轴线参考点，不是圆弧起点 |
| `normal` | 非零**内法线**，必须指向保留体内侧 | 不使用 |
| `direction` | 不单独设置 | 非零轴向，归一化后与 Feature.direction 的点积必须为正；当前 Builder 拒绝点积小于等于 `1e-12` 的输入 |
| `radius` | 不使用 | 正半径，例如 `8.5` |
| `angle` | 不使用 | 默认 `0`，是**锥度角，不是圆弧扫角**。例如 `Math.PI/18` 表示 10°；当前实现使用绝对值，半径沿深度收缩并有下限保护 |
| `clockwise` | 消息类型不支持 | 默认 `false`；控制该 Angle 的绕行方向和局部内外，见下文 |
| `nearCross` | 默认 `true`；该 Side 作为 previous 时使用 | 默认 `true`；该 Angle 作为 previous 时使用 |
| `topChamferType / topChamferSize` | 共用：顶部 `'Bevel'` 或 `'Round'` 和正尺寸，例如 `'Bevel'`、`1` | 同左 |
| `bottomChamferType / bottomChamferSize` | 共用：底部类型和尺寸，例如 `'Round'`、`0.5`；Through 按反向倒角处理 | 同左 |

倒角类型和正尺寸需要一起设置。顶部相对于 Feature.origin 定义，不固定为世界 +Z。Angle.direction 允许与 Feature.direction 同向倾斜，但不能垂直或反向；斜切时可能得到椭圆，不能按世界 XY 平面上的圆来判断内外。

## 环顺序、观察方向与 previous/current

观察者位于 `origin - normalize(direction) * L`，朝 `origin` 看，**视线与 direction 同向**。在这个视图下，外环 `loop` 的 wall 按逆时针邻接顺序排列；每个内环按顺时针排列。例如 direction 为 −Z，可从 +Z 一侧看向原点，并取屏幕向右为 +X、向上为 +Y；外环按该视图的逆时针排列。换到相反一侧看，顺逆时针名称会反转。

对于数组 `walls`，`previous = walls[i]`、`current = walls[(i+1) % walls.length]`。最后一项和第一项同样需要求交。数组可以从任意 wall 开始，但不能打乱邻接顺序。

- `previous.nearCross` 决定本次连接的选点；`current.nearCross` 留到 current 与它的下一个 wall 求交时才使用。
- `previous.clockwise` 决定闭合 previous 的遍历方向，以及 nearCross 是否反转。
- `current.clockwise` 决定闭合 current 的内部/外部，从而影响 previous 的参数起点放在哪里。
- 本次选点不参考 previous 与它前一个 wall 的接入点。

**环的 wall 数组顺序、单个 Angle 的绕行方向、交点在参数上的排序，是三个不同概念。** Side 的新方案直线方向按 `feature.direction × side.normal` 生成；Angle 的方向由自身轴向和 clockwise 标定，不能把二维曲线原始参数增加一概解释为逆时针。

## 新方案的内部与外部

这里定义的是单个 wall 的局部内部；不能把任意凹轮廓简单解释为所有局部内部区域的交集。内环 Side.normal 指向保留材料一侧，即背离孔内区域。

| current 类型 | 配置 | 内部 | 外部：闭合 previous 的起点应落在这里 |
| --- | --- | --- | --- |
| plane / Side | `normal` 是内法线 | normal 正方向半空间 | normal 反方向半空间 |
| 闭合 Angle | `current.clockwise=false` | 圆/椭圆包围区域 | 包围区域之外 |
| 闭合 Angle | `current.clockwise=true` | 圆/椭圆包围区域之外 | 包围区域本身 |

Side 的判断公式为：

```ts
const signed = point.clone().sub(sideOrigin).dot(unitNormal);
// signed > 0：内部；signed < 0：外部；接近 0：边界
```

例如右壁 `x=20`、内法线 `−X`：`x=19` 在内部，`x=21` 在外部。当前新方案识别 Side 外部区间时使用 `signed < -1e-10`，不会把边界直接当作外部区间。

Angle 的 clockwise 观察方式与上节相同：视线与该 Angle.direction 同向；`false` 表示逆时针，`true` 表示顺时针。**恢复后的正式规则仍按 clockwise 区分内部**，没有采用“无论 clockwise 都把包围区域视为内部”的实验定义。

## 新交点方案与 nearCross

### previous 为 plane / Side

表格中的 plane 指三维 Side 侧壁；实际求交使用它与切片平面相交得到的 `Line2d`，不是直接对两个三维平面选点。

1. 直线方向统一为 `normalize(feature.direction × side.normal)`，再转换到切片二维坐标系。
2. 参数原点固定为生成的 `Line2d.origin`，不按前一个 wall 的连接点移动。
3. 求出与 current 的全部候选交点，按 previous 的**有符号参数**排序。
4. `previous.nearCross=true` 取最小参数，`false` 取最大参数；不按到 origin 的绝对距离排序，负参数也参与比较。

例如两个候选参数为 `−8`、`−2`：true 选 `−8`，false 选 `−2`。这里的“近/远”只是参数排序名称。current 是闭合曲线时，它的 clockwise 不改变这一直接排序规则。

### previous 为闭合 Angle 截线

“闭合曲线”指未裁剪的 `wallCurve2d.isClosed`，通常为圆或椭圆；最终保留的 sectionCurve2d 可以只是一个开口弧段。不能把任意开口圆弧直接当作闭合曲线套用本节。

1. 求出全部候选交点，按 previous.parameterStart 和 parameterDirection 展开周期参数。
2. 用候选点之间的区间中点判断哪些区间在 current 外部。优先选择沿方向由 current 内部进入外部的区间；若没有这种过渡，则使用找到的首个外部区间。
3. 将 previous.parameterStart 调整为所选外部区间中点，不参考 previous 与更前一个 wall 的连接。
4. 沿 previous 的方向，从该中点继续走。令 **A** 为外部区间前方边界，即首先遇到的交点；令 **B** 为该外部区间后方边界，绕行后才遇到。
5. 根据 previous.clockwise 和 previous.nearCross 选择 A 或 B：

| previous.clockwise | 遍历方向（视线与 Angle.direction 同向） | nearCross=true | nearCross=false |
| --- | --- | --- | --- |
| false | 逆时针 | A，第一个交点 | B，所选外部区间的另一个边界 |
| true | 顺时针 | B，所选外部区间的另一个边界 | A，第一个交点 |

普通双交点时，B 就是该方向遇到的最后一个交点。因此 **clockwise=true 时 nearCross 的作用与 false 相反**。这里的顺/逆时针始终相对 previous 自己的 Angle.direction，不相对 current 的轴向。

对于有四个或更多交点的情况，当前实现选择的是**所选外部区间的两个相邻边界 A/B**。不能把 B 无条件理解为全体交点按原始参数排序后的最大值；有多个外部区间时，所选区间还受周期参数起点影响。

### previous/current、clockwise、nearCross 完整组合表

以下各行只适用于新方案、有多个离散交点且能找到所需外部区间的情况。`—` 表示 Side 不支持 clockwise；给 Side 虚设 true/false 不会形成新的有效配置。两条都是闭合曲线时有两个独立的 clockwise，必须分别列出。

表中 A/B 使用上一节定义；“包围区内/外”均相对 **current** 的几何圆或椭圆。

| previous | current | previous.clockwise | current.clockwise | previous.nearCross | previous 参数起点 / 排序依据 | 选取结果 |
| --- | --- | --- | --- | --- | --- | --- |
| plane | plane | — | — | true | Line2d.origin，有符号参数 | 唯一交点；按最小参数规则 |
| plane | plane | — | — | false | Line2d.origin，有符号参数 | 同一唯一交点；按最大参数规则 |
| plane | 闭合曲线 | — | false | true | Line2d.origin，有符号参数 | 参数最小点 |
| plane | 闭合曲线 | — | false | false | Line2d.origin，有符号参数 | 参数最大点 |
| plane | 闭合曲线 | — | true | true | Line2d.origin，有符号参数 | 参数最小点 |
| plane | 闭合曲线 | — | true | false | Line2d.origin，有符号参数 | 参数最大点 |
| 闭合曲线 | plane | false | — | true | 放到 normal 反方向半空间，逆时针遍历 | A，第一个交点 |
| 闭合曲线 | plane | false | — | false | 放到 normal 反方向半空间，逆时针遍历 | B，另一个边界 |
| 闭合曲线 | plane | true | — | true | 放到 normal 反方向半空间，顺时针遍历 | B，另一个边界 |
| 闭合曲线 | plane | true | — | false | 放到 normal 反方向半空间，顺时针遍历 | A，第一个交点 |
| 闭合曲线 | 闭合曲线 | false | false | true | 放到 current 包围区外，逆时针遍历 | A，第一个交点 |
| 闭合曲线 | 闭合曲线 | false | false | false | 放到 current 包围区外，逆时针遍历 | B，另一个边界 |
| 闭合曲线 | 闭合曲线 | false | true | true | 放到 current 包围区内，逆时针遍历 | A，第一个交点 |
| 闭合曲线 | 闭合曲线 | false | true | false | 放到 current 包围区内，逆时针遍历 | B，另一个边界 |
| 闭合曲线 | 闭合曲线 | true | false | true | 放到 current 包围区外，顺时针遍历 | B，另一个边界 |
| 闭合曲线 | 闭合曲线 | true | false | false | 放到 current 包围区外，顺时针遍历 | A，第一个交点 |
| 闭合曲线 | 闭合曲线 | true | true | true | 放到 current 包围区内，顺时针遍历 | B，另一个边界 |
| 闭合曲线 | 闭合曲线 | true | true | false | 放到 current 包围区内，顺时针遍历 | A，第一个交点 |

plane → plane 通常只有一个交点，nearCross 没有可切换的另一点；平行、重合等情况应按下面的异常流程处理。

### 配置示例与图示

```ts
// 此处展示相邻 wall 的选点配置；完整 Feature 仍需提供其余壁以闭环。
const previous = {
  type: 'Angle',
  origin: {x: 10, y: 5, z: 0},
  direction: {x: 0, y: 0, z: -1},
  radius: 3,
  clockwise: false,
  nearCross: true,
};
const current = {
  type: 'Side',
  origin: {x: 11, y: 0, z: 0},
  normal: {x: -1, y: 0, z: 0}, // 内部 x<11，外部 x>11
};
```

先把 previous 的参数起点放到圆上 `x>11` 的外部弧段，再沿视线 −Z 下的逆时针方向走：`clockwise=false, nearCross=true` 选首先遇到的 A；只改 nearCross 为 false 则选 B。若改 clockwise 为 true，遍历方向和 nearCross 的选边语义都会变化，需要按表重新判断，不能只沿用原来的 A/B 坐标。

以下沿用此前确认的 PNG 示意图，用来说明“起点移到 current 外部”和双交点选择。完整规则以组合表为准，尤其注意 clockwise=true 时的反转。

![新方案外部起点与 nearCross 双交点示意](/img/feature27-near-cross.png)

### 唯一交点、最近点、重叠与 offset=0 回退

| 情况 | 当前处理 |
| --- | --- |
| 只有一个有效候选点（含相切或容差内近交） | 直接使用，nearCross 无法再切换另一点；不进入多交点外部区间筛选 |
| 初次参数求交没有候选点 | 依次尝试兼容求交及最近点；最近距离不大于 slicerNearIntersectionTolerance 时接受近交 |
| 这些尝试仍没有候选点 | Slicer 返回 null，让 WallFace 按原有流程回退到 offset=0 再求交；不是立即报错 |
| offset=0 回退仍无交点 | WallFace 报带 wall、深度等上下文的错误 |
| 闭合 previous 的多交点分支找不到 current 外部区间 | 再求最近点；距离不大于近交容差时作为唯一近交；超过容差则在该分支报错，不等同于前述“无候选点返回 null” |
| 存在重叠区间 | 抛出 Ambiguous wall section，包含曲线类型、wall 索引和重叠参数范围；不能强选第一个或最后一个点 |

最近点一般是两条曲线上的一对点，不保证是严格重合的数学交点。回退后的端点也不证明原偏移层存在真实交点；不能以“建模成功”代替几何有效性判断。

构建前应检查方向、法线、环顺序及相邻连接；构建后还要检查闭合性、非相邻边自交和网格有效性。局部选点成功不等于整个 loop 已通过验收。legacy 仍保留历史选择逻辑，new 不承诺与旧 modeling 基线的每一个连接点及网格数量一致。
