---
sidebar_position: 4
---

# Builder 接口

`Builder.getThreeObject(unit, options?)` 同步构建 Three.js `Group`。输入无效时可能返回空 Group；几何构建失败会在 Worker 风格调用中记录错误并继续结束消息。

```ts
const builder = new Builder();
builder.setOnMessage(({data}) => {
  if (data.type === 'complete') scene.add(data.payload);
});

builder.postMessage({
  type: 'execute',
  payload: {featureA: unitData},
});
```

`complete` 包含 `payload` 和 `key`，`end` 表示本批次结束。`parasite: true` 返回用于辅助显示的对象。`splitPlane` 会按指定平面裁切生成对象。

容差优先级为：单次 `options.tolerance`/单元 `tolerance`，再到默认配置，最后是内置默认值。普通建模调用不传容差即可保持默认行为。
