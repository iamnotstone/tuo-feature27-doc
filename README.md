# tuo-feature27 使用手册

这是 `@tuo/feature27` 的中文 Docusaurus 手册。文档以当前 `src/` 源码为准，描述平面/圆柱面侧壁组成的 2.7D 特征、宏观容差配置和局部 Wall 截面分析。

本地运行：

```bash
yarn install
yarn start
```

## 文档部署

GitHub Actions 的 `Deploy documentation` 流水线在本项目中安装依赖、检查类型并编译文档，然后发布到同一公开仓库的 GitHub Pages。文档项目只包含手册源码和已经生成的浏览器示例，不包含 `tuo-feature27` 的私有库源码。

发布地址：<https://iamnotstone.github.io/tuo-feature27-doc/>

可视化示例在浏览器中直接引用官方 CDN 的 `tuo-visual-viewer`，不参与文档的 npm 依赖安装。几何测试仍可在库项目根目录执行 `npm test`，不属于文档部署流程。
