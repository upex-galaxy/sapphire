<div align="center">

<img src="docs/sapphire-logo.svg" alt="UPEX Sapphire" width="96" height="96" />

# UPEX Sapphire

**A health and insurance platform built to be tested.** Web, API, database and mobile, with fixed business rules and known defects, for the six testing layers of UPEX Dojo.

</div>

A patient books a visit, the clinic completes it, the insurer decides what it pays, and the patient sees what they owe. Everything is simulated: no real people, no real payers.

| Part | Stack | Where |
|---|---|---|
| API | Hono on Bun, plain PostgreSQL, OpenAPI at `/openapi.json` | `apps/api` |
| Web | React + Vite, Spanish and English, light and dark | `apps/web` |
| Mobile | Expo React Native (Android and iOS), server URL chosen at runtime | `apps/mobile` |
| Container and CI | `Dockerfile`, `docker-compose.yml`, GitHub Actions with a k6 smoke run | repo root, `perf/k6` |
| Stories | Six shift-left user stories, one per testing layer | `docs/stories` |

## Run it

**With Docker** (API + Postgres + built web app on one port):

```bash
docker compose up --build
# open http://localhost:8787
```

**Without Docker** (an in-memory Postgres is enough for the UI and API labs):

```bash
bun install
bun run sapphire:api                 # API on :8787, seeded, in memory
bun run sapphire:web                 # web on :5173, proxies /api to :8787
bun run sapphire:mobile              # Expo dev server
```

Demo accounts share the password `Sapphire123!`: `patient@sapphire.test`, `reception@sapphire.test`, `analyst@sapphire.test` (more in [`docs/stories`](docs/stories/README.md)).

## Deploy on Railway

`railway.toml` builds the `Dockerfile` and checks `/health`. Add a Postgres service and set these variables on the app service:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | reference to the Postgres service, `${{Postgres.DATABASE_URL}}` |
| `JWT_SECRET` | a long random string (the built-in default is public) |
| `ENABLE_ADMIN` | `false`, or keep it on and set `ADMIN_TOKEN` (`/admin/reset` wipes the data) |

Railway injects `PORT`. The first boot on an empty database migrates and seeds it; later boots leave the data alone. The `dq_reader` password is public, so do not expose the database on a public host unless the data-quality lab needs it.

## Reset and defect profiles

```bash
curl -X POST localhost:8787/admin/reset -H 'content-type: application/json' -d '{"profile":"clean","seed":42}'
curl -X POST localhost:8787/admin/reset -H 'content-type: application/json' -d '{"profile":"dq-basic","seed":42}'
```

The same seed always gives the same rows, and the clock of the app is frozen at `2027-01-04T09:00:00Z` (`REFERENCE_NOW`). `dq-basic` injects known data defects for the data-quality lab. Turn the endpoint off on shared environments with `ENABLE_ADMIN=false`.

## What testers can rely on

- **Same ids on web and mobile:** `data-testid` / `testID`, listed in [`docs/test-ids.md`](docs/test-ids.md).
- **Same accounts and API for both clients.**
- **Postgres with a read-only role** `dq_reader` (password `dq_reader`) for data quality.
- **Health and readiness:** `GET /health`, `GET /ready`.
- **A mobile app without a baked-in server:** open it, enter the API address (Android emulator: `http://10.0.2.2:8787`), or open `sapphire://config?server=http://host:8787`.

## Checks

```bash
bun run sapphire:check   # typecheck + lint for the three apps
bun run sapphire:test    # unit and API tests (the API tests run real SQL on an in-process Postgres)
```

Docker, k6 and the Android bundle are verified in GitHub Actions (`.github/workflows/sapphire-ci.yml`), not on a developer machine.

## About the repository

Scaffolded from [agentic-dev-boilerplate](https://github.com/upex-galaxy/agentic-dev-boilerplate): the `.agents/` harness (skills, instructions, hooks) comes from it. Contributions go through pull requests.
