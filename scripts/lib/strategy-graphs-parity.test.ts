import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'bun:test';

import { STRATEGIES } from './git-policy-setup.ts';

test('the installer draws a branch graph for every git strategy the setup question offers', () => {
  const win: { STRATEGY_GRAPHS?: { slugs: string[], has: (slug: string) => boolean } } = {};
  runInNewContext(readFileSync(new URL('../../cli/lib/ui/page/strategy-graphs.js', import.meta.url), 'utf8'), { window: win, document: {} });
  for (const slug of STRATEGIES) { expect(win.STRATEGY_GRAPHS!.has(slug), slug).toBe(true); }
});
