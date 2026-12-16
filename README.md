# New API 插件集

一些自用、按 [New API 插件市场规范](https://docs.newapi.ai/zh/docs/plugins/publishing) 组织的插件。支持两种安装方式：

1. **直接贴 URL**（最简单）：把某个 `plugin.js` 的 raw 链接贴进 New API 管理后台 →「插件管理 → 上传插件 → 从 URL 导入」。
2. **提交官方市场**：目录结构已符合 `QuantumNous/new-api-plugins` 约定，可直接发 PR。

raw 安装链接（仓库 public 后即可直接用）：

```
https://raw.githubusercontent.com/canye/newapi-session-plugins/main/plugins/tasks/opencode-session-injector/1.1.0/plugin.js
```

若你的 GitHub 用户名不是 `canye`，把链接里的 `canye` 换成实际用户名即可。

## 插件列表

### [OpenCode Session Injector](plugins/tasks/opencode-session-injector/README.zh-CN.md) `1.1.0`

给 opencode-go 订阅中转的聊天请求注入 `x-opencode-session`，让同一对话固定到同一 GPU 复用提示词缓存、每对话独立 ID 规避风控。

- 会话 ID 来源：已有 session 头 → WorkBuddy 的 `x-conversation-id` → Trae body 里的 24 位 hex → `<user_input>` 哈希 → 首条消息哈希
- 只改 `x-opencode-session`，不碰 `User-Agent`（受保护头）：真实 UA 请在渠道的「请求头覆盖」里配 `{"*": true, "User-Agent": "{client_header:User-Agent}"}`
- 已验证在「透传请求体」「透传请求头」都开启时正常工作

详细安装与配置见 [中文 README](plugins/tasks/opencode-session-injector/README.zh-CN.md) / [English](plugins/tasks/opencode-session-injector/README.md)。

## 仓库结构

```
plugins/tasks/<key>/<version>/plugin.js    # 单文件插件（发布后不可变）
plugins/tasks/<key>/<version>/CHANGELOG.md # 每个版本必需
plugins/tasks/<key>/README.md              # 使用说明
```

目录名 `key` / `version` 必须与插件编译后的 `meta.key` / `meta.version` 一致。

## 许可证

[MIT](LICENSE)
