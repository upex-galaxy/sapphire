/**
 * @fileoverview Which opt-in choices a project made (`OptIn`), read from the
 * files that already state them, so no new setting exists to drift:
 *
 *   - `supabase`: `.agents/project.yaml` -> `stack.database.provider: supabase`.
 *   - `n8n`: a project MCP file (`.mcp.json`, `opencode.jsonc`,
 *     `.codex/config.toml`, `.pi/mcp.json`) declares a server named `n8n`.
 *
 * Read-only and never throws: an unreadable file means "not chosen".
 */

import type { OptIn } from './variables-manifest.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';

export function databaseProvider(root: string): string | null {
  try {
    const doc = parseYaml(readFileSync(join(root, '.agents', 'project.yaml'), 'utf8')) as { stack?: { database?: { provider?: unknown } } } | null;
    const provider = doc?.stack?.database?.provider;
    return typeof provider === 'string' ? provider : null;
  }
  catch { return null; }
}

function declaresServer(root: string, id: string): boolean {
  const files = ['.mcp.json', 'opencode.jsonc', '.codex/config.toml', '.pi/mcp.json'];
  return files.some((f) => {
    const abs = join(root, f);
    if (!existsSync(abs)) { return false; }
    try {
      const text = readFileSync(abs, 'utf8');
      return text.includes(`"${id}": {`) || text.includes(`[mcp_servers.${id}]`);
    }
    catch { return false; }
  });
}

export function chosenOptIns(root: string): Set<OptIn> {
  const chosen = new Set<OptIn>();
  if (databaseProvider(root) === 'supabase') { chosen.add('supabase'); }
  if (declaresServer(root, 'n8n')) { chosen.add('n8n'); }
  return chosen;
}
