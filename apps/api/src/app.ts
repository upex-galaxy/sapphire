import { Hono } from 'hono';
import { join, normalize } from 'node:path';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { type AppEnv, type AuthUser, requireAuth, requireRole, signToken } from './auth.ts';
import { type Config, makeClock } from './config.ts';
import { type Db, isUniqueViolation } from './db/index.ts';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, resetAndSeed, type SeedProfile } from './db/seed.ts';
import { checkInWindowOpen, decideClaim, evaluateCoverage, intervalsOverlap, utcDate } from './domain/rules.ts';
import { openApiDocument } from './openapi.ts';

export class ApiError extends Error {
  constructor(public status: 400 | 401 | 403 | 404 | 409 | 422, public code: string, message: string) {
    super(message);
  }
}

const parse = <T extends z.ZodType>(schema: T, data: unknown): z.infer<T> => {
  const r = schema.safeParse(data);
  if (!r.success) throw new ApiError(400, 'VALIDATION_ERROR', r.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '));
  return r.data;
};

const body = async (c: { req: { json: () => Promise<unknown> } }) => c.req.json().catch(() => ({}));

const appointmentSelect = `
  SELECT a.id, a.patient_id, p.full_name AS patient_name, a.doctor_id, d.full_name AS doctor_name, d.specialty,
         a.slot_id, a.starts_at, a.ends_at, a.status, a.reason, a.checked_in_at,
         (SELECT c.id FROM claims c WHERE c.appointment_id = a.id) AS claim_id
  FROM appointments a JOIN patients p ON p.id = a.patient_id JOIN doctors d ON d.id = a.doctor_id`;

const claimSelect = `
  SELECT c.id, c.appointment_id, c.patient_id, p.full_name AS patient_name, c.policy_id, c.status, c.allowed_cents,
         c.patient_share_cents, c.payer_share_cents, c.diagnosis_code, c.denial_reason, c.submitted_at, c.decided_at,
         a.starts_at AS service_at, d.full_name AS doctor_name, pol.member_id
  FROM claims c JOIN patients p ON p.id = c.patient_id JOIN appointments a ON a.id = c.appointment_id
  JOIN doctors d ON d.id = a.doctor_id LEFT JOIN policies pol ON pol.id = c.policy_id`;

const policySelect = `SELECT id, patient_id, member_id, plan_name, start_date::text AS start_date, end_date::text AS end_date,
  deductible_cents, deductible_met_cents, coinsurance_pct FROM policies`;

export function createApp(db: Db, cfg: Config) {
  const app = new Hono<AppEnv>();
  const clock = makeClock(cfg.referenceNow);
  const auth = requireAuth(cfg.jwtSecret, clock);

  app.use('*', cors());

  // The web build calls /api/* (the Vite proxy strips it in dev), so the container has to strip it too.
  app.all('/api/*', (c) => {
    const url = new URL(c.req.url);
    url.pathname = url.pathname.slice('/api'.length);
    return app.fetch(new Request(url.toString(), c.req.raw));
  });

  app.onError((err, c) => {
    if (err instanceof ApiError) return c.json({ error: { code: err.code, message: err.message } }, err.status);
    const code = (err as any)?.code as string | undefined;
    if (code && (code.startsWith('08') || code.startsWith('53') || code.startsWith('CONNECTION') || code === 'CONNECT_TIMEOUT')) {
      c.header('Retry-After', '2');
      return c.json({ error: { code: 'SERVICE_UNAVAILABLE', message: 'Database is busy, retry shortly' } }, 503);
    }
    console.error(err);
    return c.json({ error: { code: 'INTERNAL', message: 'Unexpected error' } }, 500);
  });

  app.get('/health', (c) => c.json({ status: 'ok', service: 'sapphire-api' }));
  app.get('/ready', async (c) => {
    await db.query('SELECT 1');
    return c.json({ status: 'ready', now: clock().toISOString() });
  });
  app.get('/openapi.json', (c) => c.json(openApiDocument));
  app.get('/meta/demo-accounts', (c) => c.json({ password: DEMO_PASSWORD, accounts: DEMO_ACCOUNTS }));

  app.post('/auth/login', async (c) => {
    const input = parse(z.object({ email: z.string().min(1), password: z.string().min(1) }), await body(c));
    const rows = await db.query('SELECT id, email, password_hash, role, full_name, patient_id FROM users WHERE lower(email) = lower($1)', [input.email.trim()]);
    const row = rows[0];
    const ok = row ? await Bun.password.verify(input.password, row.password_hash) : false;
    if (!row || !ok) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
    const user: AuthUser = { id: row.id, role: row.role, patientId: row.patient_id, name: row.full_name };
    return c.json({ token: await signToken(cfg.jwtSecret, user, clock()), user: { ...user, email: row.email } });
  });

  app.get('/auth/me', auth, (c) => c.json({ user: c.get('user') }));

  app.get('/doctors', auth, async (c) => {
    const rows = await db.query('SELECT id, full_name, specialty, fee_cents FROM doctors ORDER BY id');
    return c.json({ items: rows.map((d) => ({ id: d.id, name: d.full_name, specialty: d.specialty, feeCents: d.fee_cents })) });
  });

  app.get('/slots', auth, async (c) => {
    const doctorId = Number(c.req.query('doctorId') ?? 0);
    const date = c.req.query('date');
    const params: unknown[] = [clock().toISOString()];
    let where = "s.starts_at > $1 AND NOT EXISTS (SELECT 1 FROM appointments a WHERE a.slot_id = s.id AND a.status <> 'CANCELLED')";
    if (doctorId) {
      params.push(doctorId);
      where += ` AND s.doctor_id = $${params.length}`;
    }
    if (date) {
      params.push(date);
      where += ` AND (s.starts_at AT TIME ZONE 'UTC')::date = $${params.length}::date`;
    }
    const rows = await db.query(`SELECT s.id, s.doctor_id, s.starts_at, s.ends_at FROM slots s WHERE ${where} ORDER BY s.starts_at LIMIT 200`, params);
    return c.json({ items: rows.map((r) => ({ id: r.id, doctorId: r.doctor_id, startsAt: r.starts_at, endsAt: r.ends_at })) });
  });

  const toAppointment = (r: any) => ({
    id: r.id, patientId: r.patient_id, patientName: r.patient_name, doctorId: r.doctor_id, doctorName: r.doctor_name, specialty: r.specialty,
    slotId: r.slot_id, startsAt: r.starts_at, endsAt: r.ends_at, status: r.status, reason: r.reason, checkedInAt: r.checked_in_at, claimId: r.claim_id ?? null,
  });

  const loadAppointment = async (id: number, user: AuthUser) => {
    const row = (await db.query(`${appointmentSelect} WHERE a.id = $1`, [id]))[0];
    if (!row || (user.role === 'patient' && row.patient_id !== user.patientId)) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
    return row;
  };

  app.get('/appointments', auth, requireRole('patient', 'receptionist'), async (c) => {
    const user = c.get('user');
    const params: unknown[] = [];
    const where: string[] = [];
    if (user.role === 'patient') {
      params.push(user.patientId);
      where.push(`a.patient_id = $${params.length}`);
    }
    const status = c.req.query('status');
    if (status) {
      params.push(status);
      where.push(`a.status = $${params.length}`);
    }
    const date = c.req.query('date');
    if (date) {
      params.push(date);
      where.push(`(a.starts_at AT TIME ZONE 'UTC')::date = $${params.length}::date`);
    }
    const rows = await db.query(`${appointmentSelect} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY a.starts_at LIMIT 500`, params);
    return c.json({ items: rows.map(toAppointment) });
  });

  app.get('/appointments/:id', auth, requireRole('patient', 'receptionist'), async (c) => c.json(toAppointment(await loadAppointment(Number(c.req.param('id')), c.get('user')))));

  app.post('/appointments', auth, requireRole('patient', 'receptionist'), async (c) => {
    const user = c.get('user');
    const input = parse(z.object({ slotId: z.number().int(), reason: z.string().max(200).optional(), patientId: z.number().int().optional() }), await body(c));
    const patientId = user.role === 'patient' ? user.patientId : input.patientId;
    if (!patientId) throw new ApiError(400, 'VALIDATION_ERROR', 'patientId is required for staff bookings');
    try {
      const created = await db.tx(async (t) => {
        const slot = (await t.query('SELECT id, doctor_id, starts_at, ends_at FROM slots WHERE id = $1', [input.slotId]))[0];
        if (!slot) throw new ApiError(404, 'SLOT_NOT_FOUND', 'Slot not found');
        if (new Date(slot.starts_at) <= clock()) throw new ApiError(422, 'SLOT_IN_PAST', 'This slot has already started');
        const mine = await t.query("SELECT starts_at, ends_at FROM appointments WHERE patient_id = $1 AND status <> 'CANCELLED'", [patientId]);
        if (mine.some((a) => intervalsOverlap(new Date(slot.starts_at), new Date(slot.ends_at), new Date(a.starts_at), new Date(a.ends_at)))) {
          throw new ApiError(409, 'APPOINTMENT_OVERLAP', 'You already have an appointment at that time');
        }
        const r = await t.query(
          "INSERT INTO appointments (patient_id, doctor_id, slot_id, starts_at, ends_at, status, reason, created_at) VALUES ($1,$2,$3,$4,$5,'BOOKED',$6,$7) RETURNING id",
          [patientId, slot.doctor_id, slot.id, slot.starts_at, slot.ends_at, input.reason ?? null, clock().toISOString()],
        );
        return r[0]!.id as number;
      });
      return c.json(toAppointment(await loadAppointment(created, user)), 201);
    } catch (err) {
      if (isUniqueViolation(err)) throw new ApiError(409, 'SLOT_TAKEN', 'This slot was just taken');
      throw err;
    }
  });

  app.post('/appointments/:id/cancel', auth, requireRole('patient', 'receptionist'), async (c) => {
    const row = await loadAppointment(Number(c.req.param('id')), c.get('user'));
    if (row.status !== 'BOOKED') throw new ApiError(409, 'INVALID_STATE', `Cannot cancel an appointment that is ${row.status}`);
    await db.query("UPDATE appointments SET status = 'CANCELLED' WHERE id = $1", [row.id]);
    return c.json(toAppointment(await loadAppointment(row.id, c.get('user'))));
  });

  app.post('/appointments/:id/check-in', auth, requireRole('patient', 'receptionist'), async (c) => {
    const row = await loadAppointment(Number(c.req.param('id')), c.get('user'));
    if (row.status === 'CHECKED_IN') return c.json(toAppointment(row));
    if (row.status !== 'BOOKED') throw new ApiError(409, 'INVALID_STATE', `Cannot check in an appointment that is ${row.status}`);
    if (!checkInWindowOpen(clock(), new Date(row.starts_at), new Date(row.ends_at))) throw new ApiError(422, 'CHECKIN_WINDOW_CLOSED', 'Check-in opens 60 minutes before the appointment');
    await db.query("UPDATE appointments SET status = 'CHECKED_IN', checked_in_at = $2 WHERE id = $1 AND status = 'BOOKED'", [row.id, clock().toISOString()]);
    return c.json(toAppointment(await loadAppointment(row.id, c.get('user'))));
  });

  app.post('/appointments/:id/complete', auth, requireRole('receptionist'), async (c) => {
    const row = await loadAppointment(Number(c.req.param('id')), c.get('user'));
    if (row.status !== 'BOOKED' && row.status !== 'CHECKED_IN') throw new ApiError(409, 'INVALID_STATE', `Cannot complete an appointment that is ${row.status}`);
    await db.query("UPDATE appointments SET status = 'COMPLETED' WHERE id = $1", [row.id]);
    return c.json(toAppointment(await loadAppointment(row.id, c.get('user'))));
  });

  const toPolicy = (p: any) => ({
    id: p.id, patientId: p.patient_id, memberId: p.member_id, planName: p.plan_name, startDate: p.start_date, endDate: p.end_date,
    deductibleCents: p.deductible_cents, deductibleMetCents: p.deductible_met_cents, deductibleRemainingCents: Math.max(0, p.deductible_cents - p.deductible_met_cents), coinsurancePct: p.coinsurance_pct,
  });

  app.get('/insurance/policy', auth, requireRole('patient'), async (c) => {
    const rows = await db.query(`${policySelect} WHERE patient_id = $1 ORDER BY id DESC LIMIT 1`, [c.get('user').patientId]);
    if (!rows[0]) throw new ApiError(404, 'NOT_FOUND', 'No policy on file');
    return c.json(toPolicy(rows[0]));
  });

  app.post('/insurance/eligibility', auth, async (c) => {
    const user = c.get('user');
    const input = parse(z.object({ memberId: z.string().min(1), serviceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }), await body(c));
    const serviceDate = input.serviceDate ?? utcDate(clock());
    const policy = (await db.query(`${policySelect} WHERE upper(member_id) = upper($1)`, [input.memberId.trim()]))[0];
    if (user.role === 'patient' && policy && policy.patient_id !== user.patientId) throw new ApiError(404, 'NOT_FOUND', 'Policy not found');
    const coverage = evaluateCoverage(policy ? { startDate: policy.start_date, endDate: policy.end_date } : null, serviceDate);
    const result = coverage.eligible ? 'ELIGIBLE' : 'NOT_ELIGIBLE';
    await db.query('INSERT INTO eligibility_checks (member_id, service_date, result, reason, checked_by, checked_at) VALUES ($1,$2,$3,$4,$5,$6)', [input.memberId.trim().toUpperCase(), serviceDate, result, coverage.reason, user.id, clock().toISOString()]);
    return c.json({ result, reason: coverage.reason, serviceDate, policy: policy && coverage.eligible ? toPolicy(policy) : null });
  });

  const toClaim = (r: any) => ({
    id: r.id, appointmentId: r.appointment_id, patientId: r.patient_id, patientName: r.patient_name, doctorName: r.doctor_name, memberId: r.member_id ?? null,
    status: r.status, allowedCents: r.allowed_cents, patientShareCents: r.patient_share_cents, payerShareCents: r.payer_share_cents,
    diagnosisCode: r.diagnosis_code, denialReason: r.denial_reason, serviceAt: r.service_at, submittedAt: r.submitted_at, decidedAt: r.decided_at,
  });

  const loadClaim = async (id: number, user: AuthUser) => {
    const row = (await db.query(`${claimSelect} WHERE c.id = $1`, [id]))[0];
    if (!row || (user.role === 'patient' && row.patient_id !== user.patientId)) throw new ApiError(404, 'NOT_FOUND', 'Claim not found');
    return row;
  };

  app.get('/claims', auth, async (c) => {
    const user = c.get('user');
    const params: unknown[] = [];
    const where: string[] = [];
    if (user.role === 'patient') {
      params.push(user.patientId);
      where.push(`c.patient_id = $${params.length}`);
    }
    const status = c.req.query('status');
    if (status) {
      params.push(status);
      where.push(`c.status = $${params.length}`);
    }
    const rows = await db.query(`${claimSelect} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY c.id DESC LIMIT 500`, params);
    return c.json({ items: rows.map(toClaim) });
  });

  app.get('/claims/:id', auth, async (c) => {
    const claim = toClaim(await loadClaim(Number(c.req.param('id')), c.get('user')));
    const ledger = await db.query('SELECT id, kind, amount_cents, created_at FROM ledger_entries WHERE claim_id = $1 ORDER BY id', [claim.id]);
    return c.json({ ...claim, ledger: ledger.map((l) => ({ id: l.id, kind: l.kind, amountCents: l.amount_cents, createdAt: l.created_at })) });
  });

  app.post('/claims', auth, requireRole('patient', 'receptionist'), async (c) => {
    const user = c.get('user');
    const input = parse(z.object({ appointmentId: z.number().int(), diagnosisCode: z.string().max(10).optional() }), await body(c));
    const appt = await loadAppointment(input.appointmentId, user);
    if (appt.status !== 'COMPLETED') throw new ApiError(422, 'APPOINTMENT_NOT_COMPLETED', 'Only completed visits can be billed');
    const policy = (await db.query(`${policySelect} WHERE patient_id = $1 ORDER BY id DESC LIMIT 1`, [appt.patient_id]))[0];
    const fee = (await db.query('SELECT fee_cents FROM doctors WHERE id = $1', [appt.doctor_id]))[0]!.fee_cents;
    try {
      const r = await db.query(
        "INSERT INTO claims (appointment_id, patient_id, policy_id, status, allowed_cents, diagnosis_code, submitted_at) VALUES ($1,$2,$3,'SUBMITTED',$4,$5,$6) RETURNING id",
        [appt.id, appt.patient_id, policy?.id ?? null, fee, input.diagnosisCode ?? null, clock().toISOString()],
      );
      return c.json(toClaim(await loadClaim(r[0]!.id, user)), 201);
    } catch (err) {
      if (isUniqueViolation(err)) throw new ApiError(409, 'CLAIM_EXISTS', 'A claim already exists for this appointment');
      throw err;
    }
  });

  app.post('/claims/:id/decision', auth, requireRole('claims_analyst'), async (c) => {
    const user = c.get('user');
    const id = Number(c.req.param('id'));
    await db.tx(async (t) => {
      const claim = (await t.query('SELECT id, status, allowed_cents, policy_id, appointment_id FROM claims WHERE id = $1 FOR UPDATE', [id]))[0];
      if (!claim) throw new ApiError(404, 'NOT_FOUND', 'Claim not found');
      if (claim.status !== 'SUBMITTED') throw new ApiError(409, 'CLAIM_ALREADY_DECIDED', 'This claim was already decided');
      const policy = claim.policy_id ? (await t.query(`${policySelect} WHERE id = $1 FOR UPDATE`, [claim.policy_id]))[0] : null;
      const appt = (await t.query('SELECT starts_at FROM appointments WHERE id = $1', [claim.appointment_id]))[0]!;
      const coverage = evaluateCoverage(policy ? { startDate: policy.start_date, endDate: policy.end_date } : null, utcDate(new Date(appt.starts_at)));
      const decision = decideClaim({
        allowedCents: claim.allowed_cents,
        deductibleRemainingCents: policy ? policy.deductible_cents - policy.deductible_met_cents : 0,
        coinsurancePct: policy?.coinsurance_pct ?? 0,
        coverage,
      });
      const now = clock().toISOString();
      await t.query('UPDATE claims SET status=$2, patient_share_cents=$3, payer_share_cents=$4, denial_reason=$5, decided_at=$6, decided_by=$7 WHERE id=$1', [id, decision.status, decision.patientShareCents, decision.payerShareCents, decision.denialReason, now, user.id]);
      await t.query("INSERT INTO ledger_entries (claim_id, kind, amount_cents, created_at) VALUES ($1,'PATIENT_CHARGE',$2,$3)", [id, decision.patientShareCents, now]);
      if (decision.payerShareCents > 0) await t.query("INSERT INTO ledger_entries (claim_id, kind, amount_cents, created_at) VALUES ($1,'PAYER_PAYMENT',$2,$3)", [id, decision.payerShareCents, now]);
      if (decision.deductibleAppliedCents > 0 && policy) await t.query('UPDATE policies SET deductible_met_cents = deductible_met_cents + $1 WHERE id = $2', [decision.deductibleAppliedCents, policy.id]);
    });
    return c.json(toClaim(await loadClaim(id, user)));
  });

  app.post('/admin/reset', async (c) => {
    if (!cfg.enableAdmin) throw new ApiError(404, 'NOT_FOUND', 'Not found');
    if (cfg.adminToken && c.req.header('x-admin-token') !== cfg.adminToken) throw new ApiError(403, 'FORBIDDEN', 'Invalid admin token');
    const input = parse(z.object({ profile: z.enum(['clean', 'dq-basic']).default('clean'), seed: z.number().int().default(42) }), await body(c));
    const result = await resetAndSeed(db, { seed: input.seed, profile: input.profile as SeedProfile, referenceNow: clock() });
    return c.json({ status: 'reset', profile: input.profile, seed: input.seed, ...result });
  });

  if (cfg.staticDir) {
    const root = cfg.staticDir;
    app.get('*', async (c) => {
      const rel = normalize(decodeURIComponent(new URL(c.req.url).pathname)).replace(/^(\.\.[/\\])+/, '');
      const file = Bun.file(join(root, rel));
      if (rel !== '/' && (await file.exists())) return new Response(file);
      return new Response(Bun.file(join(root, 'index.html')));
    });
  }

  return app;
}
