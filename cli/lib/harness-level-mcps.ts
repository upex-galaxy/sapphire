/**
 * @fileoverview MCP servers that run at HARNESS level, not in the project.
 *
 * Principle (ADR-0005): a remote MCP server whose only project-side content is
 * an API key is the harness's business. It is connected once per machine (a
 * claude.ai connector, a user-scope server, the OpenCode / Codex / Pi / Antigravity / Copilot user config),
 * and the skills resolve it by CAPABILITY, whatever prefix the host gives its
 * tools (`agentic-dev-core/references/mcp-capabilities.md`). Only LOCAL
 * (stdio) servers stay in the project MCP files.
 *
 * This module is the ONE list of the harness-level servers the repo
 * recommends (the ones that moved out, plus Exa, which never was committed),
 * in the order a capability prefers them, so the doctor, the installer's
 * closing guidance and the updater's parity row name the same things. It also
 * reads the user-level harness configs, read-only, to tell a developer whether
 * such a server is "provided elsewhere" on this machine. A cloud connector
 * (claude.ai) leaves no file behind and is reported as not detectable, never
 * as absent.
 *
 * Import-closed: node builtins, `Bun.TOML` and `cli/lib` siblings only.
 */

import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { stripJsonComments, stripTrailingCommas } from './agent-compatibility-contracts.ts';

export type HarnessId = 'claude' | 'opencode' | 'codex' | 'pi' | 'antigravity' | 'copilot';

export interface HarnessLevelMcp {
  /** The server id a user-level config usually registers it under. */
  id: string
  /** Capability name from `mcp-capabilities.md`. */
  capability: string
  /** The `.env` key the committed server used to need, for the migration message only; null when upstream never committed the server. */
  formerEnvVar: string | null
  /** Remote endpoint, so a user-level server named differently still matches. */
  urlHost: string
  /** One line for a human: what the server is for. */
  purpose: string
}

export const HARNESS_LEVEL_MCPS: readonly HarnessLevelMcp[] = [
  {
    id: 'exa',
    capability: 'web-search',
    formerEnvVar: null,
    urlHost: 'mcp.exa.ai',
    purpose: 'web search, first choice: semantic search and page fetch for spikes, fixes and doc checks ([WEB_SEARCH_TOOL])',
  },
  {
    id: 'tavily',
    capability: 'web-search',
    formerEnvVar: 'TAVILY_API_KEY',
    urlHost: 'mcp.tavily.com',
    purpose: 'web search, second choice: community fixes, error lookups, non-doc research ([WEB_SEARCH_TOOL])',
  },
];

/**
 * Remote MCP servers a project opts into with a choice, never a boilerplate
 * default (owner decision D1 and D4, 2026-12-17): remote with OAuth first,
 * a local stdio server only when there is no other way. Nothing is written to
 * the project MCP files: the developer connects the server once per machine
 * with `remoteMcpCommands`, and signs in through the browser. No token is
 * asked at install and no `.env` value is involved.
 *
 *   - `supabase`: applies when `stack.database.provider` is `supabase`.
 *   - `n8n`: the built-in MCP of the user's own n8n instance (Settings, MCP
 *     access), so there is no fixed host. A project still running the
 *     community `n8n-mcp` stdio server declares it itself.
 */
export interface OptInRemoteMcp extends HarnessLevelMcp {
  optIn: 'supabase' | 'n8n'
  /** Endpoint to register; null when it is the user's own instance. */
  url: string | null
  /** Where the endpoint shape comes from, for a reviewer. */
  source: string
  /** One line of what signing in looks like. */
  auth: string
}

export const OPT_IN_REMOTE_MCPS: readonly OptInRemoteMcp[] = [
  {
    id: 'supabase',
    capability: 'db',
    formerEnvVar: 'SUPABASE_ACCESS_TOKEN',
    urlHost: 'mcp.supabase.com',
    purpose: 'database MCP for a Supabase project: schema, SQL, migrations, logs, advisors ([DB_TOOL])',
    optIn: 'supabase',
    url: 'https://mcp.supabase.com/mcp',
    source: 'https://supabase.com/docs/guides/ai-tools/mcp',
    auth: 'OAuth in the browser on first use; no personal access token',
  },
  {
    id: 'n8n',
    capability: 'automation-flows',
    formerEnvVar: 'N8N_API_KEY',
    urlHost: '',
    purpose: 'workflow automation through the MCP built into your own n8n instance ([AUTOMATION_FLOWS_TOOL])',
    optIn: 'n8n',
    url: null,
    source: 'https://docs.n8n.io/advanced-ai/mcp/accessing-n8n-mcp-server/',
    auth: 'OAuth2 in the browser, or an access token from the instance settings; the endpoint is <your-instance>/mcp-server/http',
  },
];

