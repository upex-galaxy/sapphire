DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dq_reader') THEN
    CREATE ROLE dq_reader LOGIN PASSWORD 'dq_reader';
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO dq_reader;
GRANT SELECT ON patients, doctors, policies, slots, appointments, eligibility_checks, claims, ledger_entries, payer_feed_rows TO dq_reader;
ALTER ROLE dq_reader SET statement_timeout = '5s';
