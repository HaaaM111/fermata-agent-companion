# Fermata Agent Companion v1.1.0 — release candidate

## Verified in this environment

- Native Qoder plugin package layout is valid: one `.qoder-plugin/plugin.json` at ZIP root, `hooks/hooks.json` uses the official `${QODER_PLUGIN_ROOT}` convention.
- Node.js integration test starts the actual local server, spawns the actual Hook script with Qoder-style JSON through stdin, and validates transitions Thinking → Tool → Creation → Thinking → Idle.
- Multi-session stop isolation and idle-on-timeout verified.
- Server-Sent Events stream verified with a live listener (Idle → Thinking observed).
- Runtime token authentication, Host and Origin checks, bad state and illegal path rejection verified.
- Project Hook installer preview, backup, idempotence and uninstall verified.
- All project JavaScript syntax and four SVG assets parse.

## Not verified here

- Native Qoder CN installed-plugin lifecycle inside the user's own Qoder CLI/IDE (this runtime does not include `qodercn` or the user's auth session).
- True browser visual acceptance in this restricted container (local HTTP navigation is blocked by administrator policy). The `tests/browser_smoke.py` test is provided for a local Chromium/Playwright environment.
- macOS always-on-top behavior outside supported browser Document Picture-in-Picture.
- GitHub publication / Qoder marketplace approval (no repo creation action is available here).

## Functional constraints

- `generation` is explicit/manual until a provider supplies reliable streaming-specific signals.
- With multiple active sessions, the visual state follows the most recently updated active session and never exposes raw session IDs.
- Runtime data remains on the user's own computer (`~/.fermata-agent/`) and must not be deployed with the public Fermata Sites frontend.
