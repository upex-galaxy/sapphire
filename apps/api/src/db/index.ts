import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Row = Record<string, any>;

export interface Db {
  kind: 'postgres' | 'pglite';
  query: <T extends Row = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
  exec: (sql: string) => Promise<void>;
  tx: <R>(fn: (db: Db) => Promise<R>) => Promise<R>;
  close: () => Promise<void>;
}

export async function openPostgres(url: string): Promise<Db> {
  const { default: postgres } = await import('postgres');
  const sql = postgres(url, { max: Number(process.env.DB_POOL_MAX ?? 10), onnotice: () => {} });
  const wrap = (runner: any, root: boolean): Db => ({
    kind: 'postgres',
    query: async (text, params = []) => (await runner.unsafe(text, params as any[])) as any,
    exec: async (text) => {
      await runner.unsafe(text);
    },
    tx: (fn) => (root ? sql.begin((t) => fn(wrap(t, false))) : fn(wrap(runner, false))),
    close: async () => {
      if (root) await sql.end();
    },
  });
  return wrap(sql, true);
}

export async function openPglite(): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const pg = new PGlite();
  await pg.waitReady;
  const wrap = (runner: any, root: boolean): Db => ({
    kind: 'pglite',
    query: async (text, params = []) => (await runner.query(text, params)).rows as any,
    exec: async (text) => {
      await runner.exec(text);
    },
    tx: (fn) => (root ? pg.transaction((t) => fn(wrap(t, false))) : fn(wrap(runner, false))),
    close: async () => {
      if (root) await pg.close();
    },
  });
  return wrap(pg, true);
}

const MIGRATIONS_DIR = join(import.meta.dir, '..', '..', 'migrations');

export async function migrate(db: Db): Promise<void> {
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    if (db.kind === 'pglite' && file.includes('dq_reader')) continue;
    await db.exec(readFileSync(join(MIGRATIONS_DIR, file), 'utf8'));
  }
}

export async function dropAll(db: Db): Promise<void> {
  await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
}

export function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as any).code === '23505';
}
