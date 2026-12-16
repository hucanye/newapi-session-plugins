# New API 插件集

一些自用、按 New API [社区插件市场](https://www.newapi.ai/zh/community)约定组织的插件。两种安装方式：

1. **社区插件市场**：在 New API 管理后台的插件市场里用插件码安装。
2. **直接贴 URL**：把某个 `plugin.js` 的 raw 链接贴进 New API 管理后台 →「插件管理 → 上传插件 → 从 URL 导入」。

raw 安装链接（仓库已 public，可直接用）：

```
https://raw.githubusercontent.com/hucanye/newapi-session-plugins/main/plugins/hucanye_opencode-session/plugin.js
```

## 插件列表

### [OpenCode Session Injector](plugins/hucanye_opencode-session/README.zh-CN.md) `1.1.0`

给 opencode-go 订阅中转的聊天请求注入 `x-opencode-session`，让同一对话固定到同一 GPU 复用提示词缓存、每对话独立 ID 规避风控。

- 会话 ID 来源：已有 session 头 → WorkBuddy 的 `x-conversation-id` → Trae body 里的 24 位 hex → `<user_input>` 哈希 → 首条消息哈希
- 只改 `x-opencode-session`，不碰 `User-Agent`（受保护头）：真实 UA 请在渠道的「请求头覆盖」里配 `{"*": true, "User-Agent": "{client_header:User-Agent}"}`
- 已验证在「透传请求体」「透传请求头」都开启时正常工作

详细安装与配置见 [中文 README](plugins/hucanye_opencode-session/README.zh-CN.md) / [English](plugins/hucanye_opencode-session/README.md)。

## 仓库结构

```
plugins/<key>/plugin.js       # 单文件插件
plugins/<key>/README.md       # 使用说明（README.zh-CN.md 为中文版）
plugins/<key>/CHANGELOG.md    # 当前版本的发布说明（CHANGELOG.zh-CN.md 为中文版）
```

社区市场的约定：

- 每个插件一个目录，目录名与 `meta.key` 一致。key 必须是 `<GitHub 用户名>_<名称>`，不超过 30 个字符，首次发布后不能更改。
- `README.md`、`CHANGELOG.md` 必须和 `plugin.js` 放在同一目录。
- 版本靠 tag 标记：`plugins/<key>/v<版本号>`，版本号必须与 `meta.version` 一致。已发布的版本不可更改，修改请升版本号、更新 CHANGELOG 后打新 tag。

## 许可证

[MIT](LICENSE)
