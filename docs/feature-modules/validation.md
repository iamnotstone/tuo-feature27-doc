---
sidebar_position: 2
---

# 特征参数独立检测

`validateFeature27` 检测准备传给 Document 的特征参数，返回是否通过、各阶段状态，以及定位到数据路径和空间位置的诊断。它是同步、独立的公开函数；只有调用方主动调用才会执行。`Builder` 和 `doc.addNode()` 不会自动调用它。

```ts
import {validateFeature27} from '@tuo/feature27';
import type {
  Feature27ValidationInput, Feature27ValidationOptions,
  Feature27ValidationResult, Feature27ValidationIssue,
  Feature27CheckStatus, Feature27ValidationStage,
} from '@tuo/feature27';
```

函数签名：

```ts
declare function validateFeature27(
  input: unknown,
  options?: Feature27ValidationOptions,
): Feature27ValidationResult;
```

检测不需要 Document、Viewer、DOM 或 WebGL，不添加节点、不修改输入、不修改全局容差。内部使用与建模共用的消息转换、截面选点和封面三角化，并检查实际试建模结果；临时几何在检测结束后释放。

## 在创建节点前主动调用

```ts
const featureData: Feature27ValidationInput = {
  type: 'Feature2_7',
  origin: {x: 0, y: 0, z: 0},
  direction: {x: 0, y: 0, z: -1},
  depth: 12,
  loop: [
    {type: 'Side', origin: {x: 0, y: 0, z: 0}, normal: {x: 0, y: 1, z: 0}},
    {type: 'Side', origin: {x: 30, y: 0, z: 0}, normal: {x: -1, y: 0, z: 0}},
    {type: 'Side', origin: {x: 30, y: 20, z: 0}, normal: {x: 0, y: -1, z: 0}},
    {type: 'Side', origin: {x: 0, y: 20, z: 0}, normal: {x: 1, y: 0, z: 0}},
  ],
};

const report = validateFeature27(featureData);
if (report.valid) {
  doc.addNode({
    build_description: {...featureData, tolerance: report.tolerance},
  });
} else {
  console.table(report.issues);
}
```

创建时复用本次检测的有效容差，并使用同一版本的 Feature27 实现。参数修改后应重新检测；一次通过只对应当次输入与配置。

## 检测参数

### 特征消息：Feature27ValidationInput {#validation-input}

