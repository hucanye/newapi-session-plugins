// OpenCode Session Injector — New API request-processing plugin (apiVersion 1)
//
// Purpose: inject x-opencode-session before the request is sent upstream, so
// opencode-go schedules one conversation onto the same GPU and reuses its
// prompt cache, while keeping every conversation on a distinct ID to avoid
// shared-session risk control.
//
// Session ID source priority:
//   1. x-opencode-session queued by an earlier instance -> pass through
//   2. x-conversation-id queued by an earlier instance  -> reuse it
//   3. attachments\<24 hex> in body (Trae)     -> native Trae session ID
//   4. first <user_input> text in body         -> stable UUID v4 hash
//   5. otherwise -> hash of the first user message text
//
// The host never shows a hook the client's own request headers: req.headers
// holds only what earlier instances queued with header.patch. So a client that
// sends x-opencode-session or x-conversation-id itself is not handled here. It
// is handled by the channel's header override: "*": true forwards the client's
// headers after this plugin's, so the client's own value wins.
//
// header.patch runs in the outbound stage only, and that stage does not run
// when "pass request body" is on (channel or global setting): New API forwards
// the body unchanged and the plugin injects nothing. Keep that setting off.
//
// User-Agent is left alone: a hook cannot read the client's UA, so it cannot
// forward the real one. The channel's header override ("*": true) does that.
//
// Install: Plugin Manager -> Upload -> paste this file -> enable ->
// Request Processing -> add instance and bind it to the channel.
//
// Request-processing plugin: exporting outbound marks this as a transform
// plugin. scope is optional; omitting it means no model/channel restriction.
// "Skip/reject on error" is an instance-level setting, not a meta field.
// The key must stay <GitHub user>_<name> (at most 30 characters): the
// community marketplace fixes it after the first release.

export const meta = {
  apiVersion: 1,
  key: "hucanye_opencode-session",
  name: { en: "OpenCode Session Injector", zh: "OpenCode 会话注入" },
  version: "1.1.1",
  author: { name: "hucanye" },
  description: {
    en: "opencode-go session affinity and prompt-cache reuse for chat clients",
    zh: "opencode-go 会话保持与提示词缓存复用，兼容多种聊天客户端",
  },
};

const HEX24 = /attachments[\\/]([0-9a-f]{24})/i;
const USER_INPUT = /<user_input>([\s\S]*?)<\/user_input>/;

function stableUuid(hex32) {
  return (
    hex32.slice(0, 8) +
    "-" +
    hex32.slice(8, 12) +
    "-4" +
    hex32.slice(13, 16) +
    "-a" +
    hex32.slice(17, 20) +
    "-" +
    hex32.slice(20, 32)
  );
}

// Pure-JS fallback hash (used when host utils is unavailable), djb2 variant,
// 32 hex chars. Only for session-ID stability, not for security.
function fallbackHash32(str) {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c + (h2 << 5), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0") +
    (Math.imul(h1 ^ h2, 0xc2b2ae35) >>> 0).toString(16).padStart(8, "0") +
    ((h1 + h2) >>> 0).toString(16).padStart(8, "0");
}

function sha256hex(str) {
  try {
    if (typeof utils !== "undefined" && typeof utils.sha256 === "function") {
      return utils.sha256(str, "hex");
    }
  } catch (_) {}
  return fallbackHash32(str);
}

// Recursively walk every string in the body (Trae hides its session ID deep
// inside nested content blocks).
function walkStrings(value, visit, depth) {
  depth = depth || 0;
  if (depth > 12) return;
  if (typeof value === "string") { visit(value); return; }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) walkStrings(value[i], visit, depth + 1);
    return;
  }
  if (value && typeof value === "object") {
    for (const k of Object.keys(value)) walkStrings(value[k], visit, depth + 1);
  }
}

function derive(body, ctx) {
  // 1. Trae native session ID: 24 hex chars after an attachments path
  let native = null;
  walkStrings(body, (s) => {
    if (native) return;
    const m = HEX24.exec(s);
    if (m) native = m[1].toLowerCase();
  });
  if (native) return { id: native, src: "BODY hex" };

  // 2. First <user_input> (Trae accumulates history each turn; the first is
  //    the stable conversation fingerprint)
  let firstInput = null;
  walkStrings(body, (s) => {
    if (firstInput) return;
    const m = USER_INPUT.exec(s);
    if (m) firstInput = m[1].trim();
  });

  // 3. Fallback: text of the first user message
  let userText = firstInput;
  if (!userText) {
    const msgs = (body && (body.messages || body.input)) || [];
    for (const m of msgs) {
      if (m && m.role === "user") {
        let c = m.content;
        if (Array.isArray(c)) {
          c = c.map((x) => (x && typeof x.text === "string" ? x.text : "")).join("");
        }
        userText = String(c == null ? "" : c).trim();
        break;
      }
    }
  }

  const tokenId = ctx.token && ctx.token.id != null ? String(ctx.token.id) : "";
  const seed =
    (userText || JSON.stringify(body || {}).slice(0, 2000)) +
    "|" + tokenId + "|" + (ctx.model || "");
  return {
    id: stableUuid(sha256hex(seed).slice(0, 32)),
    src: firstInput ? "INPUT hash" : "HASH",
  };
}

// Case-insensitive request-header lookup (header name casing varies by
// client/proxy).
function getHeader(headers, name) {
  if (!headers) return "";
  if (headers[name]) return headers[name];
  const lower = name.toLowerCase();
  for (const k of Object.keys(headers)) {
    if (k.toLowerCase() === lower) return headers[k];
  }
  return "";
}

export function outbound(ctx, req) {
  const headers = req.headers || {};
  const set = {};
  let tag = "";
  let err = "";

  // ---- session ID ----
  // 1. Queued by an earlier instance -> do not rewrite.
  if (getHeader(headers, "x-opencode-session")) {
    tag = "PASS";
  } else {
    // 2. Conversation ID queued by an earlier instance -> reuse directly.
    const conv = getHeader(headers, "x-conversation-id");
    if (conv) {
      set["x-opencode-session"] = conv;
      tag = "HEAD conv";
    } else {
      // 3-5. Derive from the body (Trae hex / user_input hash / fallback).
      try {
        const r = derive(req.body, ctx);
        set["x-opencode-session"] = r.id;
        tag = r.src;
      } catch (e) {
        // Without this the request goes out with no session header and the
        // log gives no clue why.
        tag = "ERR";
        err = e && e.message ? e.message : e;
      }
    }
  }

  // Note: User-Agent is left to the channel's header override. A hook cannot
  // read the client's UA, so it cannot forward the real one.

  try {
    if (typeof console !== "undefined" && console.log && tag) {
      console.log("[hucanye_opencode-session] " + tag + (err ? " (" + err + ")" : "") +
        " -> " + JSON.stringify(set));
    }
  } catch (_) {}

  if (Object.keys(set).length === 0) {
    return { action: "continue" };
  }
  return {
    action: "continue",
    effects: [{ type: "header.patch", set }],
  };
}
