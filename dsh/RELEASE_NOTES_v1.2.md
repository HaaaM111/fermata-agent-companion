# Fermata v1.2 · DSH Native Agent Integration

## Added
- Installable DeepSeek Harness Cordis bundle at `adapters/dsh/`.
- Native `agent/status`, `session/event`, `agent/assistant-stream` listeners; four visual states derived from actual observable events.
- Private authenticated loopback transport shared with Qoder; HMAC-anonymous DSH session identifiers.
- Multi-session tool-call tracking and precedence (write/edit → Creation; other tool → Tool Calling).
- Tool return → Thinking; text-delta → Generation; reasoning-delta → Thinking; Agent idle → invisible.
- Session-specific ordered dispatch; native plugin disposer and 20-second idle protection heartbeat.
- DSH contract unit tests plus a running HTTP bridge E2E test.

## Validation performed
- `npm test`: 3 root integration tests + 4 DSH contract tests passed.
- `npm pack ./adapters/dsh --dry-run`: accepted bundle manifest and bundled source files.
- Browser visual smoke in Chromium 1440×900 and 390×844; original kite renders, Idle empties the art stage.

## Not yet verified
- `dsh plugin --profile ... add` in a real user DSH installation (not available in build environment).
- Model-specific and provider-specific reasoning streaming and actual Agent tool execution.
- Native macOS always-on-top window. Browser Document Picture-in-Picture remains best effort.

## Compatibility and behavior caveats
- DSH supplies two Agent lifecycle statuses: `running`, `idle`. The four illustrated states are Fermata's visual interpretations of further events.
- Unknown tools are treated as Tool Calling. Shell commands that modify files may not be recognized as Creation.
- If no `text-delta` is emitted, Generation is not guessed.
- The public Qoder website is completely separate and is not changed in this release.
