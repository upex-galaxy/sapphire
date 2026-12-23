import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { migrate, openPglite } from './db/index.ts';
import { resetAndSeed } from './db/seed.ts';

const cfg = loadConfig();
const db = await openPglite();
await migrate(db);
await resetAndSeed(db, { seed: 42, profile: 'clean', referenceNow: new Date(cfg.referenceNow) });
const app = createApp(db, cfg);
console.log(`sapphire-api (in-memory PGlite, no Docker needed) on :${cfg.port}`);

export default { port: cfg.port, fetch: app.fetch };
