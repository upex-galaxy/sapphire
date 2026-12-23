import { createApp } from './app.ts';
import { loadConfig, makeClock } from './config.ts';
import { migrate, openPostgres } from './db/index.ts';
import { resetAndSeed } from './db/seed.ts';

const cfg = loadConfig();
if (!cfg.databaseUrl) throw new Error('DATABASE_URL is required (see .env.example)');

const db = await openPostgres(cfg.databaseUrl);
const hasSchema = (await db.query("SELECT to_regclass('public.users') AS t"))[0]?.t;
if (!hasSchema) {
  await migrate(db);
  await resetAndSeed(db, { seed: 42, profile: 'clean', referenceNow: makeClock(cfg.referenceNow)() });
  console.log('database migrated and seeded (profile clean, seed 42)');
}

const app = createApp(db, cfg);
console.log(`sapphire-api listening on :${cfg.port}`);

export default { port: cfg.port, fetch: app.fetch };
