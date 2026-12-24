import type { Db } from './index.ts';
import { decideClaim, evaluateCoverage } from '../domain/rules.ts';
import { dropAll, migrate } from './index.ts';

export type SeedProfile = 'clean' | 'dq-basic';
export const DEMO_PASSWORD = 'Sapphire123!';

export const DEMO_ACCOUNTS = [
  { role: 'patient', email: 'patient@sapphire.test', name: 'Ana Torres' },
  { role: 'receptionist', email: 'reception@sapphire.test', name: 'Marta Vidal' },
  { role: 'claims_analyst', email: 'analyst@sapphire.test', name: 'Diego Ramos' },
] as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ['Lucía', 'Mateo', 'Sofía', 'Daniel', 'Valentina', 'Andrés', 'Camila', 'Javier', 'Isabel', 'Tomás', 'Elena', 'Pablo', 'Carmen', 'Hugo', 'Paula'];
const LAST = ['García', 'Rojas', 'Silva', 'Navarro', 'Ortega', 'Castro', 'Mendoza', 'Herrera', 'Paredes', 'Salazar', 'Vega', 'Ibarra'];
const DOCTORS = [
  ['Dra. Elena Marín', 'Medicina general', 8000],
  ['Dr. Rafael Soto', 'Cardiología', 15000],
  ['Dra. Nora Bianchi', 'Dermatología', 12000],
  ['Dr. Iván Keller', 'Pediatría', 9000],
  ['Dra. Aiko Morita', 'Traumatología', 13500],
] as const;
const DIAGNOSIS = ['J06.9', 'I10', 'L20.9', 'M54.5', 'E11.9', 'R51'];

const iso = (d: Date) => d.toISOString();
const day = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const addMin = (d: Date, n: number) => new Date(d.getTime() + n * 60_000);

export interface SeedOptions {
  seed: number;
  profile: SeedProfile;
  referenceNow: Date;
  patients?: number;
}

export async function resetAndSeed(db: Db, opts: SeedOptions): Promise<{ patients: number; claims: number }> {
  await dropAll(db);
  await migrate(db);
  return seed(db, opts);
}

// One transaction, so an interrupted first boot leaves no empty schema behind that later boots would skip.
export async function seedIfEmpty(db: Db, opts: SeedOptions): Promise<boolean> {
  return db.tx(async (t) => {
    if ((await t.query("SELECT to_regclass('public.users') AS t"))[0]?.t) return false;
    await migrate(t);
    await seed(t, opts);
    return true;
  });
}

