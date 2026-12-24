import { beforeAll, describe, expect, test } from 'bun:test';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { migrate, openPglite, type Db } from '../src/db/index.ts';
import { DEMO_PASSWORD, resetAndSeed, seedIfEmpty } from '../src/db/seed.ts';

let db: Db;
let app: ReturnType<typeof createApp>;

async function call(path: string, init: { method?: string; token?: string; json?: unknown } = {}) {
  const res = await app.request(path, {
    method: init.method ?? (init.json ? 'POST' : 'GET'),
    headers: { 'content-type': 'application/json', ...(init.token ? { authorization: `Bearer ${init.token}` } : {}) },
    body: init.json ? JSON.stringify(init.json) : undefined,
  });
  return { status: res.status, body: (await res.json().catch(() => null)) as any, headers: res.headers };
}

async function login(email: string) {
  const r = await call('/auth/login', { json: { email, password: DEMO_PASSWORD } });
  expect(r.status).toBe(200);
  return r.body.token as string;
}

beforeAll(async () => {
  db = await openPglite();
  const cfg = loadConfig({ DATABASE_URL: 'unused' });
  app = createApp(db, cfg);
  await migrate(db);
  await resetAndSeed(db, { seed: 42, profile: 'clean', referenceNow: new Date(cfg.referenceNow) });
});

describe('K-1 sign in', () => {
  test('wrong password and unknown email give the same message', async () => {
    const a = await call('/auth/login', { json: { email: 'patient@sapphire.test', password: 'nope' } });
    const b = await call('/auth/login', { json: { email: 'ghost@sapphire.test', password: 'nope' } });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body).toEqual(b.body);
  });
  test('valid patient token reads /auth/me; another patient appointment is 404', async () => {
    const token = await login('patient@sapphire.test');
    expect((await call('/auth/me', { token })).body.user.role).toBe('patient');
    const staff = await login('reception@sapphire.test');
    const all = (await call('/appointments', { token: staff })).body.items as any[];
    const foreign = all.find((a) => a.patientId !== 1);
    expect((await call(`/appointments/${foreign.id}`, { token })).status).toBe(404);
  });
  test('protected routes need a token', async () => {
    expect((await call('/appointments')).status).toBe(401);
  });
});

describe('K-2 booking', () => {
  test('book, slot disappears, second booking is 409, overlap refused', async () => {
    const t1 = await login('load10@sapphire.test');
    const t3 = await login('load11@sapphire.test');
    const slots = (await call('/slots?doctorId=1&date=2027-01-05', { token: t1 })).body.items as any[];
    expect(slots.length).toBeGreaterThan(2);
    const [first, second] = slots;
    const ok = await call('/appointments', { token: t1, json: { slotId: first.id, reason: 'Revisión' } });
    expect(ok.status).toBe(201);
    expect(ok.body.status).toBe('BOOKED');
    const after = (await call('/slots?doctorId=1&date=2027-01-05', { token: t1 })).body.items as any[];
    expect(after.find((s) => s.id === first.id)).toBeUndefined();
    const taken = await call('/appointments', { token: t3, json: { slotId: first.id } });
    expect(taken.status).toBe(409);
    expect(taken.body.error.code).toBe('SLOT_TAKEN');
    const otherDoctor = (await call('/slots?doctorId=2&date=2027-01-05', { token: t1 })).body.items as any[];
    const clash = otherDoctor.find((s) => s.startsAt === first.startsAt);
    const overlap = await call('/appointments', { token: t1, json: { slotId: clash.id } });
    expect(overlap.status).toBe(409);
    expect(overlap.body.error.code).toBe('APPOINTMENT_OVERLAP');
    const adjacent = await call('/appointments', { token: t1, json: { slotId: second.id } });
    expect(adjacent.status).toBe(201);
  });
  test('past slots are not listed and cannot be booked', async () => {
    const token = await login('patient3@sapphire.test');
    const all = (await call('/slots', { token })).body.items as any[];
    expect(all.every((s) => new Date(s.startsAt) > new Date('2027-01-04T09:00:00Z'))).toBe(true);
    const past = (await db.query("SELECT id FROM slots WHERE starts_at < '2027-01-04T00:00:00Z' LIMIT 1"))[0]!;
    const r = await call('/appointments', { token, json: { slotId: past.id } });
    expect(r.status).toBe(422);
  });
});

describe('K-3 claims', () => {
  test('complete visit, submit claim, decide once, ledger balances', async () => {
    const patient = await login('patient@sapphire.test');
    const staff = await login('reception@sapphire.test');
    const analyst = await login('analyst@sapphire.test');
    const slot = ((await call('/slots?doctorId=2&date=2027-01-06', { token: patient })).body.items as any[])[0];
    const appt = (await call('/appointments', { token: patient, json: { slotId: slot.id } })).body;
    expect((await call('/claims', { token: patient, json: { appointmentId: appt.id } })).status).toBe(422);
    expect((await call(`/appointments/${appt.id}/complete`, { token: staff, method: 'POST' })).status).toBe(200);
    const claim = await call('/claims', { token: patient, json: { appointmentId: appt.id, diagnosisCode: 'I10' } });
    expect(claim.status).toBe(201);
    expect((await call('/claims', { token: patient, json: { appointmentId: appt.id } })).status).toBe(409);
    expect((await call(`/claims/${claim.body.id}/decision`, { token: staff, method: 'POST' })).status).toBe(403);
    const decided = await call(`/claims/${claim.body.id}/decision`, { token: analyst, method: 'POST' });
    expect(decided.status).toBe(200);
    expect(decided.body.status).toBe('APPROVED');
    expect(decided.body.patientShareCents + decided.body.payerShareCents).toBe(decided.body.allowedCents);
    const detail = (await call(`/claims/${claim.body.id}`, { token: analyst })).body;
    expect(detail.ledger.reduce((n: number, l: any) => n + l.amountCents, 0)).toBe(detail.allowedCents);
    const again = await call(`/claims/${claim.body.id}/decision`, { token: analyst, method: 'POST' });
    expect(again.status).toBe(409);
    expect((await call(`/claims/${claim.body.id}`, { token: analyst })).body.ledger.length).toBe(detail.ledger.length);
  });
});

