---
sidebar_label: 内环
---

import ExampleSource from '@site/src/components/ExampleSource';

# 平面外环与内环

关键代码：使用 `innerLoops` 表达孔或岛状区域。

```ts
const unit = {...baseUnit, loop: outerLoop, innerLoops: [innerLoop]};
```

<iframe className="example-preview" src="/tuo-feature27/examples/innerLoop/index.html" title="innerLoop 运行示例" />

<a href="/tuo-feature27/examples/innerLoop/index.html" target="_blank" rel="noreferrer">在新窗口打开示例</a>

<ExampleSource source="/tuo-feature27/examples-source/innerLoop/index.tsx" />
