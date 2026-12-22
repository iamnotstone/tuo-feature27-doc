---
sidebar_label: splitPlane 裁切
---

import ExampleSource from '@site/src/components/ExampleSource';

# splitPlane 裁切

关键代码：为特征指定裁切平面的原点和法向量。

```ts
const unit = {...baseUnit, splitPlane: {
  origin: {x: 0, y: 0, z: 5}, normal: {x: 0, y: 0, z: 1}
}};
```

<iframe className="example-preview" src="/tuo-feature27/examples/cutPlane/index.html" title="cutPlane 运行示例" />

<a href="/tuo-feature27/examples/cutPlane/index.html" target="_blank" rel="noreferrer">在新窗口打开示例</a>

<ExampleSource source="/tuo-feature27/examples-source/cutPlane/index.tsx" />
