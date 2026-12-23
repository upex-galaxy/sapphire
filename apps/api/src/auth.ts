import type { MiddlewareHandler } from 'hono';

export type Role = 'patient' | 'receptionist' | 'claims_analyst';

export interface AuthUser {
  id: number;
  role: Role;
  patientId: number | null;
  name: string;
}

const enc = new TextEncoder();

function b64url(bytes: Uint8Array | string): string {
  return Buffer.from(bytes as any).toString('base64url');
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data))));
}

export async function signToken(secret: string, user: AuthUser, now: Date, ttlSeconds = 8 * 3600): Promise<string> {
  const payload = b64url(JSON.stringify({ ...user, exp: Math.floor(now.getTime() / 1000) + ttlSeconds }));
  return `${payload}.${await hmac(secret, payload)}`;
}

export async function verifyToken(secret: string, token: string, now: Date): Promise<AuthUser | null> {
  const [payload, sig] = token.split('.');
  if (!payload || !sig || (await hmac(secret, payload)) !== sig) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.exp !== 'number' || data.exp < now.getTime() / 1000) return null;
    return { id: data.id, role: data.role, patientId: data.patientId, name: data.name };
  } catch {
    return null;
  }
}

export type AppEnv = { Variables: { user: AuthUser } };

export function requireAuth(secret: string, clock: () => Date): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const header = c.req.header('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const user = token ? await verifyToken(secret, token, clock()) : null;
    if (!user) return c.json({ error: { code: 'UNAUTHENTICATED', message: 'Missing or invalid token' } }, 401);
    c.set('user', user);
    await next();
  };
}

export function requireRole(...roles: Role[]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    if (!roles.includes(c.get('user').role)) {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Your role cannot do this' } }, 403);
    }
    await next();
  };
}
