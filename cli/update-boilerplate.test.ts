import type { ReportSink } from './lib/updater-types.ts';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, test } from 'bun:test';

import { parse as parseYaml } from 'yaml';
import { stripYamlComments } from './lib/agents-schema.ts';
import { applyEddWorkflowPlan, buildEddWorkflowVersions, checkEddWorkflowVersions, eddWorkflowFindings, planEddWorkflowRefresh, readEddWorkflowVersions, workflowHash } from './lib/edd-workflow-versions.ts';
import { unusedHarnessPaths } from './lib/harness-selection.ts';
import { BOILERPLATE_TEST_PATHS, BOILERPLATE_TEST_PATTERNS } from './lib/updater-adopt.ts';
import { cleanupDeprecated, isRepoOnlyForRun, isRepoOnlyPath, validateComponentRegistry } from './lib/updater-core.ts';
import { RETIRED_HARNESS_LAUNCHER, RETIRED_HARNESS_SCRIPTS } from './lib/updater-parity.ts';
import { backfillProjectYamlFromSchema, COMPONENTS, DEPRECATED_FILES, EDD_WORKFLOW_FILES, eddWorkflowsDelivered, GATE_SCRIPTS, gateScriptsFor, gatesSummaryLine, MCP_TEMPLATE_AGENTS, MCP_TEMPLATE_FILE, parseArgs, reportEddContract, resolveProtectedWatchlist, RETIRED_COMMAND_WRAPPERS, RETIRED_DOCS_FILES, RETIRED_ORCHESTRATION_FILES, RETIRED_SECTION_FILES, RETIRED_SKILL_FILES, runEddContract, runGate, summarizeGates, worktreeRefusal } from './update-boilerplate.ts';

const temporaryRoots: string[] = [];

function temporaryRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'updater wrapper '));
  temporaryRoots.push(root);
  return root;
}

afterEach(() => {
  while (temporaryRoots.length > 0) {
    const root = temporaryRoots.pop();
    if (root) { rmSync(root, { recursive: true, force: true }); }
  }
});

