# Fermata for DeepSeek Harness (DSH)

A **native Cordis bundle** that drives the local-only Fermata animated companion using actual DeepSeek Harness events. It never reads or forwards prompts, model text, source code, tool arguments, or tool output.

## Supported event semantics

| DSH event | Visual state | When |
|---|---|---|
| `agent/status: running` | Thinking | Agent starts driving |
| `agent/assistant-stream` → `reasoning-delta` | Thinking | Only when emitted by the model |
| `agent/assistant-stream` → `text-delta` | Generation | Only when a real text stream is emitted |
| `session/event` → `tool/call` | Tool Calling | Wind Messenger kite; persists while tool active |
| `session/event` → `tool/call` with a recognized file-write/edit tool name | Creation | Dual-sail boat; not inferred from shell arguments |
| `session/event` → `tool/result` | Thinking | Returns after the last active tool completes |
| `agent/status: idle` | Idle | Artwork clears completely |

DSH does *not* have four native `agent/status` values. `running`/`idle` are lifecycle facts; the four visual categories are Fermata's own derived mapping. When several tools overlap, Creation wins if any is a write-like tool, otherwise Tool Calling remains active until the last result. Each Agent session is tracked separately; stale log replay cannot wake an idle session. See `src/index.mjs`.

## Install (local checkout)

Requirements: Node.js 20+, a working DeepSeek Harness CLI, and the Fermata local bridge from the **parent** repository. This adapter does not bundle a webserver or an LLM.

From the **parent repository root**:

```bash
npm test
npm start
```

Open **http://127.0.0.1:4173/companion.html**. In a second terminal, from the same repository root:

```bash
dsh plugin --profile web add ./adapters/dsh
dsh --profile web --dump-config
# Use your normal DSH web profile; start/run DSH from its own CLI or desktop UI.
```

If your DSH installation uses a different profile (for instance `desktop`), replace `web` with that profile name in *both* commands. Run an Agent turn and watch Fermata. Installing this bundle into a different profile from the one you actually use will not activate it there.

To remove it:

```bash
dsh plugin --profile web remove fermata-dsh-plugin
```

If you install the adapter as a separate package, ensure the Fermata local bridge has already been started separately; the plugin intentionally remains passive if the bridge is unavailable.

## Privacy and safety

- Local HTTP **127.0.0.1 only**, with an ephemeral token and strict origin / Host checks. The bridge uses SSE to update a browser opened on the same machine.
- The adapter receives DSH event envelopes but reads only `agent.session.id`, `session.header.id`, `event.type`, tool name/call ID, stream **chunk type** and lifecycle status. It does not read `frame.chunk.text`, raw `arguments`, tool result content, or model history.
- The original session ID is HMACed with the local bridge token, rotated each bridge start.
- No cloud endpoints, DSH account tokens, model keys or external telemetry.
- If Fermata is not running, the adapter silently skips visual updates without delaying the Agent.
- Idle clears the illustration. A 20-second heartbeat keeps a long legitimate turn alive; the bridge's own timeout protects against crashes.
- This **does not** install a desktop always-on-top native application; the companion provides Document Picture-in-Picture where supported and a popup fallback.

## Tests

```bash
npm test  # inside this adapters/dsh folder: mock Cordis event contract
```

At the repository root, `npm test` includes an end-to-end localhost bridge test. Testing a real `dsh` executable and model run on the user's machine remains a **separate acceptance step**; this environment does not have DSH installed. An operational validation requires observing live agent status, a real tool call and tool result, text streaming, and the idle transition.

## Official API references

- [DSH extension cookbook](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/cookbook/extension-cookbook.md)
- [DSH event system](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/framework/events.md)
- [DSH bundle packaging](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.md)
- [DSH source-level AgentStatus](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/core/agent/src/runtime-types.ts)
