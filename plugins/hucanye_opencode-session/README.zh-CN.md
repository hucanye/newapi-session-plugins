---
locale: zh-CN
---
# OpenCode Session Injector

一个 New API 请求处理插件，向发往 opencode-go 订阅中转的聊天请求注入 `x-opencode-session`。它让同一对话固定使用同一个上游会话，从而复用提示词缓存；同时为每个对话分配独立且稳定的 ID，避免共用会话 ID 触发风控。

## 功能

opencode-go 订阅接口需要 `x-opencode-session` 才能把同一对话调度到同一 GPU 并复用缓存，但很多聊天客户端不发这个头。本插件从请求体推导出一个稳定的会话 ID，并在请求发往上游前写入该头。

会话 ID 来源优先级：

1. BODY 中 `attachments/` 后的 24 位 hex（Trae 原生会话 ID）。
2. BODY 中第一个 `<user_input>` 块 — 哈希成稳定的 UUID v4。
3. 以上都没有时，取首条用户消息文本的哈希。

插件读不到客户端自己的请求头，所以无法复用客户端发来的头，例如 WorkBuddy 的 `x-conversation-id`。自带 `x-opencode-session` 的客户端（如 ZCode、Claude Code）由渠道的请求头覆盖来处理，见「渠道设置」。

## 安装与设置

插件只有在下面每一项都满足时才会生效，任何一个透传开关开着都会让它失效。

1. 在插件市场安装本插件，或在插件管理上传 `plugin.js`，然后启用。
2. 控制台 → 请求处理：添加实例，选择本插件并启用，绑定到指向 opencode-go 中转的渠道（或设为全局、指定分组）。模型列表留空表示对所有模型生效。
3. 关闭三个层级的请求体透传开关，它们是同一个开关：
   - 全局设置 → 全局模型配置：「启用请求透传」。
   - 渠道快捷选项：「透传请求体」。
   - 渠道设置 → 路由转发：聊天请求命中的那条路由的「透传」。

任意一处开启时，New API 会原样转发请求体，不运行 `outbound` 阶段，插件不会注入任何头。

## 渠道设置

使用一个指向 opencode-go 中转的普通 OpenAI 兼容渠道。

请求头覆盖不决定插件能否生效：`x-opencode-session` 是插件自己写入的，请求头覆盖只有在产生同名头时才会替换它。建议配置：

```json
{
  "*": true,
  "User-Agent": "{client_header:User-Agent}"
}
```

`"*": true` 会转发客户端自带的请求头。渠道快捷选项里的「透传请求头」开关就是这条规则的快捷方式。

| | 「透传请求头」开 | 「透传请求头」关 |
| --- | --- | --- |
| Trae、WorkBuddy 等不自带 `x-opencode-session` 的客户端 | 插件推导的 ID | 插件推导的 ID |
| ZCode、Claude Code 等自带 `x-opencode-session` 的客户端 | 客户端自己的 ID，覆盖插件推导的值 | 插件推导的 ID |
| 真实客户端 `User-Agent` | 转发 | 只有保留上面显式的 `User-Agent` 一行才转发 |

不要在请求头覆盖里给 `x-opencode-session` 写固定值，否则所有对话会共用同一个 ID。

## 验证

通过网关发送一条真实请求来确认。不要用后台的「测试连接」按钮，它会跳过依赖客户端头的覆盖。

1. **插件运行了。** 打开调试日志，能看到以 `[plugin:hucanye_opencode-session@` 开头的行，Trae 的请求显示 `BODY hex`。如果请求日志或试运行里这个实例显示为 `unchecked`，说明还有透传开关没关。
2. **头发出去了。** 上游日志里 `x-opencode-session` 存在，同一对话内保持不变，不同对话之间不同，跨轮对话的缓存读取量持续增长。
3. **发出去的是插件推导的值。** 请求日志里插件那条记录带有 `headers.overridden` 字段，`x-opencode-session` 不在其中，就说明上游收到的是插件推导的 ID。

## 限制

- 需要 new-api v1.0.0-rc.50 或更高版本。

## 许可证

MIT
