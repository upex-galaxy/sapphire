import { createApp } from './app.ts';
import { loadConfig, makeClock } from './config.ts';
import { openPostgres } from './db/index.ts';
import { seedIfEmpty } from './db/seed.ts';

const cfg = loadConfig();
if (!cfg.databaseUrl) throw new Error('DATABASE_URL is required (see .env.example)');

const db = await openPostgres(cfg.databaseUrl);
if (await seedIfEmpty(db, { seed: 42, profile: 'clean', referenceNow: makeClock(cfg.referenceNow)() })) {
  console.log('database migrated and seeded (profile clean, seed 42)');
}

const app = createApp(db, cfg);
console.log(`sapphire-api listening on :${cfg.port}`);

export default { port: cfg.port, fetch: app.fetch };