describe('component registry', () => {
  test('no two components claim the same path', () => {
    expect(() => validateComponentRegistry(COMPONENTS)).not.toThrow();
  });

  test('no shell autoloader travels: .envrc is never delivered, watched, or deleted downstream', () => {
    // Each process loads its own config (the MCP .env loader,
    // `bunx varlock run --`), so nothing upstream exports .env into a shell. A
    // downstream .envrc is the developer's own file: the updater leaves it alone.
    const autoloaders = ['.envrc', '.envrc.local'];
    const shipped = COMPONENTS.flatMap(c => [...c.paths, ...(c.files ?? []).map(f => c.paths[0] === '.' ? f : `${c.paths[0]}/${f}`)]);
    const cwd = mkdtempSync(join(tmpdir(), 'updater-envrc-'));
    try {
      const watched = resolveProtectedWatchlist(cwd).map(e => e.path);
      for (const p of autoloaders) {
        expect(shipped).not.toContain(p);
        expect(watched).not.toContain(p);
        expect(DEPRECATED_FILES.map(d => d.path)).not.toContain(p);
      }
    }
    finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

  test('the retired harness launchers never travel again and are never deleted downstream (ADR-0016)', () => {
    // The package.json sync only APPENDS keys upstream declares, so upstream
    // must not declare them; the launcher file is neither shipped by the
    // boilerplate nor a deprecation (deletion) candidate.
    const upstreamScripts = (JSON.parse(readFileSync(join(import.meta.dir, '..', 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
    for (const name of RETIRED_HARNESS_SCRIPTS) {
      expect(Object.keys(upstreamScripts)).not.toContain(name);
    }
    expect(Object.values(upstreamScripts).join('\n')).not.toContain(RETIRED_HARNESS_LAUNCHER);
    expect(existsSync(join(import.meta.dir, '..', RETIRED_HARNESS_LAUNCHER))).toBe(false);
    expect(DEPRECATED_FILES.map(d => d.path)).not.toContain(RETIRED_HARNESS_LAUNCHER);
  });

  test('.oxlintrc.json ships once (bootstrap-only): downstream receives a config agents:compat:check accepts, and keeps its own overrides', () => {
    expect(COMPONENTS.find(c => c.name === 'oxlint-config')).toMatchObject({ type: 'file-list', paths: ['.'], files: ['.oxlintrc.json'], bootstrapOnly: true });
    expect(COMPONENTS.find(c => c.name === 'tooling')?.files).toEqual(expect.arrayContaining(['.oxlintrc.base.json', 'guard-eslint-plugin.js']));
  });

  test('bun sync never walks .agents/edd: a project\'s allowed_signers is its own', () => {
    const covered = COMPONENTS.flatMap(c => c.type === 'file-list' ? (c.files ?? []).map(f => `${c.paths[0]}/${f}`.replace(/^\.\//, '')) : c.paths);
    expect(covered.filter(p => p === '.agents' || p.startsWith('.agents/edd'))).toEqual([]);
  });

  test('the five EDD workflows travel together: the run and its judge post the required check, the promotion check ids get a poster, a missing copy is delivered', () => {
    expect(COMPONENTS.find(c => c.name === 'edd-workflows')).toMatchObject({ type: 'file-list', paths: ['.github/workflows'], files: ['edd-run.yml', 'edd-judge.yml', 'evidence.yml', 'contract-checks.yml', 'edd-promotion.yml'], bootstrapOnly: true });
    const applied = ['.github/workflows/evidence.yml', '.github/workflows/edd-promotion.yml', '.github/workflows/ci.yml', 'scripts/edd.ts'].map(path => ({ entry: { path } }));
    expect(eddWorkflowsDelivered({ applied } as unknown as Parameters<typeof eddWorkflowsDelivered>[0])).toEqual(['.github/workflows/evidence.yml', '.github/workflows/edd-promotion.yml']);
  });

  test('the starter evidence commands name no boilerplate-only path: a consumer has every path they run', () => {
    const schema = parseYaml(readFileSync(join(import.meta.dir, '..', '.agents', 'project.schema.yaml'), 'utf8')) as { evidence: { agentic: { id: string, cmd?: string }[] } };
    const named = schema.evidence.agentic.flatMap(c => (c.cmd ?? '').split(/\s+/).filter(t => t.startsWith('./')).map(t => t.slice(2)));
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter(p => isRepoOnlyForRun({ repoOnlyPaths: BOILERPLATE_TEST_PATHS, repoOnlyPatterns: BOILERPLATE_TEST_PATTERNS }, p))).toEqual([]);
  });

  test('.claude/settings.json ships once (bootstrap-only) and stays out of every directory component', () => {
    const rootConfig = COMPONENTS.find(c => c.name === 'agent-root-config');
    expect(rootConfig).toMatchObject({ type: 'file-list', paths: ['.claude'], files: ['settings.json'], bootstrapOnly: true });
    // `.claude` itself is never a directory component: `.claude/commands` is
    // the project's own, the alias `.claude/skills` is generated.
    expect(COMPONENTS.filter(c => c.type !== 'file-list').flatMap(c => c.paths)).not.toContain('.claude');
  });

  test('the retired command aliases leave the sync and are removed downstream, the project\'s own commands stay', () => {
    const paths = COMPONENTS.flatMap(c => c.paths);
    for (const p of ['.agents/compatibility', '.claude/commands', '.opencode/commands']) {
      expect(paths).not.toContain(p);
    }
    expect(COMPONENTS.find(c => c.name === 'commands')).toBeUndefined();
    // Muscle memory: the retired component name still selects the one that replaced it.
    expect(parseArgs(['commands']).commands).toEqual(['agent-compatibility']);

    const retired = RETIRED_COMMAND_WRAPPERS.map(d => d.path);
    expect(retired).toContain('.agents/compatibility/command-aliases.json');
    expect(retired).toContain('.claude/commands/business-data-map.md');
    expect(retired).toContain('.opencode/commands/sync-ai-memory.md');
    // Same alias set on both hosts: one wrapper per host per alias.
    const byHost = (dir: string): string[] => retired.filter(p => p.startsWith(`${dir}/`)).map(p => p.slice(dir.length + 1)).sort();
    expect(byHost('.claude/commands')).toEqual(byHost('.opencode/commands'));
    expect(retired).not.toContain('.agents/compatibility/command-aliases.project.json');
    for (const d of RETIRED_COMMAND_WRAPPERS) {
      expect(d.reason).toContain('invoke the skill by name plus its mode');
      expect(d.deprecatedSince).not.toBe('');
    }

    const root = temporaryRoot();
    for (const d of RETIRED_COMMAND_WRAPPERS) {
      mkdirSync(join(root, d.path, '..'), { recursive: true });
      writeFileSync(join(root, d.path), 'wrapper\n');
    }
    writeFileSync(join(root, '.claude/commands/acme-deploy.md'), 'the project\'s own\n');
    const cfg = { deprecatedFiles: RETIRED_COMMAND_WRAPPERS } as Parameters<typeof cleanupDeprecated>[0];
    expect(cleanupDeprecated(cfg, root, true)).toBe(RETIRED_COMMAND_WRAPPERS.length);
    expect(cleanupDeprecated(cfg, root, false)).toBe(RETIRED_COMMAND_WRAPPERS.length);
    expect(cleanupDeprecated(cfg, root, false)).toBe(0);
    expect(existsSync(join(root, '.claude/commands/acme-deploy.md'))).toBe(true);
    // A folder the cleanup emptied goes with it; one that still holds a file stays.
    expect(existsSync(join(root, '.opencode/commands'))).toBe(false);
    expect(existsSync(join(root, '.agents/compatibility'))).toBe(false);
  });

  test('the old orchestration skill leaves downstream as its stub alone, edited files backed up', () => {
    const retired = RETIRED_ORCHESTRATION_FILES.map(d => d.path);
    expect(DEPRECATED_FILES.map(d => d.path)).toEqual(expect.arrayContaining(retired));
    expect(retired).toHaveLength(20);
    expect(retired).not.toContain('.agents/skills/orca-orchestration/SKILL.md');
    for (const d of RETIRED_ORCHESTRATION_FILES) {
      expect(d.backup).toBe(true);
      expect(d.reason).toContain('agent-orchestration');
    }

    const root = temporaryRoot();
    for (const p of [...retired, '.agents/skills/orca-orchestration/SKILL.md']) {
      mkdirSync(join(root, p, '..'), { recursive: true });
      writeFileSync(join(root, p), 'edited downstream\n');
    }
    const cfg = { deprecatedFiles: RETIRED_ORCHESTRATION_FILES } as Parameters<typeof cleanupDeprecated>[0];
    const backup = join(root, '.backups', 'test');
    expect(cleanupDeprecated(cfg, root, false, undefined, () => backup)).toBe(20);
    expect(existsSync(join(root, '.agents/skills/orca-orchestration/SKILL.md'))).toBe(true);
    expect(existsSync(join(root, '.agents/skills/orca-orchestration/references'))).toBe(false);
    expect(existsSync(join(root, '.agents/skills/orca-orchestration/templates'))).toBe(false);
    expect(existsSync(join(backup, '.agents/skills/orca-orchestration/references/gotchas.md'))).toBe(true);
  });

  test('the retired sync-ai-memory skill leaves downstream, folder included', () => {
    expect(DEPRECATED_FILES.map(d => d.path)).toEqual(expect.arrayContaining([...RETIRED_COMMAND_WRAPPERS, ...RETIRED_SKILL_FILES].map(d => d.path)));
    const retired = RETIRED_SKILL_FILES.map(d => d.path);
    expect(retired).toEqual(['.agents/skills/sync-ai-memory/SKILL.md', '.agents/skills/sync-ai-memory/references/sync.md']);
    for (const d of RETIRED_SKILL_FILES) { expect(d.reason).toContain('docs:check'); }

    const root = temporaryRoot();
    for (const p of [...retired, '.agents/skills/acli/SKILL.md']) {
      mkdirSync(join(root, p, '..'), { recursive: true });
      writeFileSync(join(root, p), 'x\n');
    }
    const cfg = { deprecatedFiles: RETIRED_SKILL_FILES } as Parameters<typeof cleanupDeprecated>[0];
    expect(cleanupDeprecated(cfg, root, false)).toBe(2);
    // A skill folder with no SKILL.md would fail skills:check: the empty folders go.
    expect(existsSync(join(root, '.agents/skills/sync-ai-memory'))).toBe(false);
    expect(existsSync(join(root, '.agents/skills/acli/SKILL.md'))).toBe(true);
  });
  test('docs pages removed upstream leave downstream instead of holding the docs component back', () => {
    expect(DEPRECATED_FILES.map(d => d.path)).toEqual(expect.arrayContaining(RETIRED_DOCS_FILES.map(d => d.path)));
    for (const d of RETIRED_DOCS_FILES) {
      expect(d.component).toBe('docs');
      // Retired by the docs + decks wave, the updater 8.7 release.
      expect(d.deprecatedSince).toBe('8.7');
      expect(existsSync(join(import.meta.dir, '..', d.path))).toBe(false);
    }

    // Pages that stay next to the retired ones must survive the cleanup.
    const kept = ['docs/setup/mcp/codex.md', 'docs/methodology/IQL-methodology.md', 'docs/methodology/jira-platform.md'];
    const root = temporaryRoot();
    for (const p of [...RETIRED_DOCS_FILES.map(d => d.path), ...kept]) {
      mkdirSync(join(root, p, '..'), { recursive: true });
      writeFileSync(join(root, p), 'x\n');
    }
    const cfg = { deprecatedFiles: RETIRED_DOCS_FILES } as Parameters<typeof cleanupDeprecated>[0];
    expect(cleanupDeprecated(cfg, root, false)).toBe(RETIRED_DOCS_FILES.length);
    for (const p of kept) { expect(existsSync(join(root, p))).toBe(true); }
  });
});

describe('retired instruction section names', () => {
  test('the numbered copies leave with a backup each, and the overlay is never one of them', () => {
    expect(RETIRED_SECTION_FILES.every(d => d.backup === true && d.component === 'instructions')).toBe(true);
    expect(RETIRED_SECTION_FILES.map(d => d.path)).not.toContain('.agents/instructions/project.md');
    expect(DEPRECATED_FILES).toEqual(expect.arrayContaining(RETIRED_SECTION_FILES));
    const root = temporaryRoot();
    const edited = RETIRED_SECTION_FILES.find(d => d.path.endsWith('/80-git.md'))!.path;
    for (const d of RETIRED_SECTION_FILES) {
      mkdirSync(join(root, d.path, '..'), { recursive: true });
      writeFileSync(join(root, d.path), d.path === edited ? 'project edit\n' : 'x\n');
    }
    const cfg = { deprecatedFiles: RETIRED_SECTION_FILES } as Parameters<typeof cleanupDeprecated>[0];
    expect(cleanupDeprecated(cfg, root, true)).toBe(RETIRED_SECTION_FILES.length);
    expect(existsSync(join(root, '.backups'))).toBe(false);
    expect(cleanupDeprecated(cfg, root, false)).toBe(RETIRED_SECTION_FILES.length);
    for (const d of RETIRED_SECTION_FILES) { expect(existsSync(join(root, d.path))).toBe(false); }
    const [backup] = readdirSync(join(root, '.backups'));
    expect(readFileSync(join(root, '.backups', backup, edited), 'utf8')).toBe('project edit\n');
  });
});

describe('synced halves of project-owned configs', () => {
  // `eslint.config.js` and the husky hooks are watched (never overwritten); the
  // halves upstream owns reach a project only because these components sync them.
  test('the tooling component carries the eslint base, the husky component the gates file', () => {
    expect(COMPONENTS.find(c => c.name === 'tooling')?.files).toContain('eslint.config.base.js');
    expect(COMPONENTS.find(c => c.name === 'husky')).toMatchObject({ type: 'directory', paths: ['.husky'] });
  });
});

describe('one-harness projects (ADR-0013)', () => {
  test('a Claude-only project gets no OpenCode or Codex file delivered, watched or reported', () => {
    const root = temporaryRoot();
    for (const file of ['CLAUDE.md', '.mcp.json', '.claude/settings.json']) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), '{}\n');
    }
    const unused = unusedHarnessPaths(root);
    expect(unused).toEqual(['opencode.jsonc', '.opencode/plugins', 'docs/mcp/opencode.template.json', '.codex', 'docs/mcp/codex.template.toml', '.pi/mcp.json', '.pi/extensions/agentic-dev.js', '.agents/mcp_config.json', '.agents/hooks.json', '.github/mcp.json', '.github/hooks/agentic-dev.json']);

    const watched = resolveProtectedWatchlist(root).map(e => e.path);
    expect(watched).toContain('.mcp.json');
    expect(watched).not.toContain('opencode.jsonc');
    expect(watched).not.toContain('.codex/config.toml');

    // `repoOnlyPaths` is the filter every detection path (bootstrap, content
    // reconcile, git-log delta) goes through: nothing below these is delivered.
    const shipped = ['.opencode/plugins/personality-reinject.js', '.codex/hooks.json', '.codex/config.toml', '.codex/environments/environment.toml', 'opencode.jsonc', 'docs/mcp/codex.template.toml'];
    for (const file of shipped) { expect(isRepoOnlyPath(file, unused)).toBe(true); }
    expect(isRepoOnlyPath('.agents/hooks/personality-reinject.mjs', unused)).toBe(false);
    expect(isRepoOnlyPath('.opencode/commands/mine.md', unused)).toBe(false);
    expect(isRepoOnlyPath('docs/mcp/claude.template.json', unused)).toBe(false);
    expect(isRepoOnlyPath('.pi/mcp.json', unused)).toBe(true);
    expect(isRepoOnlyPath('.pi/extensions/mine.js', unused)).toBe(false);
    expect(isRepoOnlyPath('.pi/extensions/agentic-dev.js', unused)).toBe(true);
    expect(isRepoOnlyPath('.agents/mcp_config.json', unused)).toBe(true);
    expect(isRepoOnlyPath('.agents/hooks.json', unused)).toBe(true);
    expect(isRepoOnlyPath('.agents/hooks/secret-block.mjs', unused)).toBe(false);
    expect(isRepoOnlyPath('.agents/hooks/secret-block-antigravity.mjs', unused)).toBe(false);
    expect(isRepoOnlyPath('.agents/project.yaml', unused)).toBe(false);
  });

  test('a project that declares Antigravity later receives the adapter and, once, its registry', () => {
    const root = temporaryRoot();
    mkdirSync(join(root, '.agents'), { recursive: true });
    writeFileSync(join(root, '.agents', 'project.yaml'), 'harnesses: [claude, antigravity]\n');
    const unused = unusedHarnessPaths(root);
    expect(isRepoOnlyPath('.agents/mcp_config.json', unused)).toBe(false);
    expect(isRepoOnlyPath('.agents/hooks.json', unused)).toBe(false);

    const adapter = COMPONENTS.find(c => c.name === 'antigravity-adapter');
    const registry = COMPONENTS.find(c => c.name === 'antigravity-config');
    expect(adapter).toMatchObject({ paths: ['.agents'], files: ['hooks.json'] });
    expect(adapter?.bootstrapOnly).toBeUndefined();
    expect(registry).toMatchObject({ paths: ['.agents'], files: ['mcp_config.json'], bootstrapOnly: true });
    expect(resolveProtectedWatchlist(root).map(e => e.path)).toContain('.agents/mcp_config.json');
    expect(isRepoOnlyPath('.github/mcp.json', unused)).toBe(true);
    expect(isRepoOnlyPath('.github/hooks/agentic-dev.json', unused)).toBe(true);
    expect(isRepoOnlyPath('.github/hooks/mine.json', unused)).toBe(false);
    expect(isRepoOnlyPath('.github/workflows/build.yml', unused)).toBe(false);
    expect(isRepoOnlyPath('.agents/hooks/secret-block.mjs', unused)).toBe(false);
  });

  test('a project that declares Copilot later receives the adapter and, once, its registry', () => {
    const root = temporaryRoot();
    mkdirSync(join(root, '.agents'), { recursive: true });
    writeFileSync(join(root, '.agents', 'project.yaml'), 'harnesses: [claude, copilot]\n');
    const unused = unusedHarnessPaths(root);
    expect(isRepoOnlyPath('.github/mcp.json', unused)).toBe(false);
    expect(isRepoOnlyPath('.github/hooks/agentic-dev.json', unused)).toBe(false);

    const adapter = COMPONENTS.find(c => c.name === 'copilot-adapter');
    const registry = COMPONENTS.find(c => c.name === 'copilot-config');
    expect(adapter).toMatchObject({ paths: ['.github/hooks'], files: ['agentic-dev.json'] });
    expect(adapter?.bootstrapOnly).toBeUndefined();
    expect(registry).toMatchObject({ paths: ['.github'], files: ['mcp.json'], bootstrapOnly: true });
    expect(resolveProtectedWatchlist(root).map(e => e.path)).toContain('.github/mcp.json');
  });

  test('a project that declares Pi later receives the adapter and, once, its registry', () => {
    const root = temporaryRoot();
    mkdirSync(join(root, '.agents'), { recursive: true });
    writeFileSync(join(root, '.agents', 'project.yaml'), 'harnesses: [claude, pi]\n');
    const unused = unusedHarnessPaths(root);
    expect(isRepoOnlyPath('.pi/mcp.json', unused)).toBe(false);
    expect(isRepoOnlyPath('.pi/extensions/agentic-dev.js', unused)).toBe(false);

    const adapter = COMPONENTS.find(c => c.name === 'pi-adapter');
    const registry = COMPONENTS.find(c => c.name === 'pi-config');
    expect(adapter).toMatchObject({ paths: ['.pi/extensions'], files: ['agentic-dev.js'] });
    expect(adapter?.bootstrapOnly).toBeUndefined();
    expect(registry).toMatchObject({ paths: ['.pi'], files: ['mcp.json'], bootstrapOnly: true });
    expect(resolveProtectedWatchlist(root).map(e => e.path)).toContain('.pi/mcp.json');
  });

  test('a project with all three (or none detected) keeps the full delivery', () => {
    expect(unusedHarnessPaths(temporaryRoot())).toEqual([]);
  });
});

describe('worktree refusal', () => {
  function git(cwd: string, ...args: string[]): void {
    const p = Bun.spawnSync(['git', '-C', cwd, ...args], { stdout: 'pipe', stderr: 'pipe' });
    if (p.exitCode !== 0) { throw new Error(`git ${args.join(' ')}: ${p.stderr.toString()}`); }
  }

  test('runs in the primary checkout and refuses in a linked worktree, naming the primary', () => {
    const root = realpathSync(temporaryRoot());
    const primary = join(root, 'primary');
    mkdirSync(primary);
    git(primary, 'init', '-q', '-b', 'main');
    git(primary, '-c', 'user.email=t@t.invalid', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'init');
    const wt = join(root, 'wt');
    git(primary, 'worktree', 'add', '-q', '-b', 'probe', wt);

    expect(worktreeRefusal(primary)).toBeNull();
    const refusal = worktreeRefusal(wt);
    expect(refusal).toContain('worktree');
    expect(refusal).toContain(primary);
    // Outside any checkout there is nothing to refuse.
    expect(worktreeRefusal(root)).toBeNull();
  });

  test('orca.yaml and .worktreeinclude ship once, then stay project-owned', () => {
    for (const [name, file] of [['worktree-include', '.worktreeinclude'], ['orca-config', 'orca.yaml']] as const) {
      expect(COMPONENTS.find(c => c.name === name)).toMatchObject({ type: 'file-list', paths: ['.'], files: [file], bootstrapOnly: true });
    }
  });

  test('the playwright-cli config ships once, then stays project-owned', () => {
    expect(COMPONENTS.find(c => c.name === 'playwright-cli-config')).toMatchObject({ type: 'file-list', paths: ['.playwright'], files: ['cli.config.json'], bootstrapOnly: true });
  });
});

describe('protected watchlist', () => {
  test('the husky hooks are watched (project gates), the identity files are structural, and a project without the block adds nothing', () => {
    const root = temporaryRoot();
    const warnings: string[] = [];
    const watchlist = resolveProtectedWatchlist(root, m => warnings.push(m));
    expect(warnings).toEqual([]);
    const byPath = Object.fromEntries(watchlist.map(e => [e.path, e]));
    // Every hook's reason names the synced gates file: that sentence is what the
    // drift row shows the operator.
    for (const hook of ['.husky/pre-commit', '.husky/pre-push', '.husky/commit-msg']) {
      expect(byPath[hook]).toMatchObject({ source: 'upstream' });
      expect(byPath[hook]?.reason).toContain('.husky/framework-gates.sh');
    }
    expect(byPath['.agents/project.yaml']?.structural).toBe(true);
    expect(byPath['.agents/jira-required.yaml']?.structural).toBe(true);
    expect(byPath['.claude/settings.json']?.structural).toBeUndefined();
    expect(watchlist.every(e => e.source === 'upstream')).toBe(true);
    // The husky component still owns the directory: the hooks are protected by path, not unsynced.
    expect(COMPONENTS.find(c => c.name === 'husky')).toMatchObject({ type: 'directory', paths: ['.husky'] });
  });

  test('updater.protected_paths joins the watchlist; invalid entries are reported in Spanish and ignored', () => {
    const root = temporaryRoot();
    mkdirSync(join(root, '.agents'), { recursive: true });
    writeFileSync(join(root, '.agents', 'project.yaml'), 'updater:\n  protected_paths:\n    - scripts/lint-vars.ts\n    - .husky/pre-push\n    - ../outside.ts\n    - .git/config\n');
    const warnings: string[] = [];
    const watchlist = resolveProtectedWatchlist(root, m => warnings.push(m));
    expect(watchlist.filter(e => e.source === 'project').map(e => e.path)).toEqual(['scripts/lint-vars.ts']);
    expect(watchlist.filter(e => e.path === '.husky/pre-push')).toHaveLength(1);
    expect(warnings).toEqual([
      'updater.protected_paths (.agents/project.yaml): entrada ignorada "../outside.ts": outside the repo (`..` segment).',
      'updater.protected_paths (.agents/project.yaml): entrada ignorada ".git/config": under .git.',
    ]);
  });
});

describe('flags', () => {
  test('--no-gates and --interactive parse next to the existing modes', () => {
    expect(parseArgs(['--auto', '--no-gates'])).toMatchObject({ auto: true, noGates: true, interactive: false });
    expect(parseArgs(['--interactive', '--dry-run'])).toMatchObject({ interactive: true, dryRun: true, auto: false, noGates: false });
    expect(parseArgs([])).toMatchObject({ auto: false, noGates: false, interactive: false, strict: false });
  });
});

describe('MCP template refresh', () => {
  test('offers one template per supported host, and each one ships in docs/mcp', () => {
    expect([...MCP_TEMPLATE_AGENTS]).toEqual(['claude', 'opencode', 'codex']);
    for (const agent of MCP_TEMPLATE_AGENTS) {
      expect(existsSync(join(import.meta.dir, '..', 'docs', 'mcp', MCP_TEMPLATE_FILE[agent]))).toBe(true);
    }
  });

  test('--update-mcp-template takes a supported host', () => {
    expect(parseArgs(['--update-mcp-template', 'codex']).updateMcpTemplate).toBe('codex');
  });
});

describe('post-apply gates', () => {
  // A release can ship a skill and the vocabulary hunk that admits it in two
  // files; when the second is protected, only skills:check sees the half.
  test('skills:check runs after the apply, next to types and lint', () => {
    expect([...GATE_SCRIPTS]).toEqual(['types:check', 'lint:check', 'skills:check']);
    expect(gateScriptsFor(false)).toEqual(GATE_SCRIPTS);
    // An adopted app: the tooling's scoped checks, never the app's types/lint.
    expect([...gateScriptsFor(true)]).toEqual(['tooling:types:check', 'tooling:lint:check', 'skills:check']);
  });

  /** A project whose package.json defines the gate scripts as shell one-liners. */
  function project(scripts: Record<string, string>): string {
    const root = temporaryRoot();
    mkdirSync(root, { recursive: true });
    writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'gate-fixture', private: true, scripts }, null, 2));
    return root;
  }

  test('a failing gate reports exit code, error count, the first lines and which applied files they name', () => {
    const root = project({ 'types:check': 'printf "cli/lib/updater-core.test.ts(84,19): error TS2352: bad cast\\nsrc/app.ts(1,1): error TS1000: nope\\n" >&2; exit 2' });
    const gate = runGate('types:check', root, ['cli/lib/updater-core.test.ts', 'cli/update-boilerplate.ts']);
    expect(gate).toMatchObject({ script: 'types:check', status: 'fail', exitCode: 2, errorCount: 2, failingApplied: ['cli/lib/updater-core.test.ts'] });
    expect(gate.firstErrors).toEqual(['cli/lib/updater-core.test.ts(84,19): error TS2352: bad cast', 'src/app.ts(1,1): error TS1000: nope']);
    expect(gate.output).toContain('TS2352');
  });

  test('a passing gate carries no errors; one that does not finish in time is a timeout, not a failure', () => {
    const root = project({ 'lint:check': 'exit 0', 'types:check': 'sleep 5' });
    expect(runGate('lint:check', root, [])).toMatchObject({ status: 'pass', exitCode: 0, errorCount: 0, firstErrors: [] });
    const slow = runGate('types:check', root, [], 300);
    expect(slow.status).toBe('timeout');
    expect(slow.exitCode).toBeNull();
  }, 15_000);

  test('the closing-box line names every gate and its verdict', () => {
    expect(summarizeGates([])).toBeNull();
    expect(summarizeGates([
      { script: 'types:check', status: 'fail', exitCode: 2, seconds: 8, errorCount: 5, firstErrors: [], failingApplied: [], output: '' },
      { script: 'lint:check', status: 'pass', exitCode: 0, seconds: 3, errorCount: 0, firstErrors: [], failingApplied: [], output: '' },
      { script: 'test', status: 'timeout', exitCode: null, seconds: 120, errorCount: 0, firstErrors: [], failingApplied: [], output: '' },
    ])).toBe('types:check FAIL (5 errores); lint:check OK; test omitido (>120 s)');
  });

  // Live finding: a no-op run (nothing applied) or one launched with
  // `--no-gates` used to drop the `Gates:` line entirely — reading as
  // "nothing to say" when it actually means "nothing ran".
  test('a skipped run names WHY, never just drops the line; a real result always wins over the reason', () => {
    expect(gatesSummaryLine([], null)).toBeNull();
    expect(gatesSummaryLine([], 'no-gates')).toBe('omitidas (--no-gates)');
    expect(gatesSummaryLine([], 'no-changes')).toBe('omitidas (sin cambios)');
    expect(gatesSummaryLine([], 'adopt')).toBe('omitidas (--adopt: corren tras bun install)');
    expect(gatesSummaryLine([
      { script: 'types:check', status: 'pass', exitCode: 0, seconds: 3, errorCount: 0, firstErrors: [], failingApplied: [], output: '' },
    ], 'no-changes')).toBe('types:check OK');
  });
});

// `.agents/project.yaml` is values only (ADR-0021): the back-fill inserts a
// missing block without its comments, and a methodology value the project
// changed is listed, never written back.
describe('project.yaml back-fill', () => {
  const SCHEMA = readFileSync(join(import.meta.dir, '..', '.agents', 'project.schema.yaml'), 'utf8');
  const LEAN = stripYamlComments(SCHEMA);

  function autoSink(lines: string[]): ReportSink {
    return {
      step: (m: string) => lines.push(m),
      warn: (m: string) => lines.push(m),
      error: (m: string) => lines.push(m),
      confirm: async () => { throw new Error('--auto never prompts'); },
    } as unknown as ReportSink;
  }

  function fixture(projectYaml: string): { root: string, upstream: string } {
    const root = temporaryRoot();
    const upstream = temporaryRoot();
    mkdirSync(join(root, '.agents'), { recursive: true });
    mkdirSync(join(upstream, '.agents'), { recursive: true });
    writeFileSync(join(root, '.agents/project.yaml'), projectYaml);
    writeFileSync(join(upstream, '.agents/project.schema.yaml'), SCHEMA);
    return { root, upstream };
  }

  test('a whole missing block arrives as values, without one of the schema\'s comments', async () => {
    const projectYaml = LEAN.replace(/\nautonomous_delivery:\n(?: {2}.*\n)+/, '\n');
    expect(projectYaml).not.toContain('autonomous_delivery:');
    const { root, upstream } = fixture(projectYaml);
    // Interactive, every prompt answered yes: DEV's --auto only reports gaps.
    const yes = { ...autoSink([]), confirm: async () => true } as unknown as ReportSink;
    await backfillProjectYamlFromSchema(upstream, yes, false, root);
    const after = readFileSync(join(root, '.agents/project.yaml'), 'utf8');
    expect((parseYaml(after) as { autonomous_delivery?: { enabled?: unknown } }).autonomous_delivery?.enabled).toBe(false);
    expect(after.split('\n').filter(l => l.includes('#'))).toEqual([]);
  });

  test('--auto writes nothing and names, per missing block, the command that inserts it', async () => {
    const projectYaml = LEAN.replace(/\nautonomous_delivery:\n(?: {2}.*\n)+/, '\n');
    const { root, upstream } = fixture(projectYaml);
    const lines: string[] = [];
    await backfillProjectYamlFromSchema(upstream, autoSink(lines), true, root);
    expect(readFileSync(join(root, '.agents/project.yaml'), 'utf8')).toBe(projectYaml);
    expect(lines.join('\n')).toContain('bun run agents:schema --project --insert autonomous_delivery');
  });

  test('agents:schema --project --insert <block> inserts that missing block as values, and nothing else', () => {
    const projectYaml = LEAN.replace(/\nautonomous_delivery:\n(?: {2}.*\n)+/, '\n').replace(/\norchestration:\n(?: {2}.*\n)+/, '\n');
    const { root, upstream } = fixture(projectYaml);
    writeFileSync(join(root, '.agents/project.schema.yaml'), readFileSync(join(upstream, '.agents/project.schema.yaml'), 'utf8'));
    const script = join(import.meta.dir, '..', 'scripts', 'agents-schema.ts');
    const run = Bun.spawnSync(['bun', script, '--project', '--insert', 'autonomous_delivery'], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
    expect(run.exitCode).toBe(0);
    const after = parseYaml(readFileSync(join(root, '.agents/project.yaml'), 'utf8')) as Record<string, unknown>;
    expect(after.autonomous_delivery).toEqual((parseYaml(LEAN) as Record<string, unknown>).autonomous_delivery);
    expect(after.orchestration).toBeUndefined();
  });

  test('agents:schema --project --insert <unknown block> is an error that names the valid blocks', () => {
    const { root, upstream } = fixture(LEAN);
    writeFileSync(join(root, '.agents/project.schema.yaml'), readFileSync(join(upstream, '.agents/project.schema.yaml'), 'utf8'));
    const script = join(import.meta.dir, '..', 'scripts', 'agents-schema.ts');
    const run = Bun.spawnSync(['bun', script, '--project', '--insert', 'no_such_block'], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
    const out = run.stdout.toString();
    expect(run.exitCode).toBe(1);
    expect(out).toContain('agents-schema --project --insert: no_such_block is not a block of .agents/project.schema.yaml; valid blocks: ');
    expect(out).toContain('autonomous_delivery');
    expect(out).not.toContain('misses no key');
    expect(readFileSync(join(root, '.agents/project.yaml'), 'utf8')).toBe(LEAN);
  });

  test('a methodology value the project changed is warned about and left as it is', async () => {
    const upstreamMax = (parseYaml(LEAN) as { orchestration: { max_workers: number } }).orchestration.max_workers;
    const projectYaml = LEAN.replace(/^ {2}max_workers: .*$/m, `  max_workers: ${upstreamMax + 2}`);
    expect(projectYaml).not.toBe(LEAN);
    const { root, upstream } = fixture(projectYaml);
    const lines: string[] = [];
    await backfillProjectYamlFromSchema(upstream, autoSink(lines), true, root);
    expect(readFileSync(join(root, '.agents/project.yaml'), 'utf8')).toBe(projectYaml);
    expect(lines.join('\n')).toContain(`orchestration.max_workers: yours ${upstreamMax + 2}, upstream default ${upstreamMax}`);
  });
});

describe('EDD workflows refresh when untouched', () => {
  const v1 = 'name: EDD Run\non: push\n';
  const v2 = 'name: EDD Run\non: [push, pull_request]\n';
  const judge = 'name: EDD Judge\non: workflow_run\n';

  function fixture(local: Record<string, string>): { root: string, upstream: string } {
    const base = temporaryRoot();
    const root = join(base, 'project');
    const upstream = join(base, 'upstream');
    for (const [dir, files] of [[upstream, { 'edd-run.yml': v2, 'edd-judge.yml': judge }], [root, local]] as const) {
      mkdirSync(join(dir, '.github/workflows'), { recursive: true });
      for (const [name, content] of Object.entries(files)) { writeFileSync(join(dir, '.github/workflows', name), content); }
    }
    mkdirSync(join(upstream, 'cli/lib'), { recursive: true });
    writeFileSync(join(upstream, 'cli/lib/edd-workflow-versions.json'), JSON.stringify({ description: 'test', files: { 'edd-run.yml': { [workflowHash(v1)]: 'b1', [workflowHash(v2)]: 'b2' }, 'edd-judge.yml': { [workflowHash(judge)]: 'b3' } } }));
    return { root, upstream };
  }

  function plan(root: string, upstream: string, protectedPaths: string[] = []): ReturnType<typeof planEddWorkflowRefresh> {
    return planEddWorkflowRefresh({ root, upstreamDir: upstream, files: ['edd-run.yml', 'edd-judge.yml'], protectedPaths, versions: readEddWorkflowVersions(upstream) });
  }

  test('a copy equal to a known upstream version is replaced by the current upstream file', () => {
    const { root, upstream } = fixture({ 'edd-run.yml': v1, 'edd-judge.yml': judge });
    const steps = plan(root, upstream);
    expect(steps.map(e => e.action)).toEqual(['refresh', 'current']);
    expect(applyEddWorkflowPlan(steps, root, upstream)).toEqual(['.github/workflows/edd-run.yml']);
    expect(readFileSync(join(root, '.github/workflows/edd-run.yml'), 'utf8')).toBe(v2);
    expect(eddWorkflowFindings(steps, [], root, upstream)).toEqual([]);
  });

  test('a copy edited locally is kept and gets a row that says how to take upstream', () => {
    const edited = `${v1}# local\n`;
    const { root, upstream } = fixture({ 'edd-run.yml': edited, 'edd-judge.yml': judge });
    const steps = plan(root, upstream);
    expect(steps[0].action).toBe('edited');
    expect(applyEddWorkflowPlan(steps, root, upstream)).toEqual([]);
    expect(readFileSync(join(root, '.github/workflows/edd-run.yml'), 'utf8')).toBe(edited);
    const [row] = eddWorkflowFindings(steps, [], root, upstream);
    expect(row).toMatchObject({ surface: 'components', path: '.github/workflows/edd-run.yml', suggested: 'merge', blocking: false });
    expect(row.evidence).toContain('delete the file and run bun sync again');
    expect(row.evidence).toContain('updater.protected_paths');
  });

  test('a missing workflow is delivered, and a delivered judge points to the App setup the project owns', () => {
    const { root, upstream } = fixture({ 'edd-run.yml': v2 });
    const steps = plan(root, upstream);
    expect(steps.map(e => e.action)).toEqual(['current', 'missing']);
    expect(applyEddWorkflowPlan(steps, root, upstream)).toEqual(['.github/workflows/edd-judge.yml']);
    expect(existsSync(join(root, '.github/workflows/edd-judge.yml'))).toBe(true);
    const [row] = eddWorkflowFindings(steps, ['.github/workflows/edd-judge.yml'], root, upstream);
    expect(row).toMatchObject({ path: '.github/workflows/edd-judge.yml', suggested: 'decide', blocking: false });
    expect(row.evidence).toContain('INSTALLER.md');
    expect(row.evidence).toContain('never changes GitHub settings');
  });

  test('a path in updater.protected_paths is never refreshed, even when untouched', () => {
    const { root, upstream } = fixture({ 'edd-run.yml': v1, 'edd-judge.yml': judge });
    const steps = plan(root, upstream, ['.github/workflows/edd-run.yml']);
    expect(steps[0].action).toBe('protected');
    expect(applyEddWorkflowPlan(steps, root, upstream)).toEqual([]);
    expect(readFileSync(join(root, '.github/workflows/edd-run.yml'), 'utf8')).toBe(v1);
  });

  test('the known-versions check fails when a workflow changes without the manifest update', () => {
    const root = temporaryRoot();
    mkdirSync(join(root, '.github/workflows'), { recursive: true });
    writeFileSync(join(root, '.github/workflows/edd-run.yml'), v1);
    const versions = buildEddWorkflowVersions(root, ['edd-run.yml'], null);
    expect(checkEddWorkflowVersions(root, ['edd-run.yml'], versions)).toEqual([]);
    writeFileSync(join(root, '.github/workflows/edd-run.yml'), v2);
    expect(checkEddWorkflowVersions(root, ['edd-run.yml'], versions)).toEqual(['.github/workflows/edd-run.yml changed and cli/lib/edd-workflow-versions.json does not list its current version']);
    expect(checkEddWorkflowVersions(root, ['edd-run.yml'], buildEddWorkflowVersions(root, ['edd-run.yml'], versions))).toEqual([]);
  });

  test('this checkout lists the current version of every EDD workflow it ships', () => {
    const root = join(import.meta.dir, '..');
    expect(checkEddWorkflowVersions(root, EDD_WORKFLOW_FILES, readEddWorkflowVersions(root))).toEqual([]);
  });
});

describe('reportEddContract (the post-sync EDD loader check)', () => {
  function fixture(withEdd: boolean): string {
    const root = temporaryRoot();
    mkdirSync(join(root, '.agents'), { recursive: true });
    writeFileSync(join(root, '.agents/project.yaml'), 'evidence: {}\n');
    if (withEdd) {
      mkdirSync(join(root, 'scripts'), { recursive: true });
      writeFileSync(join(root, 'scripts/edd.ts'), '');
    }
    return root;
  }

  function sink(lines: string[]): ReportSink {
    return { step: (m: string) => lines.push(m), warn: (m: string) => lines.push(m), error: (m: string) => lines.push(m) } as unknown as ReportSink;
  }

  test('a rejected contract warns with the first rule and says how to fix it', () => {
    const lines: string[] = [];
    reportEddContract(fixture(true), sink(lines), () => ({ status: 1, output: 'edd contract: contract at working tree: a depth above none must ask for at least one agentic check\nmore' }));
    expect(lines[0]).toContain('rejects your `.agents/project.yaml`');
    expect(lines[1]).toContain('a depth above none must ask for at least one agentic check');
    expect(lines[1]).not.toContain('more');
    expect(lines[2]).toContain('bun run edd contract');
  });

  test('a valid contract, or a project with no EDD script, prints nothing', () => {
    const lines: string[] = [];
    reportEddContract(fixture(true), sink(lines), () => ({ status: 0, output: 'ok' }));
    reportEddContract(fixture(false), sink(lines), () => { throw new Error('must not run'); });
    expect(lines).toEqual([]);
  });

  test('a check that cannot run says so with the cause, never that the loader rejects the project', () => {
    for (const run of [{ status: null, output: '', error: 'timed out after 60s' }, { status: null, output: '' }, { status: 1, output: '', error: 'spawn bun ENOENT' }]) {
      const lines: string[] = [];
      reportEddContract(fixture(true), sink(lines), () => run);
      expect(lines[0]).toContain('Could not run the EDD contract check');
      expect(lines[0]).toContain(run.error ?? 'no exit status');
      expect(lines.join('\n')).not.toContain('rejects your');
      expect(lines.join('\n')).not.toContain('exited null');
    }
  });

  test('runEddContract reports a contract script killed by a signal as an error, not an exit code', () => {
    const root = fixture(true);
    writeFileSync(join(root, 'scripts/edd.ts'), 'process.kill(process.pid, \'SIGKILL\');\n');
    const result = runEddContract(root);
    expect(result.status).toBeNull();
    expect(result.error).toContain('SIGKILL');
  });

  test('main() runs the contract check after a real sync and not on a dry run', () => {
    const src = readFileSync(join(import.meta.dir, 'update-boilerplate.ts'), 'utf8');
    const main = src.slice(src.indexOf('async function main(): Promise<void> {'));
    const dry = main.indexOf('? composeHooks(');
    const real = main.indexOf(': composeHooks(');
    expect(dry).toBeGreaterThan(-1);
    expect(real).toBeGreaterThan(dry);
    const call = main.indexOf('reportEddContract(process.cwd(), sink)');
    expect(call).toBeGreaterThan(real);
    expect(main.slice(dry, real)).not.toContain('reportEddContract');
  });
});
