export const CHECKIN_OPENS_MINUTES = 60;

export type EligibilityReason = 'ACTIVE' | 'NO_POLICY' | 'NOT_STARTED' | 'EXPIRED';

export interface PolicyDates {
  startDate: string;
  endDate: string;
}

export function evaluateCoverage(policy: PolicyDates | null, serviceDate: string): { eligible: boolean; reason: EligibilityReason } {
  if (!policy) return { eligible: false, reason: 'NO_POLICY' };
  if (serviceDate < policy.startDate) return { eligible: false, reason: 'NOT_STARTED' };
  if (serviceDate > policy.endDate) return { eligible: false, reason: 'EXPIRED' };
  return { eligible: true, reason: 'ACTIVE' };
}

export interface Decision {
  status: 'APPROVED' | 'DENIED';
  patientShareCents: number;
  payerShareCents: number;
  deductibleAppliedCents: number;
  denialReason: EligibilityReason | null;
}

export interface DecisionInput {
  allowedCents: number;
  deductibleRemainingCents: number;
  coinsurancePct: number;
  coverage: { eligible: boolean; reason: EligibilityReason };
}

export function decideClaim(input: DecisionInput): Decision {
  const { allowedCents, deductibleRemainingCents, coinsurancePct, coverage } = input;
  if (!coverage.eligible) {
    return { status: 'DENIED', patientShareCents: allowedCents, payerShareCents: 0, deductibleAppliedCents: 0, denialReason: coverage.reason };
  }
  const deductibleAppliedCents = Math.min(allowedCents, Math.max(0, deductibleRemainingCents));
  const remainder = allowedCents - deductibleAppliedCents;
  const coinsurance = Math.floor((remainder * coinsurancePct + 50) / 100);
  const patientShareCents = deductibleAppliedCents + coinsurance;
  return { status: 'APPROVED', patientShareCents, payerShareCents: allowedCents - patientShareCents, deductibleAppliedCents, denialReason: null };
}

export function intervalsOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function checkInWindowOpen(now: Date, start: Date, end: Date): boolean {
  const opensAt = new Date(start.getTime() - CHECKIN_OPENS_MINUTES * 60_000);
  return now >= opensAt && now < end;
}

export function utcDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
