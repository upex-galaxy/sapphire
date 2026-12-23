# SAP-6. Reconcile the payer file

**As a** claims analyst, **I want** each payer file checked against our claims, **so that** wrong payments are found before patients are billed.

**Layers:** data quality (main, Great Expectations), database, UI. **Source:** the read-only role `dq_reader` (`SELECT` on the clinic and insurance tables, 5 s statement timeout; the `users` table is not readable). The raw import is `payer_feed_rows`, a table without constraints, like a real file load.

```bash
docker compose up --build -d --wait
curl -X POST localhost:8787/admin/reset -H 'content-type: application/json' -d '{"profile":"dq-basic","seed":42}'
psql postgres://dq_reader:dq_reader@localhost:5432/sapphire
```

## Acceptance criteria

- **Given** the `clean` profile, **when** the suite runs, **then** every rule passes.
- **Given** the `dq-basic` profile, **then** the suite reports, each under its own rule id with a count: unbalanced claims (patient + payer share not equal to allowed), approved claims for a visit after coverage ended, a claim for a cancelled appointment, duplicate remittances for one claim, feed rows pointing to a claim that does not exist, missing diagnosis codes, an amount loaded in dollars instead of cents, and a stale payer file.
- **Given** a known defect accepted by the team, **when** its count grows by one, **then** the run fails.
- **Given** an unreachable database, **then** the result is `ERROR`, never `PASS`.
- **Given** any run, **then** the report contains no patient names and no row values.

## Open questions for the three amigos

- How old is too old for a payer file?
- Who may accept a known defect, and where is that decision recorded?
- Which rules belong in the database as constraints, and which only in the suite?
