import { loadConfig, makeClock } from '../config.ts';
import { migrate, openPostgres } from './index.ts';
import { resetAndSeed, type SeedProfile } from './seed.ts';

function flag(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? (process.argv[i + 1] as string) : fallback;
}

const cfg = loadConfig();
if (!cfg.databaseUrl) throw new Error('DATABASE_URL is required');
const db = await openPostgres(cfg.databaseUrl);
const cmd = process.argv[2];
try {
  if (cmd === 'migrate') {
    await migrate(db);
    console.log('migrated');
  } else if (cmd === 'seed' || cmd === 'reset') {
    const profile = flag('profile', 'clean') as SeedProfile;
    const result = await resetAndSeed(db, { seed: Number(flag('seed', '42')), profile, referenceNow: makeClock(cfg.referenceNow)() });
    console.log(`seeded profile=${profile}`, result);
  } else {
    console.error('usage: cli.ts migrate|seed|reset [--seed 42] [--profile clean|dq-basic]');
    process.exitCode = 1;
  }
} finally {
  await db.close();
}
