<div align="center">

<pre>
                  ░█████  ░██████ ░███████░███   ░██░████████░██ ░██████                         
                 ░██  ░██░██      ░██     ░████  ░██   ░██   ░██░██                              
                 ░███████░██  ░███░█████  ░██░██ ░██   ░██   ░██░██                              
  ██████████     ░██  ░██░██   ░██░██     ░██ ░██░██   ░██   ░██░██                              
  ██▀▀▀▀▀▀██     ░██  ░██ ░██████ ░███████░██  ░████   ░██   ░██ ░██████                         
  ██ ◉  ◉ ██     ░░   ░░  ░░░░░░  ░░░░░░░ ░░   ░░░░    ░░    ░░  ░░░░░░                          
  ██   3  ██                                                                                     
  ██████████     ░███████░███   ░██ ░██████ ░██░███   ░██░███████░███████░██████                 
   ██    ██      ░██     ░████  ░██░██      ░██░████  ░██░██     ░██     ░██  ░██                
                 ░█████  ░██░██ ░██░██  ░███░██░██░██ ░██░█████  ░█████  ░██████                 
                 ░██     ░██ ░██░██░██   ░██░██░██ ░██░██░██     ░██     ░██  ░██                
                 ░███████░██  ░████ ░██████ ░██░██  ░████░███████░███████░██  ░██                
                 ░░░░░░░ ░░   ░░░░  ░░░░░░  ░░ ░░   ░░░░ ░░░░░░░ ░░░░░░░ ░░   ░░                 
                               Full-Stack Software Engineer                                      
</pre>

<h3>The dev workflow, but AI runs it.</h3>

<p><i>From PRD to Jira stories to staging deploy. Built for real teams shipping real backlogs — every phase has a skill. You decide what to build.</i></p>

