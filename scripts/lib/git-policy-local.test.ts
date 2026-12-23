import { describe, expect, test } from 'bun:test';

import { parseSetupFlags, STRATEGIES } from './git-policy-setup.ts';

describe('this repository adds no strategy to the shared setup', () => {
  test('setup offers the shared strategies only, and sdet is not one of them', () => {
    expect(STRATEGIES).toEqual(['solo-main', 'github-flow', 'trunk-based', 'main-integration', 'enterprise', 'gitflow', 'gitlab-flow']);
    expect(parseSetupFlags(['--strategy', 'sdet'])).toHaveProperty('error');
  });
});
