---
sidebar_position: 2
---

# 快速开始

## 安装

```bash
npm install @tuo/feature27 three
# 或 yarn add @tuo/feature27 three
```

## Builder 建模

```ts
import {Builder} from '@tuo/feature27';

const builder = new Builder();
const object = builder.getThreeObject({
  type: 'CustomFeature2_7',
  origin: {x: 0, y: 0, z: 0},
  direction: {x: 0, y: 0, z: 1},
  depth: 10,
  bottomType: 'Plane',
  loop: [
    {type: 'Side', origin: {x: 0, y: 0, z: 0}, normal: {x: 1, y: 0, z: 0}},
    {type: 'Side', origin: {x: 20, y: 0, z: 0}, normal: {x: 0, y: 1, z: 0}},
    {type: 'Side', origin: {x: 20, y: 10, z: 0}, normal: {x: -1, y: 0, z: 0}},
    {type: 'Side', origin: {x: 0, y: 10, z: 0}, normal: {x: 0, y: -1, z: 0}},
  ],
});
scene.add(object);
```

## 结合 tuo-document 使用

`tuo-document` 已经在内部注册 Feature27 的构建 worker。使用 `Document` 时直接提交 `Feature2_7` 构建描述即可，不需要再次导入或注册 `CustomFeature2_7 Builder`：

```ts
import {Document} from '@tuo/document';

const document = new Document({
  logger: true,
  baseUrl: window.location.origin,
});

document.addNode({
  build_description: {
    type: 'Feature2_7',
    origin: {x: 0, y: 0, z: 0},
    direction: {x: 0, y: 0, z: 1},
    depth: 10,
    bottomType: 'Plane',
    loop: [
      {type: 'Side', origin: {x: 0, y: 0, z: 0}, normal: {x: 1, y: 0, z: 0}},
      {type: 'Side', origin: {x: 20, y: 0, z: 0}, normal: {x: 0, y: 1, z: 0}},
      {type: 'Side', origin: {x: 20, y: 10, z: 0}, normal: {x: -1, y: 0, z: 0}},
      {type: 'Side', origin: {x: 0, y: 10, z: 0}, normal: {x: 0, y: -1, z: 0}},
    ],
  },
});
```

在 `tuo-document` 中，公共构建类型是 `Feature2_7`；`CustomFeature2_7` 是底层 worker 的内部消息标识。需要独立使用库或直接获得 Three.js `Group` 时，再使用本手册的 [Builder](./builder) 章节。
