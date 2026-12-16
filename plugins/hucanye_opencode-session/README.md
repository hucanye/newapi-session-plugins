---
translations:
  zh-CN: README.zh-CN.md
---
# OpenCode Session Injector

A New API request-processing plugin that injects `x-opencode-session` into chat requests going to an opencode-go subscription relay. It keeps each conversation pinned to one upstream session so the relay reuses the prompt cache, while giving every conversation its own stable ID to avoid the risk control triggered by a shared session ID.

## What it does

The opencode-go subscription endpoint needs `x-opencode-session` to route one conversation to the same GPU and reuse its cache. Many chat clients do not send this header. This plugin derives a stable session ID and writes the header before the request goes upstream.

Session ID source priority:

1. A 24-hex ID after `attachments/` in the request body (Trae's native session ID).
2. The first `<user_input>` block in the body — hashed into a stable UUID v4.
3. Otherwise, a hash of the first user message text.

A hook never sees the client's own request headers, so the plugin cannot reuse a header the client sends. Clients that send their own `x-opencode-session` (ZCode, Claude Code) are covered by the channel's header override instead: `"*": true` forwards their header, which replaces the value derived here.

The plugin does not read or change `User-Agent`: it cannot see the client's headers. See Channel settings.

## Install

1. Install the plugin from the marketplace, or upload `plugin.js` in Plugin Manager, then enable it.
2. Admin → Request Processing → add an instance, select this plugin, and bind it to the channel that points at the opencode-go relay.
3. No model or channel restriction is declared; limit it through the instance scope if needed.

## Channel settings

Use a normal OpenAI-compatible channel pointed at your opencode-go relay.

**Turn off "pass request body"**, on the channel and in the global settings, and turn off the per-route "Pass-through" switch under "Forwarding Routes". With any of them on, New API forwards the body unchanged, does not run the `outbound` stage, and the plugin injects nothing.

Recommended header override:

```json
{
  "*": true,
  "User-Agent": "{client_header:User-Agent}"
}
```

`"*": true` forwards the client's own headers. The channel's quick switch "Pass Through Request Headers" is a shortcut for this rule. It changes two things for this plugin:

- Clients that send their own `x-opencode-session` (ZCode, Claude Code) keep it: the forwarded header replaces the ID derived here. With the rule off, they get the derived ID instead.
- The real client `User-Agent` reaches the upstream. With the rule off, that needs the explicit `User-Agent` line above; without either, the upstream sees New API's own default UA.

The ID this plugin derives and injects does not depend on the rule. Clear any parameter overrides that would rewrite the request body.

## Verify

Send a real request through the gateway and check the upstream log (not the admin "test connection" button, which skips client-header-based overrides):

- `x-opencode-session` is present and stays the same within a conversation, and differs across conversations.
- The upstream sees a `200` and prompt-cache reads grow across turns.

With debug logging on, the plugin logs the chosen source, e.g. `[hucanye_opencode-session] BODY hex -> {...}`. When the request log or a dry run shows this instance as `unchecked`, "pass request body" is on and the plugin did not run.

## Limits

- Requires new-api v1.0.0-rc.50 or later.

## License

MIT
