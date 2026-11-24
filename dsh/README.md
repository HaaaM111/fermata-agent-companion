# Fermata Agent Companion v1.2 — Qoder + DSH

Native **DeepSeek Harness Cordis** and **Qoder CN Hooks** drive the same original four illustrations through a privacy-minimized local bridge.

**For DSH:** see [DSH adapter README](adapters/dsh/README.md) and [Qoder live-install handoff](DSH_QODER_HANDOFF.md). The adapter is a real `dsh.bundle` with native `ctx.on()` event handlers, not a polling demo.

From this project root: `npm test`, then `npm start`; add `./adapters/dsh` to the DSH profile you actually use. The public website does not host this local bridge.

---

# Fermata — Agent Companion

*A quiet, hand-drawn presence for observable AI work.*  
By **Soft Interval Studio** · MIT · v1.1.0

Fermata is a **local-first Qoder CN plugin**, not a simulated loading animation. When a Qoder Agent receives a prompt, invokes a tool, writes a file, or stops, a small original hand-drawn illustration responds. Idle means no artwork is displayed.

## What it really does

| Observable event | Visual state |
|---|---|
| UserPromptSubmit | Thinking — unfinished handwritten page |
| PreToolUse (read/search/terminal) | Tool Calling — Wind Messenger kite |
| PreToolUse (Write/Edit/ApplyPatch) | Creation — original double-sail paper boat |
| PostToolUse / PostToolUseFailure | Thinking, while Agent can continue |
| Stop / StopFailure / SessionEnd | Idle, fully hidden |
| Explicit manual `generation` | Generation — four-leaf growing plant |

Qoder Hooks cannot tell us what a model is *internally* thinking, how far it is from finishing, or whether it is actually generating output between lifecycle events. No percentage or countdown is invented.

## Install as a native Qoder CN plugin (recommended)

Requirements: Qoder CN CLI/IDE with Hooks enabled; Node.js **20+**; a **trusted workspace**.

1. Download the `fermata-agent-companion-1.1.0.zip` package (plugin manifest at ZIP root), then **import it as a local Plugin** in Qoder CN Settings → Plugins. Alternatively, clone this repository and launch Qoder CLI with `--plugin-dir /absolute/path/to/this/repo`, if supported by your Qoder CN version. Check `qodercn plugins --help` for installation options.
2. Run the local event service **in a separate terminal**, from the installed plugin/repository directory:

```bash
npm start
```

3. Open **http://127.0.0.1:4173/companion.html**. Click **Open floating companion** on a Chromium browser that supports Document Picture-in-Picture. On unsupported browsers it opens a normal window, which may not remain on top.
4. Restart/reload Qoder after enabling the plugin if it was already open. Submit a prompt and trigger a tool: the illustration should follow real Hooks. The local server listens only on `127.0.0.1`. The public magazine site is independent and does not receive your local Agent events.

**Important:** do not separately run the manual installer below if the native plugin's Hooks are active; that would install duplicate event handlers.

## Manual project-local Hooks (alternative to native plugin)

Use this if Qoder cannot load the native plugin package. From this repository root:

```bash
node src/install-hooks.mjs --project "/absolute/path/to/your/qoder-project"
node src/install-hooks.mjs --project "/absolute/path/to/your/qoder-project" --write
```

The first command prints proposed `.qoder/settings.local.json` Hooks **without modifying anything**. The second explicitly writes them, preserving other Hooks and making a timestamped backup. To uninstall only Fermata's manual definitions:

```bash
node src/install-hooks.mjs --project "/absolute/path/to/your/qoder-project" --uninstall
```

Make sure the workspace is trusted; Qoder may not run project-local hooks in untrusted projects. Restart the Qoder client if config changes are not picked up immediately.

## Test live functionality

```bash
npm test                             # local server + spawned actual hook subprocesses
node src/emit.mjs thinking          # explicit local test
node src/emit.mjs tool
node src/emit.mjs generation        # manual only (not inferred from Qoder hooks)
node src/emit.mjs idle
```

The CLI Hook adapter reads Qoder's event JSON from stdin, forwards **only a visual state and a short HMAC session handle**, never prompt text, file paths, tool parameters, model output, transcripts, or raw session IDs. It always exits successfully so the companion never blocks your Agent. A 120s stale-event timeout clears abandoned sessions. Multiple sessions are tracked independently, and stopping one does not clear the others.

## Privacy and security

- No API key, paid library, account, cloud backend, database, telemetry, or external event relay.
- Loopback-only HTTP and SSE. Host/Origin/Fetch Metadata restrictions reduce cross-site access.
- Writes require a random 256-bit local token kept in `~/.fermata-agent/connection.json` with owner-only permissions, **outside the plugin directory**. No credentials are committed to Git.
- Qoder events are reduced to an enum and an ephemeral per-session HMAC before forwarding.
- Static website, public `qoder.zone` site and local Companion are separate by design.
- A browser Picture-in-Picture window is not a native desktop-wide transparent overlay; support varies by browser and operating system.

## Project layout

```text
.qoder-plugin/plugin.json   Qoder plugin manifest
hooks/hooks.json            Native Qoder lifecycle hooks
src/hook.mjs               Passive privacy-minimized Hook adapter
src/server.mjs             Loopback HTTP and Server-Sent Events bridge
src/runtime.mjs            Stable per-user runtime path
src/install-hooks.mjs      Optional opt-in project-local installer
src/emit.mjs               Manual signal / integration API example
public/companion.html      Control and live preview
public/overlay.html        Quiet floating visual window
public/assets/svg/         Original editable art masters
tests/                     Server, Hook and installer tests
```

## Status and limits

The local integration is tested by spawning actual Hook adapter processes with Qoder-shaped JSON and observing browser-facing state transitions. It has **not yet been installed and verified inside the user's logged-in Qoder CN IDE/CLI** and has not been submitted to the Qoder public marketplace. It is a usable native plugin package and GitHub-ready repository, not a claim of marketplace approval.

Official references: [Qoder CN Plugins](https://docs.qoder.cn/en/cli/plugins-reference) · [Qoder CN Hooks](https://docs.qoder.cn/en/cli/hooks-reference) · [Qoder Plugins packaging](https://docs.qoder.cn/en/qoder-plugins).
