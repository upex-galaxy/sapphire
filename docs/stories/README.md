# UPEX Sapphire shift-left user stories (Dojo Ed. 6)

Six stories, one per testing layer. Each one is meant for a three-amigos session **before** anyone tests: read it, find what is ambiguous, ask, then write test ideas. Every story lists the API it touches and the `data-testid` / `testID` values you can rely on (same names on web and mobile, see [`../test-ids.md`](../test-ids.md)).

| Story | Title | Main layer | Also touches |
|---|---|---|---|
| [SAP-1](SAP-1-sign-in.md) | Sign in on web and phone | UI (web) | API, mobile |
| [SAP-2](SAP-2-book-a-visit.md) | Book a visit | API | UI, database |
| [SAP-3](SAP-3-decide-a-claim.md) | Decide a claim | Database | API, UI |
| [SAP-4](SAP-4-check-in-from-the-phone.md) | Check in from the phone | Mobile | API |
| [SAP-5](SAP-5-monday-rush.md) | Survive the Monday rush | Performance (k6) | API, database |
| [SAP-6](SAP-6-reconcile-the-payer-file.md) | Reconcile the payer file | Data quality (Great Expectations) | database |

## The product in one sentence

A patient books a visit, the clinic completes it, the insurer decides what it pays, and the patient sees what they owe.

## Shared facts

- **The clock is frozen.** The seed treats `2027-01-04T09:00:00Z` (a Monday, 09:00 UTC) as "now", so appointments never go stale. Times are shown in UTC on web and mobile.
- **Money is integer cents.** A claim's `patientShareCents + payerShareCents` must equal `allowedCents`.
- **Accounts** (password `Sapphire123!`): `patient@sapphire.test` (Ana, active policy), `patient2@sapphire.test` (Bruno, policy ended 2026-12-31), `patient3@sapphire.test` (Clara, no policy), `reception@sapphire.test`, `analyst@sapphire.test`, plus `load1..load25@sapphire.test` for performance runs.
- **Reset between exercises:** `POST /admin/reset` with `{ "profile": "clean", "seed": 42 }`. The `dq-basic` profile adds known data defects for story SAP-6.
- **Open questions are on purpose.** Each story ends with questions the three-amigos session should settle. Nobody has the answer yet.