function isOptIn(entry: HarnessLevelMcp): entry is OptInRemoteMcp {
  return 'optIn' in entry;
}

/** The command that connects `entry` once per machine, per host. `url` falls back to the placeholder for a self-hosted instance. */
export function remoteMcpCommands(entry: OptInRemoteMcp): Record<HarnessId, string> {
  const url = entry.url ?? 'https://<your-n8n-instance>/mcp-server/http';
  return {
    claude: `claude mcp add --scope user --transport http ${entry.id} ${url}   (then /mcp inside a session to sign in)`,
    opencode: `opencode mcp add ${entry.id} --global --url ${url}`,
    codex: `codex mcp add ${entry.id} --url ${url}   (then codex mcp login ${entry.id})`,
    pi: `pi mcp add ${entry.id} --url ${url}`,
    antigravity: `agy mcp add ${entry.id} ${url}`,
    copilot: `/mcp add ${entry.id} inside a session (type http, url ${url}, tools ["*"]), or the same entry in ~/.copilot/mcp-config.json`,
  };
}

/**
 * How to connect one at harness level, per host.
 *
 * Two host-specific traps the strings carry:
 *   - `claude mcp list` does not apply `.claude/settings.local.json`'s `env`
 *     block, so it reports servers as failing that a session connects fine.
 *     `/mcp` inside a session is the real check.
 *   - Codex `--bearer-token-env-var` reads the token from Codex's process
 *     environment, which a Codex Desktop launch does not have. OAuth
 *     (`codex mcp login`) keeps the token in Codex's own store and works for
 *     both the CLI and the desktop app.
 */
export const HARNESS_LEVEL_HOWTO: Record<HarnessId, { where: string, how: string }> = {
  claude: {
    where: '~/.claude.json (user scope) or a claude.ai connector',
    how: 'claude mcp add --scope user --transport http <name> <url>   (or connect it from claude.ai settings). Check it with `/mcp` inside a session: `claude mcp list` ignores the settings env block and can report a working server as failed',
  },
  opencode: {
    where: '~/.config/opencode/opencode.json (global config: key "mcp.servers" on OpenCode 2, "mcp" on OpenCode 1)',
    how: 'OpenCode 2: opencode mcp add <name> --global --url <url> [--header Authorization=...]; OpenCode 1: add it under "mcp" in the global config. A project opencode.jsonc must not re-declare it',
  },
  codex: {
    where: '~/.codex/config.toml ([mcp_servers.<name>]), shared by the Codex CLI and the desktop app',
    how: 'codex mcp add <name> --url <url>, then codex mcp login <name> (OAuth). Avoid --bearer-token-env-var for the desktop app: it reads a process environment a Dock launch does not have',
  },
  pi: {
    where: '~/.pi/agent/mcp.json (key "mcpServers"); claude.ai connectors do not exist on Pi',
    how: 'pi mcp add <name> --url <url>, or pi mcp add <name> -- <command> [args...]. Check it with `pi mcp list` or `/mcp` inside a session. Pi hides tools under its default `codemode` exposure: set `"exposure": "deferred"` so a capability resolves by tool-name suffix, with hyphens as underscores.',
  },
  antigravity: {
    where: '~/.gemini/config/mcp_config.json (key "mcpServers"); claude.ai connectors do not exist on Antigravity',
    how: 'agy mcp add <name> <command-or-url> (it writes that global file), or edit the file: {"mcpServers": {"<name>": {"serverUrl": "<url>"}}}. Antigravity reads a remote server as streamable HTTP only, under `serverUrl` (antigravity.google/docs, 2026-12-18; not run against a live Antigravity)',
  },
  copilot: {
    where: '~/.copilot/mcp-config.json (key "mcpServers"); claude.ai connectors do not exist on Copilot CLI',
    how: 'copilot mcp add <name> (or the /mcp add command inside a session), or edit the file: {"mcpServers": {"<name>": {"type": "http", "url": "<url>", "tools": ["*"]}}}. Copilot CLI reads `tools` as required, so always write `"tools": ["*"]` (docs.github.com, 2026-12-18; not run against a live Copilot)',
  },
};

