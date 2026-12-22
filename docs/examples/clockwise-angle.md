---
sidebar_label: 顺时针圆弧墙
---

import ExampleSource from '@site/src/components/ExampleSource';

# 顺时针 `Angle` 墙

此示例从 `helloworld` 的 `shapeConfig` 中提取，专门展示由多个圆柱墙组成的轮廓。其中后两个 `Angle` 明确使用 `clockwise: true`；第一个保留 `clockwise: false`，作为默认逆时针方向的对照。

`clockwise` 决定圆柱截线的点序，并在圆柱墙与相邻墙有多个候选交点时决定所选交点。应按轮廓实际连续方向设置，不能仅为了视觉效果翻转。

```ts
{
  type: 'Angle',
  origin: {x: 198, y: 112, z: 0},
  direction: {x: 0, y: 0, z: -1},
  radius: 10,
  clockwise: true,
}
```

<iframe className="example-preview" src="/tuo-feature27/examples/clockwiseAngle/index.html" title="clockwise Angle 运行示例" />

<a href="/tuo-feature27/examples/clockwiseAngle/index.html" target="_blank" rel="noreferrer">在新窗口打开示例</a>

<ExampleSource source="/tuo-feature27/examples-source/clockwiseAngle/index.tsx" />
