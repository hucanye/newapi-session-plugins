---
changelogVersion: 1
plugin: 'opencode-session-injector'
version: '1.1.0'
locale: 'zh-CN'
---

## [1.1.0]

### Added

- 为使用 opencode-go 订阅中转的聊天客户端注入 `x-opencode-session`，使同一对话固定在同一 GPU 上并复用缓存。
- 按以下优先级读取会话 ID：已有 `x-opencode-session` 头、WorkBuddy 的 `x-conversation-id` 头、Trae 原生的 `attachments/&lt;24位hex&gt;` 字段、第一个 `<user_input>` 块、或首条用户消息的文本哈希。
- 每个对话使用独立且稳定的 ID，避免共用会话 ID 触发风控。
- 说明 `User-Agent` 是受保护头：真实客户端 UA 应通过渠道级请求头覆盖（`{"*": true, "User-Agent": "{client_header:User-Agent}"}`）恢复，而非本插件。
