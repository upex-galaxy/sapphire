const bearer = [{ bearerAuth: [] }];
const ok = { 200: { description: 'OK' } };
const op = (summary: string, secured = true) => ({ summary, ...(secured ? { security: bearer } : {}), responses: ok });

export const openApiDocument = {
  openapi: '3.1.0',
  info: { title: 'UPEX Sapphire API', version: '0.1.0', description: 'Health and insurance practice API for UPEX Dojo. Money is integer cents.' },
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } } },
  paths: {
    '/health': { get: op('Liveness', false) },
    '/ready': { get: op('Readiness (checks the database)', false) },
    '/auth/login': { post: op('Sign in with email and password', false) },
    '/auth/me': { get: op('Current user') },
    '/doctors': { get: op('List doctors and fees') },
    '/slots': { get: op('Open future slots (doctorId, date filters)') },
    '/appointments': { get: op('List appointments (patients see only their own)'), post: op('Book a slot: 201, 409 SLOT_TAKEN or APPOINTMENT_OVERLAP, 422 SLOT_IN_PAST') },
    '/appointments/{id}': { get: op('Get one appointment; 404 for another patient') },
    '/appointments/{id}/cancel': { post: op('Cancel a booked appointment') },
    '/appointments/{id}/check-in': { post: op('Check in (opens 60 minutes before start); idempotent') },
    '/appointments/{id}/complete': { post: op('Complete the visit (receptionist)') },
    '/insurance/policy': { get: op('My policy (patient)') },
    '/insurance/eligibility': { post: op('Eligibility check by member id and service date') },
    '/claims': { get: op('List claims (status filter)'), post: op('Submit a claim for a completed visit; 409 CLAIM_EXISTS') },
    '/claims/{id}': { get: op('Claim detail with ledger entries') },
    '/claims/{id}/decision': { post: op('Decide a claim (claims analyst); 409 CLAIM_ALREADY_DECIDED') },
    '/admin/reset': { post: op('Reset and reseed (profile: clean | dq-basic, seed). Disabled when ENABLE_ADMIN=false', false) },
  },
};
