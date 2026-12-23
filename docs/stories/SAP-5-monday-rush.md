# SAP-5. Survive the Monday rush

**As a** clinic manager, **I want** booking to stay correct when a week of slots opens, **so that** nobody is double-booked.

**Layers:** performance (main, k6), API, database. **Endpoints:** `POST /auth/login`, `GET /slots`, `POST /appointments`, `GET /health`, `GET /ready`. Start from [`perf/k6/smoke.js`](../../perf/k6/smoke.js).

## Acceptance criteria

- **Given** 20 open slots and 25 load patients (`load1..load25@sapphire.test`) racing for them, **when** all book at once, **then** every slot ends with exactly one `201`, every loser gets `409`, no response is a `5xx`, and the database holds no slot with two active appointments.
- **Given** expected traffic, **then** `GET /slots` stays under 500 ms at p95. The figure is an *assumption* until you measure a baseline.
- **Given** the database connection pool is exhausted (`DB_POOL_MAX`), **then** the API answers `503` with `Retry-After` instead of hanging, and recovers when the load ends.

## Instructor notes

- k6 counts `409` as a failed request by default; declare it expected with `http.setResponseCallback`.
- Log in once in `setup()` and share the tokens. Password hashing would otherwise dominate the measurement.
- Run the app with a CPU limit (the compose file sets 1 CPU) and compare runs only against each other.
- Reset between runs with `POST /admin/reset`.

## Open questions for the three amigos

- What is the real peak concurrency, and who decided the 500 ms goal?
- Should a losing patient be offered the next free slot automatically?
