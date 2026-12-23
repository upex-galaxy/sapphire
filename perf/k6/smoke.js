import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:8787';

export const options = {
  vus: Number(__ENV.VUS || 5),
  duration: __ENV.DURATION || '15s',
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<500'] },
};

export function setup() {
  const login = http.post(`${BASE}/auth/login`, JSON.stringify({ email: 'patient@sapphire.test', password: 'Sapphire123!' }), { headers: { 'content-type': 'application/json' } });
  check(login, { 'login ok': (r) => r.status === 200 });
  return { token: login.json('token') };
}

export default function (data) {
  const headers = { authorization: `Bearer ${data.token}` };
  const health = http.get(`${BASE}/health`);
  check(health, { 'health ok': (r) => r.status === 200 });
  const slots = http.get(`${BASE}/slots?doctorId=1&date=2027-01-05`, { headers });
  check(slots, { 'slots ok': (r) => r.status === 200 });
  sleep(1);
}
