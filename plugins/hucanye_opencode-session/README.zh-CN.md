---
locale: zh-CN
---
# OpenCode Session Injector

一个 New API 请求处理插件，向发往 opencode-go 订阅中转的聊天请求注入 `x-opencode-session`。它让同一对话固定使用同一个上游会话，从而复用提示词缓存；同时为每个对话分配独立且稳定的 ID，避免共用会话 ID 触发风控。

## 功能

opencode-go 订阅接口需要 `x-opencode-session` 才能把同一对话调度到同一 GPU 并复用缓存，但很多聊天客户端不发这个头。本插件会推导一个稳定的会话 ID，并在请求发往上游前写入该头。

会话 ID 来源优先级：

1. 已有 `x-opencode-session` 头 — 原样透传（如 ZCode、Claude Code）。
2. `x-conversation-id` 头（WorkBuddy）— 直接复用，每个对话保持独立。
3. BODY 中 `attachments/` 后的 24 位 hex（Trae 原生会话 ID）。
4. BODY 中第一个 `<user_input>` 块 — 哈希成稳定的 UUID v4。
5. 以上都没有时，取首条用户消息文本的哈希。

本插件不修改 `User-Agent`：它是受保护头，`header.patch` 无法改写。真实 UA 的恢复见下方「渠道设置」。

## 安装

1. 在插件市场安装本插件，或在插件管理上传 `plugin.js`，然后启用。
2. 管理员 → 请求处理 → 添加实例，选择本插件，并绑定到指向 opencode-go 中转的渠道。
3. 插件未声明模型/渠道限制；如需限制，请在实例的适用范围中设置。

## 渠道设置

使用一个指向 opencode-go 中转的普通 OpenAI 兼容渠道。建议配置如下请求头覆盖，让上游也能看到真实客户端 UA（New API 重建上游请求时会丢弃 UA，这个渠道级占位符才是可靠解法，插件做不到）：

```json
{
  "*": true,
  "User-Agent": "{client_header:User-Agent}"
}
```

务必保留 `"*": true`，否则 `x-opencode-session` 等头不会被转发。清空任何会重写请求体的参数覆盖。

已验证在同时开启「透传请求体」和「透传请求头」时正常工作。若你的环境不同，可关闭「透传请求体」以确保 `outbound` 阶段运行。

## 验证

通过网关发送一条真实请求，并在上游日志中检查（不要用后台的「测试连接」按钮，它会跳过依赖客户端头的覆盖）：

- `x-opencode-session` 存在，同一对话内保持不变，不同对话之间不同。
- 上游返回 `200`，且跨轮对话的缓存读取量持续增长。

插件日志会打印所选来源，例如 `[hucanye_opencode-session] HEAD conv -> {...}`。

## 限制

- 需要 new-api v1.0.0-rc.50 或更高版本。

## 许可证

MIT
