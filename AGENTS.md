# AGENTS.md

New API 插件集，发布在 [newapi.ai 社区插件市场](https://www.newapi.ai/zh/community)。仓库是 `hucanye/newapi-session-plugins`（公开）。

## 仓库结构

```
plugins/<key>/          # 每个插件一个目录，目录名 = meta.key
├── plugin.js           # 单文件插件：同步，不 import/require，不用 async/await/fetch
├── README.md           # 英文使用说明，front matter 里声明 translations
├── README.zh-CN.md     # 中文使用说明，front matter 为 locale: zh-CN
├── CHANGELOG.md        # 只描述当前版本
└── CHANGELOG.zh-CN.md
```

当前唯一的插件是 `hucanye_opencode-session`（OpenCode Session Injector），插件码 `57270376`，已提交到社区市场的路径是 `hucanye/newapi-session-plugins/plugins/hucanye_opencode-session`。

站点只读取 `plugin.js`、发布文件（README、CHANGELOG 及其翻译）和可选的 `icon.svg` / `icon.png`。测试代码和 fixture 不要放进插件目录。

## 不可更改的事项

- **key 已固定**：`hucanye_opencode-session` 首次发布后不能改。新插件的 key 必须是 `hucanye_<名称>`，只含 `a-z 0-9 _ -`，总共不超过 30 个字符。
- **已发布的 tag 内容不可更改**：站点按 tag 收录。改插件就是发新版本，不动旧 tag。
- **`meta` 必须是纯字面量**：内部不写注释，不用变量、函数调用、展开、模板字符串、计算属性。社区市场不运行代码，直接读取它。
- **名称显示的是 `en` 文本**：插件市场固定用 `meta.name` 的 `en` 作为名称，`zh` 只作为附带信息；描述会随界面语言切换。名称保持英文是用户的决定，不要再提议改。
- **这个插件只有请求处理部分**（导出 `outbound`）：`meta` 里不能出现任务类字段 `routes`、`protocols`、`fetchMode`、`usageSchema`、`usageExamples`、`usageProfiles`、`auth`、`channelTypes`、`upstreams`。
- 不要按官方市场 `QuantumNous/new-api-plugins` 的目录结构（`plugins/tasks/<key>/<版本>/`）整理。走官方 PR 需要去掉 key 的用户名前缀，还需要 Go 环境，目前不走这条路。

## 发布新版本

1. 改 `plugins/<key>/plugin.js`，把 `meta.version` 升到新版本号。
2. 重写两份 CHANGELOG，只写新版本的内容：
   - front matter：`changelogVersion: 1`、`plugin`（等于 key）、`version`（等于新版本号）、`locale`（英文文件 `en`，中文文件 `zh-CN`）。英文文件的 `translations` 列出 `zh-CN: CHANGELOG.zh-CN.md`。
   - 正文依次是 `# Changelog`、`## [<版本号>]`、`### 分类`。分类只用 Added、Changed、Deprecated、Removed、Fixed、Security、Migration，按这个顺序，空的省略。每个分类是一个无序列表，条目不嵌套。
   - 中文文件保留英文的标题和分类名，只翻译条目，分类和条目数与英文文件一致。
   - 条目写给插件使用者看：自然的句子，一条讲一个变化。Migration 只在用户必须操作时才写。不写测试报告、通用升级步骤、“无需操作”之类的说明。
   - 代码块里直接写 `<24 hex>`，不要用 `&lt;` `&gt;`。
3. 设置或行为说明有变化时，在同一个提交里更新两份 README。
4. 更新根目录 `README.md` 里插件列表的版本号。
5. 提交前逐项检查：
   - 把 `plugin.js` 复制成 `.mjs`，用 `node --check` 解析通过。
   - `meta.key` 没变；`meta.version` 等于新版本号；`description` 每种语言不超过 80 列（中日韩字符算 2 列），结尾没有标点。
   - 两份 CHANGELOG 的 `plugin`、`version` 与 `meta` 一致；中文文件有 `# Changelog`。
   - `README.md` 列出的翻译文件都在 `plugin.js` 旁边；README 没有 HTML 和图片，正文第一块是一级标题。
   - 在 Node 里把 `outbound` 的各分支跑一遍（透传、会话头、Trae hex、两种哈希、出错），会话 ID 是合法的 UUID 形状，正常请求的日志格式不变。
   - 全仓库 grep 旧版本号，确认没有遗漏。
6. 请用户把 `plugin.js` 上传到他们的 New API 实例验证。上传走的就是网关的编译和校验流程。
7. 提交。提交信息用英文祈使句。
8. **推送和打 tag 必须先得到用户明确的同意。** 同意后执行：

   ```bash
   git tag -a plugins/<key>/v<版本号> -m "<插件名> <版本号>"
   git push origin main
   git push origin plugins/<key>/v<版本号>
   ```

   tag 必须指向包含完整发布文件的提交。推送后用 `git ls-remote` 确认分支和 tag 都在远端。
9. 不需要重新提交到站点。站点大约每小时检查一次新 tag，用户也可以在插件页手动触发。被拒时，插件页会给出原因和文件行号；修正后移动被拒的 tag 或打新 tag。已经被收录的 tag 不能移动。

## 新增插件（首次提交）

按上面的结构新建 `plugins/hucanye_<名称>/`，首版同样必须有 README 和 CHANGELOG。提交、打 tag、推送之后，由用户在 https://www.newapi.ai/zh/community 提交 `hucanye/newapi-session-plugins/plugins/<key>`。提交前要先在那里关联 GitHub 并验证邮箱。

## 已对照 New API 源码核实的行为

主干（2026-12-14）与 v1.0.0-rc.50、v1.0.0-rc.52 在以下几点上一致：

- **请求体透传开关开着时插件不运行。** 开关有三处：全局设置「启用请求透传」（`global.pass_through_request_enabled`，在“全局模型配置”页）、渠道快捷选项「透传请求体」（`pass_through_body_enabled`）、「路由转发」里路由级的「透传」。任一开启，New API 就调用 `requestplugin.PassThrough`，`outbound` 阶段的实例记为 unchecked，钩子不会被调用（`relay/compatible_handler.go`、`relay/requestplugin/relay.go`）。三处全关插件才生效，用户已实测确认。写文档时使用这些界面名称。
- **「路由转发」里每条路由的「透传」开关，等同于该路由上的「透传请求体」。** 请求命中开关打开的路由时，New API 把渠道级的透传标志置为开启（`relay/common/relay_info.go`），同样不走 `outbound`。它只对转换器为 none 的路由可用，只透传请求体，没有路由级的请求头透传。
- **钩子读不到客户端的请求头。** `req.headers` 只有更早的实例用 `header.patch` 排入的头（`relay/requestplugin/plan.go` 的 `queuedHeaders`）。所以插件读不到客户端自带的 `x-opencode-session`、`x-conversation-id`、`User-Agent`，也不要试图在插件里实现“复用客户端会话头”。
- **插件写的头不依赖 `"*": true`。** `ApplyHeaderOverride` 先把插件写的头直接设到上游请求上，再套用渠道的请求头覆盖（`relay/channel/api_request.go`）。之后套用的同名头会盖掉插件的值。
- **`User-Agent` 不受保护，也不被 `"*": true` 跳过。** 开了 `"*": true` 客户端 UA 就会被转发。
- **`console.log` 只输出到调试日志**，且 `console` 只有 `log` 一个方法；`utils.sha256(data, "hex")` 存在。
- **「透传请求头」快捷开关就是请求头覆盖里的 `"*": true`。** 打开时往 JSON 里加这条规则，关闭时删掉它并保留其他条目（`web/src/features/channels/lib/header-passthrough.ts`）。它不影响插件注入的 ID，只决定客户端自带的头（包括同名的 `x-opencode-session` 和 `User-Agent`）是否被转发并覆盖插件的值。

## 环境

- 提交身份只配置在仓库本地：`hucanye <38001303+hucanye@users.noreply.github.com>`。全局身份是有意不配置的。如果仓库被重新克隆，提交前先在仓库本地重新设置。
- 这台机器访问不了 `raw.githubusercontent.com`。读取 GitHub 上的文件用 `https://api.github.com/repos/<owner>/<repo>/contents/<path>?ref=<ref>`，请求头带 `Accept: application/vnd.github.raw`。
- 这台机器没有安装 `gh`、Go 和 Docker。官方校验工具 `new-api plugin lint` 的二进制有 139 MB，在这里下载速度约 15 KB/s，不要尝试下载，用第 6 步代替。
- 在 Bash 里内联写带反斜杠转义的 JavaScript 时，转义曾被改写（`\\x` 变成了 `\x`）。脚本用 Write 工具写成文件再执行，路径通过参数或环境变量传入。
- 在 Git Bash 里给 git 传以 `/` 开头的参数（例如 `git sparse-checkout set '/web/src/'`），参数会被自动改写成 `C:/Program Files/Git/...`，结果什么都匹配不上。这类命令前面加 `MSYS_NO_PATHCONV=1`，同时把路径改成 `cygpath -m` 得到的 Windows 形式。
- 查 New API 源码用部分克隆加稀疏检出，很快：`git clone --filter=blob:none --no-checkout --depth 1`，再按需检出目录。不要下载它的发布二进制。
