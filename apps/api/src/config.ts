export const DEFAULT_REFERENCE_NOW = '2027-01-04T09:00:00.000Z';

export interface Config {
  port: number;
  databaseUrl: string | null;
  jwtSecret: string;
  referenceNow: string;
  enableAdmin: boolean;
  adminToken: string | null;
  staticDir: string | null;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  return {
    port: Number(env.PORT ?? 8787),
    databaseUrl: env.DATABASE_URL ?? null,
    jwtSecret: env.JWT_SECRET ?? 'sapphire-dev-secret-not-for-production',
    referenceNow: env.REFERENCE_NOW ?? DEFAULT_REFERENCE_NOW,
    enableAdmin: (env.ENABLE_ADMIN ?? 'true') === 'true',
    adminToken: env.ADMIN_TOKEN ?? null,
    staticDir: env.STATIC_DIR ?? null,
  };
}

export function makeClock(referenceNow: string): () => Date {
  if (referenceNow === 'now') return () => new Date();
  const fixed = new Date(referenceNow);
  if (Number.isNaN(fixed.getTime())) throw new Error(`Invalid REFERENCE_NOW: ${referenceNow}`);
  return () => new Date(fixed);
}
