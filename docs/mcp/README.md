# MCP Configuration

This directory holds **opt-in MCP blocks** the repo does not enable, one template per supported host, plus the DBHub example and the long-form per-host syntax guide. The servers the repo actually runs are not here: they live in the committed configs below, one per host.

## Runtime configs committed in this repo

The boilerplate runs on every harness in `HARNESSES` (`cli/lib/harness-selection.ts`) from one source (`AGENTS.md` + `.agents/skills/`, see `.agents/instructions/agent-harnesses.md` §5.5). The MCP inventory is the one surface that genuinely differs per host, so it exists once per format, committed, with the same server set on every host: whatever `.mcp.json` declares. Only LOCAL (stdio) servers are committed; web search is connected at harness level (see [Capabilities](#capabilities-not-server-names)).

| Harness             | Committed config     | How a server gets its `.env` values                     | How to open it                |
| ------------------- | -------------------- | ------------------------------------------------------- | ----------------------------- |
| Claude Code         | `.mcp.json`          | the `.env` loader, `--filter` = the names it reads      | `claude`, or the desktop app  |
| OpenCode            | `opencode.jsonc`     | the same loader, same filter                            | `opencode`                    |
| Codex CLI + Desktop | `.codex/config.toml` | the same loader, same filter, `startup_timeout_sec = 30` | `codex`, or Codex Desktop     |
| Pi                  | `.pi/mcp.json`       | the same loader, same filter                            | `pi` (then `/trust`)          |
| Antigravity         | `.agents/mcp_config.json` | the same loader, same filter, no `type` key, a remote server uses `serverUrl` | `agy` (trust the workspace)   |
| Copilot CLI         | `.github/mcp.json`   | the same loader, same filter, `"type": "local"`, `"tools": ["*"]` | `copilot` (trust the folder)  |

`bun run agents:compat:check` normalizes the files of the harnesses in use into one shape (transport, command, args, url, env vars, enabled) and compares them; a server behind the loader is read as its own command, with its `--filter` as its `.env` dependencies. The canonical set is whatever `.mcp.json` declares: a server missing from another host, present in one host only, or depending on a different set of `.env` variables, fails the check (it runs inside `repo:check` and the pre-push hook). The servers the boilerplate ships (`KNOWN_MCP_IDS` in `cli/lib/agent-compatibility-contracts.ts`) additionally get a strict per-host shape check when the project declares them; a project that declares a different set passes on the generic check alone. `.codex/config.toml` is read only in a repository Codex trusts; `bun run setup:doctor` warns about that.

### Pi

Open it bare in the repo folder: `pi`. Pi's project trust gates `.agents/skills`, `.pi/mcp.json` and `.pi/extensions`: an untrusted folder gets `AGENTS.md` and nothing else, so run `/trust` inside Pi (`bun run setup:doctor` reports the trust state). `.pi/mcp.json` is Claude's `mcpServers` shape plus `"exposure": "deferred"` and a one-line `description` per server; with deferred exposure the capabilities below resolve by tool-name suffix, hyphens becoming underscores (`query-docs` is `query_docs`).

- **User-level servers:** `pi mcp add <name> --url <url>` stores the server in `~/.pi/agent/mcp.json`; set `"exposure": "deferred"` on it too.
- **Engram** is connected by hand once per machine, because `engram setup` does not name Pi: `pi mcp add engram --exposure deferred -- engram mcp --tools=agent`.
- **Runtime state:** Pi packages write loops, tasks and subagents under `.pi/`. `.gitignore` ignores `.pi/*` and allowlists `mcp.json`, `settings.json`, `SYSTEM.md`, `APPEND_SYSTEM.md`, `extensions/`, `skills/`, `prompts/` and `themes/`.
- **Secret block:** a seatbelt, not a boundary. Pi has no deny config and no approvals; the adapter `.pi/extensions/agentic-dev.js` refuses direct reads of `.env*` (except `.env.example` and `*.schema`), `.auth/**` and `.claude/settings.local.json`, the commands `printenv`, bare `env` and `varlock printenv|reveal`, and drops secret-file lines from `grep` output. shell commands that read a secret file (`cat .env`, `cp .env /tmp`, `base64 < .env`) are refused too, while a command that reaches the file through a name it never spells passes, and an untrusted session has no block. Critical Rule #1 is what binds. Design record: `.context/ADR/ADR-0022-pi-as-a-declared-harness.md`.

### Antigravity

Open it bare in the repo folder: `agy` (the CLI), the desktop App or an ACP client. Antigravity reads `AGENTS.md` and `.agents/skills/` natively, and it reads neither `CLAUDE.md` nor `.claude/`. `.agents/mcp_config.json` is Claude's `mcpServers` shape with no `type` key; a remote server uses `serverUrl` (streamable HTTP only), and `.mcp.json` is not read. The CLI asks to trust the workspace before indexing it, and the App blocks the workspace MCP and hooks until it is trusted (`trustedWorkspaces` in `~/.gemini/antigravity-cli/settings.json`; the CLI behavior is unverified, `bun run setup:doctor` reports the state apart from file correctness).

- **Install** with `curl -fsSL https://antigravity.google/cli/install.sh | bash` (macOS and Linux) or `irm https://antigravity.google/cli/install.ps1 | iex` (Windows); the binary is `agy`. **Sign in** with `agy login`.
- **User-level servers:** `agy mcp add <name> <command-or-url>` or an entry in `~/.gemini/config/mcp_config.json`; claude.ai connectors do not exist on Antigravity.
- **Engram** is connected by hand once per machine, because `engram setup` does not name Antigravity: add `{"mcpServers":{"engram":{"command":"engram","args":["mcp","--tools=agent"]}}}` to `~/.gemini/config/mcp_config.json`.
- **Hooks:** `.agents/hooks.json` (group `agentic-dev`) runs the shared emitter and the secret block on `SessionStart`, `PreInvocation`, `PostInvocation` and `PreToolUse`. Antigravity has no prompt-submit event, so the per-prompt routes ride `PreInvocation`. It has no compaction event and no doc-contracts adapter; the pre-push and CI gate cover the latter. Windows hooks are unverified.
- **Secret block:** a seatbelt, not a boundary. A repo cannot commit a deny list for Antigravity (permissions live only in `~/.gemini/antigravity-cli/settings.json`), so the `PreToolUse` hook (`.agents/hooks/secret-block.mjs`) refuses direct reads of `.env*` (not `.env.example` or the schemas), `.auth/**`, `.claude/settings.local.json` and the `printenv`-style commands; shell commands that read a secret file (`cat .env`, `cp .env /tmp`, `base64 < .env`) are refused too, while a command that reaches the file through a name it never spells passes. Critical Rule #1 is what binds.
- **Antigravity Remote (optional, not shipped):** its setup script and per-project variables are set in the web app.
- Facts checked against antigravity.google/docs on 2026-12-18, not measured live.

### Copilot CLI

Open it bare in the repo folder: `copilot`. Copilot asks to trust the folder on first run, and project MCP loads only in a trusted folder (`trustedFolders` in `~/.copilot/config.json`; `bun run setup:doctor` reads it and warns). `.github/mcp.json` is Claude's `mcpServers` shape with `"type": "local"` and `"tools": ["*"]` on every server (the CLI reference marks `tools` required, so parity demands it on a shipped server). A root `.mcp.json` server of the same name may take precedence in Copilot; both launch the same loader, so either works.

- **Sign in** with `/login`, or with a fine-grained token that has the "Copilot Requests" permission in `COPILOT_GITHUB_TOKEN`, set in your own shell and never in the repo. **Install** with `npm install -g @github/copilot` (Node 22+), `brew install --cask copilot-cli` or `winget install GitHub.Copilot`.
- **User-level servers:** `copilot mcp add <name>` (or the `/mcp add` command inside a session) stores the server in `~/.copilot/mcp-config.json`; claude.ai connectors do not exist on Copilot CLI.
- **Engram** is connected by hand once per machine, because `engram setup` does not name Copilot CLI: add `{"mcpServers":{"engram":{"type":"local","command":"engram","args":["mcp","--tools=agent"],"tools":["*"]}}}` to `~/.copilot/mcp-config.json`.
- **Hooks:** `.github/hooks/agentic-dev.json` runs the shared emitters. Per-prompt routes ride `userPromptTransformed`, because `userPromptSubmitted` cannot inject anything. Copilot also runs the hooks of `.claude/settings.json`, so the emitters stay silent when Claude's registration runs inside a checkout that has the Copilot adapter.
- **Secret block:** a seatbelt, not a boundary. Copilot has no deny config (only `--deny-tool`, `--excluded-tools` and `--deny-url` flags), so a `preToolUse` hook (`.agents/hooks/secret-block.mjs`, shared with Pi) refuses direct reads of secrets; shell commands that read a secret file (`cat .env`, `cp .env /tmp`, `base64 < .env`) are refused too, while a command that reaches the file through a name it never spells passes. Critical Rule #1 is what binds.
- **Cloud agent (optional, not shipped):** a project that wants it adds `.github/workflows/copilot-setup-steps.yml` with one job named `copilot-setup-steps`, and configures cloud MCP servers in the repository's Settings > Copilot > MCP servers with `COPILOT_MCP_*` secrets (never a value in a file).
- Facts checked against docs.github.com on 2026-12-18, not measured live; the tool names the `postToolUse` matcher assumes are unverified.

### Getting `.env` into the MCP servers

- **Every host, every launch:** a stdio server that needs `.env` values starts through the `.env` loader, `bunx -p varlock@<pin> varlock run --no-redact-stdout --inject vars --filter <its vars> -- <command>` (`MCP_ENV_LOADER_*` / `mcpEnvLoaderArgs` in `cli/lib/agent-compatibility-contracts.ts`, ADR-0012; the pin equals the `varlock` devDependency). It reads the varlock schema plus `.env` / `.env.local` (or the secret manager the schema names, ADR-0011) from the project root at spawn time, however the harness was launched (terminal, desktop app, a natively launched supervised worker), and hands the server ONLY the names in its filter. `--no-redact-stdout` keeps the JSON-RPC stream byte-intact. A server that needs no value (context7) launches bare.
- **Nothing beside the loader:** no `${VAR}`, `{env:VAR}`, `{file:...}` or `env_vars` for the names the filter delivers. An unset `${VAR}` breaks a desktop launch, and an empty inherited value shadows `.env`. `bun run agents:compat:check` fails on either in the boilerplate and warns downstream with the exact launch to use.
- **Opening the agent:** its own binary in the project folder (`claude`, `opencode`, `codex`, `pi`) or its desktop app. There is no wrapper script: nothing loads `.env` into the agent's process, so no secret reaches the AI's shell (ADR-0016). A command the agent runs that needs a value runs it through the loader in a subprocess, `bunx varlock run -- sh -c '<command using "$VAR">'`; `bun` scripts load `.env` themselves.
- **An MCP that behaves as if `.env` were ignored:** varlock lets a variable your shell already exports win over `.env`. `bun run vars:env:check` names the variables whose inherited value differs (names and lengths only); `unset` them or open a clean shell.
- **After a `.env` change:** restart the agent session. OpenCode caches the resolved config per directory, so also run `opencode service restart` (or quit every OpenCode session).
- **A worktree** carries its own `.env`; `bun run worktree:provision` copies it and derives nothing from it.
- **Plaintext copies from an older install** (the `env` block of `.claude/settings.local.json`, `.auth/opencode/<VAR>`): no host reads them. `bun run harness:env` retires them (equal to `.env`: deleted; different: moved to `.auth/harness-env-backup/<VAR>` and named), and `bun run harness:env:check` exits 1 while one remains.

### A missing credential fails silently

No host refuses to start when a variable is missing. The loader hands the server the variable unset or empty, the server starts, and it dies on its first authenticated call. A value that FAILS the schema stops only the server that needs it: `bunx varlock load --agent` shows which, redacted. So a 401/403 or a mystery tool failure is the signal, not a parse error. Check with `/mcp` inside the session, fix `.env`, then restart the session: values are read when the MCP server spawns (`AGENTS.md` Critical Rule #9).

## Capabilities, not server names

Skills never name a server. They declare a CAPABILITY in `metadata.requires_capabilities` (`library-docs`, `web-search`, `db`, `automation-flows`, `diagrams`) and the AI resolves it by tool-name SUFFIX, whatever prefix the host gave the server: `mcp__context7__query-docs` and a claude.ai connector's `mcp__claude_ai_context7__query-docs` are the same capability. When no tool provides a capability the skill needs, the AI stops at that step, names the capability and how to enable it, and waits: it never swaps in another tool on its own.

- **Web search** (`web-search`) is connected once per machine at harness level (Exa first, Tavily second), never in a project file. The recommended servers and their connect commands are in `cli/lib/harness-level-mcps.ts`; `bun setup` prints them and `bun run setup:doctor` shows what this machine declares.
- **Browser automation** is not an MCP: it is `playwright-cli` named sessions (`.agents/instructions/agent-tool-resolution.md` §6, `[AUTOMATION_TOOL]`).
- **Jira / Confluence** go through `acli` by default; the Atlassian MCP is opt-in ([below](#atlassian-mcp-opt-in)).

Vocabulary, suffixes and the stop procedure: `.agents/skills/agentic-dev-core/references/mcp-capabilities.md`. Why web search stays out of the project files: `.context/ADR/ADR-0005-harness-level-mcps-and-capabilities.md`.

## Files in this directory

| File                         | For                | Format | Holds                                                                                       |
| ---------------------------- | ------------------ | ------ | ------------------------------------------------------------------------------------------- |
| `claude.template.json`       | Claude Code        | JSON   | opt-in blocks for `.mcp.json`, the stdio ones that need values already on the `.env` loader |
| `opencode.template.json`     | OpenCode           | JSON   | opt-in blocks for `opencode.jsonc` (each one `"enabled": false`), same loader               |
| `codex.template.toml`        | Codex CLI + Desktop | TOML  | opt-in blocks for `.codex/config.toml`, the stdio ones that need values already on the `.env` loader |
| `dbhub.example.toml`         | DBHub (SQL)        | TOML   | starting point for a `dbhub.toml`, used by the opt-in `sql` block                           |
| `mcp-configuration-guide.md` | every host         | md     | per-host syntax reference (scopes, CLI commands, remote servers, OAuth)                     |

`bun sync --update-mcp-template <claude|opencode|codex>` refreshes one template from upstream.

## Adding an opt-in server

Never `cp` a template over a committed config: it would replace the parity-checked server set. Copy single blocks instead.

1. Copy the server's block from each template into `.mcp.json`, `opencode.jsonc`, `.codex/config.toml`, `.pi/mcp.json`, `.agents/mcp_config.json` and `.github/mcp.json`. Pi has no template of its own: it takes the Claude block as is (same `mcpServers` shape) and adds `"exposure": "deferred"` and a one-line `description`; Antigravity takes the same block without any `type` key (a remote server uses `serverUrl`). A server added to one host only fails `bun run agents:compat:check`.
2. Replace each `{{VAR}}` (see below). A stdio block that needs secrets already starts through the `.env` loader: its `--filter` lists the exact names the server reads, and those names go in `.env` as they are.
3. Declare the variables in `.env.schema` (`@sensitive` on a secret), add them with an empty value to `.env.example`, and set them in `.env`.
4. Run `bun run agents:compat:check`.
5. Restart the session and confirm the server with `/mcp`.
6. If a skill should use it, give it a capability row in `mcp-capabilities.md` first; a server no skill instructs gets no capability name.

### `{{VAR}}` placeholders

Templates use `{{VARIABLE}}` as a find-and-replace marker, not runtime syntax. A stdio server never carries a secret marker: it reads its secrets through the `.env` loader under their own names. Where a secret sits inside a larger value (`API_HEADERS="Authorization:Bearer <token>"`), the whole value goes in `.env` under the name the server reads.

The one secret marker left is on a REMOTE (HTTP) server, which cannot start through the loader. Replace it with the host-native reference and keep its value in `.env`:

| Host        | `{{POSTMAN_API_KEY}}` becomes                       |
| ----------- | --------------------------------------------------- |
| Claude Code | `${POSTMAN_API_KEY}`                                |
| OpenCode    | `{env:POSTMAN_API_KEY}`                             |
| Codex       | `bearer_token_env_var = "POSTMAN_API_KEY"` (already in the template) |
| Pi          | `${POSTMAN_API_KEY}`, as Claude Code                |

Those references resolve from the harness's own process environment, which `.env` reaches on no launch. Prefer the server's OAuth login (as the Atlassian remote MCP through `mcp-remote` does). A token-only remote server means you export that ONE variable in the shell before launching, which knowingly puts it in the agent's environment.

Non-secret placeholders (`{{API_BASE_URL}}`, `{{OPENAPI_SPEC_URL}}`, `{{SENTRY_ORG}}`, `{{SENTRY_PROJECT}}`) are pasted as literal values.

Pasting a literal secret into a config is only acceptable in a personal, gitignored copy; nothing in `.gitignore` covers such a file for you.

## Key differences by host

| Feature        | Claude Code    | OpenCode                    | Codex                                                       | Pi                                  |
| -------------- | -------------- | --------------------------- | ----------------------------------------------------------- | ----------------------------------- |
| Root key       | `mcpServers`   | `mcp`                       | `mcp_servers`                                               | `mcpServers`                        |
| Command        | string + `args` | array                      | string + `args`                                             | string + `args`                     |
| Literal env    | `env`          | `environment`               | `[mcp_servers.X.env]`                                       | `env`                               |
| Stdio secret   | `.env` loader  | `.env` loader               | `.env` loader                                               | `.env` loader                       |
| Remote secret  | `${VAR}`       | `{env:VAR}`                 | not in the URL: `url` + `bearer_token_env_var`              | `${VAR}` in `headers`            |
| Remote type    | `type: "http"` | `type: "remote"`            | `url`                                                       | as Claude Code                      |
| Enable/disable | N/A            | `enabled`                   | `enabled`                                                   | N/A                                 |

Full syntax per host: [`mcp-configuration-guide.md`](./mcp-configuration-guide.md).

## Security

- **Templates** (this folder) are safe for git: `{{VAR}}` placeholders only.
- **Committed configs** (`.mcp.json`, `opencode.jsonc`, `.codex/config.toml`, `.pi/mcp.json`, `.github/mcp.json`, `.agents/mcp_config.json`) hold variable names only; values live in `.env` (gitignored), and no plaintext copy is written anywhere else.
- **DBHub:** a project that adds it commits `dbhub.toml` with `${VAR}` references only, filled by the `sql` block's loader filter; literal overrides go in `dbhub.local.toml`, which `.gitignore` already covers.

## Atlassian MCP (opt-in)

The Atlassian MCP server is **not enabled by default**: the boilerplate uses `acli` for all Jira and Confluence work. If you need MCP-level access to Atlassian (tools `acli` does not expose), enable it on every host:

1. Copy the `atlassian` block from each template into `.mcp.json`, `opencode.jsonc`, `.codex/config.toml`, `.pi/mcp.json`, `.agents/mcp_config.json` and `.github/mcp.json`. It is the same server everywhere, Atlassian's remote MCP through `mcp-remote`, and it launches bare: no `.env` loader, no variable.
2. Run `bun run agents:compat:check`, then restart the session.
3. On the first tool call, `mcp-remote` opens the Atlassian OAuth consent in the browser. It reads neither `ATLASSIAN_EMAIL` nor `ATLASSIAN_API_TOKEN`, so those stay `acli`'s alone.
