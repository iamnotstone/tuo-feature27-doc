---
sidebar_label: 圆柱孔
---

import ExampleSource from '@site/src/components/ExampleSource';

# 圆柱孔

关键代码：在平面环中使用 `type: 'Angle'` 表达圆柱侧壁，并设置半径和轴向。

```ts
const cylinder = {type: 'Angle', origin: {x: 10, y: 5, z: 0},
  direction: {x: 0, y: 0, z: 1}, radius: 3,
  clockwise: true};
```

`clockwise` 省略时默认为 `false`（逆时针）。当圆柱墙与相邻墙有两个候选交点时，应依据轮廓的实际连续方向设置该字段。

<iframe className="example-preview" src="/tuo-feature27/examples/hole/index.html" title="hole 运行示例" />

<a href="/tuo-feature27/examples/hole/index.html" target="_blank" rel="noreferrer">在新窗口打开示例</a>

<ExampleSource source="/tuo-feature27/examples-source/hole/index.tsx" />
