# SAP-2. Book a visit

**As a** patient, **I want** to book an open slot, **so that** I can see a practitioner without calling.

**Layers:** API (main), UI, database. **Endpoints:** `GET /doctors`, `GET /slots?doctorId&date`, `POST /appointments`, `POST /appointments/{id}/cancel`.
**Ids:** `doctor-<id>`, `slot-<id>`, `book-confirm`, `book-error`, `book-success`, `appointment-<id>`, `appointment-status-<id>`, `cancel-<id>`.

## Acceptance criteria

- **Given** an open slot, **when** the patient confirms it, **then** the API answers `201`, the appointment is `BOOKED` and the slot disappears from `GET /slots`.
- **Given** two patients viewing the same slot, **when** both confirm, **then** one gets `201`, the other `409 SLOT_TAKEN`, and the second sees "This slot was just taken".
- **Given** a patient with a visit from 10:00 to 10:30, **when** they book another from 10:15, **then** the API answers `409 APPOINTMENT_OVERLAP`. A visit starting at 10:30 is accepted.
- **Given** a slot that starts before the reference time, **when** they search, **then** it is not listed, and booking it by id answers `422 SLOT_IN_PAST`.
- **Given** a booked appointment, **when** the patient cancels, **then** the slot is free again and the appointment is `CANCELLED`.
- **Database:** at most one non-cancelled appointment per slot (unique index `appointments_one_active_per_slot`).

## Open questions for the three amigos

- How close to the start can someone book? The app has no lead time.
- Can a patient with inactive coverage book and pay in full?
- Whose time zone is shown? The app shows everything in UTC.
