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

- The usage guide now says to turn off request body pass-through at all three levels: the global "Enable Request Passthrough" switch, the channel's "Pass Through Body" switch and the per-route "Pass-through" switch. With any of them on, the plugin does not run and no session header is sent.
- The usage guide no longer lists an existing `x-opencode-session` header or WorkBuddy's `x-conversation-id` as session ID sources. The gateway does not pass client headers to plugins, so the ID always comes from the request body.
- The usage guide now gives the complete setup list, shows what each kind of client ends up with under the channel's header override, and explains how to confirm that the plugin ran.
