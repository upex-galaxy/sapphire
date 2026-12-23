export interface SessionUser {
  id: number;
  role: 'patient' | 'receptionist' | 'claims_analyst';
  patientId: number | null;
  name: string;
  email?: string;
}

export class ApiRequestError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export function apiBase(): string {
  return (localStorage.getItem('sapphire.apiUrl') ?? import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '');
}

let token: string | null = sessionStorage.getItem('sapphire.token');
export const setToken = (t: string | null) => {
  token = t;
  if (t) sessionStorage.setItem('sapphire.token', t);
  else sessionStorage.removeItem('sapphire.token');
};
export const hasToken = () => token !== null;

export async function api<T>(path: string, init: { method?: string; json?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method: init.method ?? (init.json !== undefined ? 'POST' : 'GET'),
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: init.json !== undefined ? JSON.stringify(init.json) : undefined,
    });
  } catch {
    throw new ApiRequestError(0, 'NETWORK', 'Network error');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiRequestError(res.status, data?.error?.code ?? 'INTERNAL', data?.error?.message ?? res.statusText);
  return data as T;
}

export interface Appointment {
  id: number; patientId: number; patientName: string; doctorId: number; doctorName: string; specialty: string;
  slotId: number; startsAt: string; endsAt: string; status: 'BOOKED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED';
  reason: string | null; claimId: number | null;
}
export interface Doctor { id: number; name: string; specialty: string; feeCents: number }
export interface Slot { id: number; doctorId: number; startsAt: string; endsAt: string }
export interface Policy {
  memberId: string; planName: string; startDate: string; endDate: string; deductibleCents: number;
  deductibleMetCents: number; deductibleRemainingCents: number; coinsurancePct: number;
}
export interface Claim {
  id: number; appointmentId: number; patientId: number; patientName: string; doctorName: string; memberId: string | null;
  status: 'SUBMITTED' | 'APPROVED' | 'DENIED'; allowedCents: number; patientShareCents: number | null; payerShareCents: number | null;
  diagnosisCode: string | null; denialReason: string | null; serviceAt: string; submittedAt: string; decidedAt: string | null;
  ledger?: Array<{ id: number; kind: 'PATIENT_CHARGE' | 'PAYER_PAYMENT'; amountCents: number }>;
}
export interface DemoAccounts { password: string; accounts: Array<{ role: SessionUser['role']; email: string; name: string }> }
