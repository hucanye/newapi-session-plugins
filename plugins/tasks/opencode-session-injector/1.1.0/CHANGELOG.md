---
changelogVersion: 1
plugin: 'opencode-session-injector'
version: '1.1.0'
locale: 'en'
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.1.0]

### Added

- Inject `x-opencode-session` for chat clients that use the opencode-go subscription relay, so one conversation stays on the same GPU and keeps its prompt cache.
- Read the session ID from, in order: an existing `x-opencode-session` header, WorkBuddy's `x-conversation-id` header, Trae's native `attachments/&lt;24 hex&gt;` body field, the first `<user_input>` block, or a hash of the first user message.
- Keep every conversation on a distinct, stable ID to avoid the risk control triggered by a shared session ID.
- Document that `User-Agent` is a protected header: restore the real client UA with a channel-level header override (`{"*": true, "User-Agent": "{client_header:User-Agent}"}`), not through this plugin.
