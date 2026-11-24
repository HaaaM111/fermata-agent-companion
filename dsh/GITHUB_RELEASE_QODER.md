# Qoder CN GitHub handoff · Fermata Agent Companion

This handoff targets the **local Agent Companion GitHub repository only**. Do not replace the published Fermata magazine website. The online Qoder Site must remain a separate static frontend.

## Directory

Use a clean repository such as:

`~/Desktop/Qoder 大赛/fermata-agent-companion/`

Unzip the **GitHub source** archive into that directory. Do not copy `src/server.mjs`, local credentials, or `.fermata-agent/` to `formata-release/site/` or publish them at `qoder.zone`.

## Pre-release checks

```bash
cd "$HOME/Desktop/Qoder 大赛/fermata-agent-companion"  # adjust
node --version     # must be >= 20
npm test
node --check src/server.mjs
node --check src/hook.mjs
cat .qoder-plugin/plugin.json
cat hooks/hooks.json
```

Run `npm start` in a terminal. Open http://127.0.0.1:4173/companion.html in a Chromium browser, create a floating window, and execute a real Qoder prompt involving a tool read and file edit. Verify the states, and confirm Idle after Stop. If plugin import is not yet enabled in the current CN account, use the manually installed `.qoder/settings.local.json` hooks as documented in README, but **not both modes simultaneously**.

## GitHub publication

Authenticate the official GitHub CLI on the developer's own machine and confirm target account before publishing. Do not invent a repo URL or auto-overwrite an existing repo.

```bash
gh auth status
git init
git add .
git commit -m "feat: Fermata local-first Qoder companion v1.1.0"
gh repo create sakura-qin/fermata-agent-companion --public --source=. --remote=origin --push
```

If the repository already exists, use a normal branch/PR instead; never force push or overwrite user data. Before pushing, verify `git status --short` excludes `.runtime/`, `.fermata-agent/`, `connection.json`, local Qoder settings, secrets and any personal prompt/tool content.

## Packaging and marketplace

`fermata-agent-companion-1.1.0.zip` is the native plugin archive; `.qoder-plugin/plugin.json` is at ZIP root. Qoder client version support and approval by any public marketplace must be verified independently. Do **not** claim marketplace listing before it occurs.

## Qoder CN implementation task

> Work on Fermata's Agent Companion GitHub repository only. Verify Node integration tests, install the plugin via the official Qoder CLI plugin mechanism, test real Hooks inside a trusted Qoder CN project, and capture non-sensitive state transitions for the Qoder Campus competition. Do not push or publish secrets. Do not expose local event APIs to the public website. If installation, authentication or any platform feature is unavailable, report the exact error and preserve the work without inventing a success result.
