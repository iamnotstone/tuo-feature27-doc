---
sidebar_position: 1
---

# 特征建模

需要直接观察参数效果时，参见[直接建模与参数对比](../use-cases/modeling-examples)。其中包含 `nearCross`、`clockwise` 的完整组合、二维交点和实际三维结果。

本章说明完整特征消息、两种侧壁、环、倒角、裁切、容差，以及建模结果携带的几何数据。所有类型均从公开包入口导入：

```ts
import {Builder} from '@tuo/feature27';
import type {
  Vec3Msg, Feature27_MsgUnit, Feature27_LoopPlaneMsg,
  Feature27_LoopCylinderMsg, Feature27_LoopFaceMsg,
  PlaneData, CylinderData, ConeData, GeoData,
  Feature27ToleranceConfig, Feature27ToleranceOverride,
  WallSectionAnalysisOptions,
} from '@tuo/feature27';
```

## 数据类型总览

| 类型 | 用途 |
| --- | --- |
| [三维消息向量](#vec3msg) | JSON 中的点、方向和法线 |
| [完整特征消息](#feature27-msgunit) | 特征放置、深度、环及建模选项 |
| [平面侧壁消息](#feature27-loopplanemsg) | 由参考点和内法线描述的 Side |
| [轴向侧壁消息](#feature27-loopcylindermsg) | 圆柱或带锥度的 Angle |
| [侧壁联合类型](#feature27-loopfacemsg) | 外环和内环中的一个成员 |
| [倒角配置](#chamfer) | 顶部、底部的直倒角和圆倒角 |
| [裁切平面](#split-plane) | 指定移除的一侧 |
| [容差配置与覆盖](#tolerance) | 四种距离误差及其优先级 |
| [平面几何数据](#planedata) | 平面面的结果描述 |
| [圆柱几何数据](#cylinderdata) | 圆柱面的结果描述 |
| [圆锥几何数据](#conedata) | 带锥度侧壁的结果描述 |
| [几何联合类型](#geodata) | 按 faceType 区分的结果数据 |
| [截面分析选项](#wallsectionanalysisoptions) | 在已建立的侧壁上取截面 |

坐标、深度、半径、偏置、倒角尺寸和距离容差使用同一工程单位，库不自动换算毫米或米。角度使用弧度。下文“有限数、正半径、正深度”等是调用方需要满足的输入条件；入口并未对所有非法数值实施完整校验，不能把未抛异常理解为数据有效。

## 三维消息向量：Vec3Msg {#vec3msg}

```ts
type Vec3Msg = {x: number; y: number; z: number};
```

| 字段 | 类型 | 必填 / 默认值 | 含义与约束 |
| --- | --- | --- | --- |
| x | number | 必填 | 世界 X 坐标或向量 X 分量，有限数 |
| y | number | 必填 | 世界 Y 坐标或向量 Y 分量，有限数 |
| z | number | 必填 | 世界 Z 坐标或向量 Z 分量，有限数 |

参考点允许为零点；方向和法线必须非零。Builder 会归一化特征方向、Angle 轴向、Side 法线和裁切法线。消息使用普通对象，结果中的几何数据使用 Three.js 的 Vector3 实例，两者不能直接混用。

## 完整特征消息：Feature27_MsgUnit {#feature27-msgunit}

```ts
type Feature27_MsgUnit = {
  type: 'CustomFeature2_7';
  origin: Vec3Msg;
  direction: Vec3Msg;
  depth: number | {value: number};
  loop: Feature27_LoopFaceMsg[];
  innerLoops?: Feature27_LoopFaceMsg[][];
  bottomType?: 'Through' | 'Blind';
  offset?: number;
  parasite?: boolean;
  splitPlane?: {origin: Vec3Msg; normal: Vec3Msg};
  tolerance?: Partial<Feature27ToleranceConfig>;
  intersectionMode?: 'legacy' | 'new';
};
```

| 字段 | 类型 | 必填 / 默认值 | 含义、单位与限制 |
| --- | --- | --- | --- |
| type | 'CustomFeature2_7' | 必填 | 独立 Builder 消息标识。通过 Viewer 的 Document 提交时，build_description.type 使用 'Feature2_7' |
| origin | Vec3Msg | 必填 | 顶部参考截面上的世界坐标点，不必是轮廓中心或顶点 |
| direction | Vec3Msg | 必填 | 从顶部指向底部，必须非零；归一化后用于深度计算 |
| depth | number 或 &#123;value: number&#125; | 必填 | 正深度；对象形式只读取 value，不处理额外公差或精度字段。底部参考点为 origin + normalize(direction) × depth |
| loop | Feature27_LoopFaceMsg[] | 必填 | 一个外环。**视线与特征 direction 同向时，侧壁必须按逆时针的相邻连接顺序排列**，末项与首项相连；单个完整 Angle 也可构成闭环。观察位置及正负轴例子见[外环和内环的排列](#loop-order) |
| innerLoops | Feature27_LoopFaceMsg[][] | [] | 零个或多个内环，用于排除内部区域。每项均为独立闭环；**视线与同一个特征 direction 同向时，每个内环的侧壁必须按顺时针的相邻连接顺序排列**，末项与首项相连。见[外环和内环的排列](#loop-order) |
| bottomType | 'Through' 或 'Blind' | 按 Blind 处理 | 盲特征内部使用平面底；贯穿模式改变底部倒角语义。普通网格输出当前仍尝试生成底盖，不能据 Through 推断输出无底盖 |
| offset | number | 普通特征 0；parasite=true 时 0.01 | 同工程单位的全局偏置，显式数值优先。设计语义为正值扩张、负值收缩；复杂凹环需验证最终形状 |
| parasite | boolean | false | true 选择寄生体网格输出路径；仅设置此字段不等于已在任意宿主上完成布尔切除 |
| splitPlane | &#123;origin: Vec3Msg; normal: Vec3Msg&#125; | 不裁切 | 移除法线方向一侧，见[裁切平面](#split-plane) |
| tolerance | Partial&lt;Feature27ToleranceConfig&gt; | 当前全局默认值 | 当前特征的容差覆盖，字段见[容差配置](#tolerance) |
| intersectionMode | 'legacy' 或 'new' | 'new' | new 使用当前交点方案；legacy 显式启用历史规则。新方案中才使用 nearCross 选择连接点 |

### 外环和内环的排列 {#loop-order}

观察者位于 `origin − normalize(direction) × L`（L 为正数），朝 origin 看，**视线与特征 direction 同向**。在这个视图中，外环按逆时针、每个内环按顺时针排列。判断的是数组中侧壁沿实际边界的连接顺序；Side.origin 可以是支撑平面上的任意点，不能把这些参考点直接连成多边形来判断绕向。

以 origin 为原点、矩形位于世界 XY 平面为例：

| 特征 direction | 观察位置与屏幕坐标 | 外环边界的顶点遍历示例 | 内环要求 |
| --- | --- | --- | --- |
| −Z，即 (0,0,−1) | 观察者在 +Z 一侧，朝 −Z 看；屏幕右为 +X，上为 +Y | (0,0,0) → (20,0,0) → (20,10,0) → (0,10,0) → 起点，在此视图中逆时针 | 在同一视图中顺时针 |
| +Z，即 (0,0,1) | 观察者在 −Z 一侧，朝 +Z 看；屏幕右为 −X，上为 +Y | (0,0,0) → (0,10,0) → (20,10,0) → (20,0,0) → 起点，在此视图中逆时针 | 在同一视图中顺时针 |

上表顶点仅用于说明真实边界的遍历方向，并非要求将这些顶点逐个填入 Side.origin。矩形参考轮廓不变而 direction 取反时，外环和内环的侧壁数组顺序都需要反转，才能在新的规定视图下仍分别满足逆时针和顺时针。若相机始终固定在 +Z 一侧，则 +Z 方向示例会在该固定相机中显示为顺时针；应按表中的观察方向判断。

Side.normal 使用内法线：局部内部在法线正方向。外环内法线指向轮廓内；内环的内法线指向保留材料，背离孔内区域。墙顺序、Angle.clockwise 和 nearCross 是不同概念，不能互相替代。完整选点组合见[数据模型与交点选择](../data-model)。

## 平面侧壁消息：Feature27_LoopPlaneMsg {#feature27-loopplanemsg}

```ts
type Feature27_LoopPlaneMsg = {
  type: 'Side';
  origin: Vec3Msg;
  normal: Vec3Msg;
  nearCross?: boolean;
  topChamferType?: 'Bevel' | 'Round';
  topChamferSize?: number;
  bottomChamferType?: 'Bevel' | 'Round';
  bottomChamferSize?: number;
};
```

| 字段 | 类型 | 必填 / 默认值 | 含义与限制 |
| --- | --- | --- | --- |
| type | 'Side' | 必填 | 固定判别字段 |
| origin | Vec3Msg | 必填 | 支撑平面上的世界坐标参考点，不是预先指定的轮廓端点 |
| normal | Vec3Msg | 必填 | **normal 指向内部区域**：从平面上的 origin 点沿 normal 方向走，会进入该平面侧壁所定义的内部区域；朝相反方向走则进入外部区域。例如右侧墙位于 x=20，内部在 x&lt;20 一侧，则 normal 应指向 −X。normal 必须非零。数学判断补充：(point − origin) · normalize(normal) > 0 为内部，负值为外部，接近零为边界 |
| nearCross | boolean | true | 本墙作为 previous，与下一墙求交时使用。新方案下取直线有符号参数最小点；false 取最大点，负参数参与排序；不表示绝对距离最近/最远 |
| topChamferType | 'Bevel' 或 'Round' | 不设置 | 顶部倒角类型，与正的 topChamferSize 一起设置 |
| topChamferSize | number | 不设置 | 正倒角尺寸，同工程单位 |
| bottomChamferType | 'Bevel' 或 'Round' | 不设置 | 底部倒角类型，与正的 bottomChamferSize 一起设置 |
| bottomChamferSize | number | 不设置 | 正倒角尺寸，同工程单位 |

例如右壁 x=20 的内法线取 −X，x=19 位于内部，x=21 位于外部：

```ts
const right: Feature27_LoopPlaneMsg = {
  type: 'Side',
  origin: {x: 20, y: 0, z: 0},
  normal: {x: -1, y: 0, z: 0},
  nearCross: true,
  topChamferType: 'Bevel',
  topChamferSize: 1,
};
```

Side 不接受 clockwise、radius、angle、slope 或 open 消息字段。需要倾斜墙时用平面法线表达倾斜；法线与特征方向平行时不能形成普通侧边截线。

## 轴向侧壁消息：Feature27_LoopCylinderMsg {#feature27-loopcylindermsg}

```ts
type Feature27_LoopCylinderMsg = {
  type: 'Angle';
  origin: Vec3Msg;
  direction: Vec3Msg;
  radius: number;
  angle?: number;
  clockwise?: boolean;
  nearCross?: boolean;
  topChamferType?: 'Bevel' | 'Round';
  topChamferSize?: number;
  bottomChamferType?: 'Bevel' | 'Round';
  bottomChamferSize?: number;
};
```

| 字段 | 类型 | 必填 / 默认值 | 含义与限制 |
| --- | --- | --- | --- |
| type | 'Angle' | 必填 | 固定判别字段；包括圆柱以及通过 angle 表达的锥度侧壁 |
| origin | Vec3Msg | 必填 | 世界坐标中的轴线参考点，不是圆弧起点 |
| direction | Vec3Msg | 必填 | 非零轴向，Builder 归一化后检查其与特征方向的点积必须大于 1e-12；反向或近乎垂直会报错 |
| radius | number | 必填 | 正半径，同工程单位；不是直径 |
| angle | number | 0 | 锥度角，弧度。不是圆弧扫角。当前使用绝对值，半径沿深度收缩，并有半径下限保护 |
| clockwise | boolean | false | 视线与本 Angle.direction 同向时，false 为逆时针且局部内部在圆/椭圆包围区域；true 为顺时针且局部内部在包围区域外 |
| nearCross | boolean | true | 本墙作为 previous 时使用；闭合曲线需结合 clockwise 和 current 内外区域选择连接，见下表 |
| topChamferType | 'Bevel' 或 'Round' | 不设置 | 顶部倒角类型 |
| topChamferSize | number | 不设置 | 与类型一起设置的正尺寸，同工程单位 |
| bottomChamferType | 'Bevel' 或 'Round' | 不设置 | 底部倒角类型 |
| bottomChamferSize | number | 不设置 | 与类型一起设置的正尺寸，同工程单位 |

轴向允许与特征方向同向倾斜，切片可能形成椭圆；弧段起止由相邻墙的交点决定。angle=Math.PI/2 不表示四分之一圆弧。无倒角且同轴时，深度 h 处半径约为 radius − tan(abs(angle)) × h；实际还叠加偏置和下限保护。

```ts
const taperedWall: Feature27_LoopCylinderMsg = {
  type: 'Angle',
  origin: {x: 0, y: 0, z: 0},
  direction: {x: 0, y: 0, z: -1},
  radius: 10,
  angle: Math.PI / 18, // 10° 锥度
  clockwise: false,
  nearCross: true,
};
```

### 闭合 Angle 的交点选择

新方案先把 previous 的参数起点移到 current 外部区间。A 为沿 previous 方向首先遇到的该区间边界，B 为该区间的另一个边界。

| previous.clockwise | nearCross=true | nearCross=false |
| --- | --- | --- |
| false | A | B |
| true | B | A |

有四个以上交点时，B 不一定是全部候选点的最后一个。current.clockwise 决定 current 的内外区域，不能用 previous.clockwise 代替。唯一交点时无可切换的另一点；平行、重叠、近交及无交点的处理见[完整规则](../data-model)。

正偏移在 clockwise=false 时增大圆柱半径，在 true 时减小半径；这与凸/凹边界的角色有关。

## 侧壁联合类型：Feature27_LoopFaceMsg {#feature27-loopfacemsg}

```ts
type Feature27_LoopFaceMsg =
  Feature27_LoopPlaneMsg | Feature27_LoopCylinderMsg;
```

| 判别值 | 对应类型 | 必需的几何字段 |
| --- | --- | --- |
| type='Side' | Feature27_LoopPlaneMsg | origin、normal |
| type='Angle' | Feature27_LoopCylinderMsg | origin、direction、radius |

loop 是此类型的数组，innerLoops 是此类型的二维数组。不要把一个环拆成多个特征，也不要把多个内环合并成一条无序墙列表。

## 共用倒角配置 {#chamfer}

倒角直接使用侧壁消息中的四个字段，并没有独立公开导出的倒角消息类型。

| 配置 | 含义 | 启用条件与限制 |
| --- | --- | --- |
| topChamferType='Bevel' | 顶部直倒角 | 同时给出 topChamferSize > 0 |
| topChamferType='Round' | 顶部圆倒角 | 同时给出 topChamferSize > 0，分层受弦高容差影响 |
| bottomChamferType='Bevel' | 底部直倒角 | 同时给出 bottomChamferSize > 0 |
| bottomChamferType='Round' | 底部圆倒角 | 同时给出 bottomChamferSize > 0，分层受弦高容差影响 |

只设置类型或只设置尺寸不会启用倒角。顶部按特征参考截面定义，不固定为世界 +Z；Through 的底部倒角按反向倒角处理。尺寸需与特征深度、半径和壁间距协调，任意组合不保证产生有效实体。

## 裁切平面 {#split-plane}

splitPlane 是 Feature27_MsgUnit 的内联对象，没有独立公开类型名。

| 字段 | 类型 | 必填 / 默认值 | 含义与约束 |
| --- | --- | --- | --- |
| origin | Vec3Msg | splitPlane 存在时必填 | 裁切面上的世界坐标点 |
| normal | Vec3Msg | splitPlane 存在时必填 | 非零法线，归一化后移除其正方向一侧。它表示裁切方向，不套用 Side 内法线语义 |

例如 origin=&#123;x:10,y:0,z:0&#125;、normal=&#123;x:1,y:0,z:0&#125; 移除 x>10 一侧。裁切会改变网格，下面的支撑几何元数据不能视为裁切后完整 B-Rep 描述。

## 容差配置与覆盖 {#tolerance}

```ts
interface Feature27ToleranceConfig {
  cylinderPlaneSamplingTolerance: number;
  slicerNearIntersectionTolerance: number;
  meshChordTolerance: number;
  intersectionDistanceTolerance: number;
}
type Feature27ToleranceOverride = Partial<Feature27ToleranceConfig>;
```

| 字段 | 类型 | 完整配置 / 覆盖 | 内置默认值 | 含义与约束 |
| --- | --- | --- | --- | --- |
| cylinderPlaneSamplingTolerance | number | 必填 / 可选 | 0.1 | 迁移兼容字段，不再控制参数曲线求交；仍要求有限正数 |
| slicerNearIntersectionTolerance | number | 必填 / 可选 | 0.15 | 无精确交点时接受最近点的距离上限，同工程单位 |
| meshChordTolerance | number | 必填 / 可选 | 0.1 | 网格和显式折线的弦高误差，同工程单位，有限正数 |
| intersectionDistanceTolerance | number | 必填 / 可选 | 1e-8 | 参数曲线求交距离容差，同工程单位，有限正数 |

所有提供的容差必须大于 0 且为有限数，否则抛出 RangeError。部分覆盖可为 &#123;&#125;。内置默认值可能被全局配置修改，当前默认值应通过 getDefaultFeature27Tolerance() 读取。

Builder 的优先级为：getThreeObject 的 options.tolerance → 消息 tolerance → 当前全局默认值。截面分析单独解析 options.tolerance，未覆盖的字段取当前全局默认值。详细用法见[几何分析与容差](./analysis)。

## 平面几何数据：PlaneData {#planedata}

```ts
type PlaneData = {
  faceType: 'plane';
  data: {origin: Vector3; normal: Vector3};
};
```

| 字段 | 类型 | 必填 / 默认值 | 含义 |
| --- | --- | --- | --- |
| faceType | 'plane' | 必填 | 几何分支判别值 |
| data | 对象 | 必填 | 平面支撑几何 |
| data.origin | Vector3 | 必填 | 面的参考点，同模型坐标系和工程单位 |
| data.normal | Vector3 | 必填 | 平面法线。侧壁沿用 Side 支撑平面法线；顶盖为特征方向的反向，底盖为同向。不能一概当成所有输出面的外法线 |

## 圆柱几何数据：CylinderData {#cylinderdata}

```ts
type CylinderData = {
  faceType: 'cylinder';
  data: {radius: number; origin: Vector3; direction: Vector3};
};
```

| 字段 | 类型 | 必填 / 默认值 | 含义 |
| --- | --- | --- | --- |
| faceType | 'cylinder' | 必填 | 几何分支判别值 |
| data | 对象 | 必填 | 圆柱支撑几何 |
| data.radius | number | 必填 | 支撑圆柱半径，同工程单位 |
| data.origin | Vector3 | 必填 | 支撑轴线参考点 |
| data.direction | Vector3 | 必填 | 支撑轴线方向 |

## 圆锥几何数据：ConeData {#conedata}

```ts
type ConeData = {
  faceType: 'cone';
  data: {origin: Vector3; direction: Vector3; radius: number; angle: number};
};
```

| 字段 | 类型 | 必填 / 默认值 | 含义 |
| --- | --- | --- | --- |
| faceType | 'cone' | 必填 | 几何分支判别值 |
| data | 对象 | 必填 | 带锥度的支撑几何 |
| data.origin | Vector3 | 必填 | 支撑轴线参考点 |
| data.direction | Vector3 | 必填 | 支撑轴向 |
| data.radius | number | 必填 | 支撑几何基准半径，同工程单位 |
| data.angle | number | 必填 | 输入锥度角，弧度；构建收缩使用其绝对值 |

Angle 消息不是通过 type='Cone' 创建的；它始终使用 type='Angle'。当前普通对象输出在 abs(angle)>1e-8 时标记为 cone，否则标记为 cylinder。

## 几何联合类型：GeoData {#geodata}

```ts
type GeoData = PlaneData | CylinderData | ConeData;
```

| 判别值 | 对应类型 | 特有数据 |
| --- | --- | --- |
| faceType='plane' | PlaneData | normal |
| faceType='cylinder' | CylinderData | radius、direction |
| faceType='cone' | ConeData | radius、direction、angle |

普通建模结果的面 Mesh 及其 BufferGeometry 的 userData 可携带下列元数据。缝合辅助网格不保证具有相同标记，遍历时先检查标记再读取。

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| type | 'feature27' | 标记此面的特征来源 |
| geoType | 'face' | 表示面几何 |
| faceIndex | number | 本次对象构建中的面编号，不是跨版本稳定标识 |
| geoData | GeoData | 支撑平面、圆柱或圆锥描述 |

这些数据描述支撑几何，不包含完整边界、倒角细分和每个偏置层的独立曲面。需要最终形状时读取实际网格。若调用方对结果对象另行施加父级变换，应同步考虑世界矩阵，不能把原始元数据直接当作变换后的世界坐标。

## 截面分析选项：WallSectionAnalysisOptions {#wallsectionanalysisoptions}

```ts
interface WallSectionAnalysisOptions {
  distance: number;
  offset?: number;
  tolerance?: Feature27ToleranceOverride;
}
```

| 字段 | 类型 | 必填 / 默认值 | 含义与约束 |
| --- | --- | --- | --- |
| distance | number | 必填 | 从特征顶部沿 direction 起算的距离，同工程单位，有限且在 [0,height] 内，超出范围抛 RangeError |
| offset | number | 0 | 同时作用于目标及前后相邻侧壁的局部偏置，有限数 |
| tolerance | Feature27ToleranceOverride | 当前全局默认值 | 当前分析的容差覆盖 |

analyzeWallSection(wall, options) 要求 wall 已挂接到完整环和特征，且存在前后相邻墙，否则抛 TypeError。返回世界坐标 ParametricCurve3d 或 null；无有效截线返回 null，输入或算法错误仍可能抛异常。使用 pointAtNormalized() 求点，需要折线时显式调用 toPolyline(&#123;chordTolerance&#125;)。分析不会改写现有切片集合。

## 运行时对象与消息的区别

| 公开类 | 作用 | 与输入消息的关系 |
| --- | --- | --- |
| Builder | 接收消息并返回 Three.js 对象 | 常规建模首选入口 |
| Feature | 管理外环、内环、方向、深度和输出 | 是运行时对象，不是可序列化消息 |
| Loop | 管理有序墙和循环邻接关系 | 对应 loop 或 innerLoops 的一项 |
| WallPlane | 平面侧壁运行时 | 对应 Side |
| WallCylinder | 轴向侧壁运行时 | 对应 Angle，可设置锥度 |
| WallFace | 墙基类 | 用于公共分析参数，不作为消息提交 |
| Unit | 保留的简化运行时 | 当前 getThreeObject() 只返回带标记的空 Group；完整建模应使用 Builder |

## 完整建模示例

此例使用 −Z 深度方向。从 +Z 一侧朝原点看，屏幕右为 +X，上为 +Y，外环按底、右、上、左逆时针排列，四个 Side 法线均指向内部。

```ts
import {Builder} from '@tuo/feature27';
import type {Feature27_MsgUnit} from '@tuo/feature27';
import type {Group} from 'three';

const input: Feature27_MsgUnit = {
  type: 'CustomFeature2_7',
  origin: {x: 0, y: 0, z: 0},
  direction: {x: 0, y: 0, z: -1},
  depth: {value: 10},
  bottomType: 'Blind',
  intersectionMode: 'new',
  offset: 0,
  loop: [
    {type: 'Side', origin: {x: 0, y: 0, z: 0}, normal: {x: 0, y: 1, z: 0}},
    {type: 'Side', origin: {x: 20, y: 0, z: 0}, normal: {x: -1, y: 0, z: 0}},
    {type: 'Side', origin: {x: 20, y: 10, z: 0}, normal: {x: 0, y: -1, z: 0}},
    {type: 'Side', origin: {x: 0, y: 10, z: 0}, normal: {x: 1, y: 0, z: 0}},
  ],
  innerLoops: [],
  tolerance: {meshChordTolerance: 0.05},
};
const object: Group = new Builder().getThreeObject(input);
```

Builder 是同步入口，缺少 loop 或零特征方向可能返回空 Group，几何构建失败可能抛异常。使用消息批处理入口时错误会记录日志并继续结束批次，不能只根据结束消息判断全部对象成功。构建后还应检查轮廓闭合、自交、网格有效性及业务要求。

浏览器展示参见[矩形口袋与内法线](../use-cases/modeling/planes)及[参数对比总览](../use-cases/modeling-examples)。各示例页同时给出特征定义、参数变体、建模调用和交互结果；使用当前版本的建模引擎计算几何，再交给官方 CDN Viewer 显示。
