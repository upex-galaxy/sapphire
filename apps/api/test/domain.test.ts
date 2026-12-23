import { describe, expect, test } from 'bun:test';
import { checkInWindowOpen, decideClaim, evaluateCoverage, intervalsOverlap } from '../src/domain/rules.ts';

const active = { eligible: true, reason: 'ACTIVE' as const };

describe('claim decision (K-3 table)', () => {
  test('deductible then coinsurance', () => {
    const d = decideClaim({ allowedCents: 20000, deductibleRemainingCents: 5000, coinsurancePct: 20, coverage: active });
    expect(d).toMatchObject({ status: 'APPROVED', patientShareCents: 8000, payerShareCents: 12000 });
  });
  test('allowed below deductible: patient pays all', () => {
    const d = decideClaim({ allowedCents: 4000, deductibleRemainingCents: 5000, coinsurancePct: 20, coverage: active });
    expect(d).toMatchObject({ patientShareCents: 4000, payerShareCents: 0, deductibleAppliedCents: 4000 });
  });
  test('half cents round up', () => {
    const d = decideClaim({ allowedCents: 9999, deductibleRemainingCents: 0, coinsurancePct: 20, coverage: active });
    expect(d).toMatchObject({ patientShareCents: 2000, payerShareCents: 7999 });
  });
  test('ended coverage denies and patient owes everything', () => {
    const coverage = evaluateCoverage({ startDate: '2026-01-01', endDate: '2026-12-31' }, '2027-01-01');
    const d = decideClaim({ allowedCents: 20000, deductibleRemainingCents: 5000, coinsurancePct: 20, coverage });
    expect(d).toMatchObject({ status: 'DENIED', patientShareCents: 20000, payerShareCents: 0, denialReason: 'EXPIRED' });
  });
  test('shares always add up to allowed', () => {
    for (let allowed = 1; allowed < 3000; allowed += 37) {
      const d = decideClaim({ allowedCents: allowed, deductibleRemainingCents: 777, coinsurancePct: 30, coverage: active });
      expect(d.patientShareCents + d.payerShareCents).toBe(allowed);
    }
  });
});

describe('coverage and scheduling', () => {
  test('coverage boundaries are inclusive', () => {
    const p = { startDate: '2026-01-01', endDate: '2026-12-31' };
    expect(evaluateCoverage(p, '2026-01-01').eligible).toBe(true);
    expect(evaluateCoverage(p, '2026-12-31').eligible).toBe(true);
    expect(evaluateCoverage(p, '2025-12-31').reason).toBe('NOT_STARTED');
    expect(evaluateCoverage(null, '2026-06-01').reason).toBe('NO_POLICY');
  });
  test('10:15 overlaps a 10:00-10:30 visit, 10:30 does not', () => {
    const t = (hhmm: string) => new Date(`2027-01-04T${hhmm}:00Z`);
    expect(intervalsOverlap(t('10:15'), t('10:45'), t('10:00'), t('10:30'))).toBe(true);
    expect(intervalsOverlap(t('10:30'), t('11:00'), t('10:00'), t('10:30'))).toBe(false);
  });
  test('check-in opens 60 minutes before the visit', () => {
    const start = new Date('2027-01-04T10:00:00Z');
    const end = new Date('2027-01-04T10:30:00Z');
    expect(checkInWindowOpen(new Date('2027-01-04T09:00:00Z'), start, end)).toBe(true);
    expect(checkInWindowOpen(new Date('2027-01-04T08:59:00Z'), start, end)).toBe(false);
    expect(checkInWindowOpen(new Date('2027-01-04T10:30:00Z'), start, end)).toBe(false);
  });
});
