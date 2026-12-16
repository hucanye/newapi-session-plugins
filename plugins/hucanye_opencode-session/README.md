---
translations:
  zh-CN: README.zh-CN.md
---
# OpenCode Session Injector

A New API request-processing plugin that injects `x-opencode-session` into chat requests going to an opencode-go subscription relay. It keeps each conversation pinned to one upstream session so the relay reuses the prompt cache, while giving every conversation its own stable ID to avoid the risk control triggered by a shared session ID.

## What it does

The opencode-go subscription endpoint needs `x-opencode-session` to route one conversation to the same GPU and reuse its cache. Many chat clients do not send this header. This plugin derives a stable session ID and writes the header before the request goes upstream.

Session ID source priority:

1. An existing `x-opencode-session` header — passed through unchanged (e.g. ZCode, Claude Code).
2. The `x-conversation-id` header (WorkBuddy) — reused as-is, each conversation stays independent.
3. A 24-hex ID after `attachments/` in the request body (Trae's native session ID).
4. The first `<user_input>` block in the body — hashed into a stable UUID v4.
5. Otherwise, a hash of the first user message text.

The plugin does not modify `User-Agent`: it is a protected header that `header.patch` cannot rewrite. See Channel settings for restoring the real client UA.

## Install

1. Install the plugin from the marketplace, or upload `plugin.js` in Plugin Manager, then enable it.
2. Admin → Request Processing → add an instance, select this plugin, and bind it to the channel that points at the opencode-go relay.
3. No model or channel restriction is declared; limit it through the instance scope if needed.

## Channel settings

Use a normal OpenAI-compatible channel pointed at your opencode-go relay. Recommended header override so the upstream also sees the real client UA (New API drops it when rebuilding the upstream request; this channel-level placeholder is the reliable fix, not the plugin):

```json
{
  "*": true,
  "User-Agent": "{client_header:User-Agent}"
}
```

Keep `"*": true` so `x-opencode-session` and other headers are forwarded. Clear any parameter overrides that would rewrite the request body.

Verified to work with both "pass request body" and "pass request headers" enabled. If your setup differs, disable "pass request body" so the `outbound` stage runs.

## Verify

Send a real request through the gateway and check the upstream log (not the admin "test connection" button, which skips client-header-based overrides):

- `x-opencode-session` is present and stays the same within one conversation, and differs across conversations.
- The upstream sees a `200` and prompt-cache reads grow across turns.

Plugin logs print the chosen source, e.g. `[hucanye_opencode-session] HEAD conv -> {...}`.

## Limits

- Requires new-api v1.0.0-rc.50 or later.

## License

MIT
