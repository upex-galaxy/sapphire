# SAP-3. Decide a claim

**As a** claims analyst, **I want** each completed visit priced by fixed rules, **so that** the payer and the patient each owe the right amount.

**Layers:** database (main), API, UI. **Endpoints:** `POST /appointments/{id}/complete`, `POST /claims`, `GET /claims`, `GET /claims/{id}`, `POST /claims/{id}/decision`, `POST /insurance/eligibility`.
**Ids:** `submit-claim-<id>`, `claim-<id>`, `claim-status-<id>`, `decide-claim-<id>`, `claim-patient-share`, `claim-payer-share`, `eligibility-*`.

A claim starts `SUBMITTED`. The analyst decides it once. The patient pays the remaining deductible first, then their coinsurance percentage of the rest. Half cents round up.

| Allowed | Deductible left | Coinsurance | Coverage | Result | Patient | Payer |
|---|---|---|---|---|---|---|
| $200.00 | $50.00 | 20% | Active | `APPROVED` | $80.00 | $120.00 |
| $40.00 | $50.00 | 20% | Active | `APPROVED` | $40.00 | $0.00 |
| $99.99 | $0.00 | 20% | Active | `APPROVED` | $20.00 | $79.99 |
| $200.00 | $50.00 | 20% | Ended the day before the visit | `DENIED` | $200.00 | $0.00 |

## Acceptance criteria

- **Given** any decided claim, **then** patient share + payer share = allowed amount, and the ledger holds matching `PATIENT_CHARGE` and `PAYER_PAYMENT` entries.
- **Given** a claim already decided, **when** it is decided again, **then** the API answers `409 CLAIM_ALREADY_DECIDED` and adds no ledger entry.
- **Given** a receptionist, **when** they try to decide a claim, **then** the API answers `403`.
- **Given** a visit that is not completed, **when** a claim is submitted, **then** the API answers `422`; a second claim for the same visit answers `409 CLAIM_EXISTS`.
- **Given** an approved claim, **then** the policy's `deductible_met_cents` grew by exactly the deductible applied.
- **Eligibility:** `SAP-0001` is eligible on 2027-01-04, `SAP-0002` is `EXPIRED`, an unknown member is `NO_POLICY`.

## Open questions for the three amigos

- Does the deductible reset on a calendar year or a plan year?
- What happens to a claim for a visit that is later cancelled?
- Which diagnosis codes are valid, and is one required before a decision?