describe('eligibility', () => {
  test('active, expired, unknown member', async () => {
    const analyst = await login('analyst@sapphire.test');
    const active = await call('/insurance/eligibility', { token: analyst, json: { memberId: 'SAP-0001', serviceDate: '2027-01-04' } });
    expect(active.body).toMatchObject({ result: 'ELIGIBLE', reason: 'ACTIVE' });
    const expired = await call('/insurance/eligibility', { token: analyst, json: { memberId: 'SAP-0002', serviceDate: '2027-01-04' } });
    expect(expired.body).toMatchObject({ result: 'NOT_ELIGIBLE', reason: 'EXPIRED' });
    const unknown = await call('/insurance/eligibility', { token: analyst, json: { memberId: 'NOPE' } });
    expect(unknown.body.reason).toBe('NO_POLICY');
  });
});

describe('K-4 check-in and ops', () => {
  test('check-in window and idempotency', async () => {
    const token = await login('load1@sapphire.test');
    const slot = (await db.query("SELECT id FROM slots WHERE starts_at = '2027-01-04T09:30:00Z' AND doctor_id = 3"))[0]!;
    const appt = (await call('/appointments', { token, json: { slotId: slot.id } })).body;
    const first = await call(`/appointments/${appt.id}/check-in`, { token, method: 'POST' });
    expect(first.status).toBe(200);
    expect(first.body.status).toBe('CHECKED_IN');
    expect((await call(`/appointments/${appt.id}/check-in`, { token, method: 'POST' })).status).toBe(200);
    const later = (await db.query("SELECT id FROM slots WHERE starts_at = '2027-01-05T12:00:00Z' AND doctor_id = 3"))[0]!;
    const far = (await call('/appointments', { token, json: { slotId: later.id } })).body;
    const closed = await call(`/appointments/${far.id}/check-in`, { token, method: 'POST' });
    expect(closed.status).toBe(422);
    expect(closed.body.error.code).toBe('CHECKIN_WINDOW_CLOSED');
  });
  test('health, ready, openapi', async () => {
    expect((await call('/health')).body.status).toBe('ok');
    expect((await call('/ready')).status).toBe(200);
    expect((await call('/openapi.json')).body.openapi).toBe('3.1.0');
  });
  test('reset with dq-basic profile injects the practice defects and clean restores them', async () => {
    const dirty = await call('/admin/reset', { json: { profile: 'dq-basic', seed: 42 } });
    expect(dirty.status).toBe(200);
    const unbalanced = await db.query("SELECT id FROM claims WHERE status <> 'SUBMITTED' AND patient_share_cents + payer_share_cents <> allowed_cents");
    expect(unbalanced.length).toBeGreaterThan(0);
    const dup = await db.query('SELECT claim_id FROM payer_feed_rows GROUP BY claim_id HAVING count(*) > 1');
    expect(dup.length).toBeGreaterThan(0);
    await call('/admin/reset', { json: { profile: 'clean', seed: 42 } });
    const clean = await db.query("SELECT id FROM claims WHERE status <> 'SUBMITTED' AND patient_share_cents + payer_share_cents <> allowed_cents");
    expect(clean.length).toBe(0);
  });
  test('same seed gives the same rows', async () => {
    await call('/admin/reset', { json: { profile: 'clean', seed: 7 } });
    const a = JSON.stringify(await db.query('SELECT full_name, birth_date FROM patients ORDER BY id'));
    await call('/admin/reset', { json: { profile: 'clean', seed: 7 } });
    const b = JSON.stringify(await db.query('SELECT full_name, birth_date FROM patients ORDER BY id'));
    expect(a).toBe(b);
  });
});

describe('container deployment', () => {
  test('the /api prefix used by the web build reaches the same routes', async () => {
    expect((await call('/api/health')).body.status).toBe('ok');
    const login = await call('/api/auth/login', { json: { email: 'patient@sapphire.test', password: DEMO_PASSWORD } });
    expect(login.status).toBe(200);
    expect((await call('/api/claims?status=SUBMITTED', { token: login.body.token })).status).toBe(200);
  });
  test('first boot seeds an empty database once and never again', async () => {
    const fresh = await openPglite();
    const opts = { seed: 42, profile: 'clean' as const, referenceNow: new Date(loadConfig({}).referenceNow) };
    const count = async () => (await fresh.query('SELECT count(*)::int AS n FROM appointments'))[0]!.n as number;
    expect(await seedIfEmpty(fresh, opts)).toBe(true);
    await fresh.query("UPDATE patients SET full_name = 'kept' WHERE id = 1");
    const before = await count();
    expect(await seedIfEmpty(fresh, opts)).toBe(false);
    expect(await count()).toBe(before);
    expect((await fresh.query('SELECT full_name FROM patients WHERE id = 1'))[0]!.full_name).toBe('kept');
    await fresh.close();
  });
  test('a failed first boot leaves no schema, so the next boot retries', async () => {
    const fresh = await openPglite();
    await expect(seedIfEmpty(fresh, { seed: 42, profile: 'clean', referenceNow: new Date('invalid') })).rejects.toThrow();
    expect((await fresh.query("SELECT to_regclass('public.users') AS t"))[0]!.t).toBeNull();
    await fresh.close();
  });
});
