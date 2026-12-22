# 建模示例维护

用户入口为“典型用例”，26 个示例直接平铺在该目录。每页正文展示本例的特征定义、参数变体和建模调用，再给出交互结果；截面分析页另有实际分析调用。`static/examples/modeling/` 是实际运行的原生 JS + HTML，文档 iframe 与独立页面执行同一文件。

章节生成器从运行案例提取所需辅助函数与参数变体，并执行提取出的代码，与原始输入逐项核对。覆盖表记录案例源码与变体的哈希，文档 CI 使用 Node 内置 VM 执行正文中的定义代码，检查其结果；修改运行输入后须重新生成章节，避免文档展示代码与演示分叉。

Viewer 始终引用官方 CDN。为避免 CDN 内置建模器版本漂移，`static/runtime/feature27.js` 是当前 Feature27 和拓扑依赖的浏览器快照，Three.js 使用 Viewer 的实例，以保持类身份一致。`manifest.json` 记录所有建模源码、入口、构建脚本和产物的 SHA-256；文本先统一为 LF，避免 Windows 与 Linux checkout 的换行符导致 CI 误报。

在具有库开发依赖的 checkout 中更新：

```powershell
node manual/scripts/build-modeling-runtime.cjs
node manual/scripts/generate-modeling-docs.cjs
cd manual
npm run typecheck
npm run build:with-examples
```

文档 CI 仅安装 manual 的公共依赖并校验已提交快照，不能恢复根目录 npm ci，否则会再次安装私有 @tuo/document。源文件变化而快照未更新时，构建主动报错。

浏览器验证使用 Playwright 和 Chrome，设置 `CHROME_PATH` 或使用本机 Chrome。Playwright 可从 manual、同级 tuo-document-doc 解析，也可用 `PLAYWRIGHT_MODULE` 指定模块路径。

从项目根目录启动 `node manual/scripts/serve-examples.cjs manual/static 8236`，再运行 `node manual/scripts/check-modeling-browser.cjs`。可传案例 ID 筛选；`SCREENSHOTS=1` 输出截图。构建产物测试时，先用服务脚本挂载 build 目录和相应 URL 前缀，再设置 `TEST_URL` 指向该前缀。截图和结果写入忽略的 `manual/artifacts/modeling/`。

案例覆盖表为 `modeling-examples.json`；完整历史数据在 `fixtures.json` 中保留，不改原始测试 fixture。新增案例须同步中文章节、导航、覆盖表和实际浏览器期望。退化、无交点、parasite 空网格属于显式诊断用例；检查器同时验证正常网格及这些边界，不能统一以 ready 状态判为成功。
