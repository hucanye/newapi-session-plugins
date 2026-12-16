---
translations:
  zh-CN: README.zh-CN.md
---
# OpenCode Session Injector

A New API request-processing plugin that injects `x-opencode-session` into chat requests going to an opencode-go subscription relay. It keeps each conversation pinned to one upstream session so the relay reuses the prompt cache, while giving every conversation its own stable ID to avoid the risk control triggered by a shared session ID.

## What it does

The opencode-go subscription endpoint needs `x-opencode-session` to route one conversation to the same GPU and reuse its cache. Many chat clients do not send this header. This plugin derives a stable session ID from the request body and writes the header before the request goes upstream.

Session ID source priority:

1. A 24-hex ID after `attachments/` in the request body (Trae's native session ID).
2. The first `<user_input>` block in the body — hashed into a stable UUID v4.
3. Otherwise, a hash of the first user message text.

A hook never sees the client's own request headers, so the plugin cannot reuse a header the client sends, such as WorkBuddy's `x-conversation-id`. Clients that send their own `x-opencode-session` (ZCode, Claude Code) are handled by the channel's header override instead; see Channel settings.

## Setup

The plugin injects the header only when every item below holds. A single pass-through switch left on is enough to silence it.

1. Install the plugin from the marketplace, or upload `plugin.js` in Plugin Manager, then enable it.
2. Admin → Request Processing: add an instance, select this plugin, enable it, and bind it to the channel that points at the opencode-go relay (or mark it as global, or for a group). An empty model list means every model.
3. Turn off request body pass-through at all three levels. They are the same switch:
   - Global settings, Global Model Configuration: "Enable Request Passthrough".
   - Channel quick options: "Pass Through Body".
   - Channel settings → Forwarding Routes: "Pass-through" of the route that chat requests hit.

With any of them on, New API forwards the body unchanged and does not run the `outbound` stage, so the plugin injects nothing.

## Channel settings

Use a normal OpenAI-compatible channel pointed at your opencode-go relay.

The header override does not decide whether the plugin works. The plugin writes `x-opencode-session` itself, and the override replaces it only when it produces a header of the same name. Recommended:

```json
{
  "*": true,
  "User-Agent": "{client_header:User-Agent}"
}
```

`"*": true` forwards the client's own headers. The channel's quick switch "Pass Through Request Headers" is a shortcut for this rule.

| | "Pass Through Request Headers" on | off |
| --- | --- | --- |
| Trae, WorkBuddy and other clients that do not send `x-opencode-session` | the ID derived by the plugin | the ID derived by the plugin |
| ZCode, Claude Code and other clients that send their own `x-opencode-session` | the client's own ID, which replaces the derived one | the ID derived by the plugin |
| Real client `User-Agent` | forwarded | forwarded only by the explicit `User-Agent` line above |

Never give `x-opencode-session` a fixed value in the header override: every conversation would then share one ID.

## Verify

Send a real request through the gateway. The admin "test connection" button skips client-header-based overrides.

1. **The plugin ran.** With debug logging on, the log shows a line starting with `[plugin:hucanye_opencode-session@`. Trae requests read `BODY hex`. When the request log or a dry run shows this instance as `unchecked`, a pass-through switch is still on.
2. **The header was sent.** The upstream log shows `x-opencode-session`, unchanged within one conversation and different between conversations, and cache reads grow across turns.
3. **The header is the plugin's.** In the request log, the plugin's record carries a `headers.overridden` field. When `x-opencode-session` is not listed there, the upstream got the derived ID.

## Limits

- Requires new-api v1.0.0-rc.50 or later.

## License

MIT