export interface UserLevelMcpServers {
  /** Server ids (lowercased) plus the host part of every `url` found, per harness. */
  claude: string[]
  opencode: string[]
  codex: string[]
  pi: string[]
  antigravity: string[]
  copilot: string[]
  /** Files that were read, for the report. Never their contents. */
  sources: string[]
}

/** Where each harness keeps its user-level config. `home` is injectable for tests. */
export function userLevelConfigPaths(home = homedir(), env: NodeJS.ProcessEnv = process.env): Record<HarnessId, string[]> {
  const xdg = env.XDG_CONFIG_HOME && env.XDG_CONFIG_HOME.trim() !== '' ? env.XDG_CONFIG_HOME : join(home, '.config');
  return {
    claude: [join(home, '.claude.json')],
    opencode: [join(xdg, 'opencode', 'opencode.json'), join(xdg, 'opencode', 'opencode.jsonc')],
    codex: [join(home, '.codex', 'config.toml')],
    pi: [join(env.PI_CODING_AGENT_DIR && env.PI_CODING_AGENT_DIR.trim() !== '' ? env.PI_CODING_AGENT_DIR : join(home, '.pi', 'agent'), 'mcp.json')],
    antigravity: [join(home, '.gemini', 'config', 'mcp_config.json')],
    copilot: [join(home, '.copilot', 'mcp-config.json')],
  };
}

function urlHost(value: unknown): string | null {
  if (typeof value !== 'string') { return null; }
  try { return new URL(value).host.toLowerCase(); }
  catch { return null; }
}

/** Ids and url hosts of one `mcpServers`-shaped registry object. */
function collectRegistry(registry: unknown, out: Set<string>): void {
  if (typeof registry !== 'object' || registry === null || Array.isArray(registry)) { return; }
  for (const [id, server] of Object.entries(registry as Record<string, unknown>)) {
    out.add(id.toLowerCase());
    if (typeof server === 'object' && server !== null && !Array.isArray(server)) {
      for (const key of ['url', 'serverUrl']) {
        const host = urlHost((server as Record<string, unknown>)[key]);
        if (host !== null) { out.add(host); }
      }
    }
  }
}

/**
 * Read the user-level MCP registries of every harness. Read-only, never
 * throws: an unreadable or unparseable file contributes nothing. Values (a
 * bearer token in a header) are never returned: ids and url hosts only.
 *
 *   - Claude Code: `~/.claude.json` -> `mcpServers` (user scope) and
 *     `projects.<path>.mcpServers` (local scope, any project).
 *   - OpenCode: the global config -> `mcp.servers` (V2) or `mcp` (V1).
 *   - Codex: `~/.codex/config.toml` -> `mcp_servers`.
 *   - Pi: `~/.pi/agent/mcp.json` -> `mcpServers`.
 *   - Antigravity: `~/.gemini/config/mcp_config.json` -> `mcpServers`.
 *   - Copilot CLI: `~/.copilot/mcp-config.json` -> `mcpServers`.
 */
