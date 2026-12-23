import type { GitStrategy } from './git-policy.ts';
import { existsSync, readFileSync } from 'node:fs';

import { join, resolve } from 'node:path';
import { describe, expect, test } from 'bun:test';

import { parse as parseYaml } from 'yaml';

import { eddGateReady, migrationFor } from './git-policy.ts';
import { loadContract, PROJECT_YAML, treeReader } from './lib/edd/contract.ts';
import { changeDepth, requiredAgentic } from './lib/edd/depth.ts';
import { codeownersLines, gatePaths } from './lib/git-policy-setup.ts';

const ROOT = resolve(import.meta.dir, '..');

describe('git:policy migrate sees the evidence gate of this repo', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  const gate = eddGateReady({ hasScript: existsSync(join(ROOT, 'scripts', 'edd.ts')), hasPackageScript: 'edd' in pkg.scripts });

  test('scripts/edd.ts and the edd script exist, so the gate reads as ready', () => {
    expect(pkg.scripts.edd).toBe('bun scripts/edd.ts');
    expect(gate).toEqual({ ready: true, missing: [] });
  });

  test('so this repo\'s declared policy is no longer blocked by a missing gate', () => {
    const gs = (parseYaml(readFileSync(join(ROOT, '.agents', 'project.yaml'), 'utf8')) as { git_strategy: GitStrategy }).git_strategy;
    expect(migrationFor(gs, gate).action).not.toBe('blocked');
    expect(migrationFor({ ...gs, policy: { ...gs.policy, direct_push_to_protected: 'allowed' } }, gate)).toMatchObject({ action: 'rewrite', direct_push_to_protected: 'evidence' });
  });
});

describe('every path the contract asks evidence for resolves to an agentic check this repo can produce', () => {
  const schema = readFileSync(join(ROOT, '.agents', 'project.schema.yaml'), 'utf8');
  const tree = treeReader(ROOT);
  const sample = (glob: string): string => glob.replace(/\*\*/g, 'a/b').replace(/\*/g, 'x');
  test.each([
    ['this repo', loadContract(tree, 'working tree')],
    ['the shipped schema', loadContract(p => (p === PROJECT_YAML ? schema : tree(p)), 'schema')],
  ] as const)('%s', (_, loaded) => {
    const { agentic, depth } = loaded.contract;
    for (const rule of depth.rules.filter(r => r.depth !== 'none')) {
      for (const glob of rule.paths) {
        const file = sample(glob);
        const d = changeDepth([file], depth).depth;
        if (d === 'none') { continue; }
        expect(requiredAgentic(agentic, d, [file]).length, file).toBeGreaterThan(0);
      }
    }
    for (const file of ['scripts/edd.ts', '.husky/framework-gates.sh', '.agents/project.yaml', 'package.json', 'tsconfig.json']) {
      expect(requiredAgentic(agentic, 'standard', [file]).map(c => c.id), file).toEqual(['gate-tests']);
    }
    expect(requiredAgentic(agentic, 'standard', ['src/app/page.tsx']).map(c => c.id)).toContain('app-screens');
    for (const file of ['supabase/migrations/20260101_x.sql', 'middleware.ts', 'src/middleware.ts']) {
      expect(changeDepth([file], depth).depth, file).toBe('deep');
      const ids = requiredAgentic(agentic, 'deep', [file]).map(c => c.id).sort();
      expect(ids, file).toEqual(file.startsWith('supabase/') ? ['app-screens', 'data-and-api', 'gate-tests'] : ['app-screens', 'data-and-api']);
    }
    expect(requiredAgentic(agentic, 'standard', ['src/app/page.test.tsx']).map(c => c.id)).toContain('changed-tests');
  });
});

describe('CODEOWNERS under human-approves covers a migration', () => {
  const schema = readFileSync(join(ROOT, '.agents', 'project.schema.yaml'), 'utf8');
  const project = readFileSync(join(ROOT, '.agents', 'project.yaml'), 'utf8');
  test.each([['this repo', project], ['the shipped schema', schema]] as const)('%s', (_, text) => {
    const paths = gatePaths(parseYaml(text));
    expect(paths).toContain('supabase/migrations/**');
    expect(codeownersLines(paths, '@ana')).toContain('/supabase/migrations/** @ana');
  });
});