<br />

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8+-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Bun](https://img.shields.io/badge/Bun-1.0+-000000?style=for-the-badge&logo=bun&logoColor=white)](https://bun.sh/)
[![License: MIT](https://img.shields.io/badge/License-MIT-EAB308?style=for-the-badge)](https://opensource.org/licenses/MIT)

</div>

<br />
<br />

<div align="center">

### Get started in one command

</div>

```bash
bunx create-agentic-dev@latest <your-repo-name>
```

<div align="center">

<sub><b>One command.</b> Downloads · scrubs git history · renames the project · runs <code>bun install</code> · hands off to <code>bun setup</code>, which opens a local page when the terminal has a screen. <code>@latest</code> is explicit but optional — <code>bunx</code> resolves the <code>latest</code> dist-tag by default.</sub>

</div>

<br />
<br />

## Prerequisites

Before running `bunx create-agentic-dev@latest` or `bun install && bun setup`, install the **blockers**. The installer's preflight checks everything else in seconds and shows each missing piece with the command that fixes it, before anything is written (rows and verdicts: [`INSTALLER.md`](INSTALLER.md#what-the-preflight-checks)), but front-loading these saves a fail-and-retry loop.

### Blockers (the preflight stops before anything is written)

| Tool                                                                                                                                                    | Min version | Why                                                                                                                                                                                                                                                                                                                    | Install                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Bun**                                                                                                                                                 | `>= 1.0.0`  | Runtime for every script (`bun install`, `bun setup`, `bun cli/doctor.ts`, every `bun run …` in `package.json`)                                                                                                                                                                                                    | macOS/Linux/WSL: `curl -fsSL https://bun.sh/install \| bash` · Windows: `powershell -c "irm bun.sh/install.ps1 \| iex"` · [docs](https://bun.sh/docs/installation) |
| **An agent** — [Claude Code](https://docs.claude.com/claude-code), [OpenCode](https://opencode.ai) **or** [Codex](https://developers.openai.com/codex/), Pi **or** GitHub Copilot CLI **or** Google Antigravity | latest      | The preflight of `bun setup` detects each of them (`~/.claude/` or `claude` on PATH · `~/.config/opencode/` or `opencode` on PATH · `codex` on PATH or `.codex/config.toml` in the repo · `pi` on PATH or `~/.pi/agent/` · `agy` on PATH or `~/.gemini/antigravity-cli/` · `copilot` on PATH or `~/.copilot/`) and its Team phase lets you pick which to configure (`INSTALL_AGENTS=claude-code,opencode,codex,pi,antigravity,copilot` overrides the question); blocks only if none is found | See each project's official docs                                                                                                                                   |
| `node`                                                                                                                                                  | the floor in `cli/preflight.ts` | The agent hooks run on Node                                                                                                                                                                                                                                                                                  | [nodejs.org](https://nodejs.org/) or `brew install node`                                                                                                           |
| `git`                                                                                                                                                   | any         | Scaffolder runs `git init`; pre-commit hooks (Husky) require git; `/git-flow-master` skill depends on it                                                                                                                                                                                                               | [git-scm.com/downloads](https://git-scm.com/downloads)                                                                                                             |
| `tar`                                                                                                                                                   | any         | Scaffolder extracts the template tarball. Either flavour works — GNU tar (Linux, WSL, Git Bash) or bsdtar                                                                                                                                                                                                              | Ships with macOS, Linux, and Windows 10 1803+ / Windows 11 (`C:\Windows\System32\tar.exe`)                                                                         |

> **Windows**: PowerShell and cmd are supported — no WSL or Git Bash required. Install Bun with the PowerShell one-liner above rather than `npm i -g bun`, which writes only a `bun.cmd` shim.
>
> **WSL**: keep the project on the Linux filesystem (`~/projects/...`). On a `/mnt/c` path Bun cannot create its bin shims and `bun install` fails with `could not open bin metadata file`.

### Recommended (the preflight warns, the run goes on)

| Tool          | Min version | Why                                                                                                                              | Install                                                                                                                                                                                              |
| ------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **engram** | `>= 3.0.0` | Engram, the MCP-based persistent memory across sessions; `bun setup` wires it per agent with `engram setup` (Pi and Antigravity get a line to run by hand, printed on every run) (Pi and Copilot CLI get a line to run by hand, printed on every run). Framework still runs without it, but cross-session memory is off. | Homebrew: `brew trust gentleman-programming/tap && brew install gentleman-programming/tap/engram` · Go: `go install github.com/Gentleman-Programming/engram/v3/cmd/engram@latest` · [repo](https://github.com/Gentleman-Programming/engram) |
| **rtk** (optional) | none | Output compressor for Claude Code: it shortens the output of commands such as `git status` before the agent reads it, so sessions spend fewer tokens (`rtk gain` shows the savings). `bun setup` offers it once, in the Team phase, only for Claude Code and only in an interactive run; it installs at user level, once per machine, and touches nothing when RTK is already there. A non-interactive run prints the manual command instead. See [`INSTALLER.md`](INSTALLER.md#rtk-token-savings-for-claude-code). | `brew install rtk` (macOS / Linux), `winget install rtk-ai.rtk` (Windows), or answer yes when `bun setup` asks. |

`acli` and `gh` missing are warnings too: the Jira phase or the GitHub phase is skipped, and the closing report says how to finish it later.

### Per-skill CLIs (lazy-required — needed when the skill runs, not at setup)

These are **not optional** for the workflow — each one is required by a specific skill. They are non-blocking at setup time because the installer cannot guess which skills you will actually use. Install them up front if you plan to use the whole stack, or lazily when the skill that uses them surfaces a missing-binary error.

| Tool             | Required by                                                                                                          | Install                                                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `gh`             | `/git-flow-master`, `/sprint-development` (PR ops, deploy hand-off), optional `gh repo create` step in the installer | [cli.github.com](https://cli.github.com/)                                                                                                |
| `acli`           | `/acli`, `/sprint-development`, `/product-management` (Jira / Confluence from terminal)                              | [Atlassian docs](https://developer.atlassian.com/cloud/acli/guides/install-acli/)                                                        |
| `playwright-cli` | `/playwright-cli`, `/sprint-development` (agent-driven browser automation, E2E checks)                               | `bun add -g @playwright/cli@latest`                                                                                                      |
| `supabase`       | `/supabase`, `/supabase-postgres-best-practices`, `/project-bootstrap` (local stack, migrations, type gen)           | [supabase.com/docs/guides/local-development/cli/getting-started](https://supabase.com/docs/guides/local-development/cli/getting-started) |
| `vercel`         | `/vercel-cli`, `/deploy-to-vercel`, `/sprint-development` (staging + production deploys; verification, env sync, debug, rollback)        | `bun add -g vercel`                                                                                                                      |
| `resend`         | `/resend-cli` (transactional email development + sending)                                                            | [resend.com/docs/cli](https://resend.com/docs/cli)                                                                                       |
| `jq`             | `/acli` JSON pipelines (`acli ... --json \| jq ...`)                                                                 | [jqlang.org](https://jqlang.org/)                                                                                                        |

### MCP credentials (`.env` keys)

The MCP configs, `.mcp.json` (Claude Code), `opencode.jsonc` (OpenCode), `.codex/config.toml` (Codex), `.pi/mcp.json` (Pi), `.agents/mcp_config.json` (Antigravity) and `.github/mcp.json` (Copilot CLI), name variables, never values: each server that needs `.env` values starts through the same `.env` loader on every host, `bunx -p varlock@<pin> varlock run --no-redact-stdout --inject vars --filter <its vars> -- <server>`, which reads `.env` (or the secret manager the schema names) at spawn time and hands the server only the names in its filter. These keys back the MCP servers those configs declare and the Atlassian CLI (context7 needs none); with the shipped configs they read as below. Web search is not among them: it runs at harness level and keeps its key outside `.env` (`.context/ADR/ADR-0005-harness-level-mcps-and-capabilities.md`).

```
ATLASSIAN_EMAIL · ATLASSIAN_API_TOKEN
```

Supabase and n8n are not defaults: a project that chooses one connects its remote MCP with OAuth once per machine, with no token (the commands are in `INSTALLER.md`, section "Remote MCPs a project opts into").

**The Atlassian site host is not one of them.** It lives in `.agents/project.yaml` -> `issue_tracker.atlassian_url` and is read with `bun run --silent jira:url` (`--slug` for the bare host `acli --site` wants). It was pulled out of `.env` because a stale copy inherited from the parent shell silently shadowed the file — `jira:sync-issues` rebuilt the local PBI cache from a dead Jira site and exited 0. A hostname is not a secret, and it is project identity, so it belongs in a versioned file that shows up in a diff.

`.env.example` has the full template with per-var comments. Run `bun run setup:doctor` at any time to see which are still missing — it prints `pending_actions[].where` URLs for every credential, and reports the resolved Atlassian host by value. `bunx varlock load --agent` is the redacted presence check against the committed schema (a `@sensitive` value shows only a short prefix). A secret value is yours to type, in a terminal or the secret manager; a non-sensitive one (URL, project key, flag) an agent may write with `bun run env:set KEY=value`, which refuses any key the schema marks `@sensitive` (Critical Rule #1).

Quote any value that contains a `#` (`PASSWORD="pass#word"`): varlock cuts an unquoted value at the first `#`.

**Secret manager (advanced, optional).** `.env` stays the default. A team that keeps its secrets in a vault picks 1Password in `bun setup`, which records `secrets:` in `.agents/project.yaml` and writes `.env.provider.schema`: committed `op://` references, never values, imported by `.env.core.schema` only when present. Desktop-app auth on laptops, a service account (`OP_SERVICE_ACCOUNT_TOKEN`) in CI; a non-empty `.env` value still wins. Steps: [`INSTALLER.md`](INSTALLER.md#secret-manager-advanced); decision: `.context/ADR/ADR-0011-secret-manager-advanced-option.md`.

### When the installer tells you something is wrong

| Stage                    | Check depth                                                                                                                                                                                         | Behavior                                                                                                                                                                                                                       |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Preflight                | Every row knowable in seconds, before any question: tools (Bun, Node, git, acli, Engram, `gh`), at least one agent, the project folder, the download hosts, disk. `cli/preflight.ts` owns the rows and thresholds. | A block stops the run with nothing written ("check again" in the page); a warning is shown and the run goes on. `bun cli/preflight.ts --for setup --json` prints it for CI and agents. |
| Team: agents             | Lists Claude Code, OpenCode, Codex, Pi, Google Antigravity and GitHub Copilot CLI with what was detected, then asks which to configure.                                                                                                          | The pick is recorded as `harnesses:` in `.agents/project.yaml`.                                                                                                                                                                 |
| Verify: per-skill CLIs   | PATH probe: runs `which <name>` on POSIX, `where <name>` on Windows. Presence only, no version check.                                                                                              | One log line per missing CLI with its install hint (cross-platform command when there is one, e.g. `bun add -g vercel`); the closing report lists the docs URLs. Non-blocking.                                                  |
| `bun run setup:doctor`   | Re-runs everything above + the MCP `.env` vars + the multi-harness contract for the harnesses in use (instructions shim, skills alias, commands that would shadow a skill, hook adapters, MCP parity; the others read `not used`) + the repository trust of Codex and Pi, and the workspace trust of Antigravity. | Human-readable or `--json` report. Every `pending_action` carries a `where` hint or URL — re-run any time after partial setup. Codex and Pi trust are reported as WARN, never FAIL: it is runtime state no file read can verify.       |

> **TL;DR**: install **Bun** plus at least one of **Claude Code, OpenCode, Codex, Pi, Google Antigravity, or GitHub Copilot CLI** before you run setup. Everything else, the installer points you at when you hit it.

<br />
<br />

## Start here — pick your path

| Goal                                                               | What to read / run                                                                                                                                                                                      |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Start a new project — magic command (recommended)**              | `bunx create-agentic-dev@latest <your-repo-name>` — official scaffolder ([npm](https://www.npmjs.com/package/create-agentic-dev))                                                                       |
| **Start a new project — GitHub "Use this template"**               | Click [**Use this template**](https://github.com/upex-galaxy/agentic-dev-boilerplate/generate) → clone your new repo → `bun install && bun setup` (see [Other ways to start](#other-ways-to-start)) |
| **Adopt an existing app** (Next.js + Postgres family, on bun)      | From the app's repo root: `bunx create-agentic-dev@latest --adopt`, then the `project-adoption` skill (see [Adopt an existing app](#adopt-an-existing-app))                                              |
| **Contribute to the boilerplate itself**                           | `git clone …` then `bun install && bun setup` (see [Other ways to start](#other-ways-to-start))                                                                                                     |
| **See the repo's mental model before touching anything** (~30 min) | `bun run onboarding` — opens `docs/onboarding.html` with sidebar nav (also published as the hub's [start-here page](https://upex-galaxy.github.io/agentic-dev-boilerplate/onboarding.html)) |
| **Read the visual docs hub** (one deck per workflow skill)         | [https://upex-galaxy.github.io/agentic-dev-boilerplate/](https://upex-galaxy.github.io/agentic-dev-boilerplate/)                                                                                                                                  |
| **Methodology / philosophy / extension guide** (~25 min)           | [`docs/agentic-development-engineering.md`](docs/agentic-development-engineering.md)                                                                                                                    |
| **Troubleshooting the installer**                                  | [`INSTALLER.md`](INSTALLER.md)                                                                                                                                                                          |
| **You're an AI agent**                                             | [`AGENTS.md`](AGENTS.md) (always-on core: binding rules + router, auto-loaded each session on every supported harness; the detail lives in `.agents/instructions/`, read on demand) + [`CONTEXT.md`](CONTEXT.md) (knowledge map) |

> First-timers, use the scaffolder. It handles tarball download, git scrub, rename, `bun install`, and `bun setup` in one shot. The manual clone is for people hacking on the boilerplate itself.

<br />

## What this is

A starter for teams that want AI agents driving the dev workflow — not just autocomplete in the editor, but the whole loop. Define the product, scaffold the stack, refine the backlog, ship every story, deploy to staging. Workflow skills cover the phases, each invoked by its name plus a mode (no command files ship). It runs on Claude Code, OpenCode, Codex, Pi, Google Antigravity and GitHub Copilot CLI from one copy of every instruction and skill (see [Multi-harness architecture](#multi-harness-architecture-one-source-every-harness)). The testing half (sprint testing, regression, automation) lives in [agentic-qa-boilerplate](https://github.com/upex-galaxy/agentic-qa-boilerplate) — pair them or use one.

<br />

## Scaffold a new project

`create-agentic-dev` is the official scaffolder ([npm](https://www.npmjs.com/package/create-agentic-dev), source in [`packages/create-agentic-dev/`](packages/create-agentic-dev/)). One command, full setup:

```bash
bunx create-agentic-dev@latest <your-repo-name>
cd <your-repo-name>
```

> `@latest` pins the resolution to the npm `latest` dist-tag. `bunx` already defaults to `latest` when no tag is specified, so `bunx create-agentic-dev <your-repo-name>` works identically — `@latest` is just explicit. To pin a specific version, use `bunx create-agentic-dev@1.2.3 <your-repo-name>`.

What it does:

1. Downloads `upex-galaxy/agentic-dev-boilerplate` (latest `main`) as a tarball — no git history.
2. Rewrites `package.json` name + `.agents/project.yaml` `project.name`.
3. Initializes a fresh `git init -b main` with an initial commit.
4. Runs `bun install`.
5. Hands off to `bun setup`, which opens a local page when the terminal has a screen (the phases as a timeline, each question as a card, one closing report; the terminal keeps the full log, and `bun setup --headless` stays there). After a preflight that writes nothing, it detects which of Claude Code / OpenCode / Codex / Pi / Antigravity / Copilot CLI you have and records your pick in `.agents/project.yaml` as `harnesses:` (offering to delete the files of the ones you left out; the default keeps them), Engram (`engram setup` per agent), community skills, where secret values live (`.env` by default, or a secret manager), `.env` wiring for every MCP server declared in `.mcp.json` plus the Atlassian CLI, retiring the plaintext MCP credential copies an older install left behind, how to connect web search at harness level, optional `gh repo create`, and finally generates the harness surface (`.claude/skills` alias) and verifies them. The scaffolder itself is harness-neutral: nothing generated ships in the tarball.

Useful flags (full list in [`packages/create-agentic-dev/README.md`](packages/create-agentic-dev/README.md)):

| Flag                           | Effect                                                          |
| ------------------------------ | --------------------------------------------------------------- |
| `--here`                       | Bootstrap into the current directory instead of a new one.      |
| `--template <ref>`             | Pin to a branch / tag / SHA instead of `main`.                  |
| `--template-repo <owner/repo>` | Use a fork instead of `upex-galaxy/agentic-dev-boilerplate`.    |
| `--project-key UPEX`           | Pre-fill the Jira project key (otherwise prompted).             |
| `--no-install` / `--no-setup`  | Skip `bun install` or `bun setup`.                              |
| `--non-interactive`            | Auto-pick defaults (also auto-detected when no TTY is present). |

Then continue with the per-project workflow:

```bash
# Optional: open the orientation HTML (~30 min repo tour, single file)
bun run onboarding

# Optional, Claude Code only: configure the statusline in a SEPARATE terminal
bunx -y ccstatusline@latest

# Define what to build (one-time)
/project-foundation    # Constitution, PRD, SRS, Discovery
/design-system         # DESIGN.md (optional — Google Labs spec; paleta, tipografía, tokens)

# Scaffold the codebase (one-time)
/project-bootstrap     # Backend, frontend, OpenAPI, env, auth (reads DESIGN.md if present)

# Manage the backlog (continuous)
/product-management    # Seed backlog, refine stories, AC, edge cases

# Implement (per story)
/sprint-development    # Plan -> Code -> Review -> Deploy
/unit-testing          # Composable mid-flight from sprint-development for TDD
```

> Don't chain `bun run onboarding && bun setup` — the onboarding server is blocking and the chain deadlocks. Run them as separate steps.

> `bunx -y ccstatusline@latest` is Claude Code-only and optional. Run it from a plain terminal with NO agent running — concurrent TUIs fight over stdin and the configurator silently breaks. OpenCode users skip this: the `opencode-subagent-statusline` plugin is already wired into `opencode.jsonc`.

<br />

## Adopt an existing app

Already running an application with its own code, schema, CI and conventions? Install the agentic layer into it instead of starting a new project. v1 adopts a Next.js app on the Postgres family (Supabase or plain Postgres) that uses bun as its package manager. One app is adopted at a time; in a monorepo, `stack.app_root` names which one.

**Not supported in v1:** a framework other than Next.js (App Router or Pages), a database outside the Postgres family, a package manager other than bun (no coexistence with npm, pnpm or yarn, and no migration to bun), and more than one app per adoption. Each of these stops the preflight or `project-adoption`'s analysis with the field and the value that failed, and nothing is written. The support set is `V1_SUPPORTED` in `cli/lib/stack-descriptor.ts`.

```bash
cd <your-app>                                          # the repo root, with a clean working tree
bunx create-agentic-dev@latest --doctor --preflight    # read-only: can this app be adopted?
bunx create-agentic-dev@latest --adopt
```

`--adopt` first runs the same preflight and stops, with nothing written, when a required check fails: the directory is not the root of a git repository, there is uncommitted work, the repo is already an agentic-dev project, `gh` is not authenticated, the app uses a package manager other than bun, or its stack is outside Next.js + Postgres. It then downloads the template to a temp directory (never into your app) and runs that template's updater with `--adopt`, with your app as the working directory; like `bun sync`, it opens its local page when the terminal has a screen. Running `bun <boilerplate clone>/cli/update-boilerplate.ts --adopt` yourself does the same install without the scaffolder.

The updater delivers what the app lacks and never overwrites what it has. A file the app already owns at the same path stays as it is, becomes a `merge` row in the parity table and gets an `updater.protected_paths` entry, so no later `bun sync` replaces it. `package.json` only gains the tooling `devDependencies` and the scripts the app does not declare; a script name the app already uses is kept and reported as a blocking row. `.gitignore` and `.env.example` get a sentinel block. Existing instructions in `AGENTS.md` or `CLAUDE.md` are proposed verbatim inside the new `AGENTS.md` and applied only when you say yes. There is no history scrub, no rename, no `git init`, and no database is touched. Running `--adopt` again on an adopted repo does nothing.

After the install, review the parity table in the updater's closing report (its page, and the terminal), run `bun install`, and commit the adoption as one change. Then open an agent session (`claude`, `opencode`, `codex`, `pi` or `copilot` in the project folder) and load the [`project-adoption`](.agents/skills/project-adoption/SKILL.md) skill. It reads the app without writing anything, proposes one plan, and only after you approve it fills the project identity, the `stack:` block, the tracker catalogs and the protected paths. Its hand-off writes the app's product docs from its code: the business maps (`project-context refresh-all`), then the dev guide and the domain glossary (`project-foundation` Discovery-only). `sprint-development` works from those, with no PRD or SRS. Install details: [`INSTALLER.md`](INSTALLER.md#adopt-an-existing-app).

<br />

## Launching the agent

`.mcp.json` (Claude Code), `opencode.jsonc` (OpenCode), `.codex/config.toml` (Codex), `.pi/mcp.json` (Pi), `.agents/mcp_config.json` (Antigravity) and `.github/mcp.json` (Copilot CLI) name variables, never values: real values live in `.env`, and every MCP server that needs one reads it through the `.env` loader at spawn time (`bunx -p varlock@<pin> varlock run --no-redact-stdout --inject vars --filter <names> -- <server>`), whoever launched the agent. Open the agent with its own binary in the project folder, or its desktop app (Claude desktop, Codex Desktop). There is no wrapper script: nothing loads `.env` into the agent's process, so no secret reaches the AI's shell (ADR-0016).

```bash
claude        # Claude Code
opencode      # OpenCode
codex         # Codex CLI (Desktop reads the same repository config)
pi            # Pi (run /trust once so it loads .agents/skills, .pi/mcp.json and .pi/extensions)
agy           # Google Antigravity (trust the workspace when it asks)
copilot       # GitHub Copilot CLI

# A command that needs a value runs it through the loader, in a subprocess:
bunx varlock run -- sh -c '<command using "$VAR">'
```

> `bun` scripts load `.env` themselves. A remote (HTTP) MCP server that takes its token from the harness's own environment (`${VAR}` in `.mcp.json`, `{env:VAR}` in OpenCode, `bearer_token_env_var` in Codex, `${VAR}` in a `.pi/mcp.json` header) gets nothing from `.env`: prefer the server's OAuth login (as the Atlassian remote MCP through `mcp-remote` does); for a token-only server, export that ONE variable in the shell before launching, knowing it then sits in the agent's environment. varlock lets a variable your shell already exports WIN over `.env`, so when an MCP behaves as if `.env` were ignored, run `bun run vars:env:check` (names and lengths only) and `unset` what it names, or open a clean shell. Never `source .env` into your shell: the values then outlive the session and reach every process that shell starts.

A launch with **no command line** (a desktop app, a natively launched supervised worker) works the same way: each MCP server starts through the `.env` loader, which reads `.env` itself whatever launched the harness. After a `.env` change, restart the session (OpenCode: `opencode service restart` too). An older install wrote plaintext copies for those launches (the `env` block of `.claude/settings.local.json`, `.auth/opencode/<VAR>`); `bun run harness:env` retires them (a copy equal to `.env` is deleted, one `.env` does not reproduce is moved to `.auth/harness-env-backup/<VAR>` and named), and `bun run harness:env:check` exits 1 while one remains.

<br />

<details>
<summary><b>Other ways to start</b> — GitHub template flow + manual clone for contributors</summary>

<br />

### Use this template (GitHub)

Prefer to start your project **on GitHub from day one** (your own repo, your own remote, full history under your account)? Use GitHub's native template flow:

1. Click [**Use this template → Create a new repository**](https://github.com/upex-galaxy/agentic-dev-boilerplate/generate) on the boilerplate's GitHub page.
2. Pick owner + name for your new repo, choose visibility, create.
3. Clone YOUR new repo locally:
   ```bash
   git clone https://github.com/<your-org>/<your-repo>.git
   cd <your-repo>
   ```
4. Install + configure:
   ```bash
   bun install
   bun setup        # Engram (engram setup), RTK (optional), community skills, .env wiring, MCPs
   ```
5. (Optional) Rename the project inside the codebase: edit `package.json` → `name`, and `.agents/project.yaml` → `project.name`.

> **The magic command does this better.** `bunx create-agentic-dev@latest <your-repo-name>` does everything the template flow does **plus**: scrubs the upstream git history (so your repo doesn't carry boilerplate commits), auto-rewrites `package.json` name and `.agents/project.yaml` `project.name`, runs `bun install`, runs the interactive installer, and optionally creates the GitHub repo for you via `gh` — all in one command. The template route is a good fit only if you want the GitHub repo created via the web UI before any local work.

### Manual clone (contributors)

Hacking on the boilerplate **itself** (skills, installer, scripts, docs)? Clone the repo directly:

```bash
# 1. Clone the boilerplate
git clone https://github.com/upex-galaxy/agentic-dev-boilerplate.git
cd agentic-dev-boilerplate

# 2. (Optional) Install deps + open the orientation
bun install
bun run onboarding   # opens docs/onboarding.html with sidebar nav
                     # Close the tab + Ctrl-C when done

# 3. Install everything (Engram, community skills, MCPs, env)
bun setup

# Or, do it manually instead of step 3:
bun install
cp .env.example .env   # then fill in the values
```

> Foundation files (`.agents/`, `scripts/`, `AGENTS.md`) ship with the repo — no bootstrap step needed. Copying individual skills into another repo is not supported: an existing app takes the whole layer through `--adopt` (see [Adopt an existing app](#adopt-an-existing-app)).

> End-users building a new project should NOT clone manually — use `bunx create-agentic-dev@latest` so git history is scrubbed and the project is renamed automatically.

</details>

<br />

## How it works

Skills auto-trigger when your prompt matches their `description` frontmatter — or you invoke one by name plus a mode (`/sprint-development` on Claude Code; `/skill:sprint-development` on Pi; `/sprint-development` on Antigravity; `/sprint-development` on Copilot CLI; "load `sprint-development`" in prose on OpenCode and Codex). Each skill is a `SKILL.md` plus a `references/` folder. The agent only reads what the current step needs, so context stays lean.

Project values (URLs, project key, Jira fields) live in `.agents/project.yaml` and get injected into prompts via a 4-syntax variable system. Skills are grouped by phase: foundation (one-time setup), management (continuous PM), implementation (per-story dev). The QA companion repo follows the same pattern.

<br />

## Skills

### Workflow skills (auto-trigger)

The authoritative catalog is `.agents/skills/REGISTRY.md` (generated by `bun run skills:registry`); the table below is a reader's map. Each workflow skill has a visual deck on the [docs hub](https://upex-galaxy.github.io/agentic-dev-boilerplate/).

| Skill                  | Phase          | Purpose                                                                                                                                                                                                                                                                    |
| ---------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `agentic-dev-core`     | foundation     | Passive reference host for shared doctrine (briefing template, dispatch patterns, orchestration, skill-composition strategy). Loaded on demand by workflow skills — not invoked directly.                                                                                  |
| `/project-foundation`  | foundation     | Constitution + PRD + SRS + Discovery (one-time at conception); on an existing app, Discovery only (maps + dev guide + glossary from the code)                                                                                                                               |
| `/design-system`       | foundation     | DESIGN.md generation (Google Labs spec) before frontend scaffolding — 5 paths, or `extract` mode for an existing app (tokens read from the live tailwind config, global stylesheet and `components.json`, app code untouched). Optional opt-in screen-mapping phase: portable design briefs for Claude Design / Open Design + `master-design-plan.md` (per-screen specs + US→Screen map consumed by `/sprint-development`) |
| `/project-bootstrap`   | foundation     | Backend / frontend / OpenAPI / auth / env scaffolding (one-time). Base phases refuse on an existing app (`bun run bootstrap:guard`); the add-ons stay                                                                                                                                                                                                           |
| `/project-adoption`    | foundation     | Existing app, after the updater's `--adopt` install: sealed analysis, one plan to approve, then identity + `stack:` + tracker + protected paths; never touches app code or a database (`check` = drift report) |
| `/testability-guide`   | foundation+    | In-app `/qa` page ("Software Testability Guide for QA") + tool-agnostic credentials artifact (Jira Epic / Confluence / Notion / MCP / CLI / manual paste). Idempotent re-runs.                                                                                             |
| `/product-management`  | management     | Backlog seed, story refinement (INVEST), AC (Gherkin), edge cases                                                                                                                                                                                                          |
| `/sprint-development`  | implementation | Per-story mega-orchestrator: Plan -> Code -> Review -> Staging -> Production (on evidence)                                                                                                                                                                                 |
| `/unit-testing`        | implementation | TDD, test naming, mocking patterns, coverage. Composable from `/sprint-development`                                                                                                                                                                                        |
| `/autonomous-delivery` | implementation | Scheduled / unattended delivery runs: audits real state (git is truth, tracker is a hint), selects genuinely unblocked work, dispatches the owning pipeline skill, reports. Modes: `story` (1 per run), `bug` (up to 3), `discovery` (backlog only, no code)               |
| `/git-flow-master`     | git            | End-to-end Git operator: branches, commits, push, PR, conflicts, chained-PR planning                                                                                                                                                                                       |
| `/pr-review-lead`      | review         | Tech-lead review of a teammate's PR: strictness preflight, every finding cited to code or doctrine, posts only after explicit OK                                                                                                                                         |
| `/agent-orchestration` | orchestration  | User level (`bun setup` installs it): one conductor session coordinating persistent worker sessions (one per story); silent when the `orca` runtime is absent                                                                                                                                                   |
| `/session-handoff`     | sessions       | Hands the whole session to a successor in the same worktree and harness when the context window runs high                                                                                                                                                                 |
| `/project-context`     | context        | Business maps + master implementation plan + dev roadmap, one mode per run: `data` · `features` · `api` · `master-plan` · `dev-roadmap`                                                                                                                                |
| `/jira-administration` | tooling        | Bounded Jira admin workflows, one mode per run: `components` (reconcile Jira Components against real modules) or `instance-migration` (repoint the Atlassian host + regenerate catalogs)                                                                                   |
| `/acli`                | tooling        | Atlassian CLI cookbook for Jira Cloud + Confluence Cloud workflows                                                                                                                                                                                                         |
| `/github-projects`     | workflow       | GitHub Issues and Projects v2 operator (tracker `github`): create and refine issues, move cards with a read-back, bootstrap the Project, keep release milestones in step with a committed record |
| `issue-attention`     | workflow       | Attends this repo's GitHub issues: tells the author on start, PR and merge, keeps one `status:*` label current, verifies with `gh issue view`, runs unattended in the weekly pass |
| `/vercel-cli`          | tooling        | Vercel CLI cookbook: deployment verification, env var sync (`.env` ↔ Preview/Production), debug, rollback. Companion to community `/deploy-to-vercel`. Auto-loads on `vercel` Bash calls                                                                                   |
| `/agentic-dev-onboard` | onboarding     | Walks new users through the repo's dev flow, MCPs, env vars, workflow skills                                                                                                                                                                                               |

### Reusable community skills (installed by `bun setup`)

These aren't committed in this repo. The installer fetches them via `bunx skills add` from upstream community repositories. Project-level ones install into the same `.agents/skills/` store as the committed skills, so every harness sees them without a second copy; user-level (T4) ones stay per harness (`~/.claude/skills/` and the equivalent for each host). The exact list lives in `cli/install.ts` — source of truth, changes faster than this README, consult the file directly.

After running `/project-foundation` and `/project-bootstrap`, you can also run `bunx autoskills` to auto-detect your concrete stack and add more.

### Skill tiers (T1–T4)

Every skill belongs to one of three tiers. Each tier has different discovery and load rules. Full contract: [`.agents/skills/agentic-dev-core/references/skill-composition-strategy.md`](.agents/skills/agentic-dev-core/references/skill-composition-strategy.md).

| Tier | What                          | Location                                         | Load behavior                                               |
| ---- | ----------------------------- | ------------------------------------------------ | ----------------------------------------------------------- |
| T1   | Project-owned (this repo)     | `.agents/skills/`                                | Silent — load on trigger                                    |
| T3   | Community project-level       | Installed by `install.ts` `PROJECT_LEVEL_SKILLS` | Silent if matched by category                               |
| T4   | Community user-level (global) | Installed by `install.ts` `USER_LEVEL_SKILLS`    | **ASK** user before load (cross-project, not always wanted) |

Validation: `bun run skills:check` checks tier coherence (orphan categories, tier mismatches, missing sections, stale doc paths) and flags volatile facts in `.agents/**` + `AGENTS.md` (Critical Rule #17). `bun run docs:check` does the same for the human docs, decks and READMEs, plus dead links, missing paths, unknown `bun run` scripts and skills missing from the skill table in `.agents/instructions/agent-skills-and-mcps.md`. Both run inside `bun run repo:check`.

### Invoking a skill with a mode

There are no slash-command files: a skill is invoked by its own name plus a mode. On Claude Code that is the skill slash (`/project-context data`, `/jira-administration components`); on Pi it is `/skill:project-context data`; on Antigravity it is `/project-context data`; on Copilot CLI it is `/project-context data`; on OpenCode and Codex, name the skill and the mode in prose ("load `project-context`, mode `data`"). Each multi-mode skill lists its modes in its own `## Mode routing` section, and the first word after the skill name picks the mode. The former command names (`business-data-map`, `master-implementation-plan`, `dev-roadmap`, `jira-components`, ...) still work as trigger phrases. Keeping the docs in step with a change is the docs follow-through (`.agents/skills/agentic-dev-core/references/docs-follow-through.md`) plus `bun run docs:check`, not a skill.

<br />

## Repository structure

```
.agents/                  # Agentskills.io spec layout: the shared, harness-agnostic substrate
├── project.yaml          # Per-project variables (template)
├── jira-required.yaml    # Custom field + work_type manifest
├── jira-fields.json      # Workspace-resolved field IDs (regenerated per project)
├── jira-workflows.json   # Workspace-resolved workflows / statuses / transitions
├── README.md             # The .agents/ contract
├── hooks/                # personality-reinject.mjs (one emitter, one adapter per harness) + doc-contracts.mjs (edit-time DOCS: line)
├── instructions/         # L1 instruction sections, read on demand through the AGENTS.md router
└── skills/               # THE skill store (committed skills + generated REGISTRY.md), read by every harness;
                          # project-level community skills install here too (bun setup)
.claude/                  # Claude Code adapter: settings.json (hook) + generated skills alias (gitignored)
.opencode/                # OpenCode adapter: plugins/personality-reinject.js
.codex/                   # Codex adapter: config.toml (MCP) + hooks.json. Shared by CLI and Desktop
.pi/                      # Pi adapter: mcp.json (MCP) + extensions/agentic-dev.js (hook); runtime state beside them is gitignored
.agents/mcp_config.json + hooks.json  # Antigravity adapter: MCP registry + hook adapter (the rest of .agents/ is shared)
.github/mcp.json + hooks/ # Copilot CLI adapter: MCP registry + agentic-dev.json (hook adapter)
.context/                 # Per-project context (PBI, PRD, SRS, business knowledge)
├── business/             # Constitution (business model, market context); the business maps live in the context skills (`bun run context:map`)
├── PRD/                  # Product Requirements
├── SRS/                  # Software Requirements
├── ADR/                  # Architecture Decision Records (append-only)
└── PBI/                  # Per-epic + per-ticket memory (gitignored Jira cache)
packages/
└── create-agentic-dev/   # Official npm scaffolder (bunx create-agentic-dev …) — own README + tests
cli/                      # install.ts, update-boilerplate.ts, doctor, agent-compatibility engine, helpers
scripts/                  # CLI tooling: lint-vars, jira-sync, agent-compatibility, etc.
AGENTS.md                 # AI memory, always-on L0 (binding rules, behaviour, router), loaded by every harness
.env.schema               # Env schema, project-owned: the project's own variables (varlock)
.env.core.schema          # Env schema, generated by `bun run vars:schema`: the boilerplate's variables
.env.provider.schema      # Optional, only with a secret manager: committed references, never values
.mcp.json                 # MCP config: Claude Code
opencode.jsonc            # MCP config: OpenCode
CONTEXT.md                # Context Engineering canonical reference
DESIGN.md                 # Visual identity spec (Google Labs, generated by /design-system)
INSTALLER.md              # Contract for `bun setup` — what each installer layer does
```

<br />

## Variables system

The `.agents/` directory hosts a 4-syntax variable system used by every skill.

| Syntax                         | Purpose                                      | Resolves from                                             |
| ------------------------------ | -------------------------------------------- | --------------------------------------------------------- |
| `{{VAR_NAME}}`                 | Static project value (flat or env-scoped)    | `.agents/project.yaml`                                    |
| `{{environments.<env>.<var>}}` | Explicit cross-env reference                 | `.agents/project.yaml` -> `environments.<env>.<var>`      |
| `<<VAR_NAME>>`                 | Session/runtime value (e.g. `<<ISSUE_KEY>>`) | Computed by the calling prompt at runtime                 |
| `{{jira.<slug>}}`              | Jira custom field reference                  | `.agents/jira-required.yaml` + `.agents/jira-fields.json` |

See `.agents/README.md` for the full contract.

**Validation scripts:**

```bash
bun run vars:check          # Every {{VAR}} and {{jira.*}} reference resolves
bun run jira:sync-fields   # Discover Jira custom fields -> .agents/jira-fields.json
bun run jira:check         # Validate jira-required.yaml against jira-fields.json
```

<br />

## Common scripts

A curated handful; [`package.json`](package.json) `scripts` is the full, authoritative list.

```bash
bun run lint:check        # Lint codebase
bun run lint:fix          # Auto-fix lint issues
bun run format:fix        # Format with Prettier
bun run format:check      # Check formatting
bun run setup:doctor      # Read-only health check: CLIs, .env presence, harness contract (--json for agents)
bun run env:set KEY=value # The one sanctioned write of a NON-sensitive .env value (refuses @sensitive keys)
bun run vars:env:check    # Flag an inherited shell value that differs from .env (lengths only, never values)
bun run vars:schema:check # Env schema is current and every secret-looking key is @sensitive
bun run harness:env:check # No plaintext MCP credential copy left on disk (harness:env retires them)
bun run instructions:check # Instruction budget, router lock, router eval, complete sections
bun run instructions:audit # How often the agent read a section the hook routed (local transcripts)
bun sync                    # Update template from upstream (interactive)
bun sync --auto             # Non-interactive / CI mode (safe changes only, exit 0 always)
bun sync --dry-run          # Preview what would change without writing anything
bun sync --strict           # Exit 1 on compat errors or blocking parity findings (CI gate)
bun sync --auto --no-gates  # Skip the post-sync types:check / lint:check gates
bun sync --no-skills-update # Skip the closing bunx skills update (or UPEX_SKIP_SKILLS_UPDATE=1)
bun sync --interactive      # Keep the prompts even when stdin is not a terminal
bun sync --rollback         # Restore from most recent backup
bun run api:sync          # Sync OpenAPI spec + generate types
bun run vars:check         # Validate {{VAR}} and {{jira.*}} references
bun run jira:sync-fields            # Sync Jira custom fields (REQUIRES Jira Administer permission)
bun run jira:sync-workflows         # Sync Jira workflows (REQUIRES Jira Administer permission)
bun run jira:sync-link-types        # Sync issue-link types (USER-OK; no admin needed; manual-only)
bun run jira:sync-fields --upex     # Download UPEX-standard JSON from upstream (no admin, no Jira API)
bun run jira:sync-workflows --upex  # Same — bypasses Jira entirely, fetches upex-galaxy/agentic-dev-boilerplate@main
bun run jira:check        # Validate Jira manifest vs catalog
```

> **`--upex` flag** — every `jira:sync-*` script accepts `--upex` to download the UPEX-standard reference JSON from `upex-galaxy/agentic-dev-boilerplate@main` instead of hitting Jira. Use when you don't have admin access on your Jira workspace, when you want a working catalog without setting up auth, or when you want the canonical UPEX standard as a reference. Non-admin users running the regular `jira:sync-fields` / `jira:sync-workflows` get a pre-flight permission check + friendly skip pointing at `--upex` as the fallback.

`bun sync` corre un sync per-archivo con tracking de SHAs por componente vía `.template/boilerplate.lock.json` (el schema lo declara `cli/lib/updater-types.ts`). Arranca con un chequeo previo que no escribe nada y, en una terminal con pantalla, muestra la corrida en una página local (`--headless` la deja en la terminal; reglas en [`INSTALLER.md`](INSTALLER.md#where-the-run-is-shown)). Junta todas las respuestas antes de escribir el primer archivo: un archivo sincronizado que el proyecto editó y upstream también cambió se pregunta (decidir después, quedarme con lo mío o tomar lo nuevo), y cada archivo que upstream borró es una pregunta propia que por defecto lo conserva. El flag `--auto` no pregunta: sincroniza todo y sobreescribe las divergencias con backup en `.backups/`, ideal para CI o flujos no-interactivos (escrito a mano en una terminal real, abre la página en solo lectura). El flag `--dry-run` simula el sync completo sin escribir nada; `--rollback` restaura desde el directorio de backup más reciente (`.backups/update-{ISO-ts}/`). Requiere git ≥ 2.25 (partial clone). Primera corrida sin `.template/boilerplate.lock.json`: bootstrap automático con bulk sync + escritura inicial del estado del lock. Detalle del flujo y schema en el JSDoc header de `cli/update-boilerplate.ts` y vía `bun sync --help`.

**What a run leaves behind.** Every `bun sync` ends with one "Estado por superficie" table (one row per surface, the list `SURFACE_ORDER` in `cli/lib/updater-parity.ts`, one ok or warn glyph per row), shown in the page's report card and printed in the terminal, followed by ONE parity prompt, also saved to `.agents/prompts/parity-plan.md` (gitignored, single-use). The prompt lists every difference between the project and upstream as a numbered row with concrete evidence (headings added or removed in `AGENTS.md`, hunk counts, server ids missing from a host, archived skill collisions) and asks the AI to present the table and WAIT for a per-row decision, `keep project | take upstream | merge`, before editing anything. One row per path: a watched file that also fails a compat contract (say `.codex/config.toml` or `.pi/mcp.json` missing a server) is one blocking row carrying both the contract evidence and the drift evidence. `--strict` turns compat errors or blocking findings into exit 1 for CI; the default stays warn and exit 0. `.claude/settings.json` is delivered once when the project lacks it (bootstrap-only, like `.codex/`) and then sits on the protected watchlist next to `AGENTS.md`, `.mcp.json` and `opencode.jsonc`: never overwritten, project permissions survive, drift shows up in the prompt. Command files under `.claude/commands/` or `.opencode/commands/` are the project's own; the updater never generates or syncs them (see [Multi-harness architecture](#multi-harness-architecture-one-source-every-harness)). The self-update never trips its own dirty-tree guard, so `--auto` works without `--force` after `cli/` refreshes itself; the lock file and `.backups/` are updater-owned and never count as user dirt. A run that applies nothing leaves the tree byte-identical (the lock is not rewritten just to bump its timestamp), and an aborted run (dirty tree, corrupt lock, failed clone, declined migration or self-update) ends with `Abortado.` and exit 1, never with a success line. On the run that migrates a Claude-era project, the `.claude/skills` alias is deliberately NOT created (git cannot rewrite the staged `.claude/skills/*` deletions behind a symlink, so the pre-commit hook would fail): commit the migration, then `bun run agents:compat` creates it; the closing box says so, and any re-run before that commit keeps deferring it.

**Safeguards.** Release history of each one: `CHANGELOG.md` (the `updater 8.x` sections). `take upstream` is suggested only where the project lacks the content entirely; a row whose evidence names project-only servers, keys, headings or edits suggests `merge`, so following the table literally never deletes a working integration (an `opencode.jsonc` with four project servers reads "declare them in `.mcp.json`, `.codex/config.toml` and `.pi/mcp.json`, or remove them"). `--dry-run` previews with the NEW updater when a self-update is pending: `cli/` is not written, the fetched updater runs from the upstream clone against the project and shows its migration plan, its component preview and its parity table, and the prompt is not saved (`[dry-run] prompt not saved`). When stdin is not a terminal and neither `--auto` nor `--interactive` was passed, the run assumes `--auto` and says so instead of hanging on the scope multi-select. After the apply, the project's own `types:check`, `lint:check` and `skills:check` run as gates (120 s each, `--no-gates` to skip): a failure is a "Verificación" row (exit code, first error lines, which of the failing files this run applied) and a `Gates:` line in the closing box, never an abort. Each `package.json` key kept at the project's value is a `package.json` row with both values in the saved file; a synced file the project had edited and the run overwrote is a `merge` row naming its `.backups/` copy and the hunk count. The run records what it wrote in `.template/last-apply.json` (gitignored, hashed), so a re-run over the still-uncommitted sync proceeds as a no-op instead of aborting; an unrelated file, or a synced file edited by hand since, still aborts, naming the suggested commit and the prompt path. `cli/**` type-checks under a host whose `ProcessEnv` requires `NODE_ENV` (Next.js); a test compiles it that way on every `bun test`.

**Watched files converge.** Synced files that carry project gates converge instead of flip-flopping: `.husky/pre-commit` and `.husky/pre-push` join the protected watchlist (delivered once when missing, never overwritten, one drift row per upstream change with the hunks as evidence), so a committed merge of a hook survives every later `bun sync --auto` and the row does not come back. A project protects any other synced file it merged by hand through `updater.protected_paths` in `.agents/project.yaml` (repo-relative file paths; a path outside the repo, under `.git` or a directory is reported and ignored), with exactly the same treatment; the row for an overwritten edit ends with that fix and the saved prompt repeats it as the YAML to paste. Every `merge` on a watched file says what to port and what to keep: `port upstream additions only: "compilerOptions.allowJs"; keep project-only key: "compilerOptions.jsx"`, `take upstream` only when upstream added keys and nothing else differs, `keep project` when only the project has extra keys, the same over headings for markdown. `.agents/project.yaml` and `.agents/jira-required.yaml` are compared by structure alone: an `informational` row listing the keys upstream added, no row at all for values, which are project identity.

**The boilerplate's own tests stay here.** The unit tests of `cli/`, `scripts/` and the skills, their snapshots and test fixtures verify the boilerplate itself and never reach a project, greenfield or adopted (`BOILERPLATE_TEST_PATTERNS` and `BOILERPLATE_TEST_PATHS` in `cli/lib/boilerplate-only.ts`, mirrored by the scaffold): no sync route delivers them, the self-update included. The `test` script passes `--pass-with-no-tests`, so a project that kept it exits 0 once they are gone. A project that still holds them from an earlier sync loses upstream's unedited copies on the next `bun sync` (`--auto` included, `--dry-run` lists them): each goes to `.backups/update-<ts>/` first, and one informational row names what left. A copy the project edited, a protected path or the test next to one, and a copy whose upstream version cannot be read stay, one row each; a file upstream never had is the project's own and is left alone. On the first sync, which the project's previous updater runs, a copy that updater replaced is judged by the bytes it saved in its backup, so an edited one comes back and is kept. A `package.json` script the project has not changed since the last sync follows upstream's new value; a kept `bun test` script that would find no test file is a blocking row. Inert in the boilerplate's own checkout. Test runs of the heavy end-to-end files (`scripts/ui-up-e2e.test.ts`, `scripts/ui-setup-e2e.test.ts`) are skipped on a workstation: they clone or copy the repo, and they run in CI (`CI=true`) or when forced with `HEAVY_E2E=1`. The boilerplate's CI proves it on every push (`.github/workflows/ci.yml`, job `consumer-matrix`, legs in `packages/consumer-fixture/run-leg.ts`): one throwaway downstream project per shape, synced from the commit and held to a project's gates. The shapes include an adopted app with a protected `cli/lib` file, and a project whose first sync is run by its previous updater, with an edited `cli/` test and the old `test` script.

**Guard scope and quieter parity.** The dirty-tree guard blocks only on uncommitted work the sync would overwrite (a synced component file, an ignore file, `package.json`); dirt anywhere else (`tests/`, app code, a protected file) is listed as `N ruta(s) con cambios sin commitear fuera de lo que este updater escribe; no bloquean` and never aborts `--auto`. A path upstream added after the lock cursor never gets a "project edit overwritten" row. A repo that still tracks `.context/PBI/` in git gets ONE Componentes row (`N tracked path(s) still in git ...; migration recipe saved to .agents/prompts/pbi-cache-migration.md`) with the full recipe in that file, never a terminal dump. A path just declared in `updater.protected_paths` gets its marker seeded with no row; its drift row fires on the next upstream change. The `cli` lock cursor advances after a self-update. MCP registry rows compare each server whole and say what differs: `context7: args differ`, `supabase: env keys differ`, at most three servers named.

**Cursor and closing box.** A parent updater that self-updates without the env signal is still caught by content, so the `cli` lock cursor advances either way; a heading changed only by punctuation (em dash, en dash, hyphen, colon) counts as unchanged; the skills registry regenerates after the parity report, and an overwritten `.agents/skills/` row says to rerun it once restored; a watched file with no marker yet whose upstream copy has not changed since the lock cursor seeds silently instead of firing a row; and the closing box names why gates did not run, `Gates: omitidas (sin cambios)` or `omitidas (--no-gates)`, instead of dropping the line.

<br />

## Companion repo

The testing side lives in [agentic-qa-boilerplate](https://github.com/upex-galaxy/agentic-qa-boilerplate) — sprint-testing, test-documentation, test-automation, regression-testing. Same `.agents/` variable system, same `agentskills.io` layout. Pair them or use one.

<br />

## Multi-harness architecture: one source, every harness

This repo runs on **Claude Code, OpenCode, Codex (CLI + Desktop), Pi and Google Antigravity**; a project's set is `harnesses:` in `.agents/project.yaml`. There is exactly one copy of every instruction and every skill. Where the harnesses genuinely differ (MCP file format, hook API) each keeps a thin versioned adapter. Nothing is duplicated.

> Visual walkthrough: [**Una fuente, todos los harnesses**](https://upex-galaxy.github.io/agentic-dev-boilerplate/harnesses.es.html) (Spanish, published page with diagrams; source `packages/pages-home/harnesses.es.html`), one page of the [docs hub](https://upex-galaxy.github.io/agentic-dev-boilerplate/).

| Surface          | Claude Code                                     | OpenCode                                    | Codex CLI + Desktop                      | Pi | Antigravity | Copilot CLI                              |
| ---------------- | ----------------------------------------------- | ---------------------------------------- | ------------------------------------------- | ---------------------------------------- | ---------------------------------------- | ---------------------------------------- | ----------- | ---------------------------------------- |
| **Instructions** | `AGENTS.md` (native, v2.1.277+) | `AGENTS.md` (native)                        | `AGENTS.md` (native)                     | `AGENTS.md` (native)                     | `AGENTS.md` (native) | `AGENTS.md` (native) |
| **Instruction sections** | `.agents/instructions/` (on demand, via the L0 router) | `.agents/instructions/` (on demand)   | `.agents/instructions/` (on demand)      | `.agents/instructions/` (on demand)      | `.agents/instructions/` (on demand) | `.agents/instructions/` (on demand) |
| **Skills**       | `.claude/skills` **[generated alias]**          | `.agents/skills/` (native)                  | `.agents/skills/` (native)               | `.agents/skills/` (native, needs `/trust`) | `.agents/skills/` (native) | `.agents/skills/` (native)               |
| **Commands**     | none: `/<skill> <mode>` (the skill slash)       | none: skill + mode in prose                 | none: skill + mode in prose              | none: `/skill:<name> <mode>` | none: `/<skill> <mode>` | none: `/<skill> <mode>`                  |
| **Hook**         | `.claude/settings.json` → `UserPromptSubmit` + `PostToolUse` (route re-surface, doc contracts) | `.opencode/plugins/personality-reinject.js` | `.codex/hooks.json` → `UserPromptSubmit` + `PostToolUse` (doc contracts) | `.pi/extensions/agentic-dev.js` | `.agents/hooks.json` → `SessionStart` + `PreInvocation` (routes) + `PostInvocation` (route pending) + `PreToolUse` (secret block) | `.github/hooks/agentic-dev.json` → `sessionStart` + `userPromptTransformed` + `postToolUse` (route pending, doc contracts) + `preCompact` + `preToolUse` (secret block) |
| **MCP**          | `.mcp.json`                                     | `opencode.jsonc`                            | `.codex/config.toml`                     | `.pi/mcp.json` | `.agents/mcp_config.json` | `.github/mcp.json`                       |

- **Instructions.** The instructions load in layers (progressive disclosure, [ADR-0009](.context/ADR/ADR-0009-progressive-disclosure-of-instructions.md)). `AGENTS.md` is the always-on core (L0): the binding sentence of each Critical Rule, the behavioural layer, the orchestration core, the LOAD PROTOCOL and a fixed router. Each topic lives in its own file under `.agents/instructions/` (L1), read on demand when the router or a `ROUTE:` line names it. Every harness loads `AGENTS.md` natively, Claude Code included (v2.1.277 or later, code.claude.com/docs/en/memory), so the repo ships no `CLAUDE.md`. A `CLAUDE.md` or `CLAUDE.local.md` in the checkout or in any folder above it makes Claude Code read that file instead of `AGENTS.md`: `agents:compat:check` fails on a root `CLAUDE.md` that does not import `AGENTS.md` and on the retired `@AGENTS.md` shim, which `bun run agents:compat` and `bun sync` delete, and `setup:doctor` warns about the rest. L0 also imports `package.json` and `.agents/project.yaml` for Claude Code, as bare `@` tokens in their router rows; OpenCode and Codex follow the same rows' reinforced instruction to read them. Operational prose in the shim is structural drift, and `agents:compat:check` fails on it; `bun run instructions:check` gates the L0 byte budget under Codex's 32 KiB cut, and three locks keep the split from eroding ([ADR-0014](.context/ADR/ADR-0014-instructions-maintenance-locks.md)): the router table is frozen behind the ADR that decided it, the labelled-prompt router eval runs on every call, and every section ships complete. Where a new sentence goes, and the one procedure for editing the instructions: `.agents/skills/agentic-dev-core/references/instructions-doctrine.md`. `bun run instructions:audit` measures, from local Claude Code transcripts, how often the agent actually reads a section the hook routed. Walkthrough: [Las instrucciones, en capas](https://upex-galaxy.github.io/agentic-dev-boilerplate/decks/progressive-disclosure/how-it-works.es.html).
- **Skills.** Every repo skill lives committed in `.agents/skills/`, and the project-level community skills install into the same store. OpenCode, Codex, Pi, Antigravity and Copilot CLI read it directly (Pi only in a trusted folder); Claude Code reaches it through `.claude/skills`, a POSIX symlink (Windows junction) that is generated and gitignored: never committed, never hand-edited. Each skill declares the hosts it supports in its `compatibility:` frontmatter per the [agentskills.io](https://agentskills.io) spec, and hosts without slash triggers auto-activate from the same `description` field.
- **Commands.** None ship: a skill plus a mode is the one invocation form on every harness ([ADR-0006](.context/ADR/ADR-0006-skill-plus-mode-invocation.md)). A project may keep its own command files; one named like a skill hides that skill's instructions, so the check fails on it and `bun run agents:compat` moves it to `.backups/shadowing-commands/`.
- **Hook.** `.agents/hooks/personality-reinject.mjs` holds the output contract and the `AGENT IDENTITY:` line (the source of the `Worktree:` / `Session:` commit trailers) once, and classifies each prompt against the L0 router and each section's `triggers:` to emit one `ROUTE: read <file>` line per instruction file the session has not been routed to yet. Claude Code and Codex run it as a `UserPromptSubmit` command hook (the Codex adapter carries a POSIX and a PowerShell command) and again on `SessionStart` with the `compact` and `clear` matchers, which re-arm the routes; Copilot CLI runs it as command hooks whose JSON output rewrites the prompt the model sees; OpenCode imports the same lines from a thin plugin (it routes from `chat.message` on OpenCode 1 and from the session `prompt` hook on OpenCode 2), and Pi from the extension `.pi/extensions/agentic-dev.js` (identity line, `ROUTE:` lines, `ROUTE-PENDING` from `tool_result`, re-arm on `session_compact`, session naming); Antigravity runs the emitter and a secret block as command hooks from `.agents/hooks.json` and gets its routes through `PreInvocation`, because it has no prompt-submit event. A second hook, `.agents/hooks/doc-contracts.mjs`, runs after file edits in Claude Code, Codex and Copilot CLI: an edit inside a `LINT.IfChange` region gets one `DOCS:` line naming the pages that describe it (ADR-0017; silent outside the boilerplate's own repo, and OpenCode and Antigravity rely on the pre-push and CI gate).
- **MCP.** Every server declared in `.mcp.json` must exist in the other configs in use with the same `.env` dependencies; without Claude the canonical set is the first declared harness's file. Parity is checked semantically: each native format (JSON / JSONC / TOML) is normalized into a common shape, then compared on the `.env` variables each server depends on, so a server missing from one host, or present in one host only, is a failure. The servers this boilerplate ships (`KNOWN_MCP_IDS` in `cli/lib/agent-compatibility-contracts.ts`) additionally get a strict per-host shape check when declared; a downstream project with a different set passes on the generic check alone. Every server that needs `.env` values starts through the `.env` loader on every host (`MCP_ENV_LOADER_*` in the same file), its `--filter` is the dependency set parity compares, and no `${VAR}` / `{env:}` / `{file:}` / `env_vars` may sit beside it.
- **Antigravity.** Two files: `.agents/mcp_config.json` (the MCP registry, same `mcpServers` shape as `.mcp.json` and the same `.env` loader lines, with no `type` key; a remote server uses `serverUrl`) and `.agents/hooks.json` (one command-hook group, `agentic-dev`, over the shared emitter and the secret block). Detection reads those two files only, never `.agents/` as a whole, because skills, hooks and the project yaml live there. Open it bare, `agy`, never inside a loader. **Trust first:** the CLI asks to trust the workspace before indexing it, and the App blocks the workspace MCP and hooks until the folder is trusted; `bun run setup:doctor` reads `trustedWorkspaces` from `~/.gemini/antigravity-cli/settings.json` read only and reports `unknown` when the shape differs. **No prompt-submit event:** the `ROUTE:` lines ride `PreInvocation`, and the emitter never repeats one in a conversation. **No compaction event, no doc-contract hook:** the pre-push and CI gate cover both. **The block is a seatbelt:** a repo cannot commit a deny list for Antigravity (permissions live only in the user's `~/.gemini/antigravity-cli/settings.json`), so the `PreToolUse` hook refuses direct reads of `.env*` (not `.env.example` or the schemas), `.auth/**`, `.claude/settings.local.json` and the `printenv`-style commands, and shell commands that read a secret file (`cat .env`, `grep X .env.local`, `cp .env /tmp`, `base64 < .env`) are refused too, while a command that reaches the file through a name it never spells passes. User-level MCP servers go in `~/.gemini/config/mcp_config.json` (`agy mcp add`); claude.ai connectors do not exist on Antigravity. Antigravity Remote is not shipped: its setup script and variables live in the web app. Windows is unverified. Facts are from antigravity.google/docs, checked 2026-12-18 and not measured live. The installer offers Antigravity with slug `antigravity`, preselected only when detected; an existing project gets no Antigravity file unless it declares it or the files exist.
- **Copilot CLI.** Two files: `.github/mcp.json` (the MCP registry, same `mcpServers` shape as `.mcp.json`, same `.env` loader lines, each server with `"type": "local"` and `"tools": ["*"]`) and `.github/hooks/agentic-dev.json` (the hook adapter over the shared emitters). Detection reads those two files only, never `.github/` as a whole, because workflows live there. Open it bare, `copilot`, never inside a loader. **Trust first:** Copilot asks to trust the folder on first run, and project MCP loads only in a trusted folder (`trustedFolders` in `~/.copilot/config.json`); `bun run setup:doctor` reads it and warns. **Sign in** with `/login`, or with a fine-grained token that has the "Copilot Requests" permission in `COPILOT_GITHUB_TOKEN`, set in your own shell and never in the repo. **Install** with `npm install -g @github/copilot` (Node 22+), `brew install --cask copilot-cli` or `winget install GitHub.Copilot`. **Per-prompt routes** ride `userPromptTransformed`, because `userPromptSubmitted` cannot inject anything. **Hooks can arrive twice:** Copilot also runs the hooks of `.claude/settings.json`, so the emitters stay silent when Claude's registration runs inside a checkout that has the Copilot adapter. **The block is a seatbelt:** Copilot has no deny config, so a `preToolUse` hook refuses direct reads of secrets and shell commands that read a secret file (`cat .env`, `grep X .env.local`, `cp .env /tmp`, `base64 < .env`) (a seatbelt: a command that reaches the file through a name it never spells passes). User-level MCP servers go in `~/.copilot/mcp-config.json` (`copilot mcp add`); claude.ai connectors do not exist on Copilot CLI. Facts checked against docs.github.com on 2026-12-18, not measured live. The installer offers it with slug `copilot`, preselected only when detected; an existing project gets no Copilot file unless it declares Copilot or the files exist.
- **One harness is enough.** The harnesses a project uses are listed in `.agents/project.yaml` as `harnesses:` (written by `bun setup`, which offers to delete the files of the ones left out). Every gate checks only that list; absent or `null` means detect from the files present, and the boilerplate itself always checks every harness ([ADR-0013](.context/ADR/ADR-0013-declared-harnesses.md)).
- **Commit provenance.** Rule #3 in `AGENTS.md` bans AI attribution on every harness. Every agent commit ends with two harness-agnostic trailers, `Worktree:` then `Session:`, copied from the `AGENT IDENTITY:` line the prompt hook injects on every harness; `Claude-Session:` and every other branded trailer are forbidden (ADR-0004). `.husky/commit-msg` warns, never blocks.

Only the hosts in `HARNESSES` (`cli/lib/harness-selection.ts`) have an adapter. `docs/mcp/*.template.*` holds opt-in MCP config templates for them (Pi uses `claude.template.json` as is, adding `"exposure": "deferred"` and a `description`); any other host is outside the contract.

### Regenerating and verifying

Bold `[generated]` cells above are output. Edit the source, then regenerate:

| Generated artifact                                  | Its source                                   | Regenerate              |
| --------------------------------------------------- | -------------------------------------------- | ----------------------- |
| `.claude/skills` (POSIX symlink / Windows junction) | `.agents/skills/`                            | `bun run agents:compat` |

```bash
bun run agents:compat         # regenerate every derived harness artifact, move shadowing commands aside, then check
bun run agents:compat:check   # validate the whole contract (also runs in repo:check + pre-push)
```

`agents:compat:check` covers, for the harnesses in use, the shim bytes, the alias target, any command that shadows a skill, the hook adapters, MCP parity and the eslint block wiring. It runs inside `bun run repo:check`, unconditionally in the pre-push hook, and in pre-commit whenever a harness surface is staged. `bun run setup:doctor` reports the same surfaces plus the repository trust of Codex and Pi and the workspace trust of Antigravity: project `.codex/` config and hooks load only in a trusted repo (Pi's project trust gates `.agents/skills`, `.pi/mcp.json` and `.pi/extensions`; Antigravity's App blocks the workspace MCP and hooks until the folder is trusted), and that is runtime state no file read can verify, so the doctor reports it as WARN.

**Updating a project created before this change.** The first `bun sync` on a Claude-era project runs a migration preflight before any component sync: it promotes `CLAUDE.md` to `AGENTS.md` and deletes `CLAUDE.md`, moves every skill under `.claude/skills/` into `.agents/skills/` (project-authored ones included), and archives any name collision under `.template/pre-agents-migration/` instead of overwriting. Nothing is deleted, and a second run is a no-op. Details in [`INSTALLER.md`](INSTALLER.md#multi-harness-layout-one-source-every-harness) and [ADR-0002](.context/ADR/ADR-0002-multi-harness-single-source.md).

The `.agents/` variable system is harness-agnostic and unchanged across every harness.

<br />

## Future hooks

Room for per-phase model routing. The skill registry (`.agents/skills/REGISTRY.md`, `bun run skills:registry`), Engram cross-session memory and the CI-validated multi-harness contract (`bun run agents:compat:check`) are already shipped, not future work. Notes in `AGENTS.md`.

<br />

## License

MIT — see [`LICENSE`](LICENSE).

<br />

## Status

Renamed from `ai-driven-project-starter` to `agentic-dev-boilerplate`.

<br />

---

<div align="center">

<sub><b>You are here</b> — project overview for visitors · <b>Read time</b> ~5 min · <b>Next</b>: <code>bunx create-agentic-dev@latest &lt;your-repo-name&gt;</code> to bootstrap · <code>bun run onboarding</code> for the visual repo tour · <a href="https://upex-galaxy.github.io/agentic-dev-boilerplate/">docs hub</a> · <a href="INSTALLER.md"><code>INSTALLER.md</code></a> for installer details.</sub>

</div>