| 字段 | 类型 | 必填 / 默认 | 含义与约束 |
| --- | --- | --- | --- |
| type | `'Feature2_7' \| 'CustomFeature2_7'` | 必填 | 接受 Document 和独立 Builder 的特征消息名称 |
| 其他字段 | 与 `Feature27_MsgUnit` 相同 | 与建模一致 | origin、direction、depth、loop、innerLoops、offset、倒角和分割平面等，见[完整特征消息](./modeling#feature27-msgunit) |

函数的输入参数类型为 `unknown`，因此可以直接检测尚未可信的消息，无需先强制断言其类型。额外业务字段不参与几何检测。`NaN`、`Infinity`、错误枚举和错误字段类型会明确报告。

### 检测选项：Feature27ValidationOptions {#validation-options}

| 字段 | 类型 | 必填 / 默认 | 含义与单位 |
| --- | --- | --- | --- |
| tolerance | `Feature27ToleranceOverride` | 可选 | 覆盖消息容差；优先级为全局默认 → 消息 → 调用选项 |
| closureTolerance | number | 可选，`1e-6` | 最大闭合误差，有限正数，与模型长度同单位；不能用显示弦高公差代替 |
| maxSectionPoints | number | 可选，`200000` | 正整数；限制累计截面点数，也用于执行前的保守离散量预算 |
| maxMeshTriangles | number | 可选，`200000` | 正整数；限制检查的面网格三角形数量 |

侧壁总数还受固定上限 512 约束；复杂的边细分、面相交及封面覆盖检查有比较次数上限。触及资源上限返回 `VALIDATION_LIMIT` 和 `complete=false`，不会把未完成检查判为通过。这种结果表示需要调整检测预算或模型规模，不等于已经证明输入几何错误。

## 检查范围与几何规则

| 检查 | 具体内容 |
| --- | --- |
| 字段与尺寸 | 对象与数组结构、有限坐标、非零方向和法线、正深度与半径、布尔值、枚举、倒角和容差 |
| 侧壁截面 | 无法求交、无效截面、圆弧半径坍缩、单个 Side 冒充闭环 |
| 连接与闭环 | 无交点、无法确定的重合、实际连接间隙、首尾不闭合、选点后侧壁退化 |
| 轮廓 | 零面积、自交、非预期接触、有限直边重叠、截面不共面或坐标失效 |
| 方向与法线 | 外环逆时针、内环顺时针；平面内法线是否与实际局部切削区域一致 |
| 内外环关系 | 内环越界、与外环或其他内环相交/相切/重复，以及不支持的内环嵌套 |
| 修饰参数 | 锥度、整体偏移和倒角引起的截面退化、连接失效与上下倒角深度重叠 |
| 顶面与底面 | 分别执行封面三角化，检查有效三角形、平面位置、孔洞、覆盖面积及重叠遗漏 |
| 最终网格 | 空网格、非法索引/顶点、退化或重复面、开放边、非流形连接、面朝向、零体积、面片穿插 |
| 裁切与寄生 | 检查实际裁切结果；对寄生模式检测基础切削体并明确宿主结果未审核 |

观察者位于 `origin - normalize(direction) × L`，沿 direction 看过去：外环应逆时针，内环应顺时针。法线根据实际切削区域判断，独立于数组的顺逆时针；凹形轮廓不使用“朝向中心”作为内法线判断依据。岛的内法线应指向岛外的切削区域。

单个完整 Angle、两个合法连接的圆弧，以及有效相切槽都可以通过。非单位方向和法线会归一化；倾斜平面和满足轴向条件的斜圆柱不因“不平行”而误报。负锥度按当前建模采用的绝对值解释。

`nearCross`、`clockwise` 和 `intersectionMode` 按传入值计算，不会自动改成另一种轮廓。近交补偿会报告警告；若两个支撑截面的真实端点距离仍超过闭合容差，则同时报告闭合错误。

检查覆盖输入参考截面、当前建模实际生成的全部层、偏移后的顶底边界以及这些层之间的补充截面。`coverage.distances` 列出实际检查的深度，正偏移可能使深度小于 0 或大于 nominal depth。解析截面检查与离散网格检查共同判断当前建模结果；这些结果不构成任意两层之间连续曲面始终合法的数学证明。

## 检测结果：Feature27ValidationResult {#validation-result}

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| valid | boolean | 仅当必需检查完成且没有 error 时为 true |
| complete | boolean | 检查范围内没有被阻塞、超限或异常中断的必需检查；完成检测也可能发现错误，因此 complete=true 不代表 valid=true |
| tolerance | `Feature27ToleranceConfig` | 本次实际使用的有效容差副本，可用于后续正式建模 |
| checks | 各阶段状态对象 | input、loops、top、bottom、mesh、host 的独立状态 |
| issues | `Feature27ValidationIssue[]` | 错误与警告，含数据位置和几何上下文 |
| coverage | 检查范围对象 | 见下表 |

### 检查范围字段

| coverage 字段 | 类型 | 含义 |
| --- | --- | --- |
| scope | `'feature' \| 'parasiteTool'` | 普通特征或寄生基础切削体 |
| closureTolerance | number | 本次闭合误差阈值 |
| distances | number[] | 实际检查的截面深度，沿归一化加工方向计算 |
| sectionPoints | number | 累计检查的截面采样点数，包含补充检查 |
| meshTriangles | number | 实际检查的最终网格有效三角形数量 |

### 检查阶段：Feature27ValidationStage {#validation-stage}

| 值 | 含义 |
| --- | --- |
| input | 输入结构、数值和选项 |
| loops | 侧壁截面、闭环、环关系、方向、法线及修饰参数 |
| top | 顶面生成和覆盖 |
| bottom | 底面生成和覆盖 |
| mesh | 最终建模、裁切及网格完整性 |
| host | 寄生模式依赖宿主的最终布尔结果 |

### 检查状态：Feature27CheckStatus {#validation-status}

| 值 | 含义 |
| --- | --- |
| passed | 本项检查通过 |
| failed | 本项已发现错误 |
| blocked | 由于前置失败、缺少上下文或检查中断，本项不能完成 |
| notApplicable | 不适用，例如普通特征没有宿主检查 |

顶底面独立检查：斜轴圆弧可以出现 top=failed、bottom=passed，或相反。若环初始化失败，顶底面与网格标为 blocked，不会把一个断环问题伪装成已独立证实的多项封面错误。

`Through` 按当前实现仍检查顶底面。`splitPlane` 后原始顶面消失不直接等于顶面错误；顶底面阶段检查其原始生成过程，最终裁切边界由 mesh 阶段检查。当前常规分割可能留下开放边界，此时会报告 `MESH_OPEN_BOUNDARY`。

对于 `parasite=true`，基础切削体仍完整检查。没有宿主时返回 `HOST_CONTEXT_REQUIRED` 警告、host=blocked、complete=false、valid=false，明确说明尚不能据此确认最终寄生布尔结果；这不是把初始空显示网格当成输入参数错误。

## 诊断条目：Feature27ValidationIssue {#validation-issue}

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| severity | `'error' \| 'warning'` | 错误或警告；仅有警告也需要确认 complete 状态 |
| code | string | 稳定的机器识别错误码，不需要解析中文消息 |
| message | string | 面向用户的中文说明 |
| stage | `Feature27ValidationStage` | 所属检查阶段 |
| path | string | 数据路径，例如 `loop[2].normal`、`innerLoops[0][1]`；最终产物问题使用 top、bottom、mesh，无法归因的根问题用 `$` |
| relatedPaths | string[]，可选 | 相关墙、环、尺寸、方向等；几何问题不武断归因于某一个输入字段 |
| distance | number，可选 | 问题截面的深度，单位同模型 |
| position | `Vec3Msg`，可选 | 能可靠确定的问题位置，世界坐标 |
| details | `Record<string, unknown>`，可选 | 间隙、允许阈值、面积、边数、三角形编号或底层失败原因等。侧壁连接诊断还包含 `source`、`wall` 和 `relatedWall`，其中 `source` 标识求交来源，`wall` 与 `relatedWall` 记录 `index`、`type`、起点、法线或轴向、半径、绕行方向、倒角和交点选择参数。 |

```json
{
  "severity": "error",
  "code": "SIDE_NORMAL_OUTWARD",
  "message": "该平面法线指向切削区域局部外侧",
  "stage": "loops",
  "path": "loop[2].normal",
  "relatedPaths": ["loop"],
  "distance": 0,
  "position": {"x": 15, "y": 20, "z": 0}
}
```

### 错误码分类

| 类别 | code |
| --- | --- |
| 消息结构 | `INVALID_INPUT`、`INVALID_FEATURE_TYPE`、`INVALID_VECTOR`、`INVALID_NUMBER`、`INVALID_BOOLEAN`、`INVALID_ENUM`、`INVALID_LOOP`、`EMPTY_LOOP`、`INVALID_WALL`、`INVALID_WALL_TYPE` |
| 尺寸与方向 | `NON_POSITIVE_SIZE`、`ZERO_VECTOR`、`ANGLE_DIRECTION_INCOMPATIBLE`、`INVALID_TAPER` |
| 倒角和偏移 | `INVALID_CHAMFER`、`CHAMFER_OVERLAP`、`TAPER_RADIUS_COLLAPSE`、`OFFSET_RADIUS_COLLAPSE`、`OFFSET_COLLAPSE` |
| 侧壁与连接 | `WALL_SECTION_FAILED`、`SINGLE_SIDE_LOOP`、`JUNCTION_NO_INTERSECTION`、`JUNCTION_OVERLAP`、`JUNCTION_SELECTION_FAILED`、`LOOP_JUNCTION_GAP`、`LOOP_BUILD_FAILED` |
| 轮廓与环关系 | `INVALID_SECTION_POINTS`、`CONTOUR_NOT_PLANAR`、`DEGENERATE_WALL`、`DEGENERATE_CONTOUR`、`CONTOUR_OVERLAP`、`CONTOUR_SELF_INTERSECTION`、`INNER_LOOP_OUTSIDE`、`LOOPS_INTERSECT`、`INNER_LOOPS_NESTED` |
| 方向与内法线 | `OUTER_LOOP_WINDING_REVERSED`、`INNER_LOOP_WINDING_REVERSED`、`SIDE_NORMAL_OUTWARD` |
| 顶面与底面 | `TOP_CAP_FAILED`、`BOTTOM_CAP_FAILED`、`CAP_NOT_PLANAR`、`CAP_COVERAGE_MISMATCH` |
| 几何缓冲区 | `EMPTY_GEOMETRY`、`INVALID_TRIANGLE_INDICES`、`NON_FINITE_VERTEX`、`DEGENERATE_TRIANGLE` |
| 最终网格 | `EMPTY_MESH`、`DUPLICATE_FACE`、`MESH_OPEN_BOUNDARY`、`MESH_NON_MANIFOLD`、`MESH_INCONSISTENT_WINDING`、`MESH_INWARD_WINDING`、`ZERO_VOLUME`、`MESH_SELF_INTERSECTION`、`MESH_BUILD_FAILED` |
| 分割与宿主 | `INVALID_SPLIT_PLANE`、`SPLIT_BUILD_FAILED`、`HOST_CONTEXT_REQUIRED` |
| 容差、预算与异常 | `INVALID_TOLERANCE`、`UNKNOWN_TOLERANCE`、`INVALID_OPTIONS`、`VALIDATION_LIMIT`、`CONTOUR_CHECK_FAILED`、`VALIDATION_EXCEPTION` |
| 补偿提示 | `NEAR_INTERSECTION_USED`，警告；实际间隙超限时另报 `LOOP_JUNCTION_GAP` |

可运行的[独立检测与正反例验收](../use-cases/validation)包含完整特征参数、错误定位和主动创建节点流程。
