# Qoder CN ↔ DeepSeek Harness · Fermata v1.2 integration handoff

Implement and validate **only on the user's local Mac**. Do not touch the public `qoder.zone` site and never publish Fermata's bridge token, connection file, raw Agent sessions or user prompts.

Project structure:
- `adapters/dsh/package.json`: DSH installable bundle (`dsh.bundle.patch`).
- `adapters/dsh/cordis.patch.yml`: insert `fermata-dsh-plugin` into a profile.
- `adapters/dsh/src/index.mjs`: native event listeners and per-session finite-state machine.
- `adapters/dsh/src/transport.mjs`: anonymized local authenticated HTTP transport.
- `src/server.mjs`: existing loopback-only service and SSE, now recognizes DSH source.
- `public/*`: existing four original hand-drawn visuals and Companion.
- `tests/dsh-integration.test.mjs`: actual local bridge E2E with synthetic DSH event payloads.

## Action plan for Qoder CLI

1. Unzip the GitHub source ZIP in a normal local directory; `cd fermata-agent-companion`.
2. `node --version` (needs >=20); `npm test` (includes Qoder tests and DSH bridge test); `cd adapters/dsh && npm test && cd ../..`.
3. Start companion in terminal A: `npm start`. Verify `http://127.0.0.1:4173/companion.html` serves content and default is Idle / quiet.
4. Check `dsh --version` and the **actual DSH profile used locally**. Do not guess whether the user runs `web`, `desktop`, or something custom.
5. From repository root, run `dsh plugin --profile <active-profile> add ./adapters/dsh` using user's existing DSH installation. `dsh --profile <active-profile> --dump-config` must include `fermata-dsh-companion` row.
6. Launch a genuine Agent turn in that profile and observe: run → Thinking, tool call → kite, write/edit tool → boat, actual text streaming → plant, status idle → invisible. Test two sessions simultaneously. Do **not** claim Generation when the adapter receives no `text-delta`.
7. Confirm no raw user data leaves DSH (network must only access localhost). Bridge state response must only include enum state, anonymous session source, timestamp and sequence.
8. Unload/reload the plugin to verify event subscriptions and heartbeat are cleaned up. Test service unavailable and restarted.
9. If all pass, open a **separate GitHub repository** for this source and push the source without `.fermata-agent/`, `connection.json`, `.qoder/settings.local.json`, `.env`, or local logs. Do not claim pushed unless GitHub returns a real URL.

## Acceptance criteria

- DSH actually loads the bundle (not just Node mock tests).
- Browser visual reacts to a real DSH tool, not a manually pressed demo button.
- Two Agent sessions don't clear each other, tool calls map to `tool` or `creation`, no unsupported `Generation` inference.
- Idle always blank; no continuous floating visual while AI is inactive.
- Local only, no telemetry, install and uninstall reproducible.
- No new words, decorations, pages or changes to the competition website.

## Known limitations

- Tool write/edit classification is based on tool name only. Files written by a generic shell command will be displayed as Tool Calling, not proven Creation.
- Provider streams may not include `reasoning-delta` or even incremental `text-delta`; classification is evidence-based.
- Real DSH CLI installation is not available in the build container, so live DSH acceptance is not claimed.
