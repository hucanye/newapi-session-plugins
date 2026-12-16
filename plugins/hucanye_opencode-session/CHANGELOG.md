---
changelogVersion: 1
plugin: 'hucanye_opencode-session'
version: '1.1.1'
locale: 'en'
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.1.1]

### Fixed

- The usage guide now says to turn off pass-through request body on the channel and in the global settings, and the per-route pass-through switch under Forwarding Routes. With any of them on, the plugin does not run and no session header is sent.
- The usage guide no longer lists an existing `x-opencode-session` header or WorkBuddy's `x-conversation-id` as session ID sources. The gateway does not pass client headers to plugins, so the ID always comes from the request body.
