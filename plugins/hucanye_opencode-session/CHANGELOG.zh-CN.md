---
changelogVersion: 1
plugin: 'hucanye_opencode-session'
version: '1.1.1'
locale: 'zh-CN'
---

# Changelog

## [1.1.1]

### Fixed

- 使用说明现在要求关闭三个层级的请求体透传开关：全局的「启用请求透传」、渠道的「透传请求体」、以及「路由转发」里路由级的「透传」。任意一处开启时插件都不会运行，也不会发送会话头。
- 使用说明不再把已有的 `x-opencode-session` 头和 WorkBuddy 的 `x-conversation-id` 头列为会话 ID 来源。网关不会把客户端请求头交给插件，会话 ID 始终来自请求体。
- 使用说明现在给出了完整的设置清单、各类客户端在渠道请求头覆盖下最终使用的会话 ID，以及确认插件已经运行的方法。
