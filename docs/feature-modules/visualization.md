---
sidebar_position: 3
---

# 可视化与交付边界

库本身返回 Three.js 对象；浏览器案例通过官方 `tuo-visual-viewer` UMD CDN 创建和管理 Document。Viewer 内置 Three.js、Worker 和尺寸适配，案例不再导入 React、`@tuo/document` 或本地 Viewer 包。

Viewer 示例只验证“CDN 加载、Document 建立、Feature2_7 节点构建和视角适配”。它不等同于生产部署验收，也不替代库级测试。
