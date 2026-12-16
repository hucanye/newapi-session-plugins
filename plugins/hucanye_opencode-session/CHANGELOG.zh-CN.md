---
changelogVersion: 1
plugin: 'hucanye_opencode-session'
version: '1.1.1'
locale: 'zh-CN'
---

# Changelog

## [1.1.1]

### Fixed

- 使用说明现在要求关闭渠道设置和全局设置里的「透传请求体」，以及「路由转发」里每条路由的「透传」开关：任意一处开启时插件都不会运行，也不会发送会话头。
- 使用说明不再把已有的 `x-opencode-session` 头和 WorkBuddy 的 `x-conversation-id` 头列为会话 ID 来源。网关不会把客户端请求头交给插件，会话 ID 始终来自请求体。
