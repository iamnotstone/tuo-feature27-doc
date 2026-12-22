---
sidebar_label: 基础平面特征
---

import ExampleSource from '@site/src/components/ExampleSource';

# 基础平面特征

关键代码：初始化 `tuo-document`，构造四个 `Side` 墙组成矩形，提交 `Feature2_7` 节点，最后挂载 `TuoDocumentReact` 完成建模渲染。

```ts
import React from 'react';
import ReactDOM from 'react-dom/client';
import {Document} from '@tuo/document';
import TuoDocumentReact from '@tuo/document-visual-react';

const doc = new Document({baseUrl: window.location.origin, logger: true});
const loop = [
  {type: 'Side', origin: {x: 0, y: 0, z: 0}, normal: {x: 0, y: -1, z: 0}},
  {type: 'Side', origin: {x: 20, y: 0, z: 0}, normal: {x: 1, y: 0, z: 0}},
  {type: 'Side', origin: {x: 20, y: 10, z: 0}, normal: {x: 0, y: 1, z: 0}},
  {type: 'Side', origin: {x: 0, y: 10, z: 0}, normal: {x: -1, y: 0, z: 0}},
];
doc.addNode({build_description: {type: 'Feature2_7', origin: {x: 0, y: 0, z: 0},
  direction: {x: 0, y: 0, z: 1}, depth: 10, bottomType: 'Plane', loop}});
ReactDOM.createRoot(document.getElementById('root')!).render(<TuoDocumentReact doc={doc} />);
```

<iframe className="example-preview" src="/tuo-feature27/examples/helloworld/index.html" title="helloworld 运行示例" />

<a href="/tuo-feature27/examples/helloworld/index.html" target="_blank" rel="noreferrer">在新窗口打开示例</a>

<ExampleSource source="/tuo-feature27/examples-source/helloworld/index.tsx" />
