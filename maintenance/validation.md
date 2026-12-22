# 独立检测维护与验收

公开入口 `validateFeature27` 仅由调用方主动调用，不能将它加入 Builder、worker 或 Document.addNode 的自动流程。消息转换共用 `src/featureMessage.ts`；封面计算共用 `src/core/caps.ts`，避免独立复制一份与真实建模不同的规则。

运行 `npm run test:validation -- --write-validation-cases`：

- 94 组实际参数输入，包含 25 组合法输入和 69 组反例/上下文不足用例；验证返回值、错误码、路径、必要阶段状态、输入不变及全局容差不变。
- 20 组封面和网格样本，覆盖正确封闭体、孔洞、不同边细分、非法索引、重复/退化/反向面、开放边、非流形、零体积及相交。
- 9 组后端异常或损坏截面边界测试。它们模拟计算后端失效，不冒充由用户参数直接提供损坏网格的真实输入案例。
- 自动生成 `validation-coverage.json`，要求检测实现中每个稳定诊断码都至少有一项实际验收见证。

参数用例生成到 `static/examples/validation/cases.json`，Node 与浏览器执行相同的数据。非有限数字以 `$number` 编码，浏览器先恢复为 JavaScript 值。文档 CI 仅依赖 manual 的公共 TypeScript 编译器核对这些用例，无需安装根目录的私有开发依赖。

源码变化后在私有库项目中更新浏览器运行时快照，再将生成的文档项目文件同步到本仓库。GitHub Actions 在本仓库执行 typecheck 和 build:with-examples，不需要访问私有库源码。

浏览器验证：用 `serve-examples.cjs` 挂载产物目录，再设置 `TEST_URL` 并运行 `node manual/scripts/check-validation-browser.cjs`。`DOC_PAGE=1` 同时验证文档正文代码和内嵌示例。检查包括全部 94 组预期结果、检测不增加节点、只有明确点击才添加真实网格、无效数据禁止创建、编辑后旧检测失效。产物在忽略的 `manual/artifacts/validation/`。

本次验收发现并修正 new 模式内环侧壁重复翻面：内环顺时针已反转轮廓，再按 isInner 翻一次会导致壁面与顶底面朝向不一致。legacy 模式保留原输出；历史 11 个建模快照必须继续通过。检测函数不通过自动改参数掩盖几何问题。

生产包另运行 `npm run build`、`npm run build:ts` 和 `node tests/validation-package.mjs`，在当前原生 ESM 环境验证同一批 94 组输入、没有 DOM/Viewer 依赖。生产构建不能注入开发 HMR 的 self 访问；拓扑依赖为 CommonJS 命名空间，ESM 外部引用需正确取其 default。

同一 checkout 轮换根路径和部署子路径时，设置 `DOCUSAURUS_NO_PERSISTENT_CACHE=1` 再构建验证，避免 Docusaurus 持久缓存复用不同 baseUrl 的 SSR 导航。