export function readUserLevelMcpServers(home = homedir(), env: NodeJS.ProcessEnv = process.env): UserLevelMcpServers {
  const paths = userLevelConfigPaths(home, env);
  const found: Record<HarnessId, Set<string>> = { claude: new Set(), opencode: new Set(), codex: new Set(), pi: new Set(), antigravity: new Set(), copilot: new Set() };
  const sources: string[] = [];

  for (const file of paths.claude) {
    if (!existsSync(file)) { continue; }
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
      sources.push(file);
      collectRegistry(parsed.mcpServers, found.claude);
      const projects = parsed.projects;
      if (typeof projects === 'object' && projects !== null) {
        for (const project of Object.values(projects as Record<string, unknown>)) {
          if (typeof project === 'object' && project !== null) { collectRegistry((project as Record<string, unknown>).mcpServers, found.claude); }
        }
      }
    }
    catch { /* unreadable or not JSON: contributes nothing */ }
  }
  for (const file of paths.opencode) {
    if (!existsSync(file)) { continue; }
    try {
      const parsed = JSON.parse(stripTrailingCommas(stripJsonComments(readFileSync(file, 'utf8')))) as Record<string, unknown>;
      sources.push(file);
      // OpenCode 2 nests servers under `mcp.servers`; OpenCode 1 lists them
      // directly under `mcp`. Without this a V2 config reads as one server
      // named "servers".
      const mcp = parsed.mcp;
      const v2Servers = typeof mcp === 'object' && mcp !== null ? (mcp as Record<string, unknown>).servers : undefined;
      collectRegistry(typeof v2Servers === 'object' && v2Servers !== null ? v2Servers : mcp, found.opencode);
    }
    catch { /* contributes nothing */ }
  }
  for (const file of paths.codex) {
    if (!existsSync(file)) { continue; }
    try {
      const parsed = Bun.TOML.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
      sources.push(file);
      collectRegistry(parsed.mcp_servers, found.codex);
    }
    catch { /* contributes nothing */ }
  }
  for (const file of paths.pi) {
    if (!existsSync(file)) { continue; }
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
      sources.push(file);
      collectRegistry(parsed.mcpServers, found.pi);
    }
    catch { /* contributes nothing */ }
  }
  for (const file of paths.antigravity) {
    if (!existsSync(file)) { continue; }
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
      sources.push(file);
      collectRegistry(parsed.mcpServers, found.antigravity);
    }
    catch { /* contributes nothing */ }
  }
  for (const file of paths.copilot) {
    if (!existsSync(file)) { continue; }
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
      sources.push(file);
      collectRegistry(parsed.mcpServers, found.copilot);
    }
    catch { /* contributes nothing */ }
  }
  return {
    claude: [...found.claude].sort(),
    opencode: [...found.opencode].sort(),
    codex: [...found.codex].sort(),
    pi: [...found.pi].sort(),
    antigravity: [...found.antigravity].sort(),
    copilot: [...found.copilot].sort(),
    sources,
  };
}

export type HarnessLevelState = 'provided elsewhere' | 'not detectable';

export interface HarnessLevelVerdict {
  id: string
  capability: string
  state: HarnessLevelState
  /** Harnesses whose user-level config declares the server (by id or by url host). */
  hosts: HarnessId[]
  /** One line for the report. */
  detail: string
}

/**
 * Pure classifier: is `entry` declared in any user-level config? A hit by id
 * OR by url host counts (a user may have named the server differently). No hit
 * is "not detectable", never "missing": a claude.ai connector, the most common
 * route on Claude Code, writes no file this can read.
 */
export function classifyHarnessLevelMcp(entry: HarnessLevelMcp, servers: Pick<UserLevelMcpServers, HarnessId>): HarnessLevelVerdict {
  const hosts = (['claude', 'opencode', 'codex', 'pi', 'antigravity', 'copilot'] as const).filter(h =>
    servers[h].includes(entry.id.toLowerCase()) || (entry.urlHost !== '' && servers[h].includes(entry.urlHost.toLowerCase())));
  if (hosts.length > 0) {
    return { id: entry.id, capability: entry.capability, state: 'provided elsewhere', hosts, detail: `declared in the user-level config of: ${hosts.join(', ')}` };
  }
  if (isOptIn(entry)) {
    const commands = remoteMcpCommands(entry);
    return {
      id: entry.id,
      capability: entry.capability,
      state: 'not detectable',
      hosts: [],
      detail: `this project chose ${entry.optIn}; connect the remote MCP once per machine and sign in through the browser (${entry.auth}). `
        + `${(['claude', 'opencode', 'codex', 'pi', 'antigravity', 'copilot'] as const).map(h => `${h}: ${commands[h]}`).join('; ')}`,
    };
  }
  return {
    id: entry.id,
    capability: entry.capability,
    state: 'not detectable',
    hosts: [],
    detail: 'not in any user-level config this machine exposes; a claude.ai connector leaves no file behind, so absence here proves nothing. '
      + `Connect it per host: ${(['claude', 'opencode', 'codex', 'pi', 'antigravity', 'copilot'] as const).map(h => `${h}: ${HARNESS_LEVEL_HOWTO[h].where}`).join('; ')}`,
  };
}

/** Every harness-level server, classified against this machine's user-level configs. */
export function harnessLevelMcpReport(home = homedir(), env: NodeJS.ProcessEnv = process.env, chosen: readonly OptInRemoteMcp[] = []): { verdicts: HarnessLevelVerdict[], sources: string[] } {
  const servers = readUserLevelMcpServers(home, env);
  return { verdicts: [...HARNESS_LEVEL_MCPS, ...chosen].map(m => classifyHarnessLevelMcp(m, servers)), sources: servers.sources };
}
