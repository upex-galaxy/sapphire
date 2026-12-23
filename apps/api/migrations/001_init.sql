CREATE TABLE patients (
  id serial PRIMARY KEY,
  full_name text NOT NULL,
  birth_date date NOT NULL,
  email text NOT NULL UNIQUE,
  phone text
);

CREATE TABLE users (
  id serial PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('patient', 'receptionist', 'claims_analyst')),
  full_name text NOT NULL,
  patient_id integer REFERENCES patients (id)
);

CREATE TABLE doctors (
  id serial PRIMARY KEY,
  full_name text NOT NULL,
  specialty text NOT NULL,
  fee_cents integer NOT NULL CHECK (fee_cents > 0)
);

CREATE TABLE policies (
  id serial PRIMARY KEY,
  patient_id integer NOT NULL REFERENCES patients (id),
  member_id text NOT NULL UNIQUE,
  plan_name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  deductible_cents integer NOT NULL CHECK (deductible_cents >= 0),
  deductible_met_cents integer NOT NULL DEFAULT 0 CHECK (deductible_met_cents >= 0),
  coinsurance_pct integer NOT NULL CHECK (coinsurance_pct BETWEEN 0 AND 100),
  CHECK (end_date >= start_date)
);

CREATE TABLE slots (
  id serial PRIMARY KEY,
  doctor_id integer NOT NULL REFERENCES doctors (id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  UNIQUE (doctor_id, starts_at),
  CHECK (ends_at > starts_at)
);

CREATE TABLE appointments (
  id serial PRIMARY KEY,
  patient_id integer NOT NULL REFERENCES patients (id),
  doctor_id integer NOT NULL REFERENCES doctors (id),
  slot_id integer NOT NULL REFERENCES slots (id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('BOOKED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED')),
  reason text,
  created_at timestamptz NOT NULL,
  checked_in_at timestamptz
);

CREATE UNIQUE INDEX appointments_one_active_per_slot ON appointments (slot_id) WHERE status <> 'CANCELLED';

CREATE TABLE eligibility_checks (
  id serial PRIMARY KEY,
  member_id text NOT NULL,
  service_date date NOT NULL,
  result text NOT NULL CHECK (result IN ('ELIGIBLE', 'NOT_ELIGIBLE')),
  reason text NOT NULL,
  checked_by integer REFERENCES users (id),
  checked_at timestamptz NOT NULL
);

CREATE TABLE claims (
  id serial PRIMARY KEY,
  appointment_id integer NOT NULL UNIQUE REFERENCES appointments (id),
  patient_id integer NOT NULL REFERENCES patients (id),
  policy_id integer REFERENCES policies (id),
  status text NOT NULL CHECK (status IN ('SUBMITTED', 'APPROVED', 'DENIED')),
  allowed_cents integer NOT NULL CHECK (allowed_cents > 0),
  patient_share_cents integer,
  payer_share_cents integer,
  diagnosis_code text,
  denial_reason text,
  submitted_at timestamptz NOT NULL,
  decided_at timestamptz,
  decided_by integer REFERENCES users (id)
);

CREATE TABLE ledger_entries (
  id serial PRIMARY KEY,
  claim_id integer NOT NULL REFERENCES claims (id),
  kind text NOT NULL CHECK (kind IN ('PATIENT_CHARGE', 'PAYER_PAYMENT')),
  amount_cents integer NOT NULL,
  created_at timestamptz NOT NULL
);

CREATE TABLE payer_feed_rows (
  id serial PRIMARY KEY,
  claim_id integer,
  remittance_ref text,
  paid_cents integer,
  diagnosis_code text,
  loaded_at timestamptz
);
