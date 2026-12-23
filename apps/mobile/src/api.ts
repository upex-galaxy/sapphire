export class ApiRequestError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export interface SessionUser {
  id: number;
  role: 'patient' | 'receptionist' | 'claims_analyst';
  patientId: number | null;
  name: string;
}
export interface Appointment {
  id: number; patientName: string; doctorId: number; doctorName: string; specialty: string; startsAt: string; endsAt: string;
  status: 'BOOKED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED'; claimId: number | null;
}
export interface Doctor { id: number; name: string; specialty: string; feeCents: number }
export interface Slot { id: number; doctorId: number; startsAt: string }
export interface Claim {
  id: number; status: 'SUBMITTED' | 'APPROVED' | 'DENIED'; allowedCents: number; patientShareCents: number | null; payerShareCents: number | null;
  doctorName: string; serviceAt: string; denialReason: string | null;
}

export function createClient(getBase: () => string | null, getToken: () => string | null) {
  return async function api<T>(path: string, init: { method?: string; json?: unknown } = {}): Promise<T> {
    const base = getBase();
    if (!base) throw new ApiRequestError(0, 'NETWORK', 'No server configured');
    const token = getToken();
    let res: Response;
    try {
      res = await fetch(`${base}${path}`, {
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
  };
}