async function seed(db: Db, opts: SeedOptions): Promise<{ patients: number; claims: number }> {
  const rnd = mulberry32(opts.seed);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)] as T;
  const ref = opts.referenceNow;
  const refDay = new Date(`${day(ref)}T00:00:00.000Z`);
  const passwordHash = await Bun.password.hash(DEMO_PASSWORD, { algorithm: 'bcrypt', cost: 4 });
  const extra = opts.patients ?? 25;

  return db.tx(async (t) => {
    const patientIds: number[] = [];
    const named = [
      ['Ana Torres', 'patient@sapphire.test', '1988-04-12'],
      ['Bruno Méndez', 'patient2@sapphire.test', '1975-09-30'],
      ['Clara Núñez', 'patient3@sapphire.test', '1992-01-21'],
    ];
    for (const [name, email, birth] of named) {
      const r = await t.query('INSERT INTO patients (full_name, birth_date, email, phone) VALUES ($1,$2,$3,$4) RETURNING id', [name, birth, email, '+34 600 000 000']);
      patientIds.push(r[0]!.id);
    }
    for (let i = 1; i <= extra; i++) {
      const name = `${pick(FIRST)} ${pick(LAST)}`;
      const birth = `${1950 + Math.floor(rnd() * 55)}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`;
      const r = await t.query('INSERT INTO patients (full_name, birth_date, email, phone) VALUES ($1,$2,$3,$4) RETURNING id', [name, birth, `load${i}@sapphire.test`, '+34 611 000 000']);
      patientIds.push(r[0]!.id);
    }

    await t.query('INSERT INTO users (email, password_hash, role, full_name, patient_id) VALUES ($1,$2,$3,$4,$5)', ['patient@sapphire.test', passwordHash, 'patient', 'Ana Torres', patientIds[0]]);
    await t.query('INSERT INTO users (email, password_hash, role, full_name, patient_id) VALUES ($1,$2,$3,$4,$5)', ['patient2@sapphire.test', passwordHash, 'patient', 'Bruno Méndez', patientIds[1]]);
    await t.query('INSERT INTO users (email, password_hash, role, full_name, patient_id) VALUES ($1,$2,$3,$4,$5)', ['patient3@sapphire.test', passwordHash, 'patient', 'Clara Núñez', patientIds[2]]);
    await t.query('INSERT INTO users (email, password_hash, role, full_name) VALUES ($1,$2,$3,$4)', ['reception@sapphire.test', passwordHash, 'receptionist', 'Marta Vidal']);
    await t.query('INSERT INTO users (email, password_hash, role, full_name) VALUES ($1,$2,$3,$4)', ['analyst@sapphire.test', passwordHash, 'claims_analyst', 'Diego Ramos']);
    for (let i = 1; i <= extra; i++) {
      await t.query('INSERT INTO users (email, password_hash, role, full_name, patient_id) VALUES ($1,$2,$3,$4,$5)', [`load${i}@sapphire.test`, passwordHash, 'patient', `Load Patient ${i}`, patientIds[2 + i]]);
    }

    const policyIds = new Map<number, number>();
    const insertPolicy = async (patientId: number, member: string, plan: string, start: string, end: string, deductible: number, met: number, pct: number) => {
      const r = await t.query('INSERT INTO policies (patient_id, member_id, plan_name, start_date, end_date, deductible_cents, deductible_met_cents, coinsurance_pct) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id', [patientId, member, plan, start, end, deductible, met, pct]);
      policyIds.set(patientId, r[0]!.id);
    };
    await insertPolicy(patientIds[0]!, 'SAP-0001', 'Sapphire Plus', '2026-01-01', '2027-12-31', 5000, 0, 20);
    await insertPolicy(patientIds[1]!, 'SAP-0002', 'Sapphire Basic', '2025-01-01', '2026-12-31', 10000, 10000, 30);
    for (let i = 1; i <= extra; i++) {
      await insertPolicy(patientIds[2 + i]!, `SAP-${String(1000 + i)}`, i % 2 ? 'Sapphire Plus' : 'Sapphire Basic', '2026-01-01', '2027-12-31', 5000, i % 3 === 0 ? 5000 : 0, i % 2 ? 20 : 30);
    }

    const doctorIds: number[] = [];
    const fees: number[] = [];
    for (const [name, specialty, fee] of DOCTORS) {
      const r = await t.query('INSERT INTO doctors (full_name, specialty, fee_cents) VALUES ($1,$2,$3) RETURNING id', [name, specialty, fee]);
      doctorIds.push(r[0]!.id);
      fees.push(fee);
    }

    const slotIds: Array<{ id: number; doctor: number; start: Date; end: Date }> = [];
    for (let d = -7; d <= 7; d++) {
      const date = addDays(refDay, d);
      const dow = date.getUTCDay();
      if (dow === 0 || dow === 6) continue;
      for (let di = 0; di < doctorIds.length; di++) {
        for (let h = 0; h < 8; h++) {
          const start = addMin(date, 9 * 60 + h * 30);
          const end = addMin(start, 30);
          const r = await t.query('INSERT INTO slots (doctor_id, starts_at, ends_at) VALUES ($1,$2,$3) RETURNING id', [doctorIds[di], iso(start), iso(end)]);
          slotIds.push({ id: r[0]!.id, doctor: di, start, end });
        }
      }
    }

    const book = async (patientId: number, slot: { id: number; doctor: number; start: Date; end: Date }, status: string, reason: string) => {
      const r = await t.query(
        'INSERT INTO appointments (patient_id, doctor_id, slot_id, starts_at, ends_at, status, reason, created_at, checked_in_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id',
        [patientId, doctorIds[slot.doctor], slot.id, iso(slot.start), iso(slot.end), status, reason, iso(addDays(ref, -5)), status === 'COMPLETED' || status === 'CHECKED_IN' ? iso(addMin(slot.start, -10)) : null],
      );
      return r[0]!.id as number;
    };

    const past = slotIds.filter((s) => s.end <= ref);
    const future = slotIds.filter((s) => s.start > ref);
    const used = new Set<number>();
    const takeSlot = (pool: typeof slotIds) => {
      for (let n = 0; n < 200; n++) {
        const s = pick(pool);
        if (!used.has(s.id)) {
          used.add(s.id);
          return s;
        }
      }
      throw new Error('no free slot');
    };

    let claims = 0;
    const completed: Array<{ appt: number; patient: number; doctor: number; slot: { start: Date } }> = [];
    const plannedCompleted = 14;
    for (let i = 0; i < plannedCompleted; i++) {
      const patient = patientIds[i % Math.min(patientIds.length, 8)]!;
      const slot = takeSlot(past);
      const appt = await book(patient, slot, 'COMPLETED', 'Consulta de control');
      completed.push({ appt, patient, doctor: slot.doctor, slot });
    }
    const cancelledAppt = await book(patientIds[3]!, takeSlot(past), 'CANCELLED', 'Cancelada por el paciente');
    for (let i = 0; i < 10; i++) {
      await book(patientIds[i % 5]!, takeSlot(future), 'BOOKED', pick(['Dolor de espalda', 'Revisión anual', 'Control de tensión', 'Consulta de piel']));
    }

    const insertLedger = async (claimId: number, patientShare: number, payerShare: number) => {
      await t.query('INSERT INTO ledger_entries (claim_id, kind, amount_cents, created_at) VALUES ($1,$2,$3,$4)', [claimId, 'PATIENT_CHARGE', patientShare, iso(ref)]);
      if (payerShare > 0) await t.query('INSERT INTO ledger_entries (claim_id, kind, amount_cents, created_at) VALUES ($1,$2,$3,$4)', [claimId, 'PAYER_PAYMENT', payerShare, iso(ref)]);
    };

    const claimIds: number[] = [];
    for (let i = 0; i < completed.length; i++) {
      const c = completed[i]!;
      const allowed = fees[c.doctor]!;
      const policyId = policyIds.get(c.patient) ?? null;
      const policyRow = policyId ? (await t.query('SELECT deductible_cents, deductible_met_cents, coinsurance_pct, start_date::text AS start_date, end_date::text AS end_date FROM policies WHERE id=$1', [policyId]))[0] : null;
      const diag = pick(DIAGNOSIS);
      if (i < 6) {
        const r = await t.query('INSERT INTO claims (appointment_id, patient_id, policy_id, status, allowed_cents, diagnosis_code, submitted_at) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id', [c.appt, c.patient, policyId, 'SUBMITTED', allowed, diag, iso(ref)]);
        claimIds.push(r[0]!.id);
        claims++;
        continue;
      }
      const serviceDay = day(c.slot.start);
      const coverage = evaluateCoverage(policyRow ? { startDate: policyRow.start_date, endDate: policyRow.end_date } : null, serviceDay);
      const remaining = policyRow ? policyRow.deductible_cents - policyRow.deductible_met_cents : 0;
      const decision = decideClaim({ allowedCents: allowed, deductibleRemainingCents: remaining, coinsurancePct: policyRow?.coinsurance_pct ?? 0, coverage });
      const r = await t.query(
        'INSERT INTO claims (appointment_id, patient_id, policy_id, status, allowed_cents, patient_share_cents, payer_share_cents, diagnosis_code, denial_reason, submitted_at, decided_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id',
        [c.appt, c.patient, policyId, decision.status, allowed, decision.patientShareCents, decision.payerShareCents, diag, decision.denialReason, iso(ref), iso(ref)],
      );
      claimIds.push(r[0]!.id);
      claims++;
      await insertLedger(r[0]!.id, decision.patientShareCents, decision.payerShareCents);
      if (decision.deductibleAppliedCents > 0) await t.query('UPDATE policies SET deductible_met_cents = deductible_met_cents + $1 WHERE id=$2', [decision.deductibleAppliedCents, policyId]);
    }

    const decidedIds = claimIds.slice(6);
    for (const [i, id] of decidedIds.entries()) {
      await t.query('INSERT INTO payer_feed_rows (claim_id, remittance_ref, paid_cents, diagnosis_code, loaded_at) SELECT id, $2, payer_share_cents, diagnosis_code, $3 FROM claims WHERE id=$1', [id, `REM-${String(i + 1).padStart(5, '0')}`, iso(addDays(ref, -1))]);
    }

    if (opts.profile === 'dq-basic') {
      const [a, , c, d, e] = decidedIds as [number, number, number, number, number];
      await t.query('UPDATE claims SET payer_share_cents = payer_share_cents - 100 WHERE id=$1 AND payer_share_cents > 100', [a]);
      const approved = (await t.query("SELECT c.policy_id, (a.starts_at AT TIME ZONE 'UTC')::date::text AS d FROM claims c JOIN appointments a ON a.id = c.appointment_id WHERE c.status = 'APPROVED' AND c.policy_id IS NOT NULL AND c.id <> $1 ORDER BY c.id LIMIT 1", [a]))[0];
      if (approved) await t.query("UPDATE policies SET end_date = ($1::date - 1) WHERE id = $2", [approved.d, approved.policy_id]);
      await t.query("INSERT INTO claims (appointment_id, patient_id, policy_id, status, allowed_cents, patient_share_cents, payer_share_cents, diagnosis_code, submitted_at, decided_at) VALUES ($1,$2,$3,'APPROVED',$4,2000,6000,'R51',$5,$5)", [cancelledAppt, patientIds[3], policyIds.get(patientIds[3]!) ?? null, 8000, iso(ref)]);
      await t.query('INSERT INTO payer_feed_rows (claim_id, remittance_ref, paid_cents, diagnosis_code, loaded_at) SELECT claim_id, remittance_ref, paid_cents, diagnosis_code, loaded_at FROM payer_feed_rows WHERE claim_id=$1', [c]);
      await t.query("INSERT INTO payer_feed_rows (claim_id, remittance_ref, paid_cents, diagnosis_code, loaded_at) VALUES (999999, 'REM-ORPHAN-1', 4200, 'I10', $1)", [iso(addDays(ref, -1))]);
      await t.query('UPDATE payer_feed_rows SET diagnosis_code = NULL WHERE claim_id=$1', [d]);
      await t.query('UPDATE payer_feed_rows SET paid_cents = paid_cents / 100 WHERE claim_id=$1', [e]);
      await t.query('UPDATE payer_feed_rows SET loaded_at = $1', [iso(addDays(ref, -9))]);
      claims++;
    }

    return { patients: patientIds.length, claims };
  });
}
